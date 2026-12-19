from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import (
    ensure_course_access,
    ensure_faculty_owner,
    get_assignment_or_404,
    require_faculty,
    require_student,
)
from app.models import Submission, User
from app.routers.assignments import submission_out
from app.schemas import ApproveGradeIn, SubmissionOut
from app.services.ai_service import grade_short_answer
from app.services.storage import save_upload

router = APIRouter(prefix="/api", tags=["submissions"])

ASSIGNMENT_EXTENSIONS = {".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".zip", ".txt"}


@router.get("/assignments/{assignment_id}/submissions", response_model=list[SubmissionOut])
def list_submissions(
    assignment_id: int, user: User = Depends(require_faculty), db: Session = Depends(get_db)
) -> list[SubmissionOut]:
    assignment = get_assignment_or_404(db, assignment_id)
    ensure_faculty_owner(user, assignment.course)
    rows = (
        db.query(Submission)
        .options(joinedload(Submission.student))
        .filter(Submission.assignment_id == assignment.id)
        .order_by(Submission.submitted_at.asc())
        .all()
    )
    return [submission_out(row, reveal_ai=True) for row in rows]


@router.post("/assignments/{assignment_id}/submissions", response_model=SubmissionOut, status_code=status.HTTP_201_CREATED)
def create_submission(
    assignment_id: int,
    answer_text: str | None = Form(None),
    file: UploadFile | None = File(None),
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    assignment = get_assignment_or_404(db, assignment_id)
    ensure_course_access(db, user, assignment.course)

    existing = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment.id, Submission.student_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You have already submitted this assignment")

    file_url = None
    cleaned_answer = (answer_text or "").strip() or None

    if assignment.assignment_type == "file":
        if file is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Attach a file to submit this assignment")
        file_url, _path = save_upload(file, ASSIGNMENT_EXTENSIONS)
    else:
        if not cleaned_answer:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Write an answer before submitting")
        if file is not None and file.filename:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Short quizzes accept a written answer only")

    submission = Submission(
        assignment_id=assignment.id,
        student_id=user.id,
        file_url=file_url,
        answer_text=cleaned_answer,
        status="submitted",
    )

    if assignment.assignment_type == "short_quiz":
        graded = grade_short_answer(
            question=assignment.question_prompt or assignment.title,
            rubric=assignment.grading_rubric or "",
            max_marks=assignment.max_marks,
            student_answer=cleaned_answer or "",
        )
        submission.ai_feedback = graded.get("feedback")
        if graded.get("score") is not None:
            submission.ai_suggested_score = float(graded["score"])
            submission.status = "ai_graded"

    db.add(submission)
    db.commit()
    db.refresh(submission)
    submission.student = user
    return submission_out(submission, reveal_ai=False)


@router.post("/submissions/{submission_id}/approve", response_model=SubmissionOut)
def approve_grade(
    submission_id: int,
    payload: ApproveGradeIn,
    user: User = Depends(require_faculty),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    submission = (
        db.query(Submission)
        .options(joinedload(Submission.student), joinedload(Submission.assignment))
        .filter(Submission.id == submission_id)
        .first()
    )
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    ensure_faculty_owner(user, submission.assignment.course)
    if payload.final_marks > submission.assignment.max_marks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Marks cannot exceed {submission.assignment.max_marks}",
        )
    submission.final_marks = float(payload.final_marks)
    submission.status = "approved"
    db.commit()
    db.refresh(submission)
    return submission_out(submission, reveal_ai=True)
