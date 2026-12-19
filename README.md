# Department Classroom

A dual-portal classroom for one academic department. Students and faculty use separate entrances, layouts, and APIs. Lecture PDFs can be summarized, and short-answer quizzes can be graded, with Google Gemini (`gemini-2.5-flash`).

The session lives in `sessionStorage`. Closing the tab clears the JWT and the next visit asks for a fresh login. Tokens expire after 60 minutes.

## Layout

```text
frontend/     React + Vite + Tailwind
backend/      FastAPI + SQLAlchemy
backend/uploads/   PDFs and assignment files, served at /uploads
```

SQLite is the default database (`backend/classroom.db`). Set `DATABASE_URL` to a PostgreSQL URL when you want the same models on Postgres.

## Run it locally

Use two terminals.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Put a Gemini key in `backend/.env` if you want live summaries and quiz grading:

```text
GEMINI_API_KEY=your-key
```

Without a key the app still runs. AI fields return: `AI summary unavailable: configure GEMINI_API_KEY in backend/.env`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The gateway at `/` stays public. Choose **Enter Student Portal** or **Enter Faculty Portal**.

Register one faculty account and one student account. Create a course, copy the 6-character class code, and join from the student portal.

## What each portal does

**Faculty:** course list with copyable class codes, notices, PDF upload with a background AI study guide, file assignments or short quizzes, a gradebook that shows Gemini’s suggested score beside the answer, and CSV export of the roster.

**Student:** enrolled subjects, upcoming deadlines, join-by-code, notices, PDF download plus an AI revision drawer, and assignment status (`Pending`, `Submitted`, `Graded`). Approved marks and feedback appear after faculty clicks **Approve & Publish Grade**.

## Auth boundaries

| Action | Endpoint | Who is accepted |
| --- | --- | --- |
| Student register / login | `POST /api/auth/student/register` and `/login` | `role = student` only |
| Faculty register / login | `POST /api/auth/faculty/register` and `/login` | `role = faculty` only |

A faculty password on the student form returns **403** `Access denied: Use the Faculty Portal`. A student password on the faculty form returns **403** `Access denied: Use the Student Portal`.

## API sketch

- `GET /api/health`
- `GET /api/faculty/stats`, `GET /api/faculty/gradebook`, `GET /api/courses/teaching`
- `GET /api/student/home`, `GET /api/courses/enrolled`, `POST /api/courses/join`
- Course workspace: announcements, materials, assignments, students, `GET /api/courses/{id}/grades.csv`
- `POST /api/assignments/{id}/submissions` (multipart)
- `POST /api/submissions/{id}/approve`
- `POST /api/materials/{id}/regenerate`
