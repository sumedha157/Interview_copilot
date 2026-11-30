# AI Interview Copilot – Full-Stack AI-Powered Web Application

An end-to-end, production-quality AI-powered interview preparation platform built with **FastAPI**, **React (Vite + TypeScript)**, **Tailwind CSS**, **Google Gemini AI**, and a **100% Local SQLite Database**.

---

## 📑 Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture & Tech Stack](#architecture--tech-stack)
3. [Windows Setup & Running Guide](#windows-setup--running-guide)
4. [Local SQLite Database Guide (Physical Access & DB Browser)](#local-sqlite-database-guide)
5. [Application Features & Workflow](#application-features--workflow)
6. [API Endpoints Reference](#api-endpoints-reference)
7. [Voice Mode & Microphone Configuration](#voice-mode--microphone-configuration)
8. [Testing & Verification](#testing--verification)

---

## 1. Project Overview

AI Interview Copilot serves as an interactive personal technical and HR interviewer and coach. It features:
- **Resume Upload & AI Parsing**: Extracts and analyzes technical skills, projects, work experience, strengths, and areas for improvement.
- **Personalized Question Generation**: Adapts questions based on target roles, candidate background, and difficulty.
- **Live Mock Interview Room**: Real-time conversational interview with audio questions (TTS), dictation answers (STT voice input), and text input.
- **Structured AI Answer Evaluation**: Scores technical correctness, relevance, clarity, depth, and communication on a 1-10 scale with concrete feedback and ideal model answers.
- **Performance Analytics**: Visualized trends, category comparisons, and competency radars built with Recharts.
- **Local SQLite Database**: Every piece of data is stored in `backend/data/interview_copilot.db` on your local computer.

---

## 2. Architecture & Tech Stack

### Frontend
- **Framework**: React 18, Vite, TypeScript
- **Styling**: Tailwind CSS (Warm Ivory `#faf8f0`, Sage `#477044`, Charcoal `#1e1e1c`)
- **Routing**: React Router v6
- **Data Visualization**: Recharts
- **HTTP Client**: Axios with JWT interceptors
- **Voice / Speech**: Web Speech API (SpeechRecognition & SpeechSynthesis)
- **Notifications**: React Hot Toast

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **Database**: SQLite with SQLAlchemy 2.0 ORM
- **Migrations**: Alembic
- **Authentication**: JWT (JSON Web Tokens) with Bcrypt password hashing
- **File Parsing**: PyPDF2 (PDF) & python-docx (DOCX)
- **AI Integration**: Google Gemini API (`gemini-1.5-flash`)

### Local Database Architecture
All data is stored inside a single local SQLite file:
`c:\Users\SUMEDHA\Desktop\interview_copilot\backend\data\interview_copilot.db`

| Table Name | Description |
|---|---|
| `users` | Accounts, hashed passwords, target roles, profiles |
| `resumes` | Uploaded resume files, raw text, metadata |
| `resume_analyses` | Structured AI resume extraction (skills, projects, strengths) |
| `interview_sessions` | Mock interview configurations, status, overall scores |
| `interview_questions` | Individual interview questions, difficulty, order, follow-up flags |
| `interview_answers` | Candidate submitted responses, voice transcripts, timing |
| `answer_evaluations` | Criteria scores (1-10), strengths, improvements, ideal answers |
| `interview_feedback` | Overall executive summaries, action plans, study roadmaps |
| `user_progress` | Historical scores and practice streak tracking |

---

## 3. Windows Setup & Running Guide

Follow these exact steps in **PowerShell** or **Command Prompt** to run both the backend and frontend on your Windows PC.

### Step 1: Configure Environment Variables

1. Navigate to the backend folder:
   ```powershell
   cd c:\Users\SUMEDHA\Desktop\interview_copilot\backend
   ```
2. Verify or edit `.env`:
   ```ini
   GEMINI_API_KEY=your_gemini_api_key_here
   SECRET_KEY=change-this-secret-key-to-something-long-and-random-min-32-chars
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=10080
   DATABASE_URL=sqlite:///./data/interview_copilot.db
   HOST=0.0.0.0
   PORT=8000
   DEBUG=True
   MAX_UPLOAD_SIZE_MB=10
   UPLOAD_DIR=uploads
   FRONTEND_URL=http://localhost:5173
   ```
   > **Note**: Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

---

### Step 2: Set Up Python Backend & Database

1. Open PowerShell in `interview_copilot\backend`:
   ```powershell
   cd c:\Users\SUMEDHA\Desktop\interview_copilot\backend
   ```
2. Create and activate a Python virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
   *(If script execution is disabled on your Windows PC, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first)*
3. Install backend dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Initialize the local SQLite database:
   ```powershell
   python init_db.py
   ```
   *(This immediately creates `backend/data/interview_copilot.db` and all 9 tables)*
5. Run the FastAPI backend server:
   ```powershell
   uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```
   - API server running at: `http://localhost:8000`
   - Interactive Swagger API docs: `http://localhost:8000/docs`

---

### Step 3: Set Up and Run React Frontend

1. Open a **second** PowerShell window:
   ```powershell
   cd c:\Users\SUMEDHA\Desktop\interview_copilot\frontend
   ```
2. Install frontend dependencies:
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

## 4. Local SQLite Database Guide

> **STRICT LOCAL STORAGE**: There is **no cloud database** used in this application. All user credentials, uploaded resumes, generated questions, submitted answers, and evaluations reside physically on your computer.

### Database File Location
The database file is physically located at:
```
c:\Users\SUMEDHA\Desktop\interview_copilot\backend\data\interview_copilot.db
```

### How to Install DB Browser for SQLite on Windows
1. Download **DB Browser for SQLite** (free, open source) from:
   [https://sqlitebrowser.org/dl/](https://sqlitebrowser.org/dl/)
2. Choose **"Standard installer for 64-bit Windows"** (or the Portable version).
3. Run the installer and finish setup.

### How to Open and Inspect Your Database
1. Launch **DB Browser for SQLite** on your Windows PC.
2. Click **Open Database** (top left, or press `Ctrl + O`).
3. In the file explorer, navigate to:
   `c:\Users\SUMEDHA\Desktop\interview_copilot\backend\data\`
4. Select `interview_copilot.db` and click **Open**.
5. You can now:
   - **Database Structure tab**: View all 9 tables, primary keys, and foreign key indexes.
   - **Browse Data tab**: Select any table from the dropdown (e.g. `users`, `interview_sessions`, `answer_evaluations`) to inspect rows and values in real time.

### How to Run SQL Queries
Switch to the **Execute SQL** tab in DB Browser and try these queries:

#### 1. View all completed mock interviews with their overall scores:
```sql
SELECT 
    s.id AS session_id,
    u.full_name AS candidate,
    s.job_role,
    s.category,
    s.difficulty,
    s.overall_score,
    s.started_at,
    s.completed_at
FROM interview_sessions s
JOIN users u ON s.user_id = u.id
ORDER BY s.started_at DESC;
```

#### 2. Inspect individual questions and AI answer evaluations:
```sql
SELECT 
    q.order_index + 1 AS q_num,
    q.question_text,
    a.answer_text,
    e.overall_score,
    e.technical_score,
    e.clarity_score,
    e.strengths,
    e.improvements
FROM interview_questions q
LEFT JOIN interview_answers a ON q.id = a.question_id
LEFT JOIN answer_evaluations e ON q.id = e.question_id
WHERE q.session_id = 1;
```

### Exporting and Backing Up Your Data
- **To Backup**: Simply copy the `interview_copilot.db` file to any location (USB, Documents folder, etc.).
- **To Export Tables as CSV**: In DB Browser for SQLite, select `File` → `Export` → `Table(s) as CSV file...`.
- **To Export as SQL Dump**: Select `File` → `Export` → `Database to SQL file...`.
- **Data Persistence**: Restarting the backend or your PC will **never** delete your data. The database file is written directly to disk.

---

## 5. Application Features & Workflow

### 1. Registration & Authentication
- Secure password hashing using Bcrypt.
- Stateless, JWT-protected API sessions.
- Profile management with custom career targets and experience levels.

### 2. Resume Upload & AI Analysis
- Supports `.pdf` and `.docx` formats with file size protection (10MB limit).
- Gemini AI extracts technical skills, soft skills, education, past experiences, and project highlights.
- Identifies candidate strengths and areas for technical improvement.

### 3. Interview Configuration
- Select target roles (e.g. *Senior Backend Engineer*, *Full Stack Developer*).
- Categories: **Technical**, **HR & Culture**, **Behavioral (STAR)**, **Project-Based**, **Coding**, or **Mixed**.
- Choose difficulty levels: **Beginner**, **Intermediate**, **Advanced**.
- Attach your parsed resume to trigger personalized questions about your actual projects.

### 4. Interactive Mock Interview Room
- One question at a time to simulate real-world interviews.
- **Audio TTS**: Questions are read aloud automatically or on-demand.
- **Voice Dictation**: Dictate responses using your microphone with live transcription.
- Instant AI evaluation after each answer (scoring technical depth, relevance, clarity, communication).
- Optional model sample answer to study ideal response structures.

### 5. Performance Analytics & History
- Score trends over time.
- Competency radar charts and category breakdown.
- Actionable study plans and weakness identification.

---

## 6. API Endpoints Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Authenticate and receive JWT token
- `GET /api/auth/me` - Get current authenticated user profile

### Resumes (`/api/resumes`)
- `POST /api/resumes/upload` - Upload resume file (PDF/DOCX)
- `GET /api/resumes` - List uploaded resumes
- `GET /api/resumes/{id}` - Get resume details and analysis
- `DELETE /api/resumes/{id}` - Delete resume
- `POST /api/resumes/{id}/analyze` - Run Gemini AI resume analysis

### Interviews (`/api/interviews`)
- `POST /api/interviews/create` - Configure and launch interview
- `GET /api/interviews` - List user's interview sessions
- `GET /api/interviews/{id}` - Get full session with questions and evaluations
- `POST /api/interviews/{id}/next-question` - Fetch next pending question
- `POST /api/interviews/{id}/submit-answer` - Submit answer and receive AI evaluation
- `POST /api/interviews/{id}/complete` - Finalize interview and generate feedback

### Analytics & Profile (`/api`)
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/performance` - Performance charts and recommendations data
- `GET /api/profile` - Get user profile
- `PUT /api/profile` - Update user profile
- `PUT /api/profile/change-password` - Update password

---

## 7. Voice Mode & Microphone Configuration

- Voice mode uses the browser's native **Web Speech API** (`SpeechRecognition` & `SpeechSynthesis`).
- Supported in modern browsers (Google Chrome, Microsoft Edge, Brave, Safari).
- When entering the interview room, click **Allow** on the browser's microphone permissions popup.
- If you prefer text typing or do not have a microphone connected, text input remains 100% functional.

---

## 8. Testing & Verification

Run the automated backend test suite:
```powershell
cd c:\Users\SUMEDHA\Desktop\interview_copilot\backend
.\venv\Scripts\python.exe test_api.py
```

This verifies:
1. SQLite database initialization and table schemas.
2. Bcrypt password hashing & JWT token issuance.
3. Database persistence across all models (Users, Resumes, Sessions, Questions, Answers, Evaluations).
4. File parsing utilities.

---
© 2024 AI Interview Copilot. Clean, modular, full-stack software built for production.
