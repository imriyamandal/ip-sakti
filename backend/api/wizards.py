from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database.connection import get_db, LegalReport
from backend.agents.compliance import compliance_agent
from backend.adapters.bhashini import translate_text
from backend.adapters.tkdl import check_tkdl
from backend.services.export_pdf import generate_legal_report

router = APIRouter(prefix="/api", tags=["Wizards & Exporters"])

class ClassifyRequest(BaseModel):
    source_type: str # e.g. "Charaka Samhita", "Sushruta Samhita", "Other"
    ingredients_toxic: bool
    modified_extraction: bool
    intended_use: str # "internal", "cosmetic", "food"

class ABSCheckRequest(BaseModel):
    plant_name: str
    state: str
    entity_type: str # "Indian" or "Foreign"
    usage: str # "Commercial" or "Research"

class TranslateRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str

class ExportRequest(BaseModel):
    query: str
    answer: str
    citations: list
    explainability: dict
    confidence: float
    timeline: list

@router.post("/classify")
def classify_formulation_wizard(req: ClassifyRequest):
    """
    Evaluates ingredients and classification routes.
    """
    category = "Patent or Proprietary Medicine"
    next_steps = []
    
    if req.intended_use == "cosmetic":
        category = "Ayurvedic Cosmetic"
        next_steps = ["Apply for State Licensing (AYUSH) cosmetics license.", "Submit safety review data."]
    elif req.intended_use == "food":
        category = "Ayurveda-Aahar (FSSAI)"
        next_steps = ["Register with FSSAI.", "Affix the official Ayurveda Aahar logo.", "Print disclaimer: 'Not for medicinal use'."]
    elif req.source_type in ["Charaka Samhita", "Sushruta Samhita", "Ashtanga Hridayam"] and not req.modified_extraction and not req.ingredients_toxic:
        category = "Classical Ayurvedic Medicine (Shastriya)"
        next_steps = ["Apply for Shastriya manufacturing license.", "Provide First Schedule text references. Efficacy trials exempt."]
    else:
        category = "Patent or Proprietary Medicine (P&P)"
        next_steps = ["Apply for P&P licensing.", "Provide published clinical literature or conduct pilot efficacy studies."]
        
    return {
        "category": category,
        "next_steps": next_steps
    }

@router.post("/abs-check")
def check_abs_compliance(req: ABSCheckRequest):
    return compliance_agent.check_rules(
        plant_name=req.plant_name,
        state_name=req.state,
        entity_type=req.entity_type,
        usage=req.usage
    )

@router.post("/translate")
def translate_api(req: TranslateRequest):
    translated = translate_text(req.text, req.source_lang, req.target_lang)
    return {"translated": translated}

@router.post("/export")
def export_legal_report_endpoint(req: ExportRequest, db: Session = Depends(get_db)):
    filepath = generate_legal_report(
        query=req.query,
        answer=req.answer,
        citations=req.citations,
        explainability=req.explainability,
        confidence=req.confidence,
        timeline=req.timeline
    )
    
    # Store report record in DB
    report_record = LegalReport(
        id=filepath.split("legal_report_")[-1].replace(".md", ""),
        query=req.query[:200],
        file_path=filepath
    )
    db.add(report_record)
    db.commit()
    
    # Return file basename for API downloads
    import os
    return {
        "report_id": report_record.id,
        "filename": os.path.basename(filepath),
        "filepath": filepath
    }

@router.post("/tkdl-check")
def tkdl_check_api(req: dict):
    query = req.get("query", "")
    return {"matches": check_tkdl(query)}

@router.post("/jurisdiction")
def set_jurisdiction_api(req: dict):
    jurisdiction = req.get("jurisdiction", "India")
    return {"status": "success", "jurisdiction": jurisdiction}
