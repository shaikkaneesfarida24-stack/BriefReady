
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime


# USER SCHEMAS

class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    model_config = {"from_attributes": True}


# PROJECT SCHEMAS

class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: Optional[str] = ""


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str
    status: str
    owner_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = None
    status: Optional[str] = None


# REQUEST ANALYSIS SCHEMAS

class RequestCreate(BaseModel):
    project_id: int = Field(gt=0)
    original_text: str = Field(min_length=10)


class AnalysisResponse(BaseModel):
    confirmed_requirements: list[str]
    unclear_requirements: list[str]
    missing_requirements: list[str]
    client_questions: list[str]
    completeness_score: float


# BRIEF SCHEMAS

class BriefSaveRequest(BaseModel):
    original_text: str = Field(min_length=10)
    confirmed_requirements: list[str] = Field(default_factory=list)
    unclear_requirements: list[str] = Field(default_factory=list)
    missing_requirements: list[str] = Field(default_factory=list)
    client_questions: list[str] = Field(default_factory=list)
    completeness_score: float = Field(ge=0, le=100)


class BriefResponse(BaseModel):
    id: int
    project_id: int
    original_text: str
    confirmed_requirements: list[str]
    unclear_requirements: list[str]
    missing_requirements: list[str]
    client_questions: list[str]
    completeness_score: float
    created_at: datetime
