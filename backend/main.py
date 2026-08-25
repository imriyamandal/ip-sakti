import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.database.connection import init_db
from backend.api import auth, chat, wizards, graph, version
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
