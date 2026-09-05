import uuid
from typing import Dict, List, Any

class LegalChunker:
    """Chunks structured legal sections into retrieval-ready passages while preserving legal context."""

    def __init__(self, max_chunk_chars: int = 1200, overlap_chars: int = 150):
        self.max_chunk_chars = max_chunk_chars
        self.overlap_chars = overlap_chars

    def chunk_sections(self, sections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        chunks = []
        for sec in sections:
            content = sec["content"]
            meta = sec["metadata"]
            doc_key = sec["doc_key"]
            section_title = sec["section_title"]

            if len(content) <= self.max_chunk_chars:
                chunk_id = f"{doc_key}_{sec['section_index']}_0"
                chunks.append({
                    "chunk_id": chunk_id,
                    "doc_key": doc_key,
                    "document": meta.get("document", doc_key),
                    "section": section_title,
                    "content": content,
                    "jurisdiction": meta.get("jurisdiction", "India"),
                    "source": meta.get("source", "Official Repository"),
                    "version": meta.get("version", "Current"),
                    "last_updated": meta.get("last_updated", "2024-01-01"),
                    "reliability_rank": meta.get("reliability_rank", "Official Statutory Source"),
                    "source_url": meta.get("source_url", "https://www.indiacode.nic.in" if meta.get("jurisdiction") == "India" else "https://www.wipo.int"),
                    "authority": meta.get("authority", "Government of India" if meta.get("jurisdiction") == "India" else "International Authority")
                })
            else:
                # Split large sections into overlapping chunks
                paragraphs = content.split("\n\n")
                current_chunk = ""
                sub_idx = 0

                for para in paragraphs:
                    if len(current_chunk) + len(para) + 2 <= self.max_chunk_chars:
                        current_chunk += ("\n\n" if current_chunk else "") + para
                    else:
                        if current_chunk:
                            chunk_id = f"{doc_key}_{sec['section_index']}_{sub_idx}"
                            chunks.append({
                                "chunk_id": chunk_id,
                                "doc_key": doc_key,
                                "document": meta.get("document", doc_key),
                                "section": f"{section_title} (Part {sub_idx + 1})",
                                "content": current_chunk.strip(),
                                "jurisdiction": meta.get("jurisdiction", "India"),
                                "source": meta.get("source", "Official Repository"),
                                "version": meta.get("version", "Current"),
                                "last_updated": meta.get("last_updated", "2024-01-01"),
                                "reliability_rank": meta.get("reliability_rank", "Official Statutory Source"),
                                "source_url": meta.get("source_url", "https://www.indiacode.nic.in" if meta.get("jurisdiction") == "India" else "https://www.wipo.int"),
                                "authority": meta.get("authority", "Government of India" if meta.get("jurisdiction") == "India" else "International Authority")
                            })
                            sub_idx += 1
                            current_chunk = para
                        else:
                            # Single paragraph is larger than max_chunk_chars
                            chunk_id = f"{doc_key}_{sec['section_index']}_{sub_idx}"
                            chunks.append({
                                "chunk_id": chunk_id,
                                "doc_key": doc_key,
                                "document": meta.get("document", doc_key),
                                "section": f"{section_title} (Part {sub_idx + 1})",
                                "content": para[:self.max_chunk_chars].strip(),
                                "jurisdiction": meta.get("jurisdiction", "India"),
                                "source": meta.get("source", "Official Repository"),
                                "version": meta.get("version", "Current"),
                                "last_updated": meta.get("last_updated", "2024-01-01"),
                                "reliability_rank": meta.get("reliability_rank", "Official Statutory Source"),
                                "source_url": meta.get("source_url", "https://www.indiacode.nic.in" if meta.get("jurisdiction") == "India" else "https://www.wipo.int"),
                                "authority": meta.get("authority", "Government of India" if meta.get("jurisdiction") == "India" else "International Authority")
                            })
                            sub_idx += 1
                            current_chunk = para[self.max_chunk_chars - self.overlap_chars:]

                if current_chunk.strip():
                    chunk_id = f"{doc_key}_{sec['section_index']}_{sub_idx}"
                    chunks.append({
                        "chunk_id": chunk_id,
                        "doc_key": doc_key,
                        "document": meta.get("document", doc_key),
                        "section": f"{section_title} (Part {sub_idx + 1})" if sub_idx > 0 else section_title,
                        "content": current_chunk.strip(),
                        "jurisdiction": meta.get("jurisdiction", "India"),
                        "source": meta.get("source", "Official Repository"),
                        "version": meta.get("version", "Current"),
                        "last_updated": meta.get("last_updated", "2024-01-01"),
                        "reliability_rank": meta.get("reliability_rank", "Official Statutory Source"),
                        "source_url": meta.get("source_url", "https://www.indiacode.nic.in" if meta.get("jurisdiction") == "India" else "https://www.wipo.int"),
                        "authority": meta.get("authority", "Government of India" if meta.get("jurisdiction") == "India" else "International Authority")
                    })

        return chunks
