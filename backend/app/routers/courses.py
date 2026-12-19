import csv
import io
import secrets
import string
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.dependencies import (
    ensure_course_access,
    ensure_faculty_owner,
    get_course_or_404,
    get_current_user,
    require_faculty,
    require_student,
)
from app.models import Announcement, Assignment, Course, Enrollment, Submission, User
from app.schemas import (
    AnnouncementCreate,
    AnnouncementOut,
    CourseCreate,
    CourseOut,
    EnrolledStudentOut,
    FacultyStats,
    GradebookAssignment,
    JoinCourseIn,
    StudentHome,
    SubmissionOut,
    UpcomingItem,
)

router = APIRouter(prefix="/api", tags=["courses"])

_CODE_ALPHABET = string.ascii_uppercase + string.digits


def _new_class_code(db: Session) -> str:
    for _ in range(20):
        code = "".join(secrets.choice(_CODE_ALPHABET) for _ in range(6))
        if db.query(Course).filter(Course.class_code == code).first() is None:
            return code
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not generate a class code")


def _course_out(course: Course, enrollment_count: int | None = None) -> CourseOut:
    if enrollment_count is None:
        enrollment_count = len(course.enrollments)
    faculty_name = course.faculty.full_name if course.faculty else "Faculty"
    return CourseOut(
        id=course.id,
        title=course.title,
        subject_code=course.subject_code,
        description=course.description or "",
        class_code=course.class_code,
        faculty_id=course.faculty_id,
        faculty_name=faculty_name,
        created_at=course.created_at,
        enrollment_count=enrollment_count,
    )


def _submission_out(submission: Submission, reveal_ai: bool) -> SubmissionOut:
    return SubmissionOut(
        id=submission.id,
        assignment_id=submission.assignment_id,
        student_id=submission.student_id,
        student_name=submission.student.full_name,
        student_email=submission.student.email,
        roll_or_emp_id=submission.student.roll_or_emp_id,
        file_url=submission.file_url,
        answer_text=submission.answer_text,
        ai_suggested_score=submission.ai_suggested_score if reveal_ai else None,
        ai_feedback=submission.ai_feedback if reveal_ai else None,
        final_marks=submission.final_marks if submission.status == "approved" or reveal_ai else None,
        status=submission.status,  # type: ignore[arg-type]
        submitted_at=submission.submitted_at,
    )


@router.get("/faculty/stats", response_model=FacultyStats)
def faculty_stats(user: User = Depends(require_faculty), db: Session = Depends(get_db)) -> FacultyStats:
    course_ids = [row[0] for row in db.query(Course.id).filter(Course.faculty_id == user.id).all()]
    if not course_ids:
        return FacultyStats(total_courses=0, total_students=0, pending_submissions=0)
    total_students = (
        db.query(Enrollment.student_id)
        .filter(Enrollment.course_id.in_(course_ids))
        .distinct()
        .count()
    )
    pending = (
        db.query(Submission)
        .join(Assignment, Submission.assignment_id == Assignment.id)
        .filter(Assignment.course_id.in_(course_ids), Submission.status != "approved")
        .count()
    )
    return FacultyStats(total_courses=len(course_ids), total_students=total_students, pending_submissions=pending)


@router.get("/faculty/gradebook", response_model=list[GradebookAssignment])
def faculty_gradebook(user: User = Depends(require_faculty), db: Session = Depends(get_db)) -> list[GradebookAssignment]:
    assignments = (
        db.query(Assignment)
        .join(Course, Assignment.course_id == Course.id)
        .options(joinedload(Assignment.course), selectinload(Assignment.submissions).joinedload(Submission.student))
        .filter(Course.faculty_id == user.id)
        .order_by(Assignment.due_date.asc())
        .all()
    )
    items: list[GradebookAssignment] = []
    for assignment in assignments:
        submissions = sorted(assignment.submissions, key=lambda item: item.submitted_at)
        items.append(
            GradebookAssignment(
                assignment_id=assignment.id,
                course_id=assignment.course_id,
                course_title=assignment.course.title,
                subject_code=assignment.course.subject_code,
                title=assignment.title,
                assignment_type=assignment.assignment_type,
                max_marks=assignment.max_marks,
                due_date=assignment.due_date,
                submissions=[_submission_out(item, reveal_ai=True) for item in submissions],
            )
        )
    return items


