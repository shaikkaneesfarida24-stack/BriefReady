import json
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.models import Project, ProjectRequest, User
from app.services.ai_service import chat_with_briefready

router = APIRouter(prefix="/chat", tags=["BriefReady AI Chat"])


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    project_id: Optional[int] = None
    history: list[ChatTurn] = Field(default_factory=list)


def safe_json(value):
    try:
        result = json.loads(value or "[]")
        return result if isinstance(result, list) else []
    except (TypeError, json.JSONDecodeError):
        return []


def project_context(db: Session, project_id: int, user: User) -> str:
    project = db.query(Project).filter(
        Project.id == project_id, Project.owner_id == user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    brief = db.query(ProjectRequest).filter(
        ProjectRequest.project_id == project.id
    ).order_by(ProjectRequest.created_at.desc(), ProjectRequest.id.desc()).first()

    lines = [f"Project name: {project.name}"]
    if project.description:
        lines.append(f"Project description: {project.description}")

    if not brief:
        lines.append("No brief has been saved for this project yet.")
        return "\n".join(lines)

    def block(title, items):
        return f"{title}:\n" + ("\n".join(f"- {i}" for i in items) or "- none")

    lines += [
        f"Client request: {brief.original_text}",
        block("Confirmed requirements", safe_json(brief.confirmed_requirements)),
        block("Unclear requirements", safe_json(brief.unclear_requirements)),
        block("Missing requirements", safe_json(brief.missing_requirements)),
        block("Client questions", safe_json(brief.client_questions)),
        f"Clarity score: {brief.completeness_score}",
    ]
    return "\n".join(lines)


@router.post("/ask")
def ask_assistant(
    data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    context = ""
    if data.project_id:
        context = project_context(db, data.project_id, current_user)

    history = "\n".join(
        f"{turn.role.upper()}: {turn.content}" for turn in data.history[-12:]
    )

    prompt = f"""You are BriefReady AI, a friendly assistant inside BriefReady,
a tool that turns unclear client requests into clear software requirements.

Rules:
- Be clear, short and helpful.
- If PROJECT CONTEXT is given, answer from it. Never invent client requirements.
- If the context does not contain the answer, say the client has not said it
  and suggest a question to ask the client.
- For general questions about software projects or BriefReady, answer normally.

PROJECT CONTEXT:
{context or "(none selected)"}

CONVERSATION SO FAR:
{history or "(new conversation)"}

USER: {data.message}
ASSISTANT:"""

    try:
        answer = chat_with_briefready(prompt)
    except Exception as error:
        print("MINI CHAT ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail="The assistant could not respond. Check the backend terminal."
        )

    return {"answer": answer}