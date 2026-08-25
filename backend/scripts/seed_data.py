import hashlib
import uuid
from backend.database.connection import SessionLocal, User, init_db

def get_password_hash(password: str) -> str:
    salt = uuid.uuid4().hex
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"{salt}:{key.hex()}"

def seed_database():
    print("Initializing Database tables...")
    init_db()
    
    db = SessionLocal()
    try:
        demo_username = "sih_judge"
        existing = db.query(User).filter(User.username == demo_username).first()
        if not existing:
            print(f"Creating default demo user: {demo_username}")
            hashed_pwd = get_password_hash("ayush_sakti")
            default_user = User(
                username=demo_username,
                password_hash=hashed_pwd,
                role="Startup Founder",
                explain_mode="Startup Founder"
            )
            db.add(default_user)
            db.commit()
            print("Database seeded successfully! Credentials: username='sih_judge', password='ayush_sakti'")
        else:
            print("Demo user already exists, seeding skipped.")
    except Exception as e:
        print(f"Seeding failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
