
import json

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.schemas.schemas import RequestCreate, AnalysisResponse
from app.services.ai_service import analyze_request
from app.database import get_db
from app.dependencies import get_current_user
from app.models.models import Project, ProjectRequest, User


router = APIRouter(
    prefix="/analysis",
    tags=["AI Request Analysis"]
)


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_project_request(
    request: RequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # STEP 1: Verify project ownership

    project = db.query(Project).filter(
        Project.id == request.project_id,
        Project.owner_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found or you do not have access to it."
        )

    # STEP 2: Print request details for debugging

    print("\n========== ANALYSIS DEBUG ==========")
    print("PROJECT ID:", project.id)
    print("REQUEST LENGTH:", len(request.original_text))
    print("REQUEST TEXT:", repr(request.original_text))

    try:

        # STEP 3: Check whether this exact request
        # has already been analyzed for this project.

        existing_analysis = db.query(ProjectRequest).filter(
            ProjectRequest.project_id == project.id,
            ProjectRequest.original_text == request.original_text
        ).order_by(
            ProjectRequest.id.desc()
        ).first()

        # STEP 4: Print cache status

        print(
            "CACHE RESULT:",
            "HIT" if existing_analysis else "MISS"
        )

        # STEP 5: Return saved analysis if available

        if existing_analysis:

            print("RETURNING EXISTING ANALYSIS")
            print(
                "EXISTING SCORE:",
                existing_analysis.completeness_score
            )

            return {
                "confirmed_requirements": json.loads(
                    existing_analysis.confirmed_requirements
                ),
                "unclear_requirements": json.loads(
                    existing_analysis.unclear_requirements
                ),
                "missing_requirements": json.loads(
                    existing_analysis.missing_requirements
                ),
                "client_questions": json.loads(
                    existing_analysis.client_questions
                ),
                "completeness_score": existing_analysis.completeness_score
            }

        # STEP 6: Generate a new analysis only
        # when no matching analysis exists.

        print("GENERATING NEW GEMINI ANALYSIS...")

        result = analyze_request(request.original_text)

        # STEP 7: Save the new analysis in the database

        analysis_record = ProjectRequest(
            project_id=project.id,
            original_text=request.original_text,
            confirmed_requirements=json.dumps(
                result["confirmed_requirements"]
            ),
            unclear_requirements=json.dumps(
                result["unclear_requirements"]
            ),
            missing_requirements=json.dumps(
                result["missing_requirements"]
            ),
            client_questions=json.dumps(
                result["client_questions"]
            ),
            completeness_score=result["completeness_score"]
        )

        db.add(analysis_record)
        db.commit()
        db.refresh(analysis_record)

        print("NEW ANALYSIS SAVED SUCCESSFULLY")
        print("NEW SCORE:", analysis_record.completeness_score)
        print("====================================\n")

        return result

    except HTTPException:
        raise

    except Exception as error:

        db.rollback()

        print("AI ANALYSIS ERROR:", repr(error))

        raise HTTPException(
            status_code=502,
            detail="AI analysis failed. Check the backend logs."
        )