@router.get("/student/home", response_model=StudentHome)
def student_home(user: User = Depends(require_student), db: Session = Depends(get_db)) -> StudentHome:
    enrollments = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.course).joinedload(Course.faculty),
            joinedload(Enrollment.course).selectinload(Course.enrollments),
        )
        .filter(Enrollment.student_id == user.id)
        .order_by(Enrollment.joined_at.desc())
        .all()
    )
    courses = [_course_out(item.course) for item in enrollments]
    course_ids = [item.course_id for item in enrollments]
    upcoming: list[UpcomingItem] = []
    if course_ids:
        now = datetime.now(timezone.utc)
        assignments = (
            db.query(Assignment)
            .options(joinedload(Assignment.course), selectinload(Assignment.submissions))
            .filter(Assignment.course_id.in_(course_ids), Assignment.due_date >= now)
            .order_by(Assignment.due_date.asc())
            .limit(8)
            .all()
        )
        for assignment in assignments:
            mine = next((sub for sub in assignment.submissions if sub.student_id == user.id), None)
            upcoming.append(
                UpcomingItem(
                    assignment_id=assignment.id,
                    course_id=assignment.course_id,
                    course_title=assignment.course.title,
                    title=assignment.title,
                    due_date=assignment.due_date,
                    assignment_type=assignment.assignment_type,
                    submitted=mine is not None,
                )
            )
    return StudentHome(courses=courses, upcoming=upcoming)


@router.get("/courses/teaching", response_model=list[CourseOut])
def teaching_courses(user: User = Depends(require_faculty), db: Session = Depends(get_db)) -> list[CourseOut]:
    courses = (
        db.query(Course)
        .options(joinedload(Course.faculty), selectinload(Course.enrollments))
        .filter(Course.faculty_id == user.id)
        .order_by(Course.created_at.desc())
        .all()
    )
    return [_course_out(course) for course in courses]


@router.get("/courses/enrolled", response_model=list[CourseOut])
def enrolled_courses(user: User = Depends(require_student), db: Session = Depends(get_db)) -> list[CourseOut]:
    enrollments = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.course).joinedload(Course.faculty),
            joinedload(Enrollment.course).selectinload(Course.enrollments),
        )
        .filter(Enrollment.student_id == user.id)
        .order_by(Enrollment.joined_at.desc())
        .all()
    )
    return [_course_out(item.course) for item in enrollments]


