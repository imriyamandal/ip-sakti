from typing import List, Dict, Any

class IngestionValidator:
    """Validates the completeness and regulatory integrity of processed statutory chunks."""

    REQUIRED_KEYS = [
        "chunk_id", "doc_key", "document", "section", "content",
        "jurisdiction", "source", "version", "last_updated",
        "reliability_rank", "source_url", "authority"
    ]

    def validate_chunks(self, chunks: List[Dict[str, Any]]) -> Dict[str, Any]:
        total_chunks = len(chunks)
        errors = []
        jurisdictions = set()
        documents = set()

        for idx, chunk in enumerate(chunks):
            for key in self.REQUIRED_KEYS:
                if key not in chunk or not str(chunk[key]).strip():
                    errors.append(f"Chunk #{idx} ({chunk.get('chunk_id', 'unknown')}) missing required field '{key}'")
            
            jurisdictions.add(chunk.get("jurisdiction"))
            documents.add(chunk.get("document"))

            # Validate jurisdiction
            if chunk.get("jurisdiction") not in ["India", "International"]:
                errors.append(f"Invalid jurisdiction '{chunk.get('jurisdiction')}' in chunk {chunk.get('chunk_id')}")

            # Validate non-empty content
            if len(chunk.get("content", "").strip()) < 10:
                errors.append(f"Content too short in chunk {chunk.get('chunk_id')}")

        is_valid = len(errors) == 0
        return {
            "valid": is_valid,
            "total_chunks": total_chunks,
            "total_documents": len(documents),
            "documents": list(documents),
            "jurisdictions": list(jurisdictions),
            "errors": errors
        }
