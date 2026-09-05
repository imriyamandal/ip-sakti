import os
import json
import uuid
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.database.connection import get_db, SavedReport
from backend.agents.compliance import compliance_agent
from backend.adapters.bhashini import translate_text
from backend.adapters.tkdl import check_tkdl, search_tk_database
from backend.services.export_pdf import generate_compliance_report

router = APIRouter(prefix="/api", tags=["Regulatory Wizards & Specialized Modules"])

# ==========================================
# 1. Formulation Classification Wizard Schemas
# ==========================================

class FullFormulationWizardRequest(BaseModel):
    product_name: str = Field(..., min_length=1)
    ingredients: str = Field(..., min_length=1)
    biological_resources_used: Optional[str] = None
    traditional_knowledge_involved: bool = True
    intended_use: str = "therapeutic" # therapeutic, cosmetic, food, supplement, other
    is_classical_formulation: bool = True
    classical_text_source: Optional[str] = "Charaka Samhita" # Charaka, Sushruta, Ashtanga Hridayam, Sharangadhara, etc.
    is_proprietary_modification: bool = False
    entity_type: str = "Indian Entity" # Indian MSME, Large Enterprise, Foreign
    manufacturing_location: str = "India"

class FormulationWizardOutput(BaseModel):
    product_name: str
    likely_classification: str
    statutory_rule: str
    applicable_regulatory_pathway: str
    licensing_authority: str
    required_dossier_and_verifications: List[str]
    source_citations: List[Dict[str, Any]]
    confidence_score: float
    recommended_next_steps: List[str]
    disclaimer: str

# ==========================================
# 2. ABS Compliance Wizard Schemas
# ==========================================

class ABSCheckRequest(BaseModel):
    biological_resource: str = Field(..., min_length=1)
    harvesting_state: str = Field(..., min_length=1)
    entity_type: str = "Indian" # Indian or Foreign
    purpose: str = "Commercial" # Commercial or Research
    traditional_knowledge_involved: bool = True
    intended_activity: str = "Manufacturing and Sale of Herbal Formulation"

# ==========================================
# 3. Patentability & TK Search Schemas
# ==========================================

class PatentabilityQueryRequest(BaseModel):
    invention_title: str
    plant_or_herb_names: str
    formulation_details: str
    process_description: Optional[str] = None
    claimed_novelty: Optional[str] = None

class TKSearchRequest(BaseModel):
    query: str = ""

# ==========================================
# 4. Translation & Export Schemas
# ==========================================

class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str = "hi"

class ExportReportRequest(BaseModel):
    query: str
    answer: str
    jurisdiction: str = "India"
    compliance_category: Optional[str] = "Ayurvedic Regulatory Evaluation"
    citations: List[Dict[str, Any]] = []
    explainability: Dict[str, Any] = {}
    confidence: float = 85.0
    timeline: List[str] = []
    format: str = "pdf" # pdf, markdown, json

# ==========================================
# Formulation Classification Wizard Endpoint
# ==========================================

