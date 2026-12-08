
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models import models
from app.routers import auth, analysis, projects, briefs

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BriefReady API",
    description="AI-powered project requirements intelligence platform",
    version="1.0.0"
)

# Allow frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register application routes
app.include_router(auth.router)
app.include_router(analysis.router)
app.include_router(projects.router)
app.include_router(briefs.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to BriefReady API!",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected"
    }
