from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.models import Decision, Project, User

router = APIRouter(prefix="/projects", tags=["Decisions"])


class DecisionIn(BaseModel):
    title: str = Field(min_length=2, max_length=250)
    description: str = ""


class DecisionPatch(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=250)
    description: str | None = None
    status: str | None = Field(default=None, pattern="^(pending|decided)$")


def own_project(db, project_id, user):
    project = db.query(Project).filter(
        Project.id == project_id, Project.owner_id == user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


def own_decision(db, project_id, decision_id, user):
    own_project(db, project_id, user)
    decision = db.query(Decision).filter(
        Decision.id == decision_id, Decision.project_id == project_id
    ).first()
    if not decision:
        raise HTTPException(status_code=404, detail="Decision not found.")
    return decision


def fmt(d):
    return {"id": d.id, "project_id": d.project_id, "title": d.title,
            "description": d.description, "status": d.status, "created_at": d.created_at}


@router.get("/{project_id}/decisions")
def list_decisions(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    own_project(db, project_id, user)
    rows = db.query(Decision).filter(Decision.project_id == project_id).order_by(Decision.created_at.desc()).all()
    return [fmt(d) for d in rows]


@router.post("/{project_id}/decisions", status_code=201)
def add_decision(project_id: int, data: DecisionIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    own_project(db, project_id, user)
    d = Decision(project_id=project_id, title=data.title.strip(), description=data.description)
    db.add(d)
    db.commit()
    db.refresh(d)
    return fmt(d)


@router.patch("/{project_id}/decisions/{decision_id}")
def update_decision(project_id: int, decision_id: int, data: DecisionPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    d = own_decision(db, project_id, decision_id, user)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(d, k, v)
    db.commit()
    db.refresh(d)
    return fmt(d)


@router.delete("/{project_id}/decisions/{decision_id}", status_code=204)
def delete_decision(project_id: int, decision_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    d = own_decision(db, project_id, decision_id, user)
    db.delete(d)
    db.commit()
    return Response(status_code=204)
