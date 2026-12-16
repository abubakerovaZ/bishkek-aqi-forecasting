from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Iterator

from .config import settings


def utc_now() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def ensure_storage() -> None:
    settings.database_path.parent.mkdir(parents=True, exist_ok=True)
    settings.artifact_dir.mkdir(parents=True, exist_ok=True)
    (settings.artifact_dir / "models").mkdir(parents=True, exist_ok=True)
    (settings.artifact_dir / "scalers").mkdir(parents=True, exist_ok=True)
    (settings.artifact_dir / "reports").mkdir(parents=True, exist_ok=True)
    (settings.artifact_dir / "configs").mkdir(parents=True, exist_ok=True)
    (settings.artifact_dir / "forecasts").mkdir(parents=True, exist_ok=True)
    settings.upload_dir.mkdir(parents=True, exist_ok=True)


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    ensure_storage()
    conn = sqlite3.connect(settings.database_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    ensure_storage()
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS training_runs (
                id TEXT PRIMARY KEY,
                status TEXT NOT NULL,
                progress INTEGER NOT NULL DEFAULT 0,
                message TEXT NOT NULL DEFAULT '',
                request_json TEXT NOT NULL,
                metrics_json TEXT,
                error TEXT,
                model_id TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                finished_at TEXT
            );

            CREATE TABLE IF NOT EXISTS saved_models (
                id TEXT PRIMARY KEY,
                training_run_id TEXT NOT NULL,
                group_key TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                passport_json TEXT NOT NULL DEFAULT '{}',
                model_type TEXT NOT NULL,
                sensors_json TEXT NOT NULL,
                train_period TEXT NOT NULL,
                metrics_json TEXT NOT NULL,
                config_path TEXT NOT NULL,
                model_path TEXT NOT NULL,
                scaler_path TEXT NOT NULL,
                report_path TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(training_run_id) REFERENCES training_runs(id)
            );

            CREATE TABLE IF NOT EXISTS run_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id TEXT NOT NULL,
                level TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS forecast_runs (
                id TEXT PRIMARY KEY,
                model_id TEXT NOT NULL,
                group_key TEXT NOT NULL,
                sensors_json TEXT NOT NULL,
                request_json TEXT NOT NULL,
                result_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(model_id) REFERENCES saved_models(id)
            );

            CREATE TABLE IF NOT EXISTS uploaded_datasets (
                id TEXT PRIMARY KEY,
                original_name TEXT NOT NULL,
                stored_path TEXT NOT NULL,
                row_count INTEGER NOT NULL,
                column_count INTEGER NOT NULL,
                delimiter TEXT NOT NULL,
                datetime_column TEXT,
                period_start TEXT,
                period_end TEXT,
                stations_json TEXT NOT NULL,
                feature_groups_json TEXT NOT NULL,
                checks_json TEXT NOT NULL,
                is_ready INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
        _ensure_column(conn, "saved_models", "description", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(conn, "saved_models", "passport_json", "TEXT NOT NULL DEFAULT '{}'")


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    columns = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})")}
    if column not in columns:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def dumps(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False, default=str)


def loads(value: str | None, default: Any = None) -> Any:
    if value is None:
        return default
    return json.loads(value)


def path_for_display(path: Path) -> str:
    try:
        return str(path.relative_to(settings.artifact_dir.parent.parent))
    except ValueError:
        return str(path)
