import os
import json
from pathlib import Path

DEMO_DIR = Path(__file__).parent.resolve()

def is_demo_active() -> bool:
    # If GEMINI_API_KEY is not defined or is empty, force Demo Mode
    api_key = os.getenv("GEMINI_API_KEY", "")
    return len(api_key.strip()) == 0 or os.getenv("FORCE_DEMO_MODE", "false").lower() == "true"

def get_demo_queries():
    path = DEMO_DIR / "sample_queries.json"
    if path.exists():
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return []

def get_demo_graph():
    path = DEMO_DIR / "sample_graph.json"
    if path.exists():
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"nodes": [], "links": []}

def get_demo_response(query: str, lang: str = "en"):
    queries = get_demo_queries()
    query_lower = query.lower().strip()

    # Simple keyword mapping for demo flows
    if "triphala" in query_lower or "त्रिफला" in query_lower:
        # Check language
        if "त्रिफला" in query_lower or lang.lower() in ["hi", "hindi"]:
            # return Hindi version
            hi_q = next((q for q in queries if q["id"] == "demo_3"), None)
            if hi_q:
                return hi_q
        
        eng_q = next((q for q in queries if q["id"] == "demo_1"), None)
        if eng_q:
            return eng_q
            
    if "cream" in query_lower or "herbal" in query_lower or "cosmetic" in query_lower:
        q_item = next((q for q in queries if q["id"] == "demo_2"), None)
        if q_item:
            return q_item

    if "sarpagandha" in query_lower or "abs" in query_lower or "biodiversity" in query_lower or "kerala" in query_lower:
        q_item = next((q for q in queries if q["id"] == "demo_4"), None)
        if q_item:
            return q_item

    # Fallback response mimicking the agent pipeline
    return {
        "id": "generic_fallback",
        "query": query,
        "jurisdiction": "India",
        "intent": "general_inquiry",
        "classification": "Ayurvedic Contextual Inquiry",
        "answer": f"You asked: '{query}'. In Demo Mode, you can try specific demo scenario keywords:\n- 'Can I patent Triphala?' (Traditional Knowledge patentability, Section 3(p))\n- 'I made a new herbal cream' (Drugs & Cosmetics Act licensing, Trademark potential)\n- 'Is Sarpagandha from Kerala subject to ABS?' (National Biodiversity Authority & State Biodiversity Board requirements)\n- Toggle the language picker or use Hindi queries like 'क्या मैं त्रिफला का पेटेंट करा सकता हूँ?'",
        "citations": [
          {
            "act_name": "Patents Act, 1970",
            "section": "General Advisory",
            "badge": "Ayush Info",
            "link": "https://ayush.gov.in",
            "confidence": 85,
            "detail": "General compliance guidance for AYUSH systems of medicine."
          }
        ],
        "explainability": {
          "intent": "Contextual help query",
          "classification": "Ayurvedic Query Router",
          "rule_applied": "Demo Mode Routing",
          "supporting_source": "Local System Rules",
          "confidence": "100%"
        },
        "confidence": 85,
        "escalation": "Show answer normally with standard advisory warnings.",
        "timeline": ["Query Parsed", "Keyword Search", "Demo Fallback Triggered"]
    }
