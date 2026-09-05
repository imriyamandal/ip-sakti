import pytest
from backend.agents.router import router_agent
from backend.agents.formulation import formulation_agent
from backend.agents.escalation import escalation_agent
from backend.agents.citation import citation_agent
from backend.adapters.bhashini import translate_text

def test_router_routing():
    # Test patent routing
    state = {"query": "Can I patent Triphala?", "timeline": []}
    out_state = router_agent.route(state)
    assert out_state["intent"] == "patentability"
    assert out_state["jurisdiction"] == "India"

    # Test ABS routing
    state = {"query": "What is the ABS requirements for Ashwagandha?", "timeline": []}
    out_state = router_agent.route(state)
    assert out_state["intent"] == "biodiversity_abs"

    # Test International comparison routing
    state = {"query": "Compare India ABS with Nagoya Protocol", "timeline": []}
    out_state = router_agent.route(state)
    assert out_state["intent"] == "jurisdiction_comparison"
    assert out_state["jurisdiction"] == "Compare"

def test_formulation_classification():
    # Test classical
    state = {"query": "Triphala formulation", "timeline": []}
    out_state = formulation_agent.classify(state)
    assert "Classical" in out_state["classification"]
    assert "158-B(1)" in out_state["rule_applied"]

    # Test cosmetic
    state = {"query": "herbal skin cream", "timeline": []}
    out_state = formulation_agent.classify(state)
    assert "Cosmetic" in out_state["classification"]
    assert "158-B(3)" in out_state["rule_applied"]

def test_escalation_rules():
    # Test high confidence
    state = {"confidence": 95, "timeline": []}
    out_state = escalation_agent.evaluate(state)
    assert out_state["escalation_action"] == "normal"

    # Test low confidence safe abstention
    state = {"confidence": 35, "timeline": []}
    out_state = escalation_agent.evaluate(state)
    assert out_state["escalation_action"] == "abstain"
    assert "Insufficient verified evidence" in out_state["answer"]

def test_bhashini_fallback_translation():
    text = "Can I patent Triphala?"
    translated = translate_text(text, "en", "hi")
    assert "त्रिफला" in translated
