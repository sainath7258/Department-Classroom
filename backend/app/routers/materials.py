from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.dependencies import ensure_course_access, ensure_faculty_owner, get_course_or_404, get_current_user, require_faculty
from app.models import Material, User
from app.schemas import MaterialOut
from app.services.ai_service import summarize_lecture_pdf
from app.services.storage import local_path_from_url, save_upload

router = APIRouter(prefix="/api", tags=["materials"])

PDF_EXTENSIONS = {".pdf"}


def run_material_summary(material_id: int, file_path: str) -> None:
    db = SessionLocal()
    try:
        material = db.get(Material, material_id)
        if material is None:
            return
        summary = summarize_lecture_pdf(file_path)
        unavailable = summary.startswith("AI summary unavailable")
        material.ai_summary = summary
        material.summary_status = "failed" if unavailable else "completed"
        db.commit()
    except Exception as exc:
        material = db.get(Material, material_id)
        if material is not None:
            material.summary_status = "failed"
            material.ai_summary = f"AI summary unavailable: {exc}"
            db.commit()
    finally:
        db.close()


def _out(material: Material) -> MaterialOut:
    return MaterialOut.model_validate(material, from_attributes=True)


@router.get("/courses/{course_id}/materials", response_model=list[MaterialOut])
def list_materials(
    course_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[MaterialOut]:
    course = get_course_or_404(db, course_id)
    ensure_course_access(db, user, course)
    rows = (
        db.query(Material)
        .filter(Material.course_id == course.id)
        .order_by(Material.created_at.desc())
        .all()
    )
    return [_out(row) for row in rows]


@router.post("/courses/{course_id}/materials", response_model=MaterialOut, status_code=status.HTTP_201_CREATED)
def upload_material(
    course_id: int,
    background_tasks: BackgroundTasks,
    title: str = Form(...),
    description: str = Form(""),
    file: UploadFile = File(...),
    user: User = Depends(require_faculty),
    db: Session = Depends(get_db),
) -> MaterialOut:
    course = get_course_or_404(db, course_id)
    ensure_faculty_owner(user, course)
    clean_title = title.strip()
    if len(clean_title) < 2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Title is required")

    file_url, path = save_upload(file, PDF_EXTENSIONS)
    material = Material(
        course_id=course.id,
        title=clean_title,
        description=description.strip(),
        file_url=file_url,
        ai_summary=None,
        summary_status="pending",
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    background_tasks.add_task(run_material_summary, material.id, str(path))
    return _out(material)


@router.post("/materials/{material_id}/regenerate", response_model=MaterialOut)
def regenerate_summary(
    material_id: int,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_faculty),
    db: Session = Depends(get_db),
) -> MaterialOut:
    material = db.get(Material, material_id)
    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found")
    course = get_course_or_404(db, material.course_id)
    ensure_faculty_owner(user, course)
    path = local_path_from_url(material.file_url)
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The original PDF is no longer on disk")
    material.summary_status = "pending"
    material.ai_summary = None
    db.commit()
    db.refresh(material)
    background_tasks.add_task(run_material_summary, material.id, str(path))
    return _out(material)
