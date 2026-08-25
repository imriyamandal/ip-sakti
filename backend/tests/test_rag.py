import pytest
from backend.adapters.chroma import chroma_adapter

def test_rag_retrieval_patents():
    # Query Patents Act keywords
    results = chroma_adapter.search("traditional knowledge patentability", jurisdiction="India", limit=2)
    assert len(results) > 0
    assert any("Patents Act" in r["document"] for r in results)
    assert any("Section 3(p)" in r["section"] for r in results)

def test_rag_retrieval_biodiversity():
    # Query Biological Diversity keywords
    results = chroma_adapter.search("nba approval state biodiversity", jurisdiction="India", limit=2)
    assert len(results) > 0
    assert any("Biological Diversity Act" in r["document"] for r in results)

def test_rag_jurisdiction_isolation():
    # Ensure India search does not leakage international treaties
    results_india = chroma_adapter.search("patent", jurisdiction="India", limit=5)
    for r in results_india:
        assert r["jurisdiction"] == "India"
        
    results_intl = chroma_adapter.search("patent", jurisdiction="International", limit=5)
    for r in results_intl:
        assert r["jurisdiction"] == "International"
