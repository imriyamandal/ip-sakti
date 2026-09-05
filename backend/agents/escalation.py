from typing import Dict, Any

class EscalationAgent:
    """
    Evaluates evidence-based confidence and enforces safe abstention thresholds.
    
    Threshold Rules:
    - 0–39: ABSTAIN (Refuses to hallucinate, provides structured missing-evidence report)
    - 40–69: CAUTION (Provides cautious guidance with prominent expert review warning)
    - 70–100: GROUNDED RESPONSE (High reliability statutory answer)
    """

    def evaluate(self, state: Dict[str, Any]) -> Dict[str, Any]:
        confidence = float(state.get("confidence", 0.0))
        jurisdiction = state.get("jurisdiction", "India")
        query = state.get("query_english", state.get("query", ""))
        retrieved = state.get("retrieved_documents", [])
        citations = state.get("citations", [])

        if confidence < 40.0:
            escalation_action = "abstain"
            caution_message = "ABSTENTION NOTICE: Insufficient verified statutory evidence was retrieved to substantiate a definitive legal or regulatory position."
            
            # Structured Safe Abstention Response
            abstain_answer = (
                "### Insufficient Verified Evidence\n\n"
                "**Insufficient verified evidence was found to provide a reliable answer for this specific inquiry.**\n\n"
                "To maintain regulatory compliance and prevent legal misinformation, IP-SAKTI Sahayak has abstained from generating an ungrounded conclusion.\n\n"
                "#### 1. What Information Was Found:\n"
                f"- Query analyzed under jurisdiction: **{jurisdiction}**\n"
                f"- Relevant statutory provisions located: **{len(retrieved)} chunk(s)**\n\n"
                "#### 2. What Is Missing:\n"
                "- Authoritative gazette notification, specific statutory clause, or explicit regulatory precedent directly resolving the combination of terms in the query.\n\n"
                "#### 3. Suggested Official Sources:\n"
                "- [India Code Legislative Archive](https://www.indiacode.nic.in)\n"
                "- [National Biodiversity Authority of India](https://nbaindia.org)\n"
                "- [Office of Controller General of Patents, Designs and Trade Marks (CGPDTM)](https://ipindia.gov.in)\n"
                "- [Ministry of AYUSH Regulatory Portal](https://ayush.gov.in)\n\n"
                "#### 4. Suggested Regulatory Authorities:\n"
                "- AYUSH Intellectual Property Facilitation Cell (IPFC)\n"
                "- State Biodiversity Board (SBB) of the relevant harvesting state\n\n"
                "#### 5. Recommended Next Action:\n"
                "- Formulate a refined query specifying the exact botanical name (e.g., *Withania somnifera*), specific section (e.g., Section 3(p)), or application intent.\n"
                "- Consult a registered Patent Attorney or AYUSH Regulatory Facilitator before commercial filing."
            )
            state["answer"] = abstain_answer

        elif confidence < 70.0:
            escalation_action = "caution"
            caution_message = (
                "CAUTION / HUMAN VERIFICATION REQUIRED: This guidance is based on preliminary statutory matching. "
                "Because your query touches overlapping regulatory regimes, please verify with an AYUSH legal facilitator or relevant authority."
            )
        else:
            escalation_action = "normal"
            caution_message = None

        state["escalation_action"] = escalation_action
        state["caution_message"] = caution_message
        state["timeline"].append(f"Safety Gate: Escalation status set to '{escalation_action.upper()}' (Confidence: {confidence}%)")
        return state

escalation_agent = EscalationAgent()
