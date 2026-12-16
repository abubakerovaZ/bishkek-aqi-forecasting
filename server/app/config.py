from __future__ import annotations

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]


class Settings:
    dataset_path: Path
    database_path: Path
    artifact_dir: Path
    upload_dir: Path
    client_dir: Path
    allowed_origins: list[str]

    def __init__(self) -> None:
        self.dataset_path = self._resolve_path(
            os.getenv("AQI_DATASET_PATH", "../dataZ/meteo_2021_23_heating(ABCDEFGU).csv")
        )
        self.database_path = self._resolve_path(
            os.getenv("AQI_DATABASE_PATH", "app/storage/database/aqi_system.sqlite3")
        )
        self.artifact_dir = self._resolve_path(
            os.getenv("AQI_ARTIFACT_DIR", "app/storage/artifacts")
        )
        self.upload_dir = self._resolve_path(
            os.getenv("AQI_UPLOAD_DIR", "app/storage/uploads")
        )
        self.client_dir = self._resolve_path(os.getenv("AQI_CLIENT_DIR", ".."))
        origins = os.getenv(
            "AQI_ALLOWED_ORIGINS",
            "http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8000,http://localhost:8000",
        )
        self.allowed_origins = [origin.strip() for origin in origins.split(",") if origin.strip()]

    @staticmethod
    def _resolve_path(value: str) -> Path:
        path = Path(value)
        if path.is_absolute():
            return path
        return (BASE_DIR / path).resolve()


settings = Settings()
