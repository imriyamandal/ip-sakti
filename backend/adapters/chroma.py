import os
import json
import re
from pathlib import Path

# Paths
CORPUS_DIR = Path(__file__).parent.parent / "legal_corpus"
MANIFEST_PATH = CORPUS_DIR / "corpus_manifest.json"

class ChromaAdapter:
    def __init__(self):
        self.chunks = []
        self.load_corpus()

    def load_corpus(self):
        """
        Loads documents from legal_corpus and chunks them by headers/sections.
        """
        if not MANIFEST_PATH.exists():
            return
        
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            manifest = json.load(f)
            
        for doc_key, doc_info in manifest.items():
            rel_path = doc_info.get("file_path")
            doc_path = CORPUS_DIR / rel_path
            
            if doc_path.exists():
                with open(doc_path, "r", encoding="utf-8") as df:
                    content = df.read()
                    
                # Split document by markdown headers (## or ###)
                sections = re.split(r'\n(?=##+ )', content)
                for section in sections:
                    section_trimmed = section.strip()
                    if not section_trimmed:
                        continue
                    
                    # Extract header name
                    header_match = re.match(r'^##+ (.*?)\n', section_trimmed)
                    section_title = header_match.group(1) if header_match else "General"
                    
                    self.chunks.append({
                        "doc_key": doc_key,
                        "document": doc_info["document"],
                        "version": doc_info["version"],
                        "jurisdiction": doc_info["jurisdiction"],
                        "source": doc_info["source"],
                        "last_updated": doc_info["last_updated"],
                        "section_title": section_title,
                        "content": section_trimmed
                    })

    def search(self, query: str, jurisdiction: str = "India", limit: int = 3):
        """
        Searches chunks based on TF-IDF/regex scoring.
        Limits searches based on selected jurisdiction.
        """
        query_words = [w.lower() for w in re.findall(r'\w+', query) if len(w) > 2]
        scored_chunks = []

        for chunk in self.chunks:
            # Filter by jurisdiction
            if chunk["jurisdiction"].lower() != jurisdiction.lower():
                continue
                
            score = 0.0
            content_lower = chunk["content"].lower()
            
            # 1. Exact phrase matches (highest weight)
            if query.lower() in content_lower:
                score += 10.0
                
            # 2. Section Title keyword matches
            title_lower = chunk["section_title"].lower()
            for word in query_words:
                if word in title_lower:
                    score += 3.0
                    
            # 3. Content keyword matches
            for word in query_words:
                if word in content_lower:
                    score += 1.5
                    
            # Add to list if we matched anything
            if score > 0:
                # Calculate simple similarity proxy
                similarity = min(score / 20.0, 1.0)
                scored_chunks.append((similarity, chunk))

        # Sort by score descending
        scored_chunks.sort(key=lambda x: x[0], reverse=True)
        
        # Return top chunks formatted as search results
        results = []
        for similarity, chunk in scored_chunks[:limit]:
            results.append({
                "similarity": similarity,
                "document": chunk["document"],
                "version": chunk["version"],
                "jurisdiction": chunk["jurisdiction"],
                "source": chunk["source"],
                "last_updated": chunk["last_updated"],
                "section": chunk["section_title"],
                "content": chunk["content"]
            })
            
        return results

# Singleton database adapter
chroma_adapter = ChromaAdapter()
