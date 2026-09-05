import pytest
from backend.agents.citation import citation_agent
from backend.agents.escalation import escalation_agent

def test_evidence_grounded_confidence_calculation():
    state = {
        "query_english": "Can I patent Triphala formulation?",
        "jurisdiction": "India",
        "retrieved_documents": [
            {
                "document": "Patents Act, 1970",
                "section": "Section 3(p)",
                "content": "Inventions which are traditional knowledge are not patentable.",
                "similarity": 0.92,
                "reliability_rank": "Official Government Statutory Source",
                "jurisdiction": "India",
                "authority": "CGPDTM",
                "source_url": "https://www.indiacode.nic.in",
                "document_type": "Primary Statutory Act",
                "last_updated": "2024-03-15"
            }
        ],
        "classification": "Classical Ayurvedic Medicine",
        "timeline": []
    }
    
    out_state = citation_agent.verify_and_score(state)
    assert out_state["confidence"] >= 70.0
    assert len(out_state["citations"]) > 0
    assert "confidence_breakdown" in out_state
    assert out_state["confidence_breakdown"]["retrieval_score"] > 0

def test_safe_abstention_threshold_below_40():
    state = {
        "confidence": 30.0,
        "jurisdiction": "India",
        "query_english": "Unrelated quantum physics query",
        "retrieved_documents": [],
        "citations": [],
        "timeline": []
    }
    
    out_state = escalation_agent.evaluate(state)
    assert out_state["escalation_action"] == "abstain"
    assert "Insufficient verified evidence" in out_state["answer"]
    assert "Suggested Official Sources" in out_state["answer"]
    assert "Recommended Next Action" in out_state["answer"]

def test_caution_threshold_40_to_69():
    state = {
        "confidence": 55.0,
        "jurisdiction": "India",
        "query_english": "Marginal query",
        "timeline": []
    }
    out_state = escalation_agent.evaluate(state)
    assert out_state["escalation_action"] == "caution"
    assert out_state["caution_message"] is not None
