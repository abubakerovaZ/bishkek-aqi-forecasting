from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, HTTPException

from ..schemas import TrainingRequest, TrainingRunCreated, TrainingRunStatus
from ..services.training_service import create_training_run, get_training_run, run_training_job

router = APIRouter(prefix="/training", tags=["training"])


@router.post("/runs", response_model=TrainingRunCreated)
def start_training(request: TrainingRequest, background_tasks: BackgroundTasks) -> TrainingRunCreated:
    run_id = create_training_run(request)
    background_tasks.add_task(run_training_job, run_id, request)
    return TrainingRunCreated(run_id=run_id, status="queued")


@router.get("/runs/{run_id}", response_model=TrainingRunStatus)
def read_training_run(run_id: str) -> TrainingRunStatus:
    status = get_training_run(run_id)

    if status is None:
        raise HTTPException(status_code=404, detail="Training run not found")

    return status
