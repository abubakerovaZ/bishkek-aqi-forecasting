from __future__ import annotations

import re
from pathlib import Path
from uuid import uuid4

import pandas as pd

from ..config import settings
from ..db import connect, dumps, loads, path_for_display, utc_now
from ..schemas import UploadedDataset
from .data_service import SENSOR_CODES


MAX_UPLOAD_BYTES = 80 * 1024 * 1024


def save_uploaded_dataset(filename: str, content: bytes) -> UploadedDataset:
    if not filename.lower().endswith(".csv"):
        raise ValueError("Поддерживаются только CSV-файлы.")
    if not content:
        raise ValueError("Файл пустой.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise ValueError("Файл слишком большой. Максимальный размер: 80 МБ.")

    dataset_id = f"dataset_{utc_now().replace(':', '').replace('-', '').replace('Z', '')}_{uuid4().hex[:6]}"
    safe_name = _safe_filename(filename)
    stored_path = settings.upload_dir / f"{dataset_id}_{safe_name}"
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    stored_path.write_bytes(content)

    try:
        analysis = analyze_dataset_file(stored_path)
    except Exception:
        stored_path.unlink(missing_ok=True)
        raise

    created_at = utc_now()
    result = UploadedDataset(
        id=dataset_id,
        original_name=filename,
        stored_path=path_for_display(stored_path),
        created_at=created_at,
        **analysis,
    )

    with connect() as conn:
        conn.execute(
            """
            INSERT INTO uploaded_datasets (
                id, original_name, stored_path, row_count, column_count, delimiter,
                datetime_column, period_start, period_end, stations_json,
                feature_groups_json, checks_json, is_ready, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result.id,
                result.original_name,
                str(stored_path),
                result.row_count,
                result.column_count,
                result.delimiter,
                result.datetime_column,
                result.period_start,
                result.period_end,
                dumps(result.stations),
                dumps(result.feature_groups),
                dumps([check.model_dump() for check in result.checks]),
                int(result.is_ready),
                result.created_at,
            ),
        )

    return result


def analyze_dataset_file(path: Path) -> dict:
    delimiter = _detect_delimiter(path)
    df = pd.read_csv(path, sep=delimiter, low_memory=False)
    df.columns = [str(column).strip() for column in df.columns]

    datetime_column = _find_datetime_column(df.columns)
    parsed_datetimes = (
        pd.to_datetime(df[datetime_column], errors="coerce") if datetime_column else pd.Series(dtype="datetime64[ns]")
    )
    valid_datetimes = parsed_datetimes.dropna()
    station_columns = _find_station_columns(df.columns)
    feature_groups = _find_feature_groups(df.columns)
    empty_string_cells = df.astype(str).apply(lambda column: column.str.strip().eq("")).sum().sum()
    missing_cells = int(df.isna().sum().sum() + empty_string_cells)
    large_gaps = _count_large_gaps(valid_datetimes, max_gap_hours=21)
    checks = [
        {
            "label": "Колонка времени",
            "status": "ready" if datetime_column else "error",
            "detail": f"Найдена колонка {datetime_column}." if datetime_column else "Не найдена колонка datetime/date/time.",
        },
        {
            "label": "Строки данных",
            "status": "ready" if len(df) else "error",
            "detail": f"{len(df)} строк после заголовка." if len(df) else "В CSV нет строк данных.",
        },
        {
            "label": "Станции и целевые ряды",
            "status": "ready" if station_columns["stations"] else "error",
            "detail": (
                f"Найдены станции: {', '.join(station_columns['stations'])}."
                if station_columns["stations"]
                else "Не найдены колонки AQI/PM по станциям."
            ),
        },
        {
            "label": "Метеопризнаки",
            "status": "ready" if feature_groups["weather"] else "warning",
            "detail": ", ".join(feature_groups["weather"]) if feature_groups["weather"] else "Метеоколонки не распознаны.",
        },
        {
            "label": "Пропуски",
            "status": "ready" if missing_cells == 0 else "warning",
            "detail": "Пустые ячейки не найдены." if missing_cells == 0 else f"Найдено пустых ячеек: {missing_cells}.",
        },
        {
            "label": "Разрывы временного ряда",
            "status": "ready" if large_gaps == 0 else "warning",
            "detail": f"Разрывов больше 21 часа: {large_gaps}." if datetime_column else "Проверка невозможна без даты.",
        },
    ]

    return {
        "row_count": int(len(df)),
        "column_count": int(len(df.columns)),
        "delimiter": delimiter,
        "datetime_column": datetime_column or None,
        "period_start": valid_datetimes.min().date().isoformat() if not valid_datetimes.empty else None,
        "period_end": valid_datetimes.max().date().isoformat() if not valid_datetimes.empty else None,
        "stations": station_columns["stations"],
        "feature_groups": feature_groups,
        "checks": checks,
        "is_ready": all(check["status"] != "error" for check in checks),
    }


def list_uploaded_datasets() -> list[UploadedDataset]:
    with connect() as conn:
        rows = conn.execute("SELECT * FROM uploaded_datasets ORDER BY created_at DESC").fetchall()
    return [_row_to_dataset(row) for row in rows]


def get_uploaded_dataset(dataset_id: str) -> UploadedDataset | None:
    with connect() as conn:
        row = conn.execute("SELECT * FROM uploaded_datasets WHERE id = ?", (dataset_id,)).fetchone()
    return _row_to_dataset(row) if row else None


def resolve_dataset_source(dataset_id: str | None) -> tuple[Path, str, str]:
    if dataset_id is None:
        return settings.dataset_path, ",", "datetime"

    with connect() as conn:
        row = conn.execute(
            "SELECT stored_path, delimiter, datetime_column, is_ready FROM uploaded_datasets WHERE id = ?",
            (dataset_id,),
        ).fetchone()
    if row is None or not row["is_ready"]:
        raise ValueError("Выбранный CSV отсутствует или не прошёл проверку.")
    path = Path(row["stored_path"])
    if not path.is_file():
        raise ValueError("Выбранный CSV больше недоступен на сервере.")
    return path, row["delimiter"], row["datetime_column"]


def _row_to_dataset(row) -> UploadedDataset:
    return UploadedDataset(
        id=row["id"],
        original_name=row["original_name"],
        stored_path=path_for_display(Path(row["stored_path"])),
        row_count=row["row_count"],
        column_count=row["column_count"],
        delimiter=row["delimiter"],
        datetime_column=row["datetime_column"],
        period_start=row["period_start"],
        period_end=row["period_end"],
        stations=loads(row["stations_json"], []),
        feature_groups=loads(row["feature_groups_json"], {}),
        checks=loads(row["checks_json"], []),
        is_ready=bool(row["is_ready"]),
        created_at=row["created_at"],
    )


def _safe_filename(filename: str) -> str:
    safe = re.sub(r"[^A-Za-z0-9_.()-]+", "_", Path(filename).name)
    return safe or "dataset.csv"


def _detect_delimiter(path: Path) -> str:
    first_line = path.read_text(encoding="utf-8-sig", errors="ignore").splitlines()[0]
    return ";" if first_line.count(";") > first_line.count(",") else ","


def _find_datetime_column(columns) -> str:
    for column in columns:
        if str(column).strip().lower() in {"datetime", "date_time", "timestamp", "time", "date"}:
            return str(column)
    return ""


def _find_station_columns(columns) -> dict[str, list[str]]:
    stations: set[str] = set()
    station_columns: list[str] = []

    for column in columns:
        normalized = str(column).lower()
        if not re.search(r"(aqi|pm2?\.?5?|pm25|pm_25)", normalized):
            continue
        for sensor in SENSOR_CODES:
            short = sensor.lower()
            if normalized.endswith(f"_{short}") or f"_{short}_" in normalized or f"sensor_{short}" in normalized:
                stations.add(sensor)
                station_columns.append(str(column))
                break

    return {"stations": sorted(stations), "columns": station_columns}


def _find_feature_groups(columns) -> dict[str, list[str]]:
    groups: dict[str, list[str]] = {"targets": [], "weather": [], "service": []}

    for column in columns:
        name = str(column)
        normalized = name.lower()
        if re.search(r"(aqi|pm2?\.?5?|pm25|pm_25)", normalized):
            groups["targets"].append(name)
        elif re.search(r"(temp|humid|pressure|wind|precip|rain|dew|visibility|radiation)", normalized):
            groups["weather"].append(name)
        elif re.search(r"(heating|season|hour|day|month|weekday)", normalized):
            groups["service"].append(name)

    return groups


def _count_large_gaps(datetimes: pd.Series, max_gap_hours: int) -> int:
    if datetimes.empty:
        return 0
    diffs = datetimes.sort_values().diff().dropna()
    return int((diffs > pd.Timedelta(hours=max_gap_hours)).sum())
