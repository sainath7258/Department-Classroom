from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import LoginIn, RegisterIn, TokenOut, UserOut
from app.services.auth_service import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _register(payload: RegisterIn, role: str, db: Session) -> TokenOut:
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists")

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role=role,
        department=payload.department.strip(),
        roll_or_emp_id=payload.roll_or_emp_id.strip(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _token_response(user)


def _login(payload: LoginIn, expected_role: str, db: Session) -> TokenOut:
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if user.role != expected_role:
        if expected_role == "student":
            detail = "Access denied: Use the Faculty Portal"
        else:
            detail = "Access denied: Use the Student Portal"
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=detail)
    return _token_response(user)


def _token_response(user: User) -> TokenOut:
    token = create_access_token(user.id, user.role)
    return TokenOut(
        access_token=token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/student/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register_student(payload: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    return _register(payload, "student", db)


@router.post("/student/login", response_model=TokenOut)
def login_student(payload: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    return _login(payload, "student", db)


@router.post("/faculty/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register_faculty(payload: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    return _register(payload, "faculty", db)


@router.post("/faculty/login", response_model=TokenOut)
def login_faculty(payload: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    return _login(payload, "faculty", db)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user
