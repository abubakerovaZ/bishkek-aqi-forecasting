from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class TrainingRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "sensors": ["B", "C", "D", "F", "G", "U"],
                "modelName": "BCDFGU full features",
                "modelDescription": "Baseline run with all selected features",
                "modelType": "STGAT-TCN",
                "periodStart": "2021-03-01",
                "periodEnd": "2023-12-31",
                "trainPercent": 80,
                "seqLen": 16,
                "predHorizon": 4,
                "timeStepHours": 3,
                "batchSize": 32,
                "epochs": 1,
                "learningRate": 0.0005,
                "weightDecay": 0.0005,
                "minLr": 0.000001,
                "patienceLoss": 25,
                "minDelta": 0.0001,
                "f1CheckEvery": 1,
                "gradClip": 1.0,
                "gatHidden": 64,
                "gatHeads": 2,
                "gatDropout": 0.3,
                "tcnHidden": 64,
                "tcnKernel": 5,
                "dropout": 0.3,
                "useWeightedGraph": True,
                "distanceThresholdKm": 50,
                "focalGamma": 1.5,
                "classWeightMode": "effective",
                "maxClassWeight": 6,
                "classWeightMultipliers": [1.0, 1.0, 1.5, 1.2],
                "features": ["AQI", "PM", "Температура", "Влажность", "Давление", "Скорость ветра", "Осадки", "Уголь", "Отопление"],
            }
        }
    )

    sensors: list[str] = Field(default_factory=lambda: ["B", "C", "D", "F", "G", "U"])
    groupKey: str | None = None
    modelName: str | None = None
    modelDescription: str | None = None
    datasetId: str | None = None
    modelType: str = "STGAT-TCN"
    periodStart: str | None = "2021-03-01"
    periodEnd: str | None = "2023-12-31"
    trainPercent: float = 80
    seqLen: int = 16
    predHorizon: int = 4
    timeStepHours: int = 3
    batchSize: int = 32
    epochs: int = 80
    learningRate: float = 0.0005
    weightDecay: float = 0.0005
    minLr: float = 0.000001
    patienceLoss: int = 25
    minDelta: float = 0.0001
    f1CheckEvery: int = 1
    gradClip: float = 1.0
    gatHidden: int = 64
    gatHeads: int = 2
    gatDropout: float = 0.30
    tcnHidden: int = 64
    tcnKernel: int = 5
    dropout: float = 0.30
    useWeightedGraph: bool = True
    distanceThresholdKm: float = 50
    focalGamma: float = 1.5
    classWeightMode: str = "effective"
    maxClassWeight: float = 6
    classWeightMultipliers: list[float] = Field(default_factory=lambda: [1.0, 1.0, 1.5, 1.2])
    features: list[str] = Field(default_factory=list)

    @field_validator("sensors")
    @classmethod
    def normalize_sensors(cls, value: list[str]) -> list[str]:
        allowed = {"A", "B", "C", "D", "F", "G", "U"}
        normalized = [
            str(sensor).replace("SENSOR", "").replace("sensor", "").strip().upper()
            for sensor in value
        ]
        invalid = [sensor for sensor in normalized if sensor not in allowed]
        if invalid:
            raise ValueError(
                f"Unknown sensors: {invalid}. Use sensor codes from {sorted(allowed)}, "
                "for example ['B', 'C', 'D', 'F', 'G', 'U']."
            )
        if not normalized:
            raise ValueError("At least one sensor is required.")
        return normalized


class TrainingRunCreated(BaseModel):
    run_id: str
    status: str


class TrainingRunStatus(BaseModel):
    id: str
    status: Literal["queued", "running", "completed", "failed"]
    progress: int
    message: str
    request: dict[str, Any]
    metrics: dict[str, Any] | None = None
    error: str | None = None
    model_id: str | None = None
    events: list[dict[str, Any]] = Field(default_factory=list)
    created_at: str
    updated_at: str
    finished_at: str | None = None


class SavedModel(BaseModel):
    id: str
    training_run_id: str
    group_key: str
    name: str
    description: str = ""
    passport: dict[str, Any] = Field(default_factory=dict)
    model_type: str
    sensors: list[str]
    train_period: str
    metrics: dict[str, Any]
    created_at: str


class ForecastRequest(BaseModel):
    modelId: str
    stations: list[str] = Field(default_factory=list)
    groupKey: str | None = None
    forecastDatetime: str | None = None
    historyStart: str | None = None
    historyEnd: str | None = None
    horizonSteps: int | None = Field(default=None, gt=0)
    horizonHours: int | None = Field(default=None, gt=0)
    historySteps: int | None = Field(default=None, gt=0)
    stepHours: int | None = Field(default=None, gt=0)
    forecastDateMode: Literal["selected", "latest", "test"] = "selected"

    @field_validator("stations")
    @classmethod
    def normalize_forecast_sensors(cls, value: list[str]) -> list[str]:
        if not value:
            return []
        allowed = {"A", "B", "C", "D", "F", "G", "U"}
        normalized = [
            str(sensor).replace("SENSOR", "").replace("sensor", "").strip().upper()
            for sensor in value
        ]
        invalid = [sensor for sensor in normalized if sensor not in allowed]
        if invalid:
            raise ValueError(f"Unknown sensors: {invalid}. Use {sorted(allowed)}.")
        return normalized


class ForecastRunResult(BaseModel):
    id: str
    status: str
    groupKey: str
    model: dict[str, Any]
    forecastDatetime: str
    historyStart: str
    historyEnd: str
    horizonSteps: int
    horizonHours: int
    predictions: list[dict[str, Any]]
    created_at: str


class PeriodAnalysisRequest(BaseModel):
    sensors: list[str] = Field(default_factory=list)

    @field_validator("sensors")
    @classmethod
    def normalize_period_sensors(cls, value: list[str]) -> list[str]:
        allowed = {"A", "B", "C", "D", "F", "G", "U"}
        normalized = [
            str(sensor).replace("SENSOR", "").replace("sensor", "").strip().upper()
            for sensor in value
        ]
        invalid = [sensor for sensor in normalized if sensor not in allowed]
        if invalid:
            raise ValueError(f"Unknown sensors: {invalid}. Use {sorted(allowed)}.")
        return normalized


class PeriodAnalysisResult(BaseModel):
    sensors: list[str]
    hasOverlap: bool
    start: str | None = None
    end: str | None = None
    limiters: list[str] = Field(default_factory=list)
    message: str
    stationPeriods: list[dict[str, str]]


class DatasetCheck(BaseModel):
    label: str
    status: Literal["ready", "warning", "error"]
    detail: str


class UploadedDataset(BaseModel):
    id: str
    original_name: str
    stored_path: str
    row_count: int
    column_count: int
    delimiter: str
    datetime_column: str | None = None
    period_start: str | None = None
    period_end: str | None = None
    stations: list[str] = Field(default_factory=list)
    feature_groups: dict[str, list[str]] = Field(default_factory=dict)
    checks: list[DatasetCheck] = Field(default_factory=list)
    is_ready: bool
    created_at: str
