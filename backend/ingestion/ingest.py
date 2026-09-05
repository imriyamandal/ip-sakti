import sys
import time
from pathlib import Path

from backend.ingestion.document_loader import DocumentLoader
from backend.ingestion.document_parser import DocumentParser
from backend.ingestion.chunker import LegalChunker
from backend.ingestion.metadata_extractor import MetadataExtractor
from backend.ingestion.embedder import LegalEmbedder
from backend.ingestion.indexer import LegalIndexer
from backend.ingestion.validator import IngestionValidator

def run_ingestion_pipeline() -> dict:
    """Executes the full statutory ingestion and indexing pipeline."""
    start_time = time.time()
    print("=" * 60)
    print("IP-SAKTI SAHAYAK — Statutory Ingestion Pipeline")
    print("=" * 60)

    # 1. Load documents
    print("[1/6] Loading statutory documents from manifest...")
    loader = DocumentLoader()
    raw_docs = loader.load_all_documents()
    print(f"      Loaded {len(raw_docs)} statutory documents.")

    # 2. Parse sections
    print("[2/6] Parsing document sections and headers...")
    parser = DocumentParser()
    all_sections = []
    for doc in raw_docs:
        sections = parser.parse_sections(doc)
        all_sections.extend(sections)
    print(f"      Parsed {len(all_sections)} distinct statutory sections.")

    # 3. Chunk sections
    print("[3/6] Chunking legal provisions with boundary awareness...")
    chunker = LegalChunker(max_chunk_chars=1200, overlap_chars=150)
    chunks = chunker.chunk_sections(all_sections)
    print(f"      Created {len(chunks)} legal chunks.")

    # 4. Enrich metadata
    print("[4/6] Extracting statutory identifiers and reliability metadata...")
    extractor = MetadataExtractor()
    enriched_chunks = [extractor.enrich_chunk(c) for c in chunks]

    # 5. Embed chunks
    print("[5/6] Generating vector embeddings...")
    embedder = LegalEmbedder()
    embedded_chunks = embedder.embed_chunks(enriched_chunks)

    # 6. Validate integrity
    print("[6/6] Validating statutory integrity...")
    validator = IngestionValidator()
    validation_report = validator.validate_chunks(embedded_chunks)

    if not validation_report["valid"]:
        print(f"Validation FAILED with {len(validation_report['errors'])} errors:")
        for err in validation_report["errors"][:5]:
            print(f"  - {err}")
        raise ValueError("Corpus validation failed!")

    # 7. Save index
    indexer = LegalIndexer()
    saved_path = indexer.save_index(embedded_chunks)
    elapsed = time.time() - start_time

    print(f"Ingestion Successful! Indexed {len(embedded_chunks)} chunks from {validation_report['total_documents']} documents.")
    print(f"Index persisted to: {saved_path}")
    print(f"Time taken: {elapsed:.2f} seconds")
    print("=" * 60)

    return {
        "status": "success",
        "chunks_indexed": len(embedded_chunks),
        "documents": validation_report["total_documents"],
        "saved_path": saved_path,
        "elapsed_seconds": round(elapsed, 2)
    }

if __name__ == "__main__":
    try:
        run_ingestion_pipeline()
    except Exception as e:
        print(f"Error executing ingestion: {e}", file=sys.stderr)
        sys.exit(1)
