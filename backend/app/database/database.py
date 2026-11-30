"""
SQLAlchemy database setup.
Database file: backend/data/interview_copilot.db
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

# Ensure data directory exists
os.makedirs("data", exist_ok=True)

# Create SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # Required for SQLite
    echo=False,
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base for models
Base = declarative_base()


def init_db():
    """Create all tables in the database and ensure schema migrations."""
    from app.models import models  # noqa: F401 - ensures models are registered
    Base.metadata.create_all(bind=engine)

    # Automatic schema migration for existing SQLite databases
    from sqlalchemy import inspect, text
    inspector = inspect(engine)
    if "interview_sessions" in inspector.get_table_names():
        columns = [c["name"] for c in inspector.get_columns("interview_sessions")]
        if "target_skill" not in columns:
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN target_skill VARCHAR(100);"))
                conn.commit()
                print("Migrated interview_sessions: added target_skill column.")
        if "skill_focus_type" not in columns:
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN skill_focus_type VARCHAR(50);"))
                conn.commit()
                print("Migrated interview_sessions: added skill_focus_type column.")

    print(f"Database location: {os.path.abspath('data/interview_copilot.db')}")


def get_db():
    """Provide a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
