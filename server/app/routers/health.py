from fastapi import APIRouter

from ..config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "dataset_exists": settings.dataset_path.exists(),
        "dataset_path": str(settings.dataset_path),
        "database_path": str(settings.database_path),
    }
