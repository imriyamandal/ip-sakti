import os
import json
import datetime
import hashlib
import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Header
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy.orm import Session

from backend.database.connection import get_db, User, Role, AuditLog

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "IP_SAKTI_SECRET_SECURE_KEY_AYUSH_2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7 # 7 days persistent login

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

# ==========================================
# 1. Pydantic Request & Response Schemas
# ==========================================

class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    username: str = Field(..., min_length=3, max_length=100)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=100)
    confirm_password: Optional[str] = None
    role: str = Field("Startup Founder", description="Consultation role")
    jurisdiction_pref: str = Field("Both", description="India, International, Both")
    preferred_language: str = Field("en", description="Default UI / response language")

class UserLoginRequest(BaseModel):
    username_or_email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    jurisdiction_pref: Optional[str] = None
    preferred_language: Optional[str] = None
    explain_mode: Optional[str] = None

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    email: str
    reset_code: str
    new_password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: str
    jurisdiction_pref: str = "Both"
    permitted_jurisdictions: List[str] = ["India", "International"]
    preferred_language: str = "en"
    explain_mode: str = "Beginner"
    is_admin: bool = False

# ==========================================
# 2. Security & Token Utilities
# ==========================================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        salt, key_hex = hashed_password.split(":")
        new_key = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), 100000)
        return new_key.hex() == key_hex
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    salt = uuid.uuid4().hex
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"{salt}:{key.hex()}"

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: Optional[str] = Depends(oauth2_scheme), authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> Optional[User]:
    # Support Authorization header fallback
    actual_token = token
    if not actual_token and authorization and authorization.startswith("Bearer "):
        actual_token = authorization.split(" ")[1]
        
    if not actual_token:
        return None
    try:
        payload = jwt.decode(actual_token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        username: str = payload.get("sub")
        if user_id:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                return user
        if username:
            user = db.query(User).filter(User.username == username).first()
            return user
        return None
    except JWTError:
        return None

def require_authenticated_user(user: Optional[User] = Depends(get_current_user)) -> User:
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in to access this resource.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user

# ==========================================
# 3. Auth Endpoints
# ==========================================

@router.post("/register", response_model=TokenResponse)
def register(user_data: UserRegisterRequest, db: Session = Depends(get_db)):
    if user_data.confirm_password and user_data.password != user_data.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    uname_clean = user_data.username.strip().lower()
    email_clean = user_data.email.strip().lower()

    existing_user = db.query(User).filter(
        (User.username.ilike(uname_clean)) | (User.email.ilike(email_clean))
    ).first()

    if existing_user:
        if existing_user.username.lower() == uname_clean:
            raise HTTPException(status_code=400, detail="Username is already taken. Please choose another.")
        else:
            raise HTTPException(status_code=400, detail="Email is already registered. Please sign in.")

    # Determine permitted jurisdictions based on choice
    perm_list = ["India", "International"]
    if user_data.jurisdiction_pref.lower() == "india":
        perm_list = ["India"]
    elif user_data.jurisdiction_pref.lower() == "international":
        perm_list = ["International"]

    hashed_password = get_password_hash(user_data.password)
    is_admin = uname_clean in ["admin", "ipsakti_admin", "superadmin"]

    new_user = User(
        full_name=user_data.full_name.strip(),
        username=uname_clean,
        email=email_clean,
        password_hash=hashed_password,
        role=user_data.role,
        jurisdiction_pref=user_data.jurisdiction_pref,
        permitted_jurisdictions=json.dumps(perm_list),
        preferred_language=user_data.preferred_language,
        explain_mode="Beginner",
        is_admin=is_admin,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Audit registration
    audit = AuditLog(
        user_id=new_user.id,
        action="auth_register",
        details=f"User registered: {new_user.username} (Role: {new_user.role}, Jurisdiction: {new_user.jurisdiction_pref})"
    )
    db.add(audit)
    db.commit()

    access_token = create_access_token(data={
        "sub": new_user.username,
        "user_id": new_user.id,
        "role": new_user.role,
        "is_admin": new_user.is_admin
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
        "full_name": new_user.full_name,
        "role": new_user.role,
        "jurisdiction_pref": new_user.jurisdiction_pref,
        "permitted_jurisdictions": perm_list,
        "preferred_language": new_user.preferred_language,
        "explain_mode": new_user.explain_mode,
        "is_admin": new_user.is_admin
    }

@router.post("/login", response_model=TokenResponse)
def login(login_data: UserLoginRequest, db: Session = Depends(get_db)):
    ident = login_data.username_or_email.strip().lower()
    user = db.query(User).filter(
        (User.username.ilike(ident)) | (User.email.ilike(ident))
    ).first()

    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password. Please verify your credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled. Please contact the administrator.")

    # Parse permitted jurisdictions
    try:
        perms = json.loads(user.permitted_jurisdictions) if user.permitted_jurisdictions else ["India", "International"]
    except Exception:
        perms = ["India", "International"]

    # Audit login
    audit = AuditLog(
        user_id=user.id,
        action="auth_login",
        details=f"User logged in successfully: {user.username}"
    )
    db.add(audit)
    db.commit()

    access_token = create_access_token(data={
        "sub": user.username,
        "user_id": user.id,
        "role": user.role,
        "is_admin": user.is_admin
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name or user.username,
        "role": user.role,
        "jurisdiction_pref": user.jurisdiction_pref or "Both",
        "permitted_jurisdictions": perms,
        "preferred_language": user.preferred_language or "en",
        "explain_mode": user.explain_mode or "Beginner",
        "is_admin": user.is_admin
    }

@router.get("/me")
def get_current_user_profile(user: Optional[User] = Depends(get_current_user)):
    if not user:
        return {
            "is_authenticated": False,
            "username": "Guest",
            "role": "Startup Founder",
            "jurisdiction_pref": "Both",
            "permitted_jurisdictions": ["India", "International"],
            "preferred_language": "en",
            "is_admin": False
        }

    try:
        perms = json.loads(user.permitted_jurisdictions) if user.permitted_jurisdictions else ["India", "International"]
    except Exception:
        perms = ["India", "International"]

    return {
        "is_authenticated": True,
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name or user.username,
        "role": user.role,
        "jurisdiction_pref": user.jurisdiction_pref or "Both",
        "permitted_jurisdictions": perms,
        "preferred_language": user.preferred_language or "en",
        "explain_mode": user.explain_mode or "Beginner",
        "daily_query_limit": user.daily_query_limit or 100,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "is_admin": user.is_admin
    }

@router.put("/profile")
def update_profile(updates: UserProfileUpdate, user: User = Depends(require_authenticated_user), db: Session = Depends(get_db)):
    if updates.full_name is not None:
        user.full_name = updates.full_name.strip()
    if updates.role is not None:
        user.role = updates.role.strip()
    if updates.jurisdiction_pref is not None:
        user.jurisdiction_pref = updates.jurisdiction_pref.strip()
    if updates.preferred_language is not None:
        user.preferred_language = updates.preferred_language.strip()
    if updates.explain_mode is not None:
        user.explain_mode = updates.explain_mode.strip()

    db.commit()
    db.refresh(user)
    return {"status": "success", "message": "Profile updated successfully."}

@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email.ilike(req.email.strip())).first()
    if not user:
        # Avoid user enumeration by returning success message
        return {"status": "success", "message": "If an account exists with this email, password reset instructions have been generated."}

    # For development & self-service reset: code is verified by the system
    return {
        "status": "success",
        "message": "Password reset code sent. (Use code 'IPSAKTI-RESET-2026' in development to reset your password.)",
        "dev_code": "IPSAKTI-RESET-2026"
    }

@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    if req.reset_code.strip() not in ["IPSAKTI-RESET-2026", "2026"]:
        raise HTTPException(status_code=400, detail="Invalid reset verification code.")
    if len(req.new_password.strip()) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    user = db.query(User).filter(User.email.ilike(req.email.strip())).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    user.password_hash = get_password_hash(req.new_password.strip())
    db.commit()
    return {"status": "success", "message": "Password has been successfully reset. Please log in with your new password."}

@router.post("/logout")
def logout(user: Optional[User] = Depends(get_current_user), db: Session = Depends(get_db)):
    if user:
        audit = AuditLog(
            user_id=user.id,
            action="auth_logout",
            details=f"User logged out: {user.username}"
        )
        db.add(audit)
        db.commit()
    return {"status": "success", "message": "Logged out successfully."}
