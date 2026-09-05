import pytest
from backend.api.wizards import classify_formulation_wizard, FullFormulationWizardRequest, evaluate_patentability, PatentabilityQueryRequest
from backend.agents.compliance import compliance_agent
from backend.adapters.tkdl import check_tkdl, search_tk_database

def test_formulation_wizard_classical():
    req = FullFormulationWizardRequest(
        product_name="Triphala Churna",
        ingredients="Haritaki, Bibhitaki, Amalaki",
        intended_use="therapeutic",
        is_classical_formulation=True,
        classical_text_source="Charaka Samhita",
        is_proprietary_modification=False
    )
    res = classify_formulation_wizard(req)
    assert "Classical" in res["likely_classification"]
    assert "158-B(1)" in res["statutory_rule"]
    assert len(res["required_dossier_and_verifications"]) > 0

def test_formulation_wizard_ayurveda_aahar():
    req = FullFormulationWizardRequest(
        product_name="Herbal Digestive Powder",
        ingredients="Jeeraka, Shunthi, Maricha",
        intended_use="food",
        is_classical_formulation=False
    )
    res = classify_formulation_wizard(req)
    assert "Ayurveda-Aahar" in res["likely_classification"]
    assert "FSSAI" in res["licensing_authority"]

def test_abs_compliance_foreign_entity():
    res = compliance_agent.check_rules(
        plant_name="Sarpagandha",
        state_name="Kerala",
        entity_type="Foreign",
        usage="Commercial"
    )
    assert "YES" in res["nba_required"]
    assert "Section 3" in res["applicable_section"]
    assert res["status_color"] == "red"

def test_abs_compliance_domestic_commercial():
    res = compliance_agent.check_rules(
        plant_name="Ashwagandha",
        state_name="Madhya Pradesh",
        entity_type="Indian",
        usage="Commercial"
    )
    assert "YES" in res["sbb_required"]
    assert "Madhya Pradesh" in res["sbb_required"]
    assert len(res["documentation_checklist"]) > 0

def test_tk_prior_art_discovery():
    matches = check_tkdl("Can I patent an extract of Ashwagandha?")
    assert len(matches) > 0
    assert matches[0]["herb"] == "Ashwagandha"
    assert "Withania somnifera" in matches[0]["botanical_name"]
    assert "Section 3(p)" in matches[0]["patentability_notes"]

def test_patentability_evaluator():
    req = PatentabilityQueryRequest(
        invention_title="Triphala Digestive Blend",
        plant_or_herb_names="Terminalia chebula, Emblica officinalis",
        formulation_details="Traditional combination of three fruits"
    )
    res = evaluate_patentability(req)
    assert res["potential_tk_overlap"] is True
    assert any("Section 3(p)" in s for s in res["statutory_sections_triggered"])
