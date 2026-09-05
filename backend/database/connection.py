import datetime
import os
import hashlib
import uuid
from sqlalchemy import (
    create_engine, Column, Integer, String, Text, DateTime,
    ForeignKey, Float, Boolean, JSON, text
)
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./ip_sakti.db")

engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def hash_password_helper(password: str) -> str:
    salt = uuid.uuid4().hex
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"{salt}:{key.hex()}"

# ==========================================
# 1. User & Access Control Models
# ==========================================

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False) # Startup Founder, Legal Researcher, Student, Farmer/Cultivator, Ayurveda Practitioner, MSME, Exporter, IP Professional/Attorney, Research Institution, Other, Admin
    description = Column(String(255), nullable=True)
    permissions = Column(Text, nullable=True) # JSON string of permissions list
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    users = relationship("User", back_populates="role_rel")


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="Startup Founder")
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)
    jurisdiction_pref = Column(String(50), default="Both") # India, International, Both
    permitted_jurisdictions = Column(Text, default='["India", "International"]') # JSON list
    preferred_language = Column(String(10), default="en") # en, hi, bn, ta, te, mr, gu, kn, ml, pa
    explain_mode = Column(String(50), default="Beginner") # Beginner, Detailed, Practical
    daily_query_limit = Column(Integer, default=100)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    role_rel = relationship("Role", back_populates="users")
    sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")
    saved_reports = relationship("SavedReport", back_populates="user")


# ==========================================
# 2. Conversation & Chat Models
# ==========================================

class ChatSession(Base):
    __tablename__ = "chat_sessions"
    
    id = Column(String(64), primary_key=True, index=True) # UUID
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    title = Column(String(255), default="New Consultation")
    jurisdiction = Column(String(50), default="India") # India, International, Compare
    language = Column(String(10), default="en") # en, hi, ta, te, etc.
    pinned = Column(Boolean, default=False)
    is_archived = Column(Boolean, default=False)
    summary = Column(Text, nullable=True) # Compact multi-turn memory summary
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="sessions")
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(64), ForeignKey("chat_sessions.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False) # user / assistant
    content = Column(Text, nullable=False)
    
    # RAG & Legal metadata
    jurisdiction = Column(String(50), default="India")
    intent = Column(String(100), nullable=True)
    citations = Column(Text, nullable=True) # JSON list of verified Citation objects
    explainability = Column(Text, nullable=True) # JSON explainability summary
    confidence = Column(Float, nullable=True)
    confidence_breakdown = Column(Text, nullable=True) # JSON breakdown of scoring terms
    confidence_label = Column(String(100), default="Strong Official Evidence")
    timeline = Column(Text, nullable=True) # JSON timeline list
    latency_ms = Column(Float, nullable=True)
    abs_required = Column(Boolean, default=False)
    escalation_action = Column(String(50), default="normal") # normal, caution, recommend_expert, abstain
    caution_message = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    session = relationship("ChatSession", back_populates="messages")


# ==========================================
# 3. Legal Corpus & Source Management Models
# ==========================================

class SourceDocument(Base):
    __tablename__ = "source_documents"

    id = Column(String(100), primary_key=True, index=True) # doc_key e.g. "patents_act_1970"
    title = Column(String(255), nullable=False)
    authority = Column(String(255), nullable=False)
    jurisdiction = Column(String(50), nullable=False) # India / International
    source_url = Column(String(500), nullable=False)
    document_type = Column(String(100), default="Primary Statutory Act")
    reliability_rank = Column(String(100), default="Official Government Statutory Source")
    version = Column(String(100), default="Current")
    verification_status = Column(String(50), default="VERIFIED") # VERIFIED, REVIEW_REQUIRED, ARCHIVED
    last_verified = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="source_doc", cascade="all, delete-orphan")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(150), primary_key=True, index=True) # e.g. "patents_act_1970_3_0"
    document_id = Column(String(100), ForeignKey("source_documents.id"), nullable=False)
    section_title = Column(String(255), nullable=False)
    statutory_identifier = Column(String(100), nullable=True) # e.g. "Section 3(p)"
    content = Column(Text, nullable=False)
    jurisdiction = Column(String(50), nullable=False)
    authority_weight = Column(Float, default=1.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    source_doc = relationship("SourceDocument", back_populates="chunks")


class Citation(Base):
    __tablename__ = "citations"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("chat_messages.id"), nullable=True)
    document_title = Column(String(255), nullable=False)
    authority = Column(String(255), nullable=False)
    section = Column(String(255), nullable=False)
    page_or_paragraph = Column(String(50), nullable=True)
    source_url = Column(String(500), nullable=False)
    jurisdiction = Column(String(50), nullable=False)
    source_type = Column(String(100), nullable=True)
    excerpt = Column(Text, nullable=True)
    last_verified = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


# ==========================================
# 4. Research Query Telemetry & Audit Models
# ==========================================

class ResearchQuery(Base):
    __tablename__ = "research_queries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    session_id = Column(String(64), nullable=True)
    query_text = Column(Text, nullable=False)
    original_language = Column(String(10), default="en")
    detected_intent = Column(String(100), nullable=True)
    jurisdiction_queried = Column(String(50), default="India")
    confidence_score = Column(Float, nullable=True)
    escalation_status = Column(String(50), default="normal")
    retrieved_chunk_ids = Column(Text, nullable=True) # JSON list
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    session_id = Column(String(64), nullable=True)
    action = Column(String(100), nullable=False) # "user_query", "auth_login", "flagged_injection", "pdf_export", "source_update"
    query_sanitized = Column(Text, nullable=True)
    flagged_injection = Column(Boolean, default=False)
    details = Column(Text, nullable=True) # JSON details
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="audit_logs")


# ==========================================
# 5. Saved Reports & Knowledge Graph Models
# ==========================================

class SavedReport(Base):
    __tablename__ = "saved_reports"
    
    id = Column(String(64), primary_key=True, index=True) # UUID
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    session_id = Column(String(64), nullable=True)
    title = Column(String(255), nullable=False)
    query = Column(Text, nullable=False)
    jurisdiction = Column(String(50), default="India")
    compliance_category = Column(String(100), nullable=True)
    confidence_score = Column(Float, nullable=True)
    content_markdown = Column(Text, nullable=True)
    citations_json = Column(Text, nullable=True)
    report_json = Column(Text, nullable=True)
    file_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="saved_reports")


class KnowledgeEntity(Base):
    __tablename__ = "knowledge_entities"

    id = Column(String(100), primary_key=True, index=True) # e.g. "Triphala", "Section 3(p)"
    name = Column(String(255), nullable=False)
    label = Column(String(100), nullable=False) # Herb, Formulation, Act, Rule, Authority, Treaty
    group_name = Column(String(50), nullable=False) # herb, formulation, act, rule, authority, treaty
    jurisdiction = Column(String(50), default="India")
    description = Column(Text, nullable=True)
    properties = Column(Text, nullable=True) # JSON attributes
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class KnowledgeRelationship(Base):
    __tablename__ = "knowledge_relationships"

    id = Column(Integer, primary_key=True, index=True)
    source_entity_id = Column(String(100), ForeignKey("knowledge_entities.id"), nullable=False)
    target_entity_id = Column(String(100), ForeignKey("knowledge_entities.id"), nullable=False)
    relationship_type = Column(String(100), nullable=False) # USED_IN, GOVERNED_BY, PART_OF, ADMINISTERED_BY, ALIGNED_WITH
    properties = Column(Text, nullable=True) # JSON attributes
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


# ==========================================
# Database Initialization & Session Helper
# ==========================================

def _auto_migrate_sqlite_columns():
    """Dynamically ensures all expected columns exist in SQLite database."""
    if "sqlite" not in DATABASE_URL:
        return
    db = SessionLocal()
    try:
        # Check users table columns
        res = db.execute(text("PRAGMA table_info(users)")).fetchall()
        existing_cols = {row[1] for row in res}
        if existing_cols:
            if "full_name" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN full_name VARCHAR(255)"))
            if "email" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN email VARCHAR(255)"))
            if "password_hash" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
            if "role" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(100) DEFAULT 'Startup Founder'"))
            if "jurisdiction_pref" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN jurisdiction_pref VARCHAR(50) DEFAULT 'Both'"))
            if "permitted_jurisdictions" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN permitted_jurisdictions TEXT DEFAULT '[\"India\", \"International\"]'"))
            if "preferred_language" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN preferred_language VARCHAR(10) DEFAULT 'en'"))
            if "role_id" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN role_id INTEGER REFERENCES roles(id)"))
            if "explain_mode" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN explain_mode VARCHAR(50) DEFAULT 'Beginner'"))
            if "daily_query_limit" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN daily_query_limit INTEGER DEFAULT 100"))
            if "is_active" not in existing_cols:
                db.execute(text("ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT 1"))
            db.commit()

        # Check chat_sessions table columns
        res_sess = db.execute(text("PRAGMA table_info(chat_sessions)")).fetchall()
        existing_sess_cols = {row[1] for row in res_sess}
        if existing_sess_cols:
            if "user_id" not in existing_sess_cols:
                db.execute(text("ALTER TABLE chat_sessions ADD COLUMN user_id INTEGER"))
            if "is_archived" not in existing_sess_cols:
                db.execute(text("ALTER TABLE chat_sessions ADD COLUMN is_archived BOOLEAN DEFAULT 0"))
            if "pinned" not in existing_sess_cols:
                db.execute(text("ALTER TABLE chat_sessions ADD COLUMN pinned BOOLEAN DEFAULT 0"))
            if "summary" not in existing_sess_cols:
                db.execute(text("ALTER TABLE chat_sessions ADD COLUMN summary TEXT"))
            if "updated_at" not in existing_sess_cols:
                db.execute(text("ALTER TABLE chat_sessions ADD COLUMN updated_at DATETIME"))
            db.commit()

        # Check chat_messages table columns
        res_msg = db.execute(text("PRAGMA table_info(chat_messages)")).fetchall()
        existing_msg_cols = {row[1] for row in res_msg}
        if existing_msg_cols:
            if "jurisdiction" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN jurisdiction VARCHAR(50) DEFAULT 'India'"))
            if "intent" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN intent VARCHAR(100)"))
            if "citations" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN citations TEXT"))
            if "explainability" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN explainability TEXT"))
            if "confidence" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN confidence FLOAT"))
            if "confidence_breakdown" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN confidence_breakdown TEXT"))
            if "confidence_label" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN confidence_label VARCHAR(100)"))
            if "timeline" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN timeline TEXT"))
            if "latency_ms" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN latency_ms FLOAT"))
            if "abs_required" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN abs_required BOOLEAN DEFAULT 0"))
            if "escalation_action" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN escalation_action VARCHAR(50) DEFAULT 'normal'"))
            if "caution_message" not in existing_msg_cols:
                db.execute(text("ALTER TABLE chat_messages ADD COLUMN caution_message TEXT"))
            db.commit()

        # Check saved_reports table columns
        res_rep = db.execute(text("PRAGMA table_info(saved_reports)")).fetchall()
        existing_rep_cols = {row[1] for row in res_rep}
        if existing_rep_cols:
            if "user_id" not in existing_rep_cols:
                db.execute(text("ALTER TABLE saved_reports ADD COLUMN user_id INTEGER"))
            if "content_markdown" not in existing_rep_cols:
                db.execute(text("ALTER TABLE saved_reports ADD COLUMN content_markdown TEXT"))
            if "citations_json" not in existing_rep_cols:
                db.execute(text("ALTER TABLE saved_reports ADD COLUMN citations_json TEXT"))
            db.commit()

        # Check audit_logs table columns
        res_aud = db.execute(text("PRAGMA table_info(audit_logs)")).fetchall()
        existing_aud_cols = {row[1] for row in res_aud}
        if existing_aud_cols:
            if "user_id" not in existing_aud_cols:
                db.execute(text("ALTER TABLE audit_logs ADD COLUMN user_id INTEGER"))
            if "details" not in existing_aud_cols:
                db.execute(text("ALTER TABLE audit_logs ADD COLUMN details TEXT"))
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"Migration notice: {e}")
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
    _auto_migrate_sqlite_columns()
    _seed_initial_roles_and_sources()

