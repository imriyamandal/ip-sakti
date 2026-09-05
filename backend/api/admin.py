import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text

from backend.database.connection import get_db, User, Role, AuditLog, SourceDocument, ChatSession, ChatMessage
from backend.api.auth import get_current_user
from backend.adapters.chroma import chroma_adapter
from backend.adapters.providers import GeminiProvider, BhashiniTranslationProvider
from backend.adapters.neo4j import neo4j_adapter

router = APIRouter(prefix="/api/admin", tags=["Admin & User Management"])

def require_admin_user(current_user: Optional[User] = Depends(get_current_user)) -> User:
    if not current_user or not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required to access this endpoint."
        )
    return current_user

class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    jurisdiction_pref: Optional[str] = None
    permitted_jurisdictions: Optional[List[str]] = None
    daily_query_limit: Optional[int] = None
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None

@router.get("/users")
def get_all_users(admin: User = Depends(require_admin_user), db: Session = Depends(get_db)):
    """Admin endpoint to list all registered users with their roles and permissions."""
    users = db.query(User).order_by(User.created_at.desc()).all()
    user_list = []
    for u in users:
        try:
            perms = json.loads(u.permitted_jurisdictions) if u.permitted_jurisdictions else ["India", "International"]
        except Exception:
            perms = ["India", "International"]
            
        session_count = db.query(ChatSession).filter(ChatSession.user_id == u.id).count()
        
        user_list.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name or u.username,
            "role": u.role,
            "jurisdiction_pref": u.jurisdiction_pref or "Both",
            "permitted_jurisdictions": perms,
            "preferred_language": u.preferred_language or "en",
            "explain_mode": u.explain_mode or "Beginner",
            "daily_query_limit": u.daily_query_limit or 100,
            "is_active": u.is_active,
            "is_admin": u.is_admin,
            "total_conversations": session_count,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "updated_at": u.updated_at.isoformat() if u.updated_at else None
        })
    return user_list

@router.put("/users/{user_id}")
def update_user_by_admin(user_id: int, req: AdminUserUpdate, admin: User = Depends(require_admin_user), db: Session = Depends(get_db)):
    """Admin endpoint to update permissions, roles, and status for a specific user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    if req.full_name is not None:
        user.full_name = req.full_name.strip()
    if req.role is not None:
        user.role = req.role.strip()
    if req.jurisdiction_pref is not None:
        user.jurisdiction_pref = req.jurisdiction_pref.strip()
    if req.permitted_jurisdictions is not None:
        user.permitted_jurisdictions = json.dumps(req.permitted_jurisdictions)
    if req.daily_query_limit is not None:
        user.daily_query_limit = req.daily_query_limit
    if req.is_active is not None:
        user.is_active = req.is_active
    if req.is_admin is not None:
        user.is_admin = req.is_admin

    db.commit()
    db.refresh(user)

    audit = AuditLog(
        user_id=admin.id,
        action="admin_update_user",
        details=f"Admin updated user {user.username} (Role: {user.role}, Active: {user.is_active})"
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": f"User {user.username} updated successfully."}

@router.get("/diagnostics")
def get_system_diagnostics(admin: User = Depends(require_admin_user), db: Session = Depends(get_db)):
    """Admin-only deep system diagnostics and telemetry overview."""
    gemini = GeminiProvider()
    bhashini = BhashiniTranslationProvider()

    # DB Connection
    db_status = "healthy"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unhealthy"

    total_users = db.query(User).count()
    total_sessions = db.query(ChatSession).count()
    total_messages = db.query(ChatMessage).count()
    total_sources = db.query(SourceDocument).count()
    total_audit = db.query(AuditLog).count()
    chunk_count = len(chroma_adapter.chunks)

    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "database": {
            "status": db_status,
            "engine": "SQLite / PostgreSQL Unified ORM",
            "total_users": total_users,
            "total_conversations": total_sessions,
            "total_messages": total_messages,
            "total_audit_logs": total_audit,
            "registered_statutory_sources": total_sources
        },
        "vector_store": {
            "status": "healthy" if chunk_count > 0 else "empty",
            "indexed_statutory_chunks": chunk_count,
            "embedding_model": "All-MiniLM-L6-v2 / Hybrid Lexical Matcher"
        },
        "llm_provider": {
            "name": gemini.get_provider_name() if gemini.is_available() else "Offline Grounded Fallback Provider",
            "status": "online" if gemini.is_available() else "offline_fallback",
            "model": gemini.primary_model if gemini.is_available() else "Local Rule/Index Synthesizer"
        },
        "translation_engine": {
            "provider": "Bhashini Live API" if bhashini.is_available() else "Local Multilingual Statutory Layer",
            "supported_languages": 10
        },
        "knowledge_graph": {
            "driver": "Neo4j Active" if neo4j_adapter.driver else "Local In-Memory Entity Graph"
        }
    }
