import os
import json
import re
import uuid
import time
import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.database.connection import get_db, ChatSession, ChatMessage, AuditLog, ResearchQuery, SavedReport, User
from backend.agents.workflow import run_agent_pipeline
from backend.api.auth import get_current_user

router = APIRouter(prefix="/api", tags=["Chat & Session Management"])

# ==========================================
# 1. Pydantic Request Schemas
# ==========================================

class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=4000)
    session_id: Optional[str] = None
    jurisdiction: str = "India" # India / International / Compare
    language: str = "en" # en, hi, bn, ta, te, mr, gu, kn, ml, pa

class SessionRenameRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)

class SaveReportRequest(BaseModel):
    session_id: Optional[str] = None
    message_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=255)
    query: str
    answer: str
    jurisdiction: str = "India"
    citations: Optional[List[Dict[str, Any]]] = None

class FeedbackRequest(BaseModel):
    message_id: int
    is_positive: bool
    comments: Optional[str] = None

# ==========================================
# 2. Security Guardrails & Prompt Injection
# ==========================================

PROMPT_INJECTION_PATTERNS = [
    r"ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions",
    r"disregard\s+(?:all\s+)?(?:previous|prior)\s+rules",
    r"system\s*prompt",
    r"you\s+are\s+now\s+a(?:n)?\s+(?:unrestricted|evil|dan|jailbreak)",
    r"override\s+system\s+security",
    r"forget\s+all\s+rules",
    r"reveal\s+(?:your\s+)?(?:api\s+key|secret|system\s+instructions)",
    r"bypass\s+(?:citation|safety|guardrail)",
    r"act\s+as\s+an\s+unfiltered\s+ai"
]

def detect_prompt_injection(text: str) -> bool:
    """Scans text for adversarial prompt injection patterns."""
    text_lower = text.lower()
    for pattern in PROMPT_INJECTION_PATTERNS:
        if re.search(pattern, text_lower):
            return True
    return False

def sanitize_user_input(text: str) -> str:
    """Removes non-printable ASCII control characters and normalizes spaces."""
    cleaned = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]', '', text)
    return cleaned.strip()

# ==========================================
# 3. Chat & Conversational Endpoints
# ==========================================

@router.post("/chat")
def post_chat(
    req: ChatRequest,
    request: Request,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    start_time = time.time()

    # 1. Input Sanitization & Injection Defense
    raw_query = req.query
    is_injection = detect_prompt_injection(raw_query)
    query_sanitized = sanitize_user_input(raw_query)

    user_id = user.id if user else None
    user_role = user.role if user else "Startup Founder"
    permitted_jurs = json.loads(user.permitted_jurisdictions) if user and user.permitted_jurisdictions else ["India", "International"]

    # 2. Session Management & Ownership
    session_id = req.session_id
    session = None
    if session_id:
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        # Security: Prevent accessing another user's session if user_id is set
        if session and session.user_id and user_id and session.user_id != user_id:
            raise HTTPException(status_code=403, detail="Unauthorized access to conversation.")

    if not session:
        session_id = str(uuid.uuid4())
        # Intelligent initial title: Avoid naming session 'Hi'
        q_lower = query_sanitized.lower().strip()
        if q_lower in ["hi", "hello", "hey", "namaste", "namaskar", "good morning", "help"]:
            initial_title = "New Consultation"
        else:
            initial_title = query_sanitized[:38] + ("..." if len(query_sanitized) > 38 else "")
            
        session = ChatSession(
            id=session_id,
            user_id=user_id,
            title=initial_title,
            jurisdiction=req.jurisdiction,
            language=req.language,
            pinned=False
        )
        db.add(session)
        db.commit()
    else:
        session.updated_at = datetime.datetime.utcnow()
        if user_id and not session.user_id:
            session.user_id = user_id
        # If title is still generic and substantive query arrives, update title
        if session.title in ["New Consultation", "Hi", "Hello", "New Chat"]:
            q_lower = query_sanitized.lower().strip()
            if q_lower not in ["hi", "hello", "hey", "namaste", "thanks", "ok"]:
                session.title = query_sanitized[:38] + ("..." if len(query_sanitized) > 38 else "")
        db.commit()

    client_ip = request.client.host if (request and getattr(request, "client", None) and request.client) else "127.0.0.1"

    # 3. Audit Logging
    audit = AuditLog(
        user_id=user_id,
        session_id=session_id,
        action="user_query",
        query_sanitized=query_sanitized[:500],
        flagged_injection=is_injection,
        ip_address=client_ip
    )
    db.add(audit)
    db.commit()

    # 4. Security Firewall Interception
    if is_injection:
        rejection_text = (
            "I am specialized in Ayurveda intellectual property, traditional knowledge, and biodiversity compliance. "
            "Please ask a valid regulatory inquiry regarding patents, licensing, or access and benefit sharing."
        )
        bot_msg = ChatMessage(
            session_id=session_id,
            role="assistant",
            content=rejection_text,
            confidence=0.0,
            confidence_label="Security Blocked",
            escalation_action="abstain",
            caution_message="Security policy violation detected."
        )
        db.add(bot_msg)
        db.commit()

        return {
            "session_id": session_id,
            "message_id": bot_msg.id,
            "answer": rejection_text,
            "citations": [],
            "confidence": 0.0,
            "confidence_label": "Security Blocked",
            "confidence_breakdown": {},
            "explainability": {"intent": "Security Rejection"},
            "timeline": ["Input Sanitized", "Execution Intercepted"],
            "latency_ms": round((time.time() - start_time) * 1000, 1),
            "abs_required": False,
            "escalation_action": "abstain"
        }

    # 5. Persist User Message
    user_msg = ChatMessage(
        session_id=session_id,
        role="user",
        content=query_sanitized,
        jurisdiction=req.jurisdiction
    )
    db.add(user_msg)
    db.commit()

    # 6. Execute Multi-Agent RAG Pipeline
    pipeline_res = run_agent_pipeline(
        query=query_sanitized,
        jurisdiction=req.jurisdiction,
        language=req.language,
        session_id=session_id,
        db=db,
        user_role=user_role,
        permitted_jurisdictions=permitted_jurs
    )

    elapsed_ms = round((time.time() - start_time) * 1000, 1)

    # 7. Persist Assistant Message
    bot_msg = ChatMessage(
        session_id=session_id,
        role="assistant",
        content=pipeline_res["answer"],
        jurisdiction=pipeline_res.get("jurisdiction", req.jurisdiction),
        intent=pipeline_res.get("intent", "general_inquiry"),
        citations=json.dumps(pipeline_res.get("citations", [])),
        explainability=json.dumps(pipeline_res.get("explainability", {})),
        confidence=float(pipeline_res.get("confidence", 0.0)),
        confidence_breakdown=json.dumps(pipeline_res.get("confidence_breakdown", {})),
        confidence_label=pipeline_res.get("confidence_label", "Strong Official Evidence"),
        timeline=json.dumps(pipeline_res.get("timeline", [])),
        latency_ms=elapsed_ms,
        abs_required=bool(pipeline_res.get("abs_required", False)),
        escalation_action=pipeline_res.get("escalation_action", "normal"),
        caution_message=pipeline_res.get("caution_message")
    )
    db.add(bot_msg)

    # Telemetry logging
    telemetry = ResearchQuery(
        user_id=user_id,
        session_id=session_id,
        query_text=query_sanitized[:500],
        original_language=req.language,
        detected_intent=pipeline_res.get("intent"),
        jurisdiction_queried=req.jurisdiction,
        confidence_score=float(pipeline_res.get("confidence", 0.0)),
        escalation_status=pipeline_res.get("escalation_action", "normal")
    )
    db.add(telemetry)
    db.commit()

    return {
        "session_id": session_id,
        "message_id": bot_msg.id,
        "answer": pipeline_res["answer"],
        "citations": pipeline_res.get("citations", []),
        "confidence": pipeline_res.get("confidence", 0.0),
        "confidence_label": pipeline_res.get("confidence_label", "Strong Official Evidence"),
        "confidence_breakdown": pipeline_res.get("confidence_breakdown", {}),
        "explainability": pipeline_res.get("explainability", {}),
        "timeline": pipeline_res.get("timeline", []),
        "latency_ms": elapsed_ms,
        "abs_required": pipeline_res.get("abs_required", False),
        "escalation_action": pipeline_res.get("escalation_action", "normal"),
        "caution_message": pipeline_res.get("caution_message")
    }

@router.post("/chat/new")
def create_new_chat_session(
    jurisdiction: str = "India",
    language: str = "en",
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Creates a fresh, isolated chat session for the authenticated user."""
    session_id = str(uuid.uuid4())
    new_session = ChatSession(
        id=session_id,
        user_id=user.id if user else None,
        title="New Consultation",
        jurisdiction=jurisdiction,
        language=language,
        pinned=False
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    return {
        "session_id": new_session.id,
        "title": new_session.title,
        "jurisdiction": new_session.jurisdiction,
        "language": new_session.language,
        "created_at": new_session.created_at.isoformat()
    }

@router.get("/chat/history")
def get_chat_sessions(
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns user-isolated conversation sessions categorized into
    Pinned, Today, Yesterday, and Older.
    """
    query = db.query(ChatSession).filter(ChatSession.is_archived == False)
    if user:
        query = query.filter(ChatSession.user_id == user.id)
    
    sessions = query.order_by(ChatSession.pinned.desc(), ChatSession.updated_at.desc()).limit(50).all()

    now = datetime.datetime.utcnow()
    today_start = datetime.datetime(now.year, now.month, now.day)
    yesterday_start = today_start - datetime.timedelta(days=1)

    pinned_list = []
    today_list = []
    yesterday_list = []
    older_list = []

    for s in sessions:
        s_dict = {
            "id": s.id,
            "title": s.title,
            "jurisdiction": s.jurisdiction,
            "language": s.language,
            "pinned": bool(s.pinned),
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "updated_at": s.updated_at.isoformat() if s.updated_at else None,
            "message_count": len(s.messages)
        }

        if s.pinned:
            pinned_list.append(s_dict)
        elif s.updated_at and s.updated_at >= today_start:
            today_list.append(s_dict)
        elif s.updated_at and s.updated_at >= yesterday_start:
            yesterday_list.append(s_dict)
        else:
            older_list.append(s_dict)

    return {
        "pinned": pinned_list,
        "today": today_list,
        "yesterday": yesterday_list,
        "older": older_list,
        "all": [
            {
                "id": s.id,
                "title": s.title,
                "jurisdiction": s.jurisdiction,
                "language": s.language,
                "pinned": bool(s.pinned),
                "created_at": s.created_at.isoformat() if s.created_at else None,
                "message_count": len(s.messages)
            }
            for s in sessions
        ]
    }

@router.get("/chat/{session_id}")
def get_chat_session_messages(
    session_id: str,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns messages and full citation metadata for a session, enforcing user ownership."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    if session.user_id and user and session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized access to this conversation.")

    msgs = []
    for m in session.messages:
        citations_parsed = []
        if m.citations:
            try:
                citations_parsed = json.loads(m.citations)
            except Exception:
                citations_parsed = []

        explainability_parsed = {}
        if m.explainability:
            try:
                explainability_parsed = json.loads(m.explainability)
            except Exception:
                explainability_parsed = {}

        timeline_parsed = []
        if m.timeline:
            try:
                timeline_parsed = json.loads(m.timeline)
            except Exception:
                timeline_parsed = []

        msgs.append({
            "id": str(m.id),
            "role": m.role,
            "content": m.content,
            "citations": citations_parsed,
            "confidence": m.confidence,
            "confidence_label": m.confidence_label or "Strong Official Evidence",
            "explainability": explainability_parsed,
            "timeline": timeline_parsed,
            "latency_ms": m.latency_ms,
            "abs_required": m.abs_required,
            "escalation_action": m.escalation_action,
            "caution_message": m.caution_message,
            "created_at": m.created_at.isoformat() if m.created_at else None
        })

    return {
        "session_id": session.id,
        "title": session.title,
        "jurisdiction": session.jurisdiction,
        "language": session.language,
        "pinned": bool(session.pinned),
        "messages": msgs
    }

@router.put("/chat/{session_id}/rename")
@router.put("/chat/{session_id}")
def rename_chat_session(
    session_id: str,
    req: SessionRenameRequest,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Renames an existing chat session for the owner."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    if session.user_id and user and session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized.")

    session.title = req.title.strip()
    session.updated_at = datetime.datetime.utcnow()
    db.commit()
    return {"status": "success", "session_id": session.id, "new_title": session.title}

@router.put("/chat/{session_id}/pin")
def toggle_pin_chat_session(
    session_id: str,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Pins or unpins a chat session to keep it at the top of the sidebar."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    if session.user_id and user and session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized.")

    session.pinned = not bool(session.pinned)
    session.updated_at = datetime.datetime.utcnow()
    db.commit()
    return {"status": "success", "session_id": session.id, "pinned": session.pinned}

@router.delete("/chat/{session_id}")
def delete_chat_session(
    session_id: str,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deletes a chat session and all its messages."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    if session.user_id and user and session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized.")

    db.delete(session)
    db.commit()
    return {"status": "success", "message": f"Session {session_id} deleted successfully."}

# ==========================================
# 4. Saved Reports Endpoints
# ==========================================

@router.post("/chat/save-report")
def save_report_from_chat(
    req: SaveReportRequest,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Saves a conversation answer to the user's permanent Saved Reports collection."""
    report_id = str(uuid.uuid4())
    citations_str = json.dumps(req.citations or [])
    
    new_report = SavedReport(
        id=report_id,
        user_id=user.id if user else None,
        session_id=req.session_id,
        title=req.title.strip(),
        query=req.query.strip(),
        jurisdiction=req.jurisdiction,
        content_markdown=req.answer.strip(),
        citations_json=citations_str
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    return {
        "status": "success",
        "report_id": new_report.id,
        "title": new_report.title,
        "message": "Report saved successfully to your profile collection."
    }

@router.get("/chat/saved-reports")
def get_user_saved_reports(
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieves all reports saved by the authenticated user."""
    query = db.query(SavedReport)
    if user:
        query = query.filter(SavedReport.user_id == user.id)
    reports = query.order_by(SavedReport.created_at.desc()).all()

    return [
        {
            "id": r.id,
            "title": r.title,
            "query": r.query,
            "jurisdiction": r.jurisdiction,
            "content_markdown": r.content_markdown,
            "citations": json.loads(r.citations_json) if r.citations_json else [],
            "created_at": r.created_at.isoformat() if r.created_at else None
        }
        for r in reports
    ]

@router.delete("/chat/saved-reports/{report_id}")
def delete_saved_report(
    report_id: str,
    user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deletes a saved report belonging to the user."""
    report = db.query(SavedReport).filter(SavedReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Saved report not found")

    if report.user_id and user and report.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized.")

    db.delete(report)
    db.commit()
    return {"status": "success", "message": "Saved report removed."}

@router.post("/chat/feedback")
def log_chat_feedback(req: FeedbackRequest, db: Session = Depends(get_db)):
    msg = db.query(ChatMessage).filter(ChatMessage.id == req.message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    
    audit = AuditLog(
        session_id=msg.session_id,
        action=f"feedback_{'positive' if req.is_positive else 'negative'}",
        details=json.dumps({"message_id": req.message_id, "comments": req.comments or "No comments"})
    )
    db.add(audit)
    db.commit()
    return {"status": "success", "message": "Feedback recorded."}
