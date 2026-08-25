import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.database.connection import init_db, get_db
from backend.api import auth, chat, wizards, graph, version
from sqlalchemy.orm import Session
from pathlib import Path

app = FastAPI(
    title="IP-SAKTI Sahayak Backend",
    description="Government-grade Legal & Regulatory Compliance Intelligence Platform for Ayurveda",
    version="1.0.0"
)

# CORS Policy
allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = [org.strip() for org in allowed_origins_str.split(",") if org.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database schemas
@app.on_event("startup")
def startup_event():
    init_db()

# Include Routers
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(wizards.router)
app.include_router(graph.router)
app.include_router(version.router)

# Serve Reports Static Assets
REPORTS_DIR = Path(__file__).parent / "demo" / "sample_reports"
REPORTS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/reports", StaticFiles(directory=str(REPORTS_DIR)), name="reports")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "IP-SAKTI Sahayak API Server",
        "jurisdictions": ["India", "International"],
        "demo_mode": os.getenv("GEMINI_API_KEY") == "" or os.getenv("FORCE_DEMO_MODE", "false").lower() == "true"
    }

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_connected = "unavailable"
    mode = "rag_fallback"
    
    if gemini_key:
        try:
            from google import genai
            client = genai.Client(api_key=gemini_key)
            client.models.get(model="gemini-2.5-flash")
            gemini_connected = "connected"
            mode = "ai"
        except Exception:
            gemini_connected = "unavailable"
            mode = "rag_fallback"
            
    from backend.adapters.chroma import chroma_adapter
    rag_ready = "ready" if len(chroma_adapter.chunks) > 0 else "not_ready"
    
    db_ready = "ready"
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
    except Exception:
        db_ready = "not_ready"
        
    status = "ok" if (gemini_connected == "connected" and rag_ready == "ready" and db_ready == "ready") else "degraded"
    
    return {
        "status": status,
        "gemini": gemini_connected,
        "rag": rag_ready,
        "database": db_ready,
        "mode": mode
    }
