from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException

from ..db import connect, loads

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/training")
def list_training_reports() -> list[dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(
            """
            SELECT
                sm.*,
                tr.status AS run_status,
                tr.created_at AS run_created_at,
                tr.finished_at AS run_finished_at,
                tr.request_json AS request_json,
                tr.metrics_json AS run_metrics_json
            FROM saved_models sm
            LEFT JOIN training_runs tr ON tr.id = sm.training_run_id
            ORDER BY sm.created_at DESC
            """
        ).fetchall()

    return [_training_report_from_row(row, include_payload=False) for row in rows]


@router.get("/training/{model_id}")
def read_training_report(model_id: str) -> dict[str, Any]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT
                sm.*,
                tr.status AS run_status,
                tr.created_at AS run_created_at,
                tr.finished_at AS run_finished_at,
                tr.request_json AS request_json,
                tr.metrics_json AS run_metrics_json
            FROM saved_models sm
            LEFT JOIN training_runs tr ON tr.id = sm.training_run_id
            WHERE sm.id = ?
            """,
            (model_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="Training report not found")

    return _training_report_from_row(row, include_payload=True)


@router.get("/forecasts")
def list_forecast_reports() -> list[dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(
            """
            SELECT
                fr.*,
                sm.name AS model_name,
                sm.model_type AS model_type
            FROM forecast_runs fr
            LEFT JOIN saved_models sm ON sm.id = fr.model_id
            ORDER BY fr.created_at DESC
            """
        ).fetchall()

    return [_forecast_report_from_row(row, include_payload=False) for row in rows]


@router.get("/forecasts/{forecast_id}")
def read_forecast_report(forecast_id: str) -> dict[str, Any]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT
                fr.*,
                sm.name AS model_name,
                sm.model_type AS model_type
            FROM forecast_runs fr
            LEFT JOIN saved_models sm ON sm.id = fr.model_id
            WHERE fr.id = ?
            """,
            (forecast_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="Forecast report not found")

    return _forecast_report_from_row(row, include_payload=True)


def _training_report_from_row(row, *, include_payload: bool) -> dict[str, Any]:
    metrics = _load_json_file(row["report_path"]) or loads(row["run_metrics_json"], {}) or loads(row["metrics_json"], {})
    summary_metrics = loads(row["metrics_json"], {})
    report = {
        "id": row["id"],
        "type": "training",
        "title": row["name"],
        "description": row["description"] or "",
        "trainingRunId": row["training_run_id"],
        "groupKey": row["group_key"],
        "modelType": row["model_type"],
        "sensors": loads(row["sensors_json"], []),
        "trainPeriod": row["train_period"],
        "metrics": summary_metrics,
        "runStatus": row["run_status"],
        "createdAt": row["created_at"],
        "finishedAt": row["run_finished_at"],
    }

    if include_payload:
        report.update(
            {
                "request": loads(row["request_json"], {}),
                "passport": loads(row["passport_json"], {}),
                "fullMetrics": metrics,
                "artifacts": {
                    "configPath": row["config_path"],
                    "modelPath": row["model_path"],
                    "scalerPath": row["scaler_path"],
                    "reportPath": row["report_path"],
                },
            }
        )

    return report


def _forecast_report_from_row(row, *, include_payload: bool) -> dict[str, Any]:
    result = loads(row["result_json"], {})
    predictions = result.get("predictions", [])
    report = {
        "id": row["id"],
        "type": "forecast",
        "title": f"Прогноз {result.get('groupKey', row['group_key'])} на {result.get('forecastDatetime', '-')}",
        "modelId": row["model_id"],
        "modelName": row["model_name"] or result.get("model", {}).get("name", "-"),
        "modelType": row["model_type"] or result.get("model", {}).get("modelType", "-"),
        "groupKey": row["group_key"],
        "sensors": loads(row["sensors_json"], []),
        "forecastDatetime": result.get("forecastDatetime"),
        "historyStart": result.get("historyStart"),
        "historyEnd": result.get("historyEnd"),
        "horizonHours": result.get("horizonHours"),
        "predictionCount": len(predictions),
        "createdAt": row["created_at"],
    }

    if include_payload:
        report.update(
            {
                "request": loads(row["request_json"], {}),
                "result": result,
            }
        )

    return report


def _load_json_file(value: str | None) -> dict[str, Any] | None:
    if not value:
        return None
    path = Path(value)
    if not path.exists():
        return None
    return loads(path.read_text(encoding="utf-8"), {})
