from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from ..config import settings
from ..db import connect, dumps, loads, utc_now
from ..schemas import ForecastRequest
from .data_service import load_aqi_dataframe
from .dataset_upload_service import resolve_dataset_source


CLASS_LABELS = {
    0: "Хороший (0-50)",
    1: "Умеренный (51-100)",
    2: "Нездор. для ЧГ (101-150)",
    3: "Нездоровый+ (>150)",
}


def run_forecast(request: ForecastRequest) -> dict[str, Any]:
    import torch

    from ..ml.stgat_tcn import STGAT_TCN

    model_row = _get_model_row(request.modelId)
    config_path = Path(model_row["config_path"])
    model_path = Path(model_row["model_path"])
    scaler_path = Path(model_row["scaler_path"])

    config = json.loads(config_path.read_text(encoding="utf-8"))
    model_sensors = list(config["sensors"])
    features_meteo = list(config.get("features_meteo", []))
    node_feature_cols = list(config["node_feature_cols"])
    features_per_sensor = list(
        config.get(
            "features_per_sensor",
            [feature for feature in node_feature_cols if feature not in features_meteo],
        )
    )
    request_sensors = request.stations or model_sensors

    if request_sensors != model_sensors:
        raise ValueError(
            f"Forecast sensors must match model sensors. Model={model_sensors}, request={request_sensors}"
        )

    seq_len = config["seq_len"]
    horizon_steps = config["pred_horizon"]
    step_hours = config["time_step_hours"]
    horizon_hours = horizon_steps * step_hours
    for provided, expected, label in [
        (request.historySteps, seq_len, "длина истории"),
        (request.horizonSteps, horizon_steps, "горизонт в шагах"),
        (request.horizonHours, horizon_hours, "горизонт в часах"),
        (request.stepHours, step_hours, "шаг времени"),
    ]:
        if provided is not None and provided != expected:
            raise ValueError(f"Для этой модели значение «{label}» должно быть {expected}.")

    train_request = config["request"]
    path, delimiter, datetime_column = resolve_dataset_source(train_request.get("datasetId"))
    df = load_aqi_dataframe(path, delimiter=delimiter, datetime_column=datetime_column)
    forecast_datetime = request.forecastDatetime
    if request.forecastDateMode == "test":
        forecast_datetime = config.get("test_start")
        if not forecast_datetime:
            raise ValueError("В сохранённой модели нет точной даты начала Test. Выберите дату вручную.")

    window_df, forecast_dt, history_start, history_end = _select_history_window(
        df=df,
        sensors=model_sensors,
        features_meteo=features_meteo,
        features_per_sensor=features_per_sensor,
        forecast_datetime=forecast_datetime,
        horizon_hours=horizon_hours,
        history_steps=seq_len,
        step_hours=step_hours,
        forecast_date_mode=request.forecastDateMode,
    )

    x_raw = _make_raw_window(window_df, model_sensors, features_meteo, features_per_sensor, node_feature_cols)
    scaler = joblib.load(scaler_path)
    x_scaled = _apply_scaling(x_raw, scaler, node_feature_cols)

    checkpoint = torch.load(model_path, map_location="cpu")
    use_edge_attr = bool(train_request.get("useWeightedGraph", True))

    model = STGAT_TCN(
        n_feat=x_scaled.shape[-1],
        n_classes=4,
        gat_hidden=int(train_request.get("gatHidden", 64)),
        gat_heads=int(train_request.get("gatHeads", 2)),
        gat_dropout=float(train_request.get("gatDropout", 0.3)),
        tcn_hidden=int(train_request.get("tcnHidden", 64)),
        tcn_kernel=int(train_request.get("tcnKernel", 5)),
        dropout=float(train_request.get("dropout", 0.3)),
        use_edge_attr=use_edge_attr,
    )
    model.load_state_dict(checkpoint["model_state"])
    model.eval()

    edge_index = torch.tensor(config["edge_index"], dtype=torch.long)
    edge_attr = torch.tensor(config["edge_attr"], dtype=torch.float32) if use_edge_attr else None
    x_tensor = torch.from_numpy(x_scaled).float()

    with torch.no_grad():
        logits = model(
            x_tensor,
            edge_index=edge_index,
            num_nodes=len(model_sensors),
            edge_attr=edge_attr,
        )
        probabilities = torch.softmax(logits, dim=-1).squeeze(0).cpu().numpy()

    predictions = []
    for idx, sensor in enumerate(model_sensors):
        probs = probabilities[idx]
        predicted_class = int(np.argmax(probs))
        confidence = float(probs[predicted_class])
        predictions.append(
            {
                "sensor": sensor,
                "forecast_datetime": forecast_dt.strftime("%Y-%m-%d %H:%M:%S"),
                "history_start": history_start.strftime("%Y-%m-%d %H:%M:%S"),
                "history_end": history_end.strftime("%Y-%m-%d %H:%M:%S"),
                "horizon_steps": horizon_steps,
                "horizon_hours": horizon_hours,
                "predicted_class": predicted_class,
                "predicted_label": CLASS_LABELS[predicted_class],
                "confidence": confidence,
                "prob_class_0": float(probs[0]),
                "prob_class_1": float(probs[1]),
                "prob_class_2": float(probs[2]),
                "prob_class_3": float(probs[3]),
            }
        )

    forecast_id = f"forecast_{utc_now().replace(':', '').replace('-', '').replace('Z', '')}_{uuid.uuid4().hex[:6]}"
    created_at = utc_now()
    group_key = "".join(model_sensors)
    result = {
        "id": forecast_id,
        "status": "success",
        "groupKey": group_key,
        "model": {
            "id": model_row["id"],
            "name": model_row["name"],
            "modelType": model_row["model_type"],
            "sensors": model_sensors,
        },
        "forecastDatetime": forecast_dt.strftime("%Y-%m-%d %H:%M:%S"),
        "historyStart": history_start.strftime("%Y-%m-%d %H:%M:%S"),
        "historyEnd": history_end.strftime("%Y-%m-%d %H:%M:%S"),
        "horizonSteps": horizon_steps,
        "horizonHours": horizon_hours,
        "predictions": predictions,
        "created_at": created_at,
    }

    result_path = settings.artifact_dir / "forecasts" / f"{forecast_id}.json"
    result_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    with connect() as conn:
        conn.execute(
            """
            INSERT INTO forecast_runs
            (id, model_id, group_key, sensors_json, request_json, result_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                forecast_id,
                model_row["id"],
                group_key,
                dumps(model_sensors),
                dumps(request.model_dump()),
                dumps(result),
                created_at,
            ),
        )

    return result


def get_forecast_run(forecast_id: str) -> dict[str, Any] | None:
    with connect() as conn:
        row = conn.execute("SELECT result_json FROM forecast_runs WHERE id = ?", (forecast_id,)).fetchone()
    if row is None:
        return None
    return loads(row["result_json"], {})


def _get_model_row(model_id: str):
    with connect() as conn:
        row = conn.execute("SELECT * FROM saved_models WHERE id = ?", (model_id,)).fetchone()
    if row is None:
        raise ValueError(f"Model not found: {model_id}")
    return row


def _parse_datetime(value: str) -> pd.Timestamp:
    return pd.to_datetime(value.replace("T", " "))


def _select_history_window(
    df: pd.DataFrame,
    sensors: list[str],
    features_meteo: list[str],
    features_per_sensor: list[str],
    forecast_datetime: str | None,
    horizon_hours: int,
    history_steps: int,
    step_hours: int,
    forecast_date_mode: str = "selected",
) -> tuple[pd.DataFrame, pd.Timestamp, pd.Timestamp, pd.Timestamp]:
    needed_columns = ["datetime", *features_meteo]
    for sensor in sensors:
        if any(feature in features_per_sensor for feature in ["pm", "pm_delta"]):
            needed_columns.append(f"pm_{sensor}")
        if any(feature in features_per_sensor for feature in ["aqi", "aqi_delta"]):
            needed_columns.append(f"aqi_{sensor}")
    missing = [column for column in needed_columns if column not in df.columns]
    if missing:
        raise ValueError(f"Missing forecast columns: {missing}")

    if forecast_date_mode == "latest":
        cutoff = (
            _parse_datetime(forecast_datetime) - pd.Timedelta(hours=horizon_hours)
            if forecast_datetime else df["datetime"].max()
        )
        return _select_latest_complete_window(
            df=df,
            needed_columns=needed_columns,
            requested_history_end=cutoff,
            horizon_hours=horizon_hours,
            history_steps=history_steps,
            step_hours=step_hours,
        )

    if not forecast_datetime:
        raise ValueError("Укажите дату и время прогноза.")
    forecast_dt = _parse_datetime(forecast_datetime)
    history_end = forecast_dt - pd.Timedelta(hours=horizon_hours)
    history_start = history_end - pd.Timedelta(hours=(history_steps - 1) * step_hours)
    expected_datetimes = pd.date_range(
        start=history_start,
        end=history_end,
        freq=f"{step_hours}h",
    )
    window_df = df[df["datetime"].isin(expected_datetimes)].sort_values("datetime").reset_index(drop=True)

    if len(window_df) != history_steps:
        raise ValueError(
            f"Not enough history rows for forecast. Need {history_steps}, found {len(window_df)}. "
            f"Window: {history_start} -> {history_end}"
        )

    if window_df[needed_columns].isna().any().any():
        raise ValueError("History window contains NaN values. Choose another forecast date.")

    return window_df, forecast_dt, history_start, history_end


def _select_latest_complete_window(
    df: pd.DataFrame,
    needed_columns: list[str],
    requested_history_end: pd.Timestamp,
    horizon_hours: int,
    history_steps: int,
    step_hours: int,
) -> tuple[pd.DataFrame, pd.Timestamp, pd.Timestamp, pd.Timestamp]:
    candidate_datetimes = (
        df.loc[df["datetime"] <= requested_history_end, "datetime"]
        .dropna()
        .sort_values(ascending=False)
        .drop_duplicates()
        .tolist()
    )

    for history_end in candidate_datetimes:
        history_start = history_end - pd.Timedelta(hours=(history_steps - 1) * step_hours)
        expected_datetimes = pd.date_range(start=history_start, end=history_end, freq=f"{step_hours}h")
        window_df = df[df["datetime"].isin(expected_datetimes)].sort_values("datetime").reset_index(drop=True)

        if len(window_df) != history_steps:
            continue
        if window_df[needed_columns].isna().any().any():
            continue

        forecast_dt = history_end + pd.Timedelta(hours=horizon_hours)
        return window_df, forecast_dt, history_start, history_end

    raise ValueError("No complete history window found for the selected model and sensors.")


def _make_raw_window(
    window_df: pd.DataFrame,
    sensors: list[str],
    features_meteo: list[str],
    features_per_sensor: list[str],
    node_feature_cols: list[str],
) -> np.ndarray:
    seq_len = len(window_df)
    n_nodes = len(sensors)
    n_features = len(node_feature_cols)
    x = np.zeros((seq_len, n_nodes, n_features), dtype=np.float32)

    if features_meteo:
        meteo_values = window_df[features_meteo].to_numpy(dtype=np.float32)
        x[:, :, : len(features_meteo)] = meteo_values[:, None, :]

    for sensor_idx, sensor in enumerate(sensors):
        sensor_values = {}
        if any(feature in features_per_sensor for feature in ["pm", "pm_delta"]):
            pm_values = window_df[f"pm_{sensor}"].to_numpy(dtype=np.float32)
            sensor_values["pm"] = pm_values
            sensor_values["pm_delta"] = np.diff(pm_values, prepend=pm_values[0]).astype(np.float32)
        if any(feature in features_per_sensor for feature in ["aqi", "aqi_delta"]):
            aqi_values = window_df[f"aqi_{sensor}"].to_numpy(dtype=np.float32)
            sensor_values["aqi"] = aqi_values
            sensor_values["aqi_delta"] = np.diff(aqi_values, prepend=aqi_values[0]).astype(np.float32)

        for feature in features_per_sensor:
            feature_idx = node_feature_cols.index(feature)
            x[:, sensor_idx, feature_idx] = sensor_values[feature]

    if np.isnan(x).any() or np.isinf(x).any():
        raise ValueError("Forecast tensor contains NaN or inf values.")
    return x[None, ...].astype(np.float32)


def _apply_scaling(x_raw: np.ndarray, scaler, node_feature_cols: list[str]) -> np.ndarray:
    is_heating_idx = node_feature_cols.index("is_heating") if "is_heating" in node_feature_cols else None
    norm_idx = [idx for idx in range(x_raw.shape[-1]) if idx != is_heating_idx]
    flat = x_raw.reshape(-1, x_raw.shape[-1]).copy()
    if norm_idx and scaler is not None:
        flat[:, norm_idx] = scaler.transform(flat[:, norm_idx])
    if is_heating_idx is not None:
        flat[:, is_heating_idx] = (flat[:, is_heating_idx] > 0.5).astype(np.float32)
    return flat.reshape(x_raw.shape).astype(np.float32)
