from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    department: str = Field(min_length=2, max_length=255)
    roll_or_emp_id: str = Field(min_length=1, max_length=64)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: Literal["student", "faculty"]
    department: str
    roll_or_emp_id: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class CourseCreate(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    subject_code: str = Field(min_length=2, max_length=32)
    description: str = Field(default="", max_length=5000)


class CourseOut(BaseModel):
    id: int
    title: str
    subject_code: str
    description: str
    class_code: str
    faculty_id: int
    faculty_name: str
    created_at: datetime
    enrollment_count: int


class JoinCourseIn(BaseModel):
    class_code: str = Field(min_length=6, max_length=6)


class AnnouncementCreate(BaseModel):
    content: str = Field(min_length=1, max_length=5000)


class AnnouncementOut(BaseModel):
    id: int
    course_id: int
    author_id: int
    author_name: str
    content: str
    created_at: datetime


class MaterialOut(BaseModel):
    id: int
    course_id: int
    title: str
    description: str
    file_url: str
    ai_summary: str | None
    summary_status: Literal["pending", "completed", "failed"]
    created_at: datetime


class AssignmentCreate(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    instructions: str = Field(default="", max_length=8000)
    assignment_type: Literal["file", "short_quiz"]
    question_prompt: str | None = Field(default=None, max_length=8000)
    grading_rubric: str | None = Field(default=None, max_length=8000)
    max_marks: int = Field(default=10, ge=1, le=100)
    due_date: datetime

    @field_validator("due_date")
    @classmethod
    def due_date_aware(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class SubmissionOut(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    student_name: str
    student_email: str
    roll_or_emp_id: str
    file_url: str | None
    answer_text: str | None
    ai_suggested_score: float | None
    ai_feedback: str | None
    final_marks: float | None
    status: Literal["submitted", "ai_graded", "approved"]
    submitted_at: datetime


class AssignmentOut(BaseModel):
    id: int
    course_id: int
    title: str
    instructions: str
    assignment_type: Literal["file", "short_quiz"]
    question_prompt: str | None
    grading_rubric: str | None = None
    max_marks: int
    due_date: datetime
    created_at: datetime
    submission_count: int = 0
    pending_review_count: int = 0
    course_title: str | None = None
    subject_code: str | None = None
    my_submission: SubmissionOut | None = None


class ApproveGradeIn(BaseModel):
    final_marks: float = Field(ge=0)


class EnrolledStudentOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    roll_or_emp_id: str
    department: str
    joined_at: datetime


class FacultyStats(BaseModel):
    total_courses: int
    total_students: int
    pending_submissions: int


class UpcomingItem(BaseModel):
    assignment_id: int
    course_id: int
    course_title: str
    title: str
    due_date: datetime
    assignment_type: str
    submitted: bool


class StudentHome(BaseModel):
    courses: list[CourseOut]
    upcoming: list[UpcomingItem]


class GradebookAssignment(BaseModel):
    assignment_id: int
    course_id: int
    course_title: str
    subject_code: str
    title: str
    assignment_type: str
    max_marks: int
    due_date: datetime
    submissions: list[SubmissionOut]