def _seed_initial_roles_and_sources():
    """Seeds default roles, admin user, and statutory source records if table is empty."""
    db = SessionLocal()
    try:
        # 1. Seed Comprehensive Roles
        if db.query(Role).count() == 0:
            roles = [
                Role(name="Startup Founder", description="Ayurveda startup entrepreneur seeking regulatory and IP pathways."),
                Role(name="Legal Researcher", description="Intellectual property analyst / patent attorney."),
                Role(name="Student", description="Academic student studying traditional knowledge or law."),
                Role(name="Farmer/Cultivator", description="Agricultural grower / cultivator of medicinal botanical herbs."),
                Role(name="Ayurveda Practitioner", description="Registered Vaidya / AYUSH medical practitioner."),
                Role(name="MSME", description="Small & Medium Enterprise manufacturing AYUSH formulations."),
                Role(name="Exporter", description="International trader exporting Ayurvedic products."),
                Role(name="IP Professional/Attorney", description="Registered Patent Agent / Trademark Attorney."),
                Role(name="Research Institution", description="CSIR / CCRAS / Academic R&D institution."),
                Role(name="Other", description="General user seeking regulatory guidance."),
                Role(name="Admin", description="Platform administrator managing users, sources, and audit logs.")
            ]
            db.add_all(roles)
            db.commit()

        # 2. Seed Default Administrator if no users exist
        if db.query(User).count() == 0:
            admin_user = User(
                full_name="Platform Administrator",
                username="admin",
                email="admin@ipsakti.gov.in",
                password_hash=hash_password_helper("Admin@IPSAKTI2026"),
                role="Admin",
                jurisdiction_pref="Both",
                permitted_jurisdictions='["India", "International"]',
                preferred_language="en",
                explain_mode="Detailed",
                daily_query_limit=1000,
                is_active=True,
                is_admin=True
            )
            db.add(admin_user)
            db.commit()

        # 3. Seed Source Documents from manifest if available
        if db.query(SourceDocument).count() == 0:
            import json
            from pathlib import Path
            manifest_p = Path(__file__).resolve().parent.parent / "legal_corpus" / "corpus_manifest.json"
            if manifest_p.exists():
                with open(manifest_p, "r", encoding="utf-8") as f:
                    manifest_data = json.load(f)
                for doc_key, info in manifest_data.items():
                    sd = SourceDocument(
                        id=doc_key,
                        title=info.get("document", doc_key),
                        authority=info.get("authority", "Official Authority"),
                        jurisdiction=info.get("jurisdiction", "India"),
                        source_url=info.get("source_url", "https://www.indiacode.nic.in"),
                        document_type=info.get("document_type", "Primary Statutory Act"),
                        reliability_rank=info.get("reliability_rank", "Official Government Statutory Source"),
                        version=info.get("version", "Current"),
                        verification_status=info.get("verification_status", "VERIFIED")
                    )
                    db.add(sd)
                db.commit()
    except Exception as e:
        db.rollback()
        print(f"Error seeding DB: {e}")
    finally:
        db.close()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
