from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler


FEATURES_METEO_CANDIDATES = [
    "wind_speed",
    "dew_point",
    "temp",
    "osad",
    "humidity",
    "pressure",
    "total_coal",
    "is_heating",
]
FEATURES_PER_SENSOR = ["pm", "aqi", "pm_delta", "aqi_delta"]
SENSOR_FEATURE_BY_REQUEST = {
    "PM": "pm",
    "AQI": "aqi",
    "PM_DELTA": "pm_delta",
    "AQI_DELTA": "aqi_delta",
}
EXCLUDED_MONTHS = {pd.Period("2021-11", freq="M")}


def select_node_features(df: pd.DataFrame, selected_features: list[str] | None) -> tuple[list[str], list[str]]:
    if not selected_features:
        return [column for column in FEATURES_METEO_CANDIDATES if column in df.columns], FEATURES_PER_SENSOR.copy()

    selected_upper = {str(feature).strip().upper() for feature in selected_features}
    selected_lower = {str(feature).strip().lower() for feature in selected_features}
    features_meteo = [
        column
        for column in FEATURES_METEO_CANDIDATES
        if column in df.columns and column.lower() in selected_lower
    ]
    features_per_sensor = [
        feature_name
        for request_name, feature_name in SENSOR_FEATURE_BY_REQUEST.items()
        if request_name in selected_upper
    ]

    if not features_meteo and not features_per_sensor:
        raise ValueError("No usable input features were selected.")

    return features_meteo, features_per_sensor


def prepare_sequences(
    df: pd.DataFrame,
    sensors: list[str],
    seq_len: int,
    pred_horizon: int,
    time_step_hours: int,
    selected_features: list[str] | None = None,
) -> dict[str, object]:
    features_meteo, features_per_sensor = select_node_features(df, selected_features)
    node_feature_cols = features_meteo + features_per_sensor
    n_features = len(node_feature_cols)
    n_nodes = len(sensors)

    required = ["datetime", *features_meteo]
    for sensor in sensors:
        required += [f"class_{sensor}"]
        if any(feature in features_per_sensor for feature in ["pm", "pm_delta"]):
            required.append(f"pm_{sensor}")
        if any(feature in features_per_sensor for feature in ["aqi", "aqi_delta"]):
            required.append(f"aqi_{sensor}")
    missing = [column for column in required if column not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {missing}")

    df_model = df.dropna(subset=required).sort_values("datetime").reset_index(drop=True)
    expected_delta = pd.Timedelta(hours=time_step_hours)

    x_list: list[np.ndarray] = []
    y_list: list[np.ndarray] = []
    target_datetimes: list[pd.Timestamp] = []
    skipped = {
        "excluded_month": 0,
        "time_gap": 0,
        "nan_x": 0,
        "nan_y": 0,
    }

    total = len(df_model) - seq_len - pred_horizon + 1
    for i in range(max(total, 0)):
        window = df_model.iloc[i : i + seq_len]
        target_row = df_model.iloc[i + seq_len + pred_horizon - 1]
        sample_span = df_model.iloc[i : i + seq_len + pred_horizon]

        span_months = set(sample_span["datetime"].dt.to_period("M"))
        if span_months & EXCLUDED_MONTHS:
            skipped["excluded_month"] += 1
            continue

        deltas = sample_span["datetime"].diff().dropna()
        if len(deltas) > 0 and not (deltas == expected_delta).all():
            skipped["time_gap"] += 1
            continue

        x = np.zeros((seq_len, n_nodes, n_features), dtype=np.float32)
        if features_meteo:
            meteo_values = window[features_meteo].to_numpy(dtype=np.float32)
            x[:, :, : len(features_meteo)] = meteo_values[:, None, :]

        for sensor_idx, sensor in enumerate(sensors):
            sensor_values = {}
            if any(feature in features_per_sensor for feature in ["pm", "pm_delta"]):
                pm_values = window[f"pm_{sensor}"].to_numpy(dtype=np.float32)
                sensor_values["pm"] = pm_values
                sensor_values["pm_delta"] = np.diff(pm_values, prepend=pm_values[0]).astype(np.float32)
            if any(feature in features_per_sensor for feature in ["aqi", "aqi_delta"]):
                aqi_values = window[f"aqi_{sensor}"].to_numpy(dtype=np.float32)
                sensor_values["aqi"] = aqi_values
                sensor_values["aqi_delta"] = np.diff(aqi_values, prepend=aqi_values[0]).astype(np.float32)

            for feature in features_per_sensor:
                feature_idx = node_feature_cols.index(feature)
                x[:, sensor_idx, feature_idx] = sensor_values[feature]

        if np.isnan(x).any() or np.isinf(x).any():
            skipped["nan_x"] += 1
            continue

        y_raw = target_row[[f"class_{sensor}" for sensor in sensors]].values
        if pd.isna(y_raw).any():
            skipped["nan_y"] += 1
            continue

        x_list.append(x)
        y_list.append(y_raw.astype(np.int64))
        target_datetimes.append(target_row["datetime"])

    if not x_list:
        raise ValueError(f"No training samples were created. Skipped: {skipped}")

    return {
        "X": np.array(x_list, dtype=np.float32),
        "y": np.array(y_list, dtype=np.int64),
        "target_datetimes": pd.to_datetime(pd.Series(target_datetimes)).reset_index(drop=True),
        "features_meteo": features_meteo,
        "features_per_sensor": features_per_sensor,
        "node_feature_cols": node_feature_cols,
        "df_model_rows": len(df_model),
        "skipped": skipped,
    }


def split_and_scale(
    X: np.ndarray,
    y: np.ndarray,
    target_datetimes: pd.Series,
    node_feature_cols: list[str],
    train_ratio: float,
) -> dict[str, object]:
    n_samples = X.shape[0]
    train_size = int(n_samples * train_ratio)

    X_train = X[:train_size]
    y_train = y[:train_size]
    X_test = X[train_size:]
    y_test = y[train_size:]

    target_train = target_datetimes.iloc[:train_size].reset_index(drop=True)
    target_test = target_datetimes.iloc[train_size:].reset_index(drop=True)

    is_heating_idx = node_feature_cols.index("is_heating") if "is_heating" in node_feature_cols else None
    norm_idx = [idx for idx in range(X.shape[-1]) if idx != is_heating_idx]

    scaler = StandardScaler() if norm_idx else None
    if scaler is not None:
        train_flat_norm = X_train.reshape(-1, X_train.shape[-1])[:, norm_idx]
        scaler.fit(train_flat_norm)

    def apply_scaling(split: np.ndarray) -> np.ndarray:
        flat = split.reshape(-1, split.shape[-1]).copy()
        if norm_idx and scaler is not None:
            flat[:, norm_idx] = scaler.transform(flat[:, norm_idx])
        if is_heating_idx is not None:
            flat[:, is_heating_idx] = (flat[:, is_heating_idx] > 0.5).astype(np.float32)
        return flat.reshape(split.shape).astype(np.float32)

    return {
        "X_train": apply_scaling(X_train),
        "y_train": y_train,
        "X_test": apply_scaling(X_test),
        "y_test": y_test,
        "target_train": target_train,
        "target_test": target_test,
        "scaler": scaler,
        "train_size": train_size,
        "norm_idx": norm_idx,
        "is_heating_idx": is_heating_idx,
    }
