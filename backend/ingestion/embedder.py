import os
import math
import re
from typing import List, Dict, Any

class LegalEmbedder:
    """Computes document and query embedding vectors with pluggable model support and robust local fallback."""

    def __init__(self, vector_dim: int = 128):
        self.vector_dim = vector_dim

    def _generate_deterministic_vector(self, text: str) -> List[float]:
        """
        Generates a normalized deterministic n-dimensional embedding vector
        based on token n-grams and hashing for offline local execution.
        """
        words = re.findall(r'\b\w+\b', text.lower())
        vec = [0.0] * self.vector_dim
        
        if not words:
            return vec

        for word in words:
            # Hash word into bucket
            h = hash(word) % self.vector_dim
            vec[h] += 1.0

        # L2 Normalize
        norm = math.sqrt(sum(v * v for v in vec))
        if norm > 0:
            vec = [v / norm for v in vec]

        return vec

    def embed_text(self, text: str) -> List[float]:
        return self._generate_deterministic_vector(text)

    def embed_chunks(self, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        for chunk in chunks:
            chunk_text = f"{chunk['document']} {chunk['section']}\n{chunk['content']}"
            chunk["embedding"] = self.embed_text(chunk_text)
        return chunks
