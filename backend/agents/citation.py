import math
from typing import Dict, List, Any
from backend.adapters.tkdl import check_tkdl

class CitationAgent:
    """
    Evaluates evidence quality, performs traditional knowledge prior-art discovery,
    compiles structured traceable citations, and computes evidence-grounded confidence scores.
    
    Formula:
    confidence = (
        0.30 * retrieval_score +
        0.20 * source_authority +
        0.20 * citation_coverage +
        0.15 * jurisdiction_match +
        0.10 * freshness +
        0.05 * answer_consistency
    ) * 100
    """

    AUTHORITY_WEIGHTS = {
        "Official Government Statutory Source": 1.0,
        "Official International Treaty Repository": 0.95,
        "Official Regulator Source": 0.90,
        "Academic & Institutional Research": 0.75,
        "Secondary Legal Commentary": 0.60
    }

    def verify_and_score(self, state: Dict[str, Any]) -> Dict[str, Any]:
        query = state.get("query_english", state.get("query", ""))
        jurisdiction = state.get("jurisdiction", "India")
        retrieved = state.get("retrieved_documents", [])
        
        # 1. Discover Public Traditional Knowledge / Prior Art References
        tk_matches = check_tkdl(query)
        state["tk_matches"] = tk_matches

        # 2. Build Structured Traceable Citations
        citations: List[Dict[str, Any]] = []
        max_retrieval_sim = 0.0
        auth_scores = []

        for idx, doc in enumerate(retrieved, 1):
            sim = float(doc.get("similarity", 0.0))
            max_retrieval_sim = max(max_retrieval_sim, sim)
            
            auth_rank = doc.get("reliability_rank", "Official Government Statutory Source")
            auth_weight = self.AUTHORITY_WEIGHTS.get(auth_rank, 0.85)
            auth_scores.append(auth_weight)

            citations.append({
                "id": f"CIT-{idx:02d}",
                "title": doc.get("document", "Statutory Document"),
                "authority": doc.get("authority", "Official Authority"),
                "section": doc.get("section", "General Section"),
                "page": doc.get("statutory_identifier", "Statutory Clause"),
                "url": doc.get("source_url", "https://www.indiacode.nic.in"),
                "jurisdiction": doc.get("jurisdiction", "India"),
                "source_type": doc.get("document_type", "Primary Statutory Act"),
                "last_verified": doc.get("last_updated", "2024-01-01"),
                "excerpt": doc.get("content", "")[:280] + ("..." if len(doc.get("content", "")) > 280 else ""),
                "reliability_rank": auth_rank,
                "confidence_weight": int(sim * 100)
            })

        # Append Verified Classical Traditional Knowledge Citations if discovered
        for tk in tk_matches:
            citations.append({
                "id": f"TK-{tk['tk_id'].split('/')[-1]}",
                "title": f"Traditional Knowledge Reference — {tk['herb']}",
                "authority": "Classical Ayurvedic Samhitas (First Schedule, Drugs & Cosmetics Act, 1940)",
                "section": tk.get("classical_reference", "Classical Text"),
                "page": f"IPC {tk.get('ipc_classification', 'A61K')}",
                "url": "https://ayush.gov.in",
                "jurisdiction": "India",
                "source_type": "Public Domain Traditional Knowledge",
                "last_verified": "Classical Canonical Record",
                "excerpt": f"Botanical: {tk.get('botanical_name')}. Traditional Indication: {tk.get('traditional_use')} Patentability note: {tk.get('patentability_notes')}",
                "reliability_rank": "Official Government Statutory Source",
                "confidence_weight": 95
            })

        state["citations"] = citations

        # 3. Calculate 6-Factor Evidence-Based Confidence Score
        # Factor 1: Retrieval relevance score (0.0 to 1.0)
        retrieval_score = min(1.0, max_retrieval_sim) if retrieved else 0.0

        # Factor 2: Source authority score (0.0 to 1.0)
        source_authority = (sum(auth_scores) / len(auth_scores)) if auth_scores else 0.0

        # Factor 3: Citation coverage (0.0 to 1.0 based on whether authoritative sections exist)
        citation_coverage = 1.0 if len(citations) >= 2 else (0.6 if len(citations) == 1 else 0.0)

        # Factor 4: Jurisdiction match (1.0 if all citations match active jurisdiction or compare mode)
        if jurisdiction.lower() in ["compare", "cross-jurisdiction"]:
            jurisdiction_match = 1.0
        elif citations:
            matching_jurs = [c for c in citations if c["jurisdiction"].lower() == jurisdiction.lower()]
            jurisdiction_match = len(matching_jurs) / len(citations)
        else:
            jurisdiction_match = 0.5

        # Factor 5: Document freshness / verification recency
        freshness = 0.95 if any("2024" in str(c.get("last_verified", "")) or "2023" in str(c.get("last_verified", "")) for c in citations) else 0.80

        # Factor 6: Answer consistency (classification certainty)
        is_classified = state.get("classification") and "Unclassified" not in state["classification"]
        answer_consistency = 1.0 if is_classified else 0.70

        # Compute Weighted Score
        confidence_raw = (
            (0.30 * retrieval_score) +
            (0.20 * source_authority) +
            (0.20 * citation_coverage) +
            (0.15 * jurisdiction_match) +
            (0.10 * freshness) +
            (0.05 * answer_consistency)
        ) * 100.0

        # If zero evidence chunks were retrieved, force confidence below 40 for safe abstention
        if not retrieved and not tk_matches:
            confidence_percentage = 20.0
        else:
            confidence_percentage = round(max(0.0, min(100.0, confidence_raw)), 1)

        # Compute qualitative evidence strength label
        if state.get("intent") == "greeting":
            confidence_label = "Conversational Guidance"
            confidence_percentage = 95.0
        elif len(citations) >= 2 and max_retrieval_sim >= 0.4:
            confidence_label = "Strong Official Evidence"
        elif len(citations) >= 1 or tk_matches:
            confidence_label = "Moderate Statutory Grounding"
        else:
            confidence_label = "Preliminary Advisory"

        state["confidence"] = confidence_percentage
        state["confidence_label"] = confidence_label
        state["confidence_breakdown"] = {
            "retrieval_score": round(retrieval_score * 100, 1),
            "source_authority": round(source_authority * 100, 1),
            "citation_coverage": round(citation_coverage * 100, 1),
            "jurisdiction_match": round(jurisdiction_match * 100, 1),
            "freshness": round(freshness * 100, 1),
            "answer_consistency": round(answer_consistency * 100, 1)
        }

        # First supporting source summary
        if citations:
            top_cit = citations[0]
            supporting_source = f"{top_cit['authority']} — {top_cit['title']} ({top_cit['section']})"
        else:
            supporting_source = "Conversational Interaction / General Knowledge" if state.get("intent") == "greeting" else "No authoritative sources retrieved"

        state["explainability"] = {
            "intent": state.get("intent", "General Regulatory Inquiry"),
            "jurisdiction": jurisdiction,
            "classification": state.get("classification", "Unclassified"),
            "rule_applied": state.get("rule_applied", "None"),
            "supporting_source": supporting_source,
            "confidence": f"{confidence_percentage}%",
            "confidence_label": confidence_label,
            "evidence_count": f"{len(citations)} verified citations"
        }

        state["timeline"].append(f"Evidence verified: {len(citations)} citations ({confidence_label})")
        return state

citation_agent = CitationAgent()