@router.post("/classify")
def classify_formulation_wizard(req: FullFormulationWizardRequest):
    """
    9-Step Regulatory Classifier evaluating AYUSH Rule 158-B, FSSAI, and CDSCO pathways.
    """
    p_name = req.product_name.strip()
    intended = req.intended_use.lower()
    
    citations = []
    dossier = []
    next_steps = []

    if intended == "cosmetic":
        classification = "Ayurvedic Cosmetic Formulation"
        rule = "Drugs and Cosmetics Act, 1940 & Rules 1945 — Rule 158-B(3)"
        authority = "State Licensing Authority (AYUSH) & CDSCO"
        pathway = "Cosmetic Licensing Pathway (Schedule S & IS Standards)"
        citations.append({
            "title": "Drugs and Cosmetics Rules, 1945",
            "section": "Rule 158-B(3)",
            "authority": "Ministry of AYUSH / CDSCO",
            "url": "https://ayush.gov.in",
            "jurisdiction": "India"
        })
        dossier.extend([
            "Dermal safety and irritation study reports",
            "Heavy metals, microbial load, and pesticide residue certificates",
            "Stability and shelf-life testing data",
            "Label compliance with Rule 161 (ingredients declaration)"
        ])
        next_steps.extend([
            "Apply for Form 25-D cosmetic manufacturing license with State AYUSH Licensing Authority.",
            "Affix complete list of Ayurvedic ingredients with Sanskrit and botanical names."
        ])
        confidence = 92.0

    elif intended in ["food", "supplement"]:
        classification = "Ayurveda-Aahar (Nutraceutical / Food Supplement)"
        rule = "Food Safety and Standards (Ayurveda Aahar) Regulations, 2022"
        authority = "Food Safety and Standards Authority of India (FSSAI)"
        pathway = "FSSAI Ayurveda Aahar Central/State Licensing"
        citations.append({
            "title": "FSSAI (Ayurveda Aahar) Regulations, 2022",
            "section": "Regulation 3 & Schedule A",
            "authority": "FSSAI, Ministry of Health and Family Welfare",
            "url": "https://fssai.gov.in",
            "jurisdiction": "India"
        })
        dossier.extend([
            "Proof of ingredients listed in First Schedule authoritative Ayurvedic texts or Schedule A",
            "Prohibition of synthetic vitamins/minerals compliance declaration",
            "Nutritional profiling and contaminant test reports",
            "Mock label featuring mandatory official 'Ayurveda Aahar' logo"
        ])
        next_steps.extend([
            "Submit Form B application via FOSCOS (FSSAI online portal).",
            "Display mandatory disclaimer on packaging: 'NOT FOR MEDICINAL USE'.",
            "Affix the official AYURVEDA AAHAR green logo on the front of the pack."
        ])
        confidence = 94.0

    elif req.is_classical_formulation and not req.is_proprietary_modification:
        classification = "Classical Ayurvedic Medicine (Shastriya Aushadhi)"
        rule = "Drugs and Cosmetics Act, 1940 — Section 3(a) & Rule 158-B(1)"
        authority = "State Licensing Authority (AYUSH / Directorate of ISM)"
        pathway = "Shastriya Classical Manufacturing License (Form 25-D)"
        citations.append({
            "title": "Drugs and Cosmetics Act, 1940",
            "section": "Section 3(a) & Rule 158-B(1)",
            "authority": "Ministry of AYUSH",
            "url": "https://ayush.gov.in",
            "jurisdiction": "India"
        })
        dossier.extend([
            f"Verbatim citation from First Schedule text ({req.classical_text_source or 'Charaka Samhita'})",
            "Pharmacopoeial standards compliance (Ayurvedic Pharmacopoeia of India - API)",
            "Finished product quality control test batch certificates",
            "Exemption from clinical trial efficacy data under Rule 158-B(1)"
        ])
        next_steps.extend([
            f"File Form 24-D with State AYUSH Directorate referencing {req.classical_text_source}.",
            "Maintain Good Manufacturing Practices (GMP / Schedule T) standards at manufacturing facility."
        ])
        confidence = 95.0

    else:
        classification = "Patent or Proprietary Medicine (P&P / Anubhavasiddha)"
        rule = "Drugs and Cosmetics Act, 1940 — Section 3(h) & Rule 158-B(2)"
        authority = "State Licensing Authority (AYUSH) & National AYUSH Pharmacovigilance"
        pathway = "Patent or Proprietary (P&P) Formulation License"
        citations.append({
            "title": "Drugs and Cosmetics Rules, 1945",
            "section": "Rule 158-B(2)",
            "authority": "Ministry of AYUSH",
            "url": "https://ayush.gov.in",
            "jurisdiction": "India"
        })
        dossier.extend([
            "Pilot clinical efficacy study data or published peer-reviewed scientific literature",
            "Acute and sub-acute toxicity study reports (Rule 158-B(2)(a))",
            "Standardization protocol for active botanical biomarkers (HPTLC/HPLC fingerprinting)",
            "Proof that all ingredients individually originate from Ayurvedic Pharmacopoeia (API)"
        ])
        next_steps.extend([
            "Submit Form 24-D application for P&P medicine along with clinical/toxicological safety dossier.",
            "Verify trademark availability for the brand name before commercial packaging.",
            "Ensure compliance with Biological Diversity Act if sourcing raw biological ingredients."
        ])
        confidence = 88.0

    return {
        "product_name": p_name,
        "likely_classification": classification,
        "statutory_rule": rule,
        "applicable_regulatory_pathway": pathway,
        "licensing_authority": authority,
        "required_dossier_and_verifications": dossier,
        "source_citations": citations,
        "confidence_score": confidence,
        "recommended_next_steps": next_steps,
        "disclaimer": "This classification is an informational determination for research and regulatory planning. It does not constitute a legally binding licensing order. Final approval is subject to the State Licensing Authority (AYUSH) or FSSAI."
    }

# ==========================================
# ABS Compliance Wizard Endpoint
# ==========================================

@router.post("/abs-check")
def check_abs_compliance(req: ABSCheckRequest):
    """
    Evaluates Access and Benefit Sharing (ABS) compliance pathways,
    SBB vs NBA jurisdiction, and documentation checklists.
    """
    return compliance_agent.check_rules(
        plant_name=req.biological_resource,
        state_name=req.harvesting_state,
        entity_type=req.entity_type,
        usage=req.purpose,
        activity=req.intended_activity
    )

# ==========================================
# Patentability & Traditional Knowledge Search
# ==========================================

