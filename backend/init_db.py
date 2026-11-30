"""
Database Initialization Script for AI Interview Copilot.
Creates the SQLite database at backend/data/interview_copilot.db
and initializes all tables.
"""
import os
import sys

# Ensure backend root is in python path
sys.path.insert(0, os.path.dirname(__file__))

from app.database.database import init_db, engine
from app.models.models import Base

if __name__ == "__main__":
    print("=" * 60)
    print("AI Interview Copilot - Local Database Initializer")
    print("=" * 60)
    db_file = os.path.abspath("data/interview_copilot.db")
    print(f"Target Database: {db_file}")

    os.makedirs("data", exist_ok=True)
    os.makedirs("uploads", exist_ok=True)

    print("Creating all database tables...")
    Base.metadata.create_all(bind=engine)

    print("\nTables successfully created:")
    for table_name in Base.metadata.tables.keys():
        print(f"  [OK] {table_name}")

    print("\nLocal SQLite database ready!")
    print(f"File location: {db_file}")
    print("=" * 60)
