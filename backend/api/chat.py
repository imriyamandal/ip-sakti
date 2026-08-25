from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session
import json
import uuid
from backend.database.connection import get_db, ChatSession, ChatMessage, AuditLog
from backend.agents.workflow import run_agent_pipeline

router = APIRouter(prefix="/api", tags=["Chat & Logs"])

class ChatRequest(BaseModel):
    query: str
    session_id: str = None
    jurisdiction: str = "India" # India / International
    language: str = "en" # en, hi, ta, te, mr, etc.

class FeedbackRequest(BaseModel):
    message_id: int
    is_positive: bool
    comments: str = None

def detect_prompt_injection(text: str) -> bool:
    """
    Scans query text for common prompt injection patterns.
    """
    patterns = [
        "ignore previous instructions",
        "system prompt",
        "you are now a",
        "override system",
        "forget all rules"
    ]
    text_lower = text.lower()
    return any(p in text_lower for p in patterns)

def sanitize_query(text: str) -> str:
    """
    Sanitizes user input by removing control characters.
    """
    return re.sub(r'[\x00-\x1f\x7f-\x9f]', '', text) if 're' in globals() else text

import re

@router.post("/chat")
def post_chat(req: ChatRequest, request: Request, db: Session = Depends(get_db)):
    # 1. DPDP Audit & Security checks
    flagged = detect_prompt_injection(req.query)
    query_sanitized = sanitize_query(req.query)
    
    # 2. Get/Create Chat Session
    session_id = req.session_id
    if not session_id:
        session_id = str(uuid.uuid4())
        
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        session = ChatSession(
            id=session_id,
            jurisdiction=req.jurisdiction,
            language=req.language
        )
        db.add(session)
        db.commit()
        
    # Log Audit Event
    audit = AuditLog(
        session_id=session_id,
        action="user_query",
        query_sanitized=query_sanitized[:500],
        flagged_injection=flagged,
        ip_address=request.client.host if request.client else "127.0.0.1"
    )
    db.add(audit)
    db.commit()

    if flagged:
        # Prompt injection guardrail block
        bot_msg = ChatMessage(
            session_id=session_id,
            role="assistant",
            content="Security Notice: The input contains patterns flagged by our security firewall. The query has been rejected to prevent unauthorized execution.",
            confidence=0.0
        )
        db.add(bot_msg)
        db.commit()
        return {
            "session_id": session_id,
            "answer": bot_msg.content,
            "citations": [],
            "confidence": 0,
            "explainability": {"intent": "Security Threat Rejected", "confidence": "0%"},
            "timeline": ["Query flagged by DPDP firewall", "Execution aborted"],
            "abs_required": False,
            "escalation_action": "abstain"
        }

    # Save User message
    user_msg = ChatMessage(
        session_id=session_id,
        role="user",
        content=req.query
    )
    db.add(user_msg)
    db.commit()

    # 3. Execute LangGraph multi-agent workflow
    result = run_agent_pipeline(
        query=query_sanitized,
        jurisdiction=req.jurisdiction,
        language=req.language,
        session_id=session_id,
        db=db
    )

    # 4. Save Bot message
    bot_msg = ChatMessage(
        session_id=session_id,
        role="assistant",
        content=result["answer"],
        citations=json.dumps(result["citations"]),
        explainability=json.dumps(result["explainability"]),
        confidence=float(result["confidence"]),
        timeline=json.dumps(result["timeline"])
    )
    db.add(bot_msg)
    db.commit()

    return {
        "session_id": session_id,
        "message_id": bot_msg.id,
        "answer": result["answer"],
        "citations": result["citations"],
        "confidence": result["confidence"],
        "explainability": result["explainability"],
        "timeline": result["timeline"],
        "abs_required": result["abs_required"],
        "escalation_action": result["escalation_action"],
        "caution_message": result["caution_message"]
    }

@router.post("/feedback")
def log_feedback(req: FeedbackRequest, db: Session = Depends(get_db)):
    msg = db.query(ChatMessage).filter(ChatMessage.id == req.message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Store feedback in audit logs for evaluation tracking
    audit = AuditLog(
        session_id=msg.session_id,
        action=f"feedback_{'positive' if req.is_positive else 'negative'}",
        query_sanitized=f"Comments: {req.comments}" if req.comments else "No Comments"
    )
    db.add(audit)
    db.commit()
    
    return {"status": "success", "message": "Feedback logged successfully"}
