from __future__ import annotations

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import init_db
from .routers import datasets, forecast, health, models, reports, stations, training


app = FastAPI(title="Bishkek AQI STGAT-TCN API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


app.include_router(health.router, prefix="/api")
app.include_router(stations.router, prefix="/api")
app.include_router(datasets.router, prefix="/api")
app.include_router(training.router, prefix="/api")
app.include_router(models.router, prefix="/api")
app.include_router(forecast.router, prefix="/api")
app.include_router(reports.router, prefix="/api")


@app.get("/ping")
def ping() -> dict[str, str]:
    return {"status": "ok_projectZ"}


app.mount("/", StaticFiles(directory=settings.client_dir, html=True), name="client")
