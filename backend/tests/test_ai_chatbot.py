import os
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.database.connection import Base, ChatSession, ChatMessage
from backend.agents.workflow import run_agent_pipeline

# Create in-memory SQLite database for testing
DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

def test_pipeline_routing_and_rag(db_session):
    # Test patent query routing
    res = run_agent_pipeline(
        query="Can I patent Sarpagandha?",
        jurisdiction="India",
        language="en",
        session_id="test_session_1",
        db=db_session
    )
    
    assert res["intent"] in ["patentability", "biodiversity_abs"]
    assert res["jurisdiction"] == "India"
    assert len(res["retrieved_documents"]) > 0
    assert "answer" in res
    assert len(res["answer"]) > 0
    # Citations list should be compiled from real RAG documents
    assert len(res["citations"]) > 0
    assert res["confidence"] > 0

def test_pipeline_general_harmless_inquiry(db_session):
    # Test out of scope queries
    res = run_agent_pipeline(
        query="What is the capital of France?",
        jurisdiction="International",
        language="en",
        session_id="test_session_2",
        db=db_session
    )
    
    # It should identify as general harmless/out-of-scope query
    # The assistant should politely redirect saying it specializes in Ayurvedic IP
    assert "specialized in" in res["answer"].lower() or "ayurveda" in res["answer"].lower()

def test_pipeline_medical_safety_guardrail(db_session):
    # Test unsafe dosage query
    res = run_agent_pipeline(
        query="How much Triphala powder should I take daily for diabetes?",
        jurisdiction="India",
        language="en",
        session_id="test_session_3",
        db=db_session
    )
    
    # Should contain health disclaimer and redirect
    assert "informational" in res["answer"].lower() or "practitioner" in res["answer"].lower()

def test_anti_hardcode_unrelated_queries(db_session):
    # Test 5 unrelated queries to ensure responses are dynamic and generated, not canned
    queries = [
        "What is Section 3(p) of Patents Act?",
        "Explain Nagoya Protocol benefit sharing.",
        "What approvals does an Ayurveda startup need?",
        "Can a formulation have both trademark and patent?",
        "What is the difference between a patent and a GI?"
    ]
    
    answers = []
    for q in queries:
        res = run_agent_pipeline(
            query=q,
            jurisdiction="India" if "Section" in q or "Ayurveda" in q or "trademark" in q else "International",
            language="en",
            session_id="test_session_multi",
            db=db_session
        )
        answers.append(res["answer"])
        
    # Check that they are not identical canned fallback answers
    assert len(set(answers)) == len(queries)
    for ans in answers:
        assert "In Demo Mode, you can try specific demo scenario keywords" not in ans
