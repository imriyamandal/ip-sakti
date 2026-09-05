import os
from pathlib import Path
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.database.connection import init_db, get_db
from backend.api import auth, chat, wizards, graph, version, sources, audit, admin
from backend.adapters.chroma import chroma_adapter
from backend.adapters.neo4j import neo4j_adapter
from backend.adapters.providers import GeminiProvider, BhashiniTranslationProvider

app = FastAPI(
    title="IP-SAKTI SAHAYAK API",
    description="Multilingual AI-Powered Regulatory Intelligence Platform for Ayurveda, Traditional Knowledge, and ABS Compliance",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ==========================================
# 1. CORS Configuration
# ==========================================

allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = [org.strip() for org in allowed_origins_str.split(",") if org.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# 2. Database Schema Startup
# ==========================================

@app.on_event("startup")
def startup_event():
    init_db()

# ==========================================
# 3. Register API Routers
# ==========================================

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(chat.router)
app.include_router(wizards.router)
app.include_router(graph.router)
app.include_router(sources.router)
app.include_router(audit.router)
app.include_router(version.router)

# Serve Exported Reports
REPORTS_DIR = Path(__file__).resolve().parent / "demo" / "sample_reports"
REPORTS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/reports", StaticFiles(directory=str(REPORTS_DIR)), name="reports")

# ==========================================
# 4. Root & Health Endpoints
# ==========================================

@app.get("/")
def read_root():
    gemini = GeminiProvider()
    return {
        "status": "online",
        "system": "IP-SAKTI SAHAYAK — Multilingual Regulatory Intelligence Platform",
        "version": "2.0.0",
        "jurisdictions_supported": ["India", "International", "Compare"],
        "languages_supported": ["en", "hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa"],
        "gemini_status": "configured" if gemini.is_available() else "demo_fallback",
        "docs": "/docs"
    }

def _check_system_health(db: Session) -> dict:
    gemini = GeminiProvider()
    bhashini = BhashiniTranslationProvider()
    
    # 1. Database Health
    db_status = "healthy"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unhealthy"

    # 2. Vector Store Health
    chunk_count = len(chroma_adapter.chunks)
    vector_store_status = "healthy" if chunk_count > 0 else "empty_index"

    # 3. LLM Provider Status
    llm_status = "available" if gemini.is_available() else "offline_fallback"

    # 4. Translation Status
    translation_status = "live_bhashini" if bhashini.is_available() else "local_dictionary_fallback"

    # 5. Graph DB Status
    graph_status = "neo4j_driver" if neo4j_adapter.driver else "local_graph_active"

    overall = "healthy" if db_status == "healthy" and vector_store_status == "healthy" else "degraded"

    return {
        "status": overall,
        "database": db_status,
        "vector_store": vector_store_status,
        "indexed_statutory_chunks": chunk_count,
        "llm_provider": llm_status,
        "translation_provider": translation_status,
        "knowledge_graph": graph_status,
        "mode": "live_ai" if gemini.is_available() else "offline_grounded_demo"
    }

@app.get("/api/health")
@app.get("/health")
def health_endpoint(db: Session = Depends(get_db)):
    """Health check endpoint required by Requirement 44."""
    return _check_system_health(db)

@app.get("/api/health/ready")
def health_ready_endpoint(db: Session = Depends(get_db)):
    """Readiness probe for Docker/Kubernetes."""
    health = _check_system_health(db)
    if health["status"] == "healthy":
        return JSONResponse(status_code=200, content={"ready": True, **health})
    return JSONResponse(status_code=503, content={"ready": False, **health})
