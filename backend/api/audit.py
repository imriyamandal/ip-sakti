from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.database.connection import get_db, AuditLog, ResearchQuery

router = APIRouter(prefix="/api/audit", tags=["Audit & Security Logs"])

@router.get("/logs")
def get_audit_logs(limit: int = Query(50, le=200), db: Session = Depends(get_db)):
    """Retrieves chronological security and regulatory audit logs."""
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    
    return [
        {
            "id": l.id,
            "session_id": l.session_id,
            "action": l.action,
            "query_sanitized": l.query_sanitized,
            "flagged_injection": l.flagged_injection,
            "details": l.details,
            "ip_address": l.ip_address,
            "timestamp": l.created_at.isoformat() if l.created_at else None
        }
        for l in logs
    ]

@router.get("/telemetry")
def get_research_telemetry(limit: int = Query(50, le=200), db: Session = Depends(get_db)):
    """Retrieves query telemetry for accuracy and confidence evaluation."""
    queries = db.query(ResearchQuery).order_by(ResearchQuery.created_at.desc()).limit(limit).all()

    return [
        {
            "id": q.id,
            "session_id": q.session_id,
            "query_text": q.query_text,
            "language": q.original_language,
            "intent": q.detected_intent,
            "jurisdiction": q.jurisdiction_queried,
            "confidence": q.confidence_score,
            "escalation": q.escalation_status,
            "timestamp": q.created_at.isoformat() if q.created_at else None
        }
        for q in queries
    ]
