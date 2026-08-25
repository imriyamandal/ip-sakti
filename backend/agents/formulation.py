class FormulationAgent:
    def __init__(self):
        pass

    def classify(self, state: dict) -> dict:
        """
        Classifies the formulation properties to determine licensing categories.
        """
        query = state.get("query", "").lower()
        
        # Default classification
        classification = "Unclassified Formulation"
        rule_applied = "Standard Regulatory Evaluation"
        
        if "triphala" in query or "classical" in query or "samhita" in query:
            classification = "Classical Ayurvedic Medicine (Shastriya)"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(1)"
        elif "cream" in query or "cosmetic" in query or "ointment" in query:
            classification = "Ayurvedic Cosmetic Formulation"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(3)"
        elif "aahar" in query or "food" in query or "supplement" in query:
            classification = "Ayurveda-Aahar"
            rule_applied = "FSSAI Ayurveda Aahar Regulations, 2022"
        elif "patent" in query or "proprietary" in query:
            classification = "Patent or Proprietary Medicine (Anubhavasiddha)"
            rule_applied = "Drugs & Cosmetics Act Rule 158-B(2)"
            
        state["classification"] = classification
        state["rule_applied"] = rule_applied
        state["timeline"].append(f"Classified as: {classification}")
        return state

formulation_agent = FormulationAgent()
