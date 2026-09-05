import pytest
from backend.adapters.chroma import chroma_adapter
from backend.agents.workflow import run_agent_pipeline

def test_india_jurisdiction_isolation():
    """Verifies that querying India jurisdiction ONLY retrieves Indian statutes."""
    results = chroma_adapter.search("patent traditional knowledge", jurisdiction="India", limit=5)
    assert len(results) > 0
    for r in results:
        assert r["jurisdiction"] == "India", f"Leakage detected: {r['document']} has jurisdiction {r['jurisdiction']}"
        assert any(act in r["document"] for act in ["Patents Act", "Biological Diversity Act", "Drugs and Cosmetics", "FSSAI"])

def test_international_jurisdiction_isolation():
    """Verifies that querying International jurisdiction ONLY retrieves international treaties."""
    results = chroma_adapter.search("patent access benefit sharing traditional knowledge", jurisdiction="International", limit=5)
    assert len(results) > 0
    for r in results:
        assert r["jurisdiction"] == "International", f"Leakage detected: {r['document']} has jurisdiction {r['jurisdiction']}"
        assert any(treaty in r["document"] for treaty in ["TRIPS", "Nagoya", "WIPO", "Patent Cooperation Treaty"])

def test_cross_jurisdiction_comparison_mode():
    """Verifies that Compare mode retrieves balanced chunks from both India and International repositories."""
    results = chroma_adapter.search("biodiversity access and benefit sharing", jurisdiction="Compare", limit=4)
    assert len(results) > 0
    jurs = {r["jurisdiction"] for r in results}
    assert "India" in jurs, "Missing Indian statutory evidence in comparison mode"
    assert "International" in jurs, "Missing International treaty evidence in comparison mode"
