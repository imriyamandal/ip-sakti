class ComplianceAgent:
    def __init__(self):
        pass

    def evaluate_abs(self, state: dict) -> dict:
        """
        Evaluates the ABS (Access and Benefit Sharing) compliance metrics for biological materials.
        """
        query = state.get("query", "").lower()
        
        # Check if query touches biological material access
        if "sarpagandha" in query or "ashwagandha" in query or "plant" in query or "abs" in query or "biodiversity" in query:
            state["abs_required"] = True
            state["timeline"].append("ABS Evaluation triggered")
        else:
            state["abs_required"] = False
            
        return state

    def check_rules(self, plant_name: str, state_name: str, entity_type: str, usage: str) -> dict:
        """
        Calculates ABS checklist for wizard.
        - entity_type: 'Indian' or 'Foreign'
        - usage: 'Commercial' or 'Research'
        """
        plant_clean = plant_name.strip().capitalize()
        state_clean = state_name.strip().capitalize()
        
        nba_required = "NO"
        sbb_required = "NO"
        abs_rate = "0.0%"
        status_color = "green"
        warnings = []
        next_steps = []
        
        if entity_type.lower() == "foreign":
            nba_required = "YES (Section 3)"
            status_color = "amber"
            warnings.append("Foreign entities or Indian companies with foreign shareholding MUST get prior NBA clearance.")
            next_steps.append("Submit Form I to the National Biodiversity Authority (Chennai).")
        else:
            if usage.lower() == "commercial":
                sbb_required = f"YES (Section 7 to {state_clean} Biodiversity Board)"
                status_color = "amber"
                warnings.append(f"Indian citizens utilizing resources commercially must notify the {state_clean} Biodiversity Board.")
                next_steps.append(f"Submit Form I (prior intimation) to the {state_clean} State Biodiversity Board.")
            else:
                warnings.append("Indian entities accessing resources for purely academic research do not require prior SBB intimation.")
                next_steps.append("File research project overview with your institution's internal review board.")
                
        if usage.lower() == "commercial":
            abs_rate = "0.1% to 0.5% of ex-factory sales"
            next_steps.append("Establish Mutually Agreed Terms (MAT) for Benefit Sharing.")
            
        return {
            "plant": plant_clean,
            "state": state_clean,
            "nba_required": nba_required,
            "sbb_required": sbb_required,
            "abs_rate": abs_rate,
            "status_color": status_color,
            "warnings": warnings,
            "next_steps": next_steps
        }

compliance_agent = ComplianceAgent()
