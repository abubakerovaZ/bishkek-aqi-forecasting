from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..schemas import ForecastRequest, ForecastRunResult
from ..services.forecast_service import get_forecast_run, run_forecast

router = APIRouter(prefix="/forecast", tags=["forecast"])


@router.post("/runs", response_model=ForecastRunResult)
def create_forecast_run(request: ForecastRequest) -> ForecastRunResult:
    try:
        return ForecastRunResult(**run_forecast(request))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/runs/{forecast_id}")
def read_forecast_run(forecast_id: str):
    result = get_forecast_run(forecast_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Forecast run not found")
    return result
