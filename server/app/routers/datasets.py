from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from ..config import settings
from ..schemas import UploadedDataset
from ..services.dataset_upload_service import (
    get_uploaded_dataset,
    list_uploaded_datasets,
    save_uploaded_dataset,
)

router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.post("/upload", response_model=UploadedDataset)
async def upload_dataset(file: UploadFile = File(...)) -> UploadedDataset:
    try:
        content = await file.read()
        return save_uploaded_dataset(file.filename or "dataset.csv", content)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(status_code=400, detail=f"CSV не удалось обработать: {error}") from error


@router.get("", response_model=list[UploadedDataset])
def read_uploaded_datasets() -> list[UploadedDataset]:
    return list_uploaded_datasets()


@router.get("/default.csv")
def read_default_dataset():
    if not settings.dataset_path.is_file():
        raise HTTPException(status_code=404, detail="Основной CSV не найден.")
    return FileResponse(settings.dataset_path, media_type="text/csv", filename=settings.dataset_path.name)


@router.get("/{dataset_id}", response_model=UploadedDataset)
def read_uploaded_dataset(dataset_id: str) -> UploadedDataset:
    dataset = get_uploaded_dataset(dataset_id)
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return dataset
