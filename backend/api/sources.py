import os
import json
import datetime
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.database.connection import get_db, SourceDocument, AuditLog
from backend.ingestion.ingest import run_ingestion_pipeline

router = APIRouter(prefix="/api", tags=["Sources & Admin Management"])

MANIFEST_PATH = Path(__file__).resolve().parent.parent / "legal_corpus" / "corpus_manifest.json"

class SourceDocumentSchema(BaseModel):
    id: str
    title: str
    authority: str
    jurisdiction: str
    source_url: str
    document_type: str
    reliability_rank: str
    version: str
    verification_status: str
    last_verified: Optional[str] = None

class SourceUpdateRequest(BaseModel):
    verification_status: str = Field(..., description="VERIFIED, REVIEW_REQUIRED, ARCHIVED")
    notes: Optional[str] = None

@router.get("/sources")
def get_all_sources(jurisdiction: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Returns all registered statutory sources with their verification status,
    jurisdiction, authority, and reliability rank.
    """
    query = db.query(SourceDocument)
    if jurisdiction and jurisdiction.lower() not in ["all", "compare"]:
        query = query.filter(SourceDocument.jurisdiction.ilike(jurisdiction))
        
    docs = query.order_by(SourceDocument.jurisdiction, SourceDocument.title).all()
    
    if not docs and MANIFEST_PATH.exists():
        # Fallback to manifest if database not yet populated
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            manifest = json.load(f)
        return [
            {
                "id": k,
                "title": v.get("document", k),
                "authority": v.get("authority", v.get("source")),
                "jurisdiction": v.get("jurisdiction", "India"),
                "source_url": v.get("source_url", "https://www.indiacode.nic.in"),
                "document_type": v.get("document_type", "Primary Statutory Act"),
                "reliability_rank": v.get("reliability_rank", "Official Government Statutory Source"),
                "version": v.get("version", "Current"),
                "verification_status": v.get("verification_status", "VERIFIED"),
                "last_verified": v.get("last_updated", "2024-01-01")
            }
            for k, v in manifest.items()
            if not jurisdiction or jurisdiction.lower() in ["all", "compare"] or v.get("jurisdiction", "").lower() == jurisdiction.lower()
        ]

    return [
        {
            "id": d.id,
            "title": d.title,
            "authority": d.authority,
            "jurisdiction": d.jurisdiction,
            "source_url": d.source_url,
            "document_type": d.document_type,
            "reliability_rank": d.reliability_rank,
            "version": d.version,
            "verification_status": d.verification_status,
            "last_verified": d.last_verified.strftime("%Y-%m-%d") if d.last_verified else "2024-01-01"
        }
        for d in docs
    ]

@router.put("/sources/{source_id}")
def update_source_status(source_id: str, req: SourceUpdateRequest, db: Session = Depends(get_db)):
    """Admin endpoint to verify or change verification status of a statutory source."""
    if req.verification_status not in ["VERIFIED", "REVIEW_REQUIRED", "ARCHIVED"]:
        raise HTTPException(status_code=400, detail="Invalid verification status. Must be VERIFIED, REVIEW_REQUIRED, or ARCHIVED.")

    doc = db.query(SourceDocument).filter(SourceDocument.id == source_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Source document not found.")

    doc.verification_status = req.verification_status
    doc.last_verified = datetime.datetime.utcnow()
    db.commit()

    # Log admin action
    audit = AuditLog(
        action="source_verification_update",
        details=f"Source {source_id} status updated to {req.verification_status}. Notes: {req.notes or 'None'}"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "source_id": doc.id,
        "verification_status": doc.verification_status,
        "last_verified": doc.last_verified.isoformat()
    }

@router.post("/sources/reindex")
def trigger_corpus_reindex(db: Session = Depends(get_db)):
    """Admin endpoint to re-run the statutory chunking and indexing pipeline."""
    try:
        report = run_ingestion_pipeline()
        
        # Log reindex
        audit = AuditLog(
            action="corpus_reindex",
            details=f"Corpus reindexed: {report['chunks_indexed']} chunks from {report['documents']} documents."
        )
        db.add(audit)
        db.commit()

        return {
            "status": "success",
            "message": "Statutory corpus index successfully rebuilt.",
            "details": report
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reindex failed: {str(e)}")
