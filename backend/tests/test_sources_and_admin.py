import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.database.connection import Base, SourceDocument, init_db, get_db
from backend.api.sources import get_all_sources, update_source_status, SourceUpdateRequest

DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    # Seed sample source
    sd = SourceDocument(
        id="patents_act_1970",
        title="Patents Act, 1970",
        authority="CGPDTM",
        jurisdiction="India",
        source_url="https://www.indiacode.nic.in",
        document_type="Primary Statutory Act",
        reliability_rank="Official Government Statutory Source",
        version="2024",
        verification_status="VERIFIED"
    )
    db.add(sd)
    db.commit()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

def test_get_sources_india(db_session):
    sources = get_all_sources(jurisdiction="India", db=db_session)
    assert len(sources) > 0
    assert sources[0]["jurisdiction"] == "India"
    assert sources[0]["verification_status"] == "VERIFIED"

def test_update_source_status(db_session):
    req = SourceUpdateRequest(verification_status="REVIEW_REQUIRED", notes="Annual statutory review")
    res = update_source_status("patents_act_1970", req, db=db_session)
    assert res["verification_status"] == "REVIEW_REQUIRED"
    
    # Revert to verified
    req2 = SourceUpdateRequest(verification_status="VERIFIED", notes="Verified against India Code")
    res2 = update_source_status("patents_act_1970", req2, db=db_session)
    assert res2["verification_status"] == "VERIFIED"
