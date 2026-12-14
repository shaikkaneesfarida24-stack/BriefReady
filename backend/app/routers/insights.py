import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.extra import ClientQuestion, RequirementItem
from app.models.models import Decision, Project, ProjectRequest, User
from app.services.ai_extras import chat_about_brief

router = APIRouter(prefix="/analysis", tags=["AI Insights"])


class ChatIn(BaseModel):
    project_id: int
    question: str = Field(min_length=2, max_length=1000)


@router.post("/chat")
def clarity_chat(data: ChatIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.id == data.project_id, Project.owner_id == user.id).first()
    if not p:
        raise HTTPException(404, "Project not found.")
    brief = db.query(ProjectRequest).filter(ProjectRequest.project_id == p.id).order_by(ProjectRequest.created_at.desc()).first()
    reqs = db.query(RequirementItem).filter(RequirementItem.project_id == p.id).all()
    qs = db.query(ClientQuestion).filter(ClientQuestion.project_id == p.id).all()
    decs = db.query(Decision).filter(Decision.project_id == p.id).all()
    if not (brief or reqs):
        raise HTTPException(400, "Save a brief for this project first.")
    context = (
        "RULES: Say clearly what the client stated and what is only your interpretation. "
        "Never invent client decisions or requirements.\n\n"
        f"PROJECT: {p.name}\nORIGINAL CLIENT REQUEST:\n{brief.original_text if brief else '(none)'}\n\n"
        "REQUIREMENTS:\n" + "\n".join(f"- [{r.classification}{'' if r.reviewed else ', not reviewed'}] {r.text}" for r in reqs)
        + "\n\nCLIENT QUESTIONS:\n" + "\n".join(f"- [{q.status}] {q.text} -> {q.answer or 'no answer yet'}" for q in qs)
        + "\n\nDECISIONS:\n" + "\n".join(f"- [{d.status}] {d.title}" for d in decs)
    )
    try:
        return chat_about_brief(data.question, context)
    except Exception as error:
        print("CHAT ERROR:", repr(error))
        raise HTTPException(502, "AI chat failed. Check the backend console.")
