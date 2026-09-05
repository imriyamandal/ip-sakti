from typing import Dict, Any

class FormulationAgent:
    """
    Evaluates Ayurvedic product characteristics to map statutory licensing categories:
    1. Classical Ayurvedic Medicine (Shastriya) — Drugs & Cosmetics Act Rule 158-B(1)
    2. Patent or Proprietary Medicine (Anubhavasiddha) — Drugs & Cosmetics Act Rule 158-B(2)
    3. Ayurvedic Cosmetic Formulation — Drugs & Cosmetics Act Rule 158-B(3)
    4. Ayurveda-Aahar (Nutraceutical/Food) — FSSAI Regulations, 2022
    5. Phytopharmaceutical Drug — CDSCO New Drugs Rules
    """

    def classify(self, state: Dict[str, Any]) -> Dict[str, Any]:
        query = state.get("query_english", state.get("query", "")).lower()
        
        classification = "Ayurvedic Formulation (Under Evaluation)"
        rule_applied = "Drugs & Cosmetics Act, 1940 (AYUSH Schedule I)"
        
        if "triphala" in query or "classical" in query or "samhita" in query or "shastriya" in query:
            classification = "Classical Ayurvedic Medicine (Shastriya)"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(1) (First Schedule Samhita Reference)"
        elif "cream" in query or "cosmetic" in query or "ointment" in query or "lotion" in query or "soap" in query:
            classification = "Ayurvedic Cosmetic Formulation"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(3) (Cosmetics Standards)"
        elif "aahar" in query or "food" in query or "supplement" in query or "dietary" in query:
            classification = "Ayurveda-Aahar (Food Supplement)"
            rule_applied = "FSSAI (Ayurveda Aahar) Regulations, 2022 (Regulation 3)"
        elif "extract" in query and "purified" in query:
            classification = "Phytopharmaceutical Drug (Purified Fraction)"
            rule_applied = "CDSCO Drugs & Cosmetics (Phytopharmaceutical) Amendment Rules"
        elif "patent" in query or "proprietary" in query or "new combination" in query or "herbal" in query:
            classification = "Patent or Proprietary Medicine (P&P / Anubhavasiddha)"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(2) (Efficacy & Safety Dossier Required)"

        state["classification"] = classification
        state["rule_applied"] = rule_applied
        state["timeline"].append(f"Formulation Classifier: {classification} ({rule_applied})")
        return state

formulation_agent = FormulationAgent()