@router.post("/courses", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    user: User = Depends(require_faculty),
    db: Session = Depends(get_db),
) -> CourseOut:
    course = Course(
        title=payload.title.strip(),
        subject_code=payload.subject_code.strip().upper(),
        description=payload.description.strip(),
        class_code=_new_class_code(db),
        faculty_id=user.id,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    course.faculty = user
    return _course_out(course, enrollment_count=0)


@router.get("/courses/{course_id}", response_model=CourseOut)
def get_course(
    course_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> CourseOut:
    course = (
        db.query(Course)
        .options(joinedload(Course.faculty), selectinload(Course.enrollments))
        .filter(Course.id == course_id)
        .first()
    )
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    ensure_course_access(db, user, course)
    return _course_out(course)


@router.post("/courses/join", response_model=CourseOut)
def join_course(
    payload: JoinCourseIn,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> CourseOut:
    course = (
        db.query(Course)
        .options(joinedload(Course.faculty), selectinload(Course.enrollments))
        .filter(Course.class_code == payload.class_code.strip().upper())
        .first()
    )
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid class code")

    existing = (
        db.query(Enrollment)
        .filter(Enrollment.course_id == course.id, Enrollment.student_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You are already enrolled in this course")

    enrollment = Enrollment(course_id=course.id, student_id=user.id)
    db.add(enrollment)
    db.commit()
    db.refresh(course)
    return _course_out(course)


@router.get("/courses/{course_id}/students", response_model=list[EnrolledStudentOut])
def list_enrolled_students(
    course_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[EnrolledStudentOut]:
    course = get_course_or_404(db, course_id)
    ensure_course_access(db, user, course)
    rows = (
        db.query(Enrollment)
        .options(joinedload(Enrollment.student))
        .filter(Enrollment.course_id == course_id)
        .order_by(Enrollment.joined_at.desc())
        .all()
    )
    return [
        EnrolledStudentOut(
            id=item.student.id,
            full_name=item.student.full_name,
            email=item.student.email,
            roll_or_emp_id=item.student.roll_or_emp_id,
            department=item.student.department,
            joined_at=item.joined_at,
        )
        for item in rows
    ]


@router.get("/courses/{course_id}/announcements", response_model=list[AnnouncementOut])
def list_announcements(
    course_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[AnnouncementOut]:
    course = get_course_or_404(db, course_id)
    ensure_course_access(db, user, course)
    rows = (
        db.query(Announcement)
        .options(joinedload(Announcement.author))
        .filter(Announcement.course_id == course_id)
        .order_by(Announcement.created_at.desc())
        .all()
    )
    return [
        AnnouncementOut(
            id=item.id,
            course_id=item.course_id,
            author_id=item.author_id,
            author_name=item.author.full_name,
            content=item.content,
            created_at=item.created_at,
        )
        for item in rows
    ]


@router.post("/courses/{course_id}/announcements", response_model=AnnouncementOut, status_code=status.HTTP_201_CREATED)
def create_announcement(
    course_id: int,
    payload: AnnouncementCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    course = get_course_or_404(db, course_id)
    if user.role == "faculty":
        ensure_faculty_owner(user, course)
    else:
        ensure_course_access(db, user, course)

    announcement = Announcement(
        course_id=course.id,
        author_id=user.id,
        content=payload.content.strip(),
    )
    db.add(announcement)
    db.commit()
    db.refresh(announcement)
    announcement.author = user
    return AnnouncementOut(
        id=announcement.id,
        course_id=announcement.course_id,
        author_id=announcement.author_id,
        author_name=announcement.author.full_name,
        content=announcement.content,
        created_at=announcement.created_at,
    )


@router.get("/courses/{course_id}/grades.csv")
def export_grades_csv(
    course_id: int, user: User = Depends(require_faculty), db: Session = Depends(get_db)
) -> StreamingResponse:
    course = get_course_or_404(db, course_id)
    ensure_faculty_owner(user, course)

    enrollments = (
        db.query(Enrollment)
        .options(joinedload(Enrollment.student))
        .filter(Enrollment.course_id == course_id)
        .all()
    )
    assignments = db.query(Assignment).filter(Assignment.course_id == course_id).all()
    assignment_ids = [a.id for a in assignments]

    submissions = (
        db.query(Submission)
        .filter(Submission.assignment_id.in_(assignment_ids))
        .all()
    )

    output = io.StringIO()
    writer = csv.writer(output)

    header = ["Student Name", "Roll Number", "Email"]
    for a in assignments:
        header.append(f"{a.title} (Max: {a.max_marks})")
    writer.writerow(header)

    for enr in enrollments:
        student = enr.student
        row = [student.full_name, student.roll_or_emp_id, student.email]
        for a in assignments:
            sub = next((s for s in submissions if s.student_id == student.id and s.assignment_id == a.id), None)
            row.append(sub.final_marks if sub and sub.status == "approved" else "N/A")
        writer.writerow(row)

    output.seek(0)
    filename = f"{course.subject_code}_grades.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
