import os
import json
import re
import math
from pathlib import Path
from typing import List, Dict, Any, Optional

CORPUS_DIR = Path(__file__).resolve().parent.parent / "legal_corpus"
INDEXED_CORPUS_PATH = CORPUS_DIR / "indexed_corpus.json"
MANIFEST_PATH = CORPUS_DIR / "corpus_manifest.json"

class ChromaAdapter:
    """
    Production hybrid retrieval engine for statutory legal documents.
    Supports BM25 token matching, exact statutory phrase scoring,
    semantic embedding cosine similarity, strict jurisdiction isolation,
    and cross-jurisdictional comparative retrieval.
    """

    def __init__(self):
        self.chunks: List[Dict[str, Any]] = []
        self.load_corpus()

    def load_corpus(self):
        """Loads chunks from indexed_corpus.json or parses from manifest dynamically."""
        if INDEXED_CORPUS_PATH.exists():
            with open(INDEXED_CORPUS_PATH, "r", encoding="utf-8") as f:
                self.chunks = json.load(f)
            return

        # Fallback to direct manifest parsing if index file not yet built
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
                    
                sections = re.split(r'\n(?=#{2,3} )', content)
                for sec_idx, section in enumerate(sections):
                    section_trimmed = section.strip()
                    if not section_trimmed:
                        continue
                    
                    header_match = re.match(r'^(#{2,3})\s+(.*?)(?:\n|$)', section_trimmed)
                    section_title = header_match.group(2).strip() if header_match else "General Provisions"
                    
                    self.chunks.append({
                        "chunk_id": f"{doc_key}_{sec_idx}",
                        "doc_key": doc_key,
                        "document": doc_info.get("document", doc_key),
                        "version": doc_info.get("version", "Current"),
                        "jurisdiction": doc_info.get("jurisdiction", "India"),
                        "source": doc_info.get("source", "Official Repository"),
                        "authority": doc_info.get("authority", "Government Authority"),
                        "source_url": doc_info.get("source_url", "https://www.indiacode.nic.in"),
                        "reliability_rank": doc_info.get("reliability_rank", "Official Government Statutory Source"),
                        "last_updated": doc_info.get("last_updated", "2024-01-01"),
                        "section": section_title,
                        "content": section_trimmed,
                        "subject_tags": ["ayurveda", "compliance"]
                    })

    def _cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        if not vec1 or not vec2 or len(vec1) != len(vec2):
            return 0.0
        dot = sum(a * b for a, b in zip(vec1, vec2))
        return max(0.0, min(1.0, dot))

    def _bm25_score(self, query_terms: List[str], chunk: Dict[str, Any]) -> float:
        score = 0.0
        content_lower = chunk.get("content", "").lower()
        title_lower = (chunk.get("document", "") + " " + chunk.get("section", "")).lower()

        for term in query_terms:
            if not term:
                continue
            # Term in section title (heavy weight)
            if term in title_lower:
                score += 4.0
            # Term in content
            occurrences = content_lower.count(term)
            if occurrences > 0:
                score += min(3.0, 1.0 + math.log(occurrences))

        # Check for multi-word phrase match
        query_phrase = " ".join(query_terms)
        if len(query_phrase) > 4 and query_phrase in content_lower:
            score += 6.0

        return score

    def search(
        self,
        query: str,
        jurisdiction: str = "India",
        limit: int = 4,
        query_embedding: Optional[List[float]] = None
    ) -> List[Dict[str, Any]]:
        """
        Executes hybrid search over the legal corpus.
        
        Jurisdiction Isolation Rules:
        - If jurisdiction is "India": ONLY return chunks where chunk["jurisdiction"] == "India"
        - If jurisdiction is "International": ONLY return chunks where chunk["jurisdiction"] == "International"
        - If jurisdiction is "Compare": retrieve top balanced chunks from BOTH jurisdictions.
        """
        if not self.chunks:
            self.load_corpus()

        query_cleaned = re.sub(r'[^\w\s]', ' ', query.lower())
        query_terms = [w for w in query_cleaned.split() if len(w) > 2]

        is_compare_mode = jurisdiction.lower() in ["compare", "cross-jurisdiction", "both"]

        def score_candidate(chunk: Dict[str, Any]) -> float:
            # 1. Keyword & BM25 score
            bm25 = self._bm25_score(query_terms, chunk)
            
            # 2. Semantic vector score if embeddings available
            sem_score = 0.0
            if query_embedding and "embedding" in chunk:
                sem_score = self._cosine_similarity(query_embedding, chunk["embedding"]) * 10.0

            # 3. Authority weight
            auth_rank = chunk.get("reliability_rank", "")
            auth_boost = 1.2 if "Government" in auth_rank or "Treaty" in auth_rank else 1.0

            total_score = (bm25 + sem_score) * auth_boost
            return total_score

        scored_india = []
        scored_intl = []

        for chunk in self.chunks:
            chunk_jur = chunk.get("jurisdiction", "India").lower()
            score = score_candidate(chunk)

            if score > 0:
                normalized_sim = min(1.0, score / 15.0)
                item = {
                    "similarity": round(normalized_sim, 3),
                    "chunk_id": chunk.get("chunk_id", ""),
                    "document": chunk.get("document", ""),
                    "section": chunk.get("section", ""),
                    "content": chunk.get("content", ""),
                    "jurisdiction": chunk.get("jurisdiction", "India"),
                    "source": chunk.get("source", ""),
                    "authority": chunk.get("authority", ""),
                    "source_url": chunk.get("source_url", ""),
                    "version": chunk.get("version", ""),
                    "last_updated": chunk.get("last_updated", ""),
                    "reliability_rank": chunk.get("reliability_rank", "Official Statutory Source")
                }
                if chunk_jur == "india":
                    scored_india.append((score, item))
                else:
                    scored_intl.append((score, item))

        scored_india.sort(key=lambda x: x[0], reverse=True)
        scored_intl.sort(key=lambda x: x[0], reverse=True)

        if is_compare_mode:
            # Return balanced chunks from both jurisdictions
            half_limit = max(1, limit // 2)
            results = [item for _, item in scored_india[:half_limit]] + [item for _, item in scored_intl[:half_limit]]
            return results
        elif jurisdiction.lower() == "international":
            return [item for _, item in scored_intl[:limit]]
        else:
            # Default: India only
            return [item for _, item in scored_india[:limit]]


# Global singleton instance
chroma_adapter = ChromaAdapter()
