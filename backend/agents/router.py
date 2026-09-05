import re
from typing import Dict, Any

class RouterAgent:
    """
    Analyzes query intent, recognizes conversational greetings & follow-ups,
    and selectively routes execution to appropriate specialized regulatory pipelines.
    """

    GREETING_PATTERNS = [
        r"^(?:hi|hello|hey|greetings|namaste|namaskar|pranam|good\s+(?:morning|afternoon|evening|day))[\s!.,?]*$",
        r"^(?:thank\s+you|thanks|dhanyawad|shukriya|much\s+appreciated)[\s!.,?]*$",
        r"^(?:okay|ok|alright|got\s+it|understood|cool|sure)[\s!.,?]*$",
        r"^(?:who\s+are\s+you|what\s+can\s+you\s+do|how\s+can\s+you\s+help|what\s+is\s+ip-sakti|introduce\s+yourself)[\s!.,?]*$"
    ]

    FOLLOW_UP_INDICATORS = [
        "what if", "how about", "and if", "what about", "modify the formulation", "change the recipe",
        "in simple words", "in one line", "give examples", "tell me more", "explain further", "next step",
        "is there any exception", "what does this mean", "what about export"
    ]

    def is_greeting_or_casual(self, text: str) -> bool:
        clean = text.strip().lower()
        for pat in self.GREETING_PATTERNS:
            if re.match(pat, clean):
                return True
        return False

    def route(self, state: Dict[str, Any]) -> Dict[str, Any]:
        query = state.get("query_english", state.get("query", "")).lower().strip()
        current_jur = state.get("jurisdiction", "India")
        user_role = state.get("user_role", "Startup Founder")
        permitted_jurs = state.get("permitted_jurisdictions", ["India", "International"])

        # 1. Detect pure greetings & pleasantries (Zero-Retrieval conversational fast path)
        if self.is_greeting_or_casual(query):
            state["intent"] = "greeting"
            state["skip_retrieval"] = True
            state["timeline"].append("Router: Conversational greeting identified (Fast-Path Activated)")
            return state

        # 2. Detect follow-ups
        is_follow_up = any(ind in query for ind in self.FOLLOW_UP_INDICATORS)

        # 3. Detect intent classification
        if any(w in query for w in ["compare", "comparison", "difference between india and", "nagoya and india", "vs nagoya", "cross-jurisdiction"]):
            current_jur = "Compare"
            intent = "jurisdiction_comparison"
        elif any(w in query for w in ["patent", "invent", "prior art", "tkdl", "novel", "section 3(p)", "section 3(j)", "section 3(e)", "synergism", "ayush patent"]):
            intent = "patentability"
        elif any(w in query for w in ["abs", "biodiversity", "nba", "sbb", "biological", "access", "benefit sharing", "nagoya", "form i", "commercial utilization"]):
            intent = "biodiversity_abs"
        elif any(w in query for w in ["license", "classify", "formulation", "manufacture", "classical", "shastriya", "rule 158-b", "p&p", "cosmetic", "aahar", "fssai"]):
            intent = "formulation_classification"
        elif any(w in query for w in ["trademark", "brand", "logo", "geographical indication", "gi tag", "copyright"]):
            intent = "brand_protection"
        elif any(w in query for w in ["treaty", "wipo", "trips", "pct", "gratk", "international"]):
            intent = "international_treaty"
        elif any(w in query for w in ["dosage", "dose", "how much", "should i take", "take daily", "cure", "prescribe", "prescription", "treatment", "daily intake", "side effects", "cure diabetes"]):
            intent = "medical_safety_disclaimer"
        elif is_follow_up:
            intent = "follow_up"
        else:
            intent = "general_inquiry"

        # Check if user explicitly asked for international treaty query
        if any(w in query for w in ["nagoya", "trips", "wipo", "pct", "international law"]) and current_jur != "Compare":
            current_jur = "International"

        # Enforce jurisdiction permission
        if current_jur == "International" and "International" not in permitted_jurs:
            current_jur = "India"
            state["timeline"].append("Router: Restricted to India by user permissions")
        elif current_jur == "Compare" and "International" not in permitted_jurs:
            current_jur = "India"

        state["jurisdiction"] = current_jur
        state["intent"] = intent
        state["skip_retrieval"] = False
        state["timeline"].append(f"Router: Intent identified as '{intent.upper()}' (Jurisdiction: {state['jurisdiction']})")
        return state

router_agent = RouterAgent()
