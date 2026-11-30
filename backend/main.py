"""
AI Interview Copilot - FastAPI Backend
Main application entry point
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database.database import init_db
from app.api import auth, resumes, interviews, evaluations, analytics, profile, system


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database and application resources on startup."""
    # Ensure directories exist
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs("data", exist_ok=True)
    # Initialize database tables
    init_db()
    print(f"[OK] Database initialized at: {os.path.abspath('data/interview_copilot.db')}")
    print(f"[OK] Upload directory: {os.path.abspath(settings.UPLOAD_DIR)}")
    yield
    print("Shutting down AI Interview Copilot backend...")


app = FastAPI(
    title="AI Interview Copilot",
    description="AI-powered interview preparation platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://interview-copilot-sigma-one.vercel.app",
        "http://localhost:5173",
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory for static file serving
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include API routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(resumes.router, prefix="/api/resumes", tags=["Resumes"])
app.include_router(interviews.router, prefix="/api/interviews", tags=["Interviews"])
app.include_router(evaluations.router, prefix="/api", tags=["Evaluations"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(profile.router, prefix="/api/profile", tags=["Profile"])
app.include_router(system.router, prefix="/api/system", tags=["System & Database"])


@app.get("/")
async def root():
    return {
        "message": "AI Interview Copilot API",
        "version": "1.0.0",
        "docs": "/docs",
        "database": os.path.abspath("data/interview_copilot.db"),
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "database": "sqlite", "ai": "gemini"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
