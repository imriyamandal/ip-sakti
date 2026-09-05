import pytest
import json
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.database.connection import Base, User, ChatSession, ChatMessage, hash_password_helper
from backend.api.auth import (
    register, login, get_current_user,
    UserRegisterRequest, UserLoginRequest, verify_password
)
from backend.api.chat import (
    post_chat, get_chat_sessions, get_chat_session_messages,
    toggle_pin_chat_session, rename_chat_session, delete_chat_session,
    ChatRequest, SessionRenameRequest
)
from fastapi import HTTPException

# Test in-memory DB
DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)

def test_user_registration_and_hashing(db):
    req = UserRegisterRequest(
        full_name="Riya Sharma",
        username="riya_founder",
        email="riya@example.com",
        password="SecurePassword2026",
        confirm_password="SecurePassword2026",
        role="Startup Founder",
        jurisdiction_pref="Both",
        preferred_language="en"
    )
    res = register(req, db=db)
    
    assert res["username"] == "riya_founder"
    assert res["email"] == "riya@example.com"
    assert res["role"] == "Startup Founder"
    assert "access_token" in res

    user_db = db.query(User).filter(User.username == "riya_founder").first()
    assert user_db is not None
    assert user_db.password_hash != "SecurePassword2026" # Plaintext NEVER stored
    assert ":" in user_db.password_hash # Salted hash
    assert verify_password("SecurePassword2026", user_db.password_hash) is True

def test_login_with_email_and_username(db):
    req = UserRegisterRequest(
        full_name="Dr. Anil Vaidya",
        username="anil_vaidya",
        email="anil@ayush.org",
        password="VaidyaPass123!",
        confirm_password="VaidyaPass123!",
        role="Ayurveda Practitioner"
    )
    register(req, db=db)

    # Login with username
    login_user = login(UserLoginRequest(username_or_email="anil_vaidya", password="VaidyaPass123!"), db=db)
    assert login_user["username"] == "anil_vaidya"
    assert login_user["role"] == "Ayurveda Practitioner"

    # Login with email
    login_email = login(UserLoginRequest(username_or_email="anil@ayush.org", password="VaidyaPass123!"), db=db)
    assert login_email["username"] == "anil_vaidya"

def test_user_chat_isolation(db):
    # Register User A
    user_a_res = register(UserRegisterRequest(
        full_name="Alice Founder", username="alice", email="alice@test.com", password="passwordA123", role="Startup Founder"
    ), db=db)
    user_a = db.query(User).filter(User.username == "alice").first()

    # Register User B
    user_b_res = register(UserRegisterRequest(
        full_name="Bob Legal", username="bob", email="bob@test.com", password="passwordB123", role="Legal Researcher"
    ), db=db)
    user_b = db.query(User).filter(User.username == "bob").first()

    # User A creates a chat
    chat_a = post_chat(
        ChatRequest(query="Can I patent my herbal formulation?", jurisdiction="India"),
        request=None,
        user=user_a,
        db=db
    )
    session_a_id = chat_a["session_id"]

    # User B creates a chat
    chat_b = post_chat(
        ChatRequest(query="Explain CDSCO Rule 158-B", jurisdiction="India"),
        request=None,
        user=user_b,
        db=db
    )
    session_b_id = chat_b["session_id"]

    # Verify User A history contains only session A
    hist_a = get_chat_sessions(user=user_a, db=db)
    all_a_ids = [s["id"] for s in hist_a["all"]]
    assert session_a_id in all_a_ids
    assert session_b_id not in all_a_ids # Bob's chat NEVER visible to Alice

    # Verify User B history contains only session B
    hist_b = get_chat_sessions(user=user_b, db=db)
    all_b_ids = [s["id"] for s in hist_b["all"]]
    assert session_b_id in all_b_ids
    assert session_a_id not in all_b_ids # Alice's chat NEVER visible to Bob

    # Verify User B cannot access User A's session messages directly (IDOR Defense)
    with pytest.raises(HTTPException) as exc_info:
        get_chat_session_messages(session_id=session_a_id, user=user_b, db=db)
    assert exc_info.value.status_code == 403

def test_pinned_and_rename_chat(db):
    user = User(
        full_name="Test User", username="tester", email="test@test.com", password_hash=hash_password_helper("pass123"), role="Startup Founder"
    )
    db.add(user)
    db.commit()

    chat = post_chat(ChatRequest(query="Triphala patentability inquiry"), request=None, user=user, db=db)
    sess_id = chat["session_id"]

    # Toggle Pin
    pin_res = toggle_pin_chat_session(sess_id, user=user, db=db)
    assert pin_res["pinned"] is True

    # Check history category
    hist = get_chat_sessions(user=user, db=db)
    assert len(hist["pinned"]) == 1
    assert hist["pinned"][0]["id"] == sess_id

    # Rename
    rename_res = rename_chat_session(sess_id, SessionRenameRequest(title="Triphala IP Strategy"), user=user, db=db)
    assert rename_res["new_title"] == "Triphala IP Strategy"
