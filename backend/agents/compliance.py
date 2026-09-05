from typing import Dict, Any, List

class ComplianceAgent:
    """
    Evaluates Access and Benefit Sharing (ABS) compliance under:
    - Biological Diversity Act, 2002 & Biological Diversity (Amendment) Act, 2023
    - National Biodiversity Authority (NBA) Regulations
    - State Biodiversity Board (SBB) Guidelines
    - Nagoya Protocol on Access and Benefit-Sharing
    """

    def evaluate_abs(self, state: Dict[str, Any]) -> Dict[str, Any]:
        query = state.get("query_english", state.get("query", "")).lower()
        
        # Check if query touches biological material access or ABS compliance
        abs_triggers = ["sarpagandha", "ashwagandha", "plant", "herb", "biological", "abs", "biodiversity", "nba", "sbb", "access", "benefit sharing", "nagoya"]
        if any(w in query for w in abs_triggers):
            state["abs_required"] = True
            state["timeline"].append("Compliance Agent: Biological material access detected — ABS checklist triggered")
        else:
            state["abs_required"] = False
            
        return state

    def check_rules(self, plant_name: str, state_name: str, entity_type: str, usage: str, activity: str = "Commercial Utilization") -> Dict[str, Any]:
        """
        Determines applicable compliance pathway, statutory section, relevant authority,
        documentation checklist, and Benefit Sharing terms based on verified current statutory parameters.
        """
        plant_clean = plant_name.strip().title() if plant_name.strip() else "Biological Resource"
        state_clean = state_name.strip().title() if state_name.strip() else "Concerned State"
        
        nba_approval_required = "NO"
        sbb_intimation_required = "NO"
        applicable_act_section = "Biological Diversity Act, 2002"
        relevant_authority = "State Biodiversity Board (SBB) / National Biodiversity Authority (NBA)"
        benefit_sharing_range = "0.1% to 0.5% of ex-factory sale price (as per NBA ABS Guidelines, 2014)"
        status_badge = "COMPLIANT_WITH_CONDITIONS"
        status_color = "amber"
        
        warnings: List[str] = []
        documentation_checklist: List[str] = []
        next_steps: List[str] = []

        is_foreign = entity_type.lower() in ["foreign", "non-indian", "nri", "incorporated outside india"]
        is_commercial = usage.lower() in ["commercial", "commercial utilization", "manufacturing", "export"]

        if is_foreign:
            nba_approval_required = "YES — Mandatory Prior Approval under Section 3"
            applicable_act_section = "Section 3, Biological Diversity Act, 2002"
            relevant_authority = "National Biodiversity Authority (NBA), Chennai"
            status_color = "red"
            warnings.append(
                "CRITICAL: Non-Indian entities, foreign citizens, and Indian companies with foreign shareholding/management MUST obtain prior NBA approval before accessing any biological resource in India."
            )
            documentation_checklist.extend([
                "Form I application submitted to National Biodiversity Authority (Chennai)",
                "Detailed project synopsis, research protocol, and commercial roadmap",
                "Mutually Agreed Terms (MAT) draft agreement for Access and Benefit Sharing",
                "Statutory application fee receipt as prescribed under NBA Rules"
            ])
            next_steps.extend([
                "Submit Form I online via NBA ABS e-filing portal (https://nbaindia.org).",
                "Execute an ABS Agreement with the National Biodiversity Authority prior to resource procurement.",
                "Ensure compliance with Section 6 if filing any patent application based on this biological resource."
            ])
        else:
            # Indian Entity
            if is_commercial:
                sbb_intimation_required = f"YES — Prior Intimation under Section 7 to {state_clean} SBB"
                applicable_act_section = f"Section 7, Biological Diversity Act, 2002 ({state_clean} Jurisdiction)"
                relevant_authority = f"{state_clean} State Biodiversity Board (SBB)"
                warnings.append(
                    f"Indian citizens and domestic entities engaging in commercial utilization of {plant_clean} must give prior intimation to the {state_clean} State Biodiversity Board."
                )
                warnings.append(
                    "AYUSH registered classical practitioners (Vaidyas/Hakims) are exempt from SBB commercial intimation for personal practice, but commercial manufacturers are NOT exempt."
                )
                documentation_checklist.extend([
                    f"Form I / Form A intimation to {state_clean} State Biodiversity Board",
                    "Source verification certificate / Proof of sustainable harvest or cultivation",
                    "Raw material traceability documentation from local Biodiversity Management Committees (BMCs)",
                    "Annual turnover estimation for Benefit Sharing assessment"
                ])
                next_steps.extend([
                    f"File Form I prior intimation with the Member Secretary, {state_clean} State Biodiversity Board.",
                    "Engage with local Biodiversity Management Committees (BMCs) for sustainable collection permits.",
                    "Sign Mutually Agreed Terms (MAT) with SBB regarding fair and equitable benefit sharing."
                ])
            else:
                # Academic / Collaborative Research
                status_color = "green"
                status_badge = "EXEMPT_FROM_COMMERCIAL_ABS"
                benefit_sharing_range = "Exempt (Pure Academic Research by Indian Citizens)"
                warnings.append(
                    "Indian citizens conducting non-commercial academic research are exempt from prior SBB intimation under Section 7."
                )
                documentation_checklist.extend([
                    "Institutional Ethics / Research Review Board approval certificate",
                    "Declaration of non-commercial academic research intent",
                    "Material Transfer Agreement (MTA) if transferring material between Indian academic institutions"
                ])
                next_steps.extend([
                    "Maintain research logbook and material transfer receipts.",
                    "If research later transitions to commercialization or patent filing, immediately apply for Section 6/7 clearance."
                ])

        return {
            "plant": plant_clean,
            "state": state_clean,
            "entity_type": entity_type.capitalize(),
            "usage": usage.capitalize(),
            "activity": activity,
            "nba_required": nba_approval_required,
            "sbb_required": sbb_intimation_required,
            "applicable_section": applicable_act_section,
            "relevant_authority": relevant_authority,
            "benefit_sharing_terms": benefit_sharing_range,
            "status_badge": status_badge,
            "status_color": status_color,
            "warnings": warnings,
            "documentation_checklist": documentation_checklist,
            "next_steps": next_steps,
            "disclaimer": "This compliance assessment provides statutory guidance based on the Biological Diversity Act, 2002 and 2023 Amendment. Final determination is subject to the National Biodiversity Authority and respective State Biodiversity Board."
        }

compliance_agent = ComplianceAgent()
