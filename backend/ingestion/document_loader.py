import os
import json
from pathlib import Path
from typing import Dict, List, Any

class DocumentLoader:
    def __init__(self, corpus_dir: Path = None):
        if corpus_dir is None:
            self.corpus_dir = Path(__file__).resolve().parent.parent / "legal_corpus"
        else:
            self.corpus_dir = Path(corpus_dir)
        self.manifest_path = self.corpus_dir / "corpus_manifest.json"

    def load_manifest(self) -> Dict[str, Any]:
        """Loads corpus_manifest.json containing metadata of all indexed documents."""
        if not self.manifest_path.exists():
            raise FileNotFoundError(f"Manifest not found at {self.manifest_path}")
        with open(self.manifest_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def load_all_documents(self) -> List[Dict[str, Any]]:
        """Loads raw contents of all statutory documents registered in the manifest."""
        manifest = self.load_manifest()
        loaded_docs = []

        for doc_key, meta in manifest.items():
            rel_path = meta.get("file_path", "")
            full_path = self.corpus_dir / rel_path
            
            if not full_path.exists():
                print(f"Warning: Document file {full_path} does not exist.")
                continue

            with open(full_path, "r", encoding="utf-8") as f:
                content = f.read()

            loaded_docs.append({
                "doc_key": doc_key,
                "metadata": meta,
                "file_path": str(full_path),
                "raw_text": content
            })

        return loaded_docs
