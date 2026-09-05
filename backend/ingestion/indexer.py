import json
from pathlib import Path
from typing import List, Dict, Any, Optional

class LegalIndexer:
    """Builds and manages the searchable index of statutory chunks."""

    def __init__(self, index_file: Optional[Path] = None):
        if index_file is None:
            self.index_file = Path(__file__).resolve().parent.parent / "legal_corpus" / "indexed_corpus.json"
        else:
            self.index_file = Path(index_file)

    def save_index(self, chunks: List[Dict[str, Any]]) -> str:
        """Saves indexed chunks to JSON for persistent fast retrieval."""
        self.index_file.parent.mkdir(parents=True, exist_ok=True)
        with open(self.index_file, "w", encoding="utf-8") as f:
            json.dump(chunks, f, indent=2, ensure_ascii=False)
        return str(self.index_file)

    def load_index(self) -> List[Dict[str, Any]]:
        if not self.index_file.exists():
            return []
        with open(self.index_file, "r", encoding="utf-8") as f:
            return json.load(f)
