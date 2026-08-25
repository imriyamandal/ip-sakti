from backend.adapters.tkdl import check_tkdl

class CitationAgent:
    def __init__(self):
        pass

    def verify_and_score(self, state: dict) -> dict:
        """
        Validates citations, performs TKDL prior art checks, and calculates confidence.
        Confidence formula: 0.4R + 0.3C + 0.2A + 0.1F
        """
        query = state.get("query", "")
        retrieved = state.get("retrieved_documents", [])
        
        # 1. Run TKDL check
        tkdl_matches = check_tkdl(query)
        state["tkdl_matches"] = tkdl_matches
        
        # 2. Build Citations List
        citations = []
        max_similarity = 0.0
        
        for doc in retrieved:
            max_similarity = max(max_similarity, doc["similarity"])
            citations.append({
                "act_name": doc["document"],
                "section": doc["section"],
                "badge": "India Code" if doc["jurisdiction"] == "India" else "WIPO Badge",
                "link": "https://www.indiacode.nic.in" if doc["jurisdiction"] == "India" else "https://www.wipo.int",
                "confidence": int(doc["similarity"] * 100),
                "detail": doc["content"][:200] + "..."
            })
            
        # Append TKDL citation if matched
        for match in tkdl_matches:
            citations.append({
                "act_name": "Traditional Knowledge Digital Library (TKDL)",
                "section": match["tkdl_id"],
                "badge": "TKDL Registry",
                "link": "https://www.tkdl.res.in",
                "confidence": 95,
                "detail": f"{match['herb']} reference in {match['book_reference']}. Status: {match['status']}."
            })
            
        state["citations"] = citations
        
        # 3. Calculate Confidence Score (0.4R + 0.3C + 0.2A + 0.1F)
        # R: Similarity from vector retriever (0.0 to 1.0)
        r_val = max_similarity
        
        # C: Citation quality/completeness (1.0 if citations exist, else 0)
        c_val = 1.0 if len(citations) > 0 else 0.0
        
        # A: Source agreement (1.0 if multiple acts or TKDL matches, else 0.5)
        unique_docs = len(set(c["act_name"] for c in citations))
        a_val = 1.0 if unique_docs > 1 else 0.5
        
        # F: Classification certainty (1.0 if classified as known category, else 0.5)
        f_val = 1.0 if state.get("classification") and "Unclassified" not in state["classification"] else 0.5
        
        score_fraction = (0.4 * r_val) + (0.3 * c_val) + (0.2 * a_val) + (0.1 * f_val)
        confidence_percentage = int(score_fraction * 100)
        
        # Clip between 0 and 100
        confidence_percentage = max(0, min(100, confidence_percentage))
        
        # Determine professional supporting source
        if retrieved:
            first_doc = retrieved[0]
            source_authority = first_doc.get("source", "Local Demo Corpus")
            doc_name = first_doc.get("document", "Legal Document")
            sec_name = first_doc.get("section", "General Section")
            supporting_source = f"{source_authority} — {doc_name} ({sec_name})"
        else:
            supporting_source = "Local Demo Corpus (Demo Data — Verify Against Official Source)"

        # Build explainability details
        state["confidence"] = confidence_percentage
        state["explainability"] = {
            "intent": state.get("intent", "Unknown"),
            "classification": state.get("classification", "Unclassified"),
            "rule_applied": state.get("rule_applied", "None"),
            "supporting_source": supporting_source,
            "confidence": f"{confidence_percentage}%"
        }
        
        state["timeline"].append(f"Citations verified, Confidence: {confidence_percentage}%")
        return state

citation_agent = CitationAgent()
