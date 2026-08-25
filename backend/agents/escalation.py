class EscalationAgent:
    def __init__(self):
        pass

    def evaluate(self, state: dict) -> dict:
        """
        Determines the escalation action based on confidence score threshold.
        """
        confidence = state.get("confidence", 100)
        
        # Apply Escalation Matrix
        if confidence >= 90:
            escalation_action = "normal"
            caution_message = None
        elif confidence >= 70:
            escalation_action = "caution"
            caution_message = "This guidance is grounded in our legal index but may contain minor jurisdictional ambiguities. We recommend cross-referencing with official gazettes."
        elif confidence >= 40:
            escalation_action = "recommend_expert"
            caution_message = "This query touches overlapping legal regimes. We strongly advise submitting a query to the official AYUSH IP Cell facilitator."
        else:
            escalation_action = "abstain"
            caution_message = "We cannot provide verified citations for this query. The platform has abstained to prevent misinformation. Please consult a registered patent attorney or the National Biodiversity Authority."
            # Clear answer to prevent hallucination exposure
            state["answer"] = "Access Denied / Insufficient Data: The system cannot verify this claim with the current versioned legal corpus. For safety and compliance, we have abstained from generating a detailed answer."

        state["escalation_action"] = escalation_action
        state["caution_message"] = caution_message
        state["timeline"].append(f"Escalation status set to: {escalation_action.upper()}")
        return state

escalation_agent = EscalationAgent()
