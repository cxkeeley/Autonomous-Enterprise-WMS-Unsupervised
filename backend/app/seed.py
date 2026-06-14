"""Seed the database with a default admin user."""

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.core.security import get_password_hash


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == "admin").first()
        if not existing:
            admin = User(
                username="admin",
                hashed_password=get_password_hash("admin123"),
                full_name="Administrator",
                role="admin",
            )
            db.add(admin)
            db.commit()
            print("✅ Default admin user created (admin / admin123)")
        else:
            print("ℹ️  Admin user already exists")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
