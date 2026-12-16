from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..config import settings
from ..schemas import PeriodAnalysisRequest, PeriodAnalysisResult
from ..services.data_service import SENSOR_CODES, analyze_shared_period

router = APIRouter(prefix="/stations", tags=["stations"])


@router.get("")
def list_stations() -> dict[str, list[str]]:
    return {"sensors": SENSOR_CODES}


@router.post("/period", response_model=PeriodAnalysisResult)
def analyze_period(request: PeriodAnalysisRequest) -> PeriodAnalysisResult:
    try:
        return PeriodAnalysisResult(**analyze_shared_period(settings.dataset_path, request.sensors))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
