import re
from typing import Dict, Any

class MetadataExtractor:
    """Enriches chunk metadata with statutory hierarchy rankings, subject classification, and legal tags."""

    RELIABILITY_HIERARCHY = {
        "Official Government Statutory Source": 1.0,
        "Official Regulator Source": 0.95,
        "Official International Treaty Repository": 0.95,
        "Official Statutory Authority": 0.90,
        "Academic & Institutional Research": 0.75,
        "Secondary Legal Commentary": 0.60
    }

    SUBJECT_KEYWORDS = {
        "patentability": ["patent", "section 3", "prior art", "tkdl", "novelty", "inventive", "synergism", "gratk"],
        "biodiversity_abs": ["biodiversity", "nba", "sbb", "access", "benefit sharing", "nagoya", "form i", "commercial utilization"],
        "ayush_licensing": ["drugs and cosmetics", "rule 158-b", "classical", "shastriya", "patent and proprietary", "first schedule"],
        "food_supplements": ["ayurveda aahar", "fssai", "dietary", "nutraceutical", "food business"],
        "international_treaty": ["wipo", "trips", "cbd", "treaty", "pct", "madrid", "international application"]
    }

    def enrich_chunk(self, chunk: Dict[str, Any]) -> Dict[str, Any]:
        text_lower = (chunk["section"] + " " + chunk["content"]).lower()
        tags = []

        for category, keywords in self.SUBJECT_KEYWORDS.items():
            if any(k in text_lower for k in keywords):
                tags.append(category)

        chunk["subject_tags"] = tags if tags else ["general_regulatory"]
        
        # Reliability weight
        rel_rank = chunk.get("reliability_rank", "Official Government Statutory Source")
        chunk["authority_weight"] = self.RELIABILITY_HIERARCHY.get(rel_rank, 0.85)

        # Statutory section identifier regex if present
        sec_match = re.search(r'(?:Section|Rule|Article)\s+([0-9]+[A-Za-z\(\)]*)', chunk["section"], re.IGNORECASE)
        chunk["statutory_identifier"] = sec_match.group(0) if sec_match else None

        return chunk
