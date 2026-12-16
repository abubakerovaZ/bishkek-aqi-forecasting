from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter

from ..db import connect, loads
from ..schemas import SavedModel

router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=list[SavedModel])
def list_models(group_key: str | None = None) -> list[SavedModel]:
    query = "SELECT * FROM saved_models"
    params: list[str] = []

    if group_key:
        query += " WHERE group_key = ?"
        params.append(group_key)

    query += " ORDER BY created_at DESC"

    with connect() as conn:
        rows = conn.execute(query, params).fetchall()

    return [
        SavedModel(
            id=row["id"],
            training_run_id=row["training_run_id"],
            group_key=row["group_key"],
            name=row["name"],
            description=row["description"],
            passport=_read_passport(row),
            model_type=row["model_type"],
            sensors=loads(row["sensors_json"], []),
            train_period=row["train_period"],
            metrics=loads(row["metrics_json"], {}),
            created_at=row["created_at"],
        )
        for row in rows
    ]


def _read_passport(row) -> dict:
    passport = loads(row["passport_json"], {})
    if passport.get("window"):
        return passport

    # Older models store their window only in the config artifact.
    try:
        config = json.loads(Path(row["config_path"]).read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError):
        return passport
    seq_len, horizon, step = (config.get(key) for key in ("seq_len", "pred_horizon", "time_step_hours"))
    if all(isinstance(value, int) and value > 0 for value in (seq_len, horizon, step)):
        passport["window"] = {
            "seqLen": seq_len,
            "predHorizon": horizon,
            "timeStepHours": step,
            "historyHours": seq_len * step,
            "horizonHours": horizon * step,
        }
    return passport
