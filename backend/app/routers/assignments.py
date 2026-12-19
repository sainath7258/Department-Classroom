from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.dependencies import ensure_course_access, ensure_faculty_owner, get_course_or_404, get_current_user, require_faculty
from app.models import Assignment, Submission, User
from app.schemas import AssignmentCreate, AssignmentOut, SubmissionOut

router = APIRouter(prefix="/api", tags=["assignments"])


def submission_out(submission: Submission, reveal_ai: bool) -> SubmissionOut:
    approved = submission.status == "approved"
    show_private = reveal_ai or approved
    return SubmissionOut(
        id=submission.id,
        assignment_id=submission.assignment_id,
        student_id=submission.student_id,
        student_name=submission.student.full_name if submission.student else "",
        student_email=submission.student.email if submission.student else "",
        roll_or_emp_id=submission.student.roll_or_emp_id if submission.student else "",
        file_url=submission.file_url,
        answer_text=submission.answer_text,
        ai_suggested_score=submission.ai_suggested_score if reveal_ai else None,
        ai_feedback=submission.ai_feedback if show_private else None,
        final_marks=submission.final_marks if (approved or reveal_ai) else None,
        status=submission.status,  # type: ignore[arg-type]
        submitted_at=submission.submitted_at,
    )


def assignment_out(assignment: Assignment, user: User) -> AssignmentOut:
    submissions = assignment.submissions or []
    mine = next((item for item in submissions if item.student_id == user.id), None)
    is_faculty = user.role == "faculty"
    return AssignmentOut(
        id=assignment.id,
        course_id=assignment.course_id,
        title=assignment.title,
        instructions=assignment.instructions or "",
        assignment_type=assignment.assignment_type,  # type: ignore[arg-type]
        question_prompt=assignment.question_prompt,
        grading_rubric=assignment.grading_rubric if is_faculty else None,
        max_marks=assignment.max_marks,
        due_date=assignment.due_date,
        created_at=assignment.created_at,
        submission_count=len(submissions) if is_faculty else 0,
        pending_review_count=sum(1 for item in submissions if item.status != "approved") if is_faculty else 0,
        course_title=assignment.course.title if assignment.course is not None else None,
        subject_code=assignment.course.subject_code if assignment.course is not None else None,
        my_submission=submission_out(mine, reveal_ai=False) if mine and not is_faculty else None,
    )


@router.get("/courses/{course_id}/assignments", response_model=list[AssignmentOut])
def list_assignments(
    course_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[AssignmentOut]:
    course = get_course_or_404(db, course_id)
    ensure_course_access(db, user, course)
    rows = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.course),
            selectinload(Assignment.submissions).joinedload(Submission.student),
        )
        .filter(Assignment.course_id == course.id)
        .order_by(Assignment.due_date.asc())
        .all()
    )
    # joinedload + unique
    seen: dict[int, Assignment] = {}
    for row in rows:
        seen[row.id] = row
    return [assignment_out(row, user) for row in seen.values()]


@router.post("/courses/{course_id}/assignments", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
def create_assignment(
    course_id: int,
    payload: AssignmentCreate,
    user: User = Depends(require_faculty),
    db: Session = Depends(get_db),
) -> AssignmentOut:
    course = get_course_or_404(db, course_id)
    ensure_faculty_owner(user, course)
    if payload.assignment_type == "short_quiz":
        if not (payload.question_prompt or "").strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A short quiz needs a question prompt")
        if not (payload.grading_rubric or "").strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A short quiz needs a grading rubric")

    assignment = Assignment(
        course_id=course.id,
        title=payload.title.strip(),
        instructions=payload.instructions.strip(),
        assignment_type=payload.assignment_type,
        question_prompt=(payload.question_prompt or "").strip() or None,
        grading_rubric=(payload.grading_rubric or "").strip() or None,
        max_marks=payload.max_marks,
        due_date=payload.due_date,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    assignment.submissions = []
    return assignment_out(assignment, user)


@router.get("/student/assignments", response_model=list[AssignmentOut])
def my_assignments(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[AssignmentOut]:
    if user.role != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied: Use the Student Portal")
    from app.models import Enrollment

    course_ids = [row[0] for row in db.query(Enrollment.course_id).filter(Enrollment.student_id == user.id).all()]
    if not course_ids:
        return []
    rows = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.course),
            selectinload(Assignment.submissions).joinedload(Submission.student),
        )
        .filter(Assignment.course_id.in_(course_ids))
        .order_by(Assignment.due_date.asc())
        .all()
    )
    seen: dict[int, Assignment] = {}
    for row in rows:
        seen[row.id] = row
    return [assignment_out(row, user) for row in seen.values()]
