from fastapi import APIRouter
import json
from pathlib import Path

router = APIRouter(prefix="/api", tags=["Corpus Versions"])

MANIFEST_PATH = Path(__file__).parent.parent / "legal_corpus" / "corpus_manifest.json"

@router.get("/version")
def get_corpus_versions():
    """
    Returns legal corpus versions from the manifest file.
    """
    if MANIFEST_PATH.exists():
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"error": "Manifest file not found"}
