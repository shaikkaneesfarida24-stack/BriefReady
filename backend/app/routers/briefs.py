import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.models import Project, ProjectRequest, User
from app.schemas.schemas import BriefSaveRequest, BriefResponse

router = APIRouter(
    prefix="/projects",
    tags=["Saved Project Briefs"]
)


def format_brief(brief):
    return {
        "id": brief.id,
        "project_id": brief.project_id,
        "original_text": brief.original_text,
        "confirmed_requirements": json.loads(
            brief.confirmed_requirements or "[]"
        ),
        "unclear_requirements": json.loads(
            brief.unclear_requirements or "[]"
        ),
        "missing_requirements": json.loads(
            brief.missing_requirements or "[]"
        ),
        "client_questions": json.loads(
            brief.client_questions or "[]"
        ),
        "completeness_score": brief.completeness_score,
        "created_at": brief.created_at
    }


@router.post(
    "/{project_id}/briefs",
    response_model=BriefResponse,
    status_code=status.HTTP_201_CREATED
)
def save_brief(
    project_id: int,
    brief_data: BriefSaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    brief = ProjectRequest(
        project_id=project.id,
        original_text=brief_data.original_text,
        confirmed_requirements=json.dumps(
            brief_data.confirmed_requirements
        ),
        unclear_requirements=json.dumps(
            brief_data.unclear_requirements
        ),
        missing_requirements=json.dumps(
            brief_data.missing_requirements
        ),
        client_questions=json.dumps(
            brief_data.client_questions
        ),
        completeness_score=brief_data.completeness_score
    )

    db.add(brief)
    db.commit()
    db.refresh(brief)

    return format_brief(brief)


@router.get(
    "/{project_id}/briefs",
    response_model=list[BriefResponse]
)
def get_saved_briefs(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    briefs = db.query(ProjectRequest).filter(
        ProjectRequest.project_id == project_id
    ).order_by(
        ProjectRequest.created_at.desc()
    ).all()

    return [format_brief(brief) for brief in briefs]