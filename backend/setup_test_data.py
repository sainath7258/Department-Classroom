import sys
from pathlib import Path
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app.models import User
from app.services.auth_service import hash_password

def setup_test_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Create a test faculty
        faculty = db.query(User).filter(User.email == "faculty@test.com").first()
        if not faculty:
            faculty = User(
                full_name="Dr. Smith",
                email="faculty@test.com",
                password_hash=hash_password("password123"),
                role="faculty",
                department="Computer Science",
                roll_or_emp_id="EMP001"
            )
            db.add(faculty)
        
        # Create a test student
        student = db.query(User).filter(User.email == "student@test.com").first()
        if not student:
            student = User(
                full_name="Alice Johnson",
                email="student@test.com",
                password_hash=hash_password("password123"),
                role="student",
                department="Computer Science",
                roll_or_emp_id="CS101"
            )
            db.add(student)
        
        db.commit()
        print("Test data created successfully.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    setup_test_data()