@router.post("/patentability")
def evaluate_patentability(req: PatentabilityQueryRequest):
    """
    Analyzes invention description against Indian Patents Act Section 3(p), 3(j), 3(e),
    and discovers prior art references in traditional knowledge records.
    """
    combined_query = f"{req.invention_title} {req.plant_or_herb_names} {req.formulation_details} {req.claimed_novelty or ''}"
    tk_matches = check_tkdl(combined_query)

    analysis_points = []
    applicable_sections = []
    citations = []

    # Check Section 3(p) - Traditional Knowledge Bar
    if tk_matches:
        applicable_sections.append("Section 3(p) — Traditional Knowledge Bar")
        analysis_points.append(
            f"Potential Traditional Knowledge Overlap Detected: The ingredients match known public domain references ({', '.join(m['herb'] for m in tk_matches)}). "
            "Under Section 3(p) of the Patents Act, 1970, an invention that is an aggregation or duplication of known traditional properties is not patentable."
        )
        for m in tk_matches:
            citations.append({
                "title": f"Traditional Knowledge Reference — {m['herb']}",
                "section": m["classical_reference"],
                "authority": "Classical Ayurvedic Literature (First Schedule)",
                "url": "https://ayush.gov.in",
                "jurisdiction": "India",
                "notes": m["patentability_notes"]
            })
    
    # Check Section 3(j) - Biological Material Exclusions
    if "extract" in combined_query.lower() or "plant" in combined_query.lower() or "herb" in combined_query.lower():
        applicable_sections.append("Section 3(j) — Biological Species & Natural Extracts Bar")
        analysis_points.append(
            "Under Section 3(j), plants and biological materials in whole or part thereof (including crude extracts) are non-patentable subject matter."
        )

    # Check Section 3(e) - Mere Admixture Bar
    applicable_sections.append("Section 3(e) — Mere Admixture without Synergism")
    analysis_points.append(
        "Under Section 3(e), a mere combination of known herbal components is barred unless non-obvious synergistic therapeutic activity is empirically demonstrated."
    )

    citations.append({
        "title": "Patents Act, 1970",
        "section": "Section 3(p), 3(j), 3(e)",
        "authority": "Office of Controller General of Patents, Designs and Trade Marks (CGPDTM)",
        "url": "https://www.indiacode.nic.in/handle/123456789/1392",
        "jurisdiction": "India"
    })

    return {
        "invention_title": req.invention_title,
        "potential_tk_overlap": len(tk_matches) > 0,
        "matched_prior_art_references": tk_matches,
        "statutory_sections_triggered": applicable_sections,
        "patentability_analysis": analysis_points,
        "research_recommendations": [
            "Conduct comparative in-vitro / in-vivo synergism assays proving non-obvious therapeutic effect over individual herbs.",
            "Explore process patentability (novel, proprietary green-extraction or bio-enhancement methods) rather than composition of matter.",
            "Ensure disclosure of biological resource origin as mandated under Section 10(4)(ii)(D) of Patents Act and WIPO GRATK Treaty."
        ],
        "citations": citations,
        "disclaimer": "This analysis identifies potential statutory provisions and prior art references. It does not constitute a definitive patent grant or refusal determination."
    }

# ==========================================
# Traditional Knowledge Public Explorer
# ==========================================

@router.post("/tk/search")
def search_traditional_knowledge(req: TKSearchRequest):
    """Searches public domain traditional knowledge references."""
    results = search_tk_database(req.query)
    return {
        "query": req.query,
        "total_results": len(results),
        "dataset_notice": "Demonstration / Publicly available traditional knowledge references (Curated from Classical Samhitas)",
        "results": results
    }

# ==========================================
# Translation Endpoint
# ==========================================

@router.post("/translate")
def translate_api(req: TranslateRequest):
    translated = translate_text(req.text, req.source_lang, req.target_lang)
    return {
        "source_lang": req.source_lang,
        "target_lang": req.target_lang,
        "translated_text": translated
    }

# ==========================================
# Compliance Report Export Endpoint
# ==========================================

@router.post("/export")
def export_compliance_report_endpoint(req: ExportReportRequest, db: Session = Depends(get_db)):
    """
    Generates downloadable compliance reports in PDF, Markdown, or JSON formats.
    """
    report_data = generate_compliance_report(
        query=req.query,
        answer=req.answer,
        jurisdiction=req.jurisdiction,
        compliance_category=req.compliance_category,
        citations=req.citations,
        explainability=req.explainability,
        confidence=req.confidence,
        timeline=req.timeline,
        export_format=req.format
    )

    # Persist in DB
    report_record = SavedReport(
        id=report_data["report_id"],
        title=f"Report: {req.query[:40]}...",
        query=req.query,
        jurisdiction=req.jurisdiction,
        compliance_category=req.compliance_category,
        confidence_score=req.confidence,
        report_json=json.dumps(report_data),
        file_path=report_data["filepath"]
    )
    db.add(report_record)
    db.commit()

    return {
        "status": "success",
        "report_id": report_record.id,
        "filename": report_data["filename"],
        "download_url": f"/reports/{report_data['filename']}",
        "format": req.format,
        "content": report_data["content"]
    }
