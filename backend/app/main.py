from app.routers import chat
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models import models, extra
from app.routers import auth, analysis, projects, briefs, decisions, insights, workspace


# Create database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI application
app = FastAPI(
    title="BriefReady API",
    description="AI-powered project requirements intelligence platform",
    version="1.0.0"
)


# Frontend URLs allowed to communicate with the backend
frontend_urls = os.getenv("FRONTEND_URLS", "")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://briefready-frontend-j1xu.onrender.com",
]

if frontend_urls:
    allowed_origins.extend(
        url.strip().rstrip("/")
        for url in frontend_urls.split(",")
        if url.strip()
    )


# Remove duplicate origins
allowed_origins = list(set(allowed_origins))


# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    max_age=600,
)


# Register application routes
app.include_router(auth.router)
app.include_router(analysis.router)
app.include_router(projects.router)
app.include_router(briefs.router)
app.include_router(chat.router)
app.include_router(decisions.router)
app.include_router(insights.router)
app.include_router(workspace.router)
app.include_router(workspace.account)


# Root endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to BriefReady API!",
        "status": "running"
    }


# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected"
    }
