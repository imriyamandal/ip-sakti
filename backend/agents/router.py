class RouterAgent:
    def __init__(self):
        pass

    def route(self, state: dict) -> dict:
        """
        Analyzes the user query and routes the request.
        Updates state with intent.
        """
        query = state.get("query", "").lower()
        
        # Simple rule-based router matching keywords
        if any(w in query for w in ["patent", "invent", "prior art", "tkdl", "novel"]):
            intent = "patentability"
        elif any(w in query for w in ["abs", "biodiversity", "nba", "sbb", "biological", "access", "benefit"]):
            intent = "biodiversity_abs"
        elif any(w in query for w in ["license", "classify", "formulation", "manufacture", "classical", "recipe"]):
            intent = "formulation_classification"
        elif any(w in query for w in ["trademark", "brand", "logo", "design", "copyright"]):
            intent = "brand_protection"
        else:
            intent = "general_inquiry"
            
        state["intent"] = intent
        state["timeline"].append(f"Intent routed: {intent.upper()}")
        return state

router_agent = RouterAgent()
