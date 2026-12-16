from __future__ import annotations

from pathlib import Path

import pandas as pd


SENSOR_CODES = ["A", "B", "C", "D", "F", "G", "U"]


def load_aqi_dataframe(
    dataset_path: Path,
    period_start: str | None = None,
    period_end: str | None = None,
    *,
    delimiter: str = ",",
    datetime_column: str = "datetime",
) -> pd.DataFrame:
    df = pd.read_csv(dataset_path, sep=delimiter, low_memory=False)
    df.columns = [column.strip() for column in df.columns]
    df = df.rename(columns={datetime_column: "datetime"})
    df["datetime"] = pd.to_datetime(df["datetime"], errors="coerce")
    df = df.dropna(subset=["datetime"]).sort_values("datetime").reset_index(drop=True)
    if df["datetime"].duplicated().any():
        raise ValueError("В CSV есть повторяющиеся даты и время наблюдений.")

    if period_start:
        df = df[df["datetime"] >= pd.to_datetime(period_start)]
    if period_end:
        end = pd.to_datetime(period_end) + pd.Timedelta(days=1)
        df = df[df["datetime"] < end]

    df = df.reset_index(drop=True)

    numeric_columns = df.select_dtypes(include=["number"]).columns.tolist()
    df[numeric_columns] = df[numeric_columns].ffill(limit=7).bfill(limit=7)

    return df


def aqi_to_class(value):
    if pd.isna(value):
        return pd.NA
    if value <= 50:
        return 0
    if value <= 100:
        return 1
    if value <= 150:
        return 2
    return 3


def ensure_class_columns(df: pd.DataFrame, sensors: list[str]) -> pd.DataFrame:
    df = df.copy()
    for sensor in sensors:
        aqi_col = f"aqi_{sensor}"
        class_col = f"class_{sensor}"
        if aqi_col not in df.columns:
            raise ValueError(f"Missing AQI column: {aqi_col}")
        df[aqi_col] = pd.to_numeric(df[aqi_col], errors="coerce")
        df[class_col] = df[aqi_col].apply(aqi_to_class).astype("Int64")
    return df


def analyze_shared_period(dataset_path: Path, sensors: list[str]) -> dict:
    selected = sensors or SENSOR_CODES
    df = pd.read_csv(dataset_path, parse_dates=["datetime"], low_memory=False)
    df.columns = [column.strip() for column in df.columns]
    df["datetime"] = pd.to_datetime(df["datetime"], errors="coerce")

    station_periods = []
    for sensor in selected:
        needed_columns = [column for column in [f"pm_{sensor}", f"aqi_{sensor}"] if column in df.columns]
        if not needed_columns:
            raise ValueError(f"Missing data columns for sensor {sensor}")

        available_rows = df[df[needed_columns].notna().any(axis=1)]
        if available_rows.empty:
            station_periods.append({"sensor": sensor, "start": "", "end": ""})
            continue

        station_periods.append(
            {
                "sensor": sensor,
                "start": available_rows["datetime"].min().date().isoformat(),
                "end": available_rows["datetime"].max().date().isoformat(),
            }
        )

    valid_periods = [period for period in station_periods if period["start"] and period["end"]]
    if len(valid_periods) != len(station_periods):
        missing = [period["sensor"] for period in station_periods if not period["start"] or not period["end"]]
        return {
            "sensors": selected,
            "hasOverlap": False,
            "start": None,
            "end": None,
            "limiters": missing,
            "message": f"No data for sensors: {', '.join(missing)}",
            "stationPeriods": station_periods,
        }

    start = max(period["start"] for period in valid_periods)
    end = min(period["end"] for period in valid_periods)
    has_overlap = start <= end
    limiters = [
        period["sensor"]
        for period in valid_periods
        if period["start"] == start or period["end"] == end
    ]

    return {
        "sensors": selected,
        "hasOverlap": has_overlap,
        "start": start if has_overlap else None,
        "end": end if has_overlap else None,
        "limiters": sorted(set(limiters)),
        "message": "Shared period is available" if has_overlap else "Selected sensors do not have an overlapping period",
        "stationPeriods": station_periods,
    }
