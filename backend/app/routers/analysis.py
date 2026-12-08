
from fastapi import APIRouter, HTTPException

from app.schemas.schemas import RequestCreate, AnalysisResponse
from app.services.ai_service import analyze_request

router = APIRouter(
    prefix="/analysis",
    tags=["AI Request Analysis"]
)

@router.post("/analyze", response_model=AnalysisResponse)
def analyze_project_request(request: RequestCreate):

    try:
        result = analyze_request(request.original_text)
        return result

    except Exception as error:
        print("AI ANALYSIS ERROR:", repr(error))

        raise HTTPException(
            status_code=502,
            detail="AI analysis failed. Check the backend CMD."
        )