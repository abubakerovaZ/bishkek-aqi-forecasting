from __future__ import annotations

import copy
import json
import random
import traceback
import uuid
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from ..config import settings
from ..db import connect, dumps, loads, utc_now
from ..schemas import TrainingRequest, TrainingRunStatus
from .data_service import ensure_class_columns, load_aqi_dataframe
from .dataset_upload_service import resolve_dataset_source
from .graph_service import build_weighted_graph


def group_key(sensors: list[str]) -> str:
    return "".join(sorted(sensors))


def create_training_run(request: TrainingRequest) -> str:
    run_id = f"train_{utc_now().replace(':', '').replace('-', '').replace('Z', '')}_{uuid.uuid4().hex[:6]}"
    now = utc_now()

    with connect() as conn:
        conn.execute(
            """
            INSERT INTO training_runs
            (id, status, progress, message, request_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                run_id,
                "queued",
                0,
                "Запуск поставлен в очередь",
                dumps(request.model_dump()),
                now,
                now,
            ),
        )
        conn.execute(
            "INSERT INTO run_events (run_id, level, message, created_at) VALUES (?, ?, ?, ?)",
            (run_id, "info", "Создан запуск обучения", now),
        )

    return run_id


def get_training_run(run_id: str) -> TrainingRunStatus | None:
    with connect() as conn:
        row = conn.execute("SELECT * FROM training_runs WHERE id = ?", (run_id,)).fetchone()
        if row is None:
            return None
        events = conn.execute(
            "SELECT level, message, created_at FROM run_events WHERE run_id = ? ORDER BY id ASC",
            (run_id,),
        ).fetchall()

    return TrainingRunStatus(
        id=row["id"],
        status=row["status"],
        progress=row["progress"],
        message=row["message"],
        request=loads(row["request_json"], {}),
        metrics=loads(row["metrics_json"], None),
        error=row["error"],
        model_id=row["model_id"],
        events=[dict(event) for event in events],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
        finished_at=row["finished_at"],
    )


def update_run(
    run_id: str,
    *,
    status: str | None = None,
    progress: int | None = None,
    message: str | None = None,
    metrics: dict[str, Any] | None = None,
    error: str | None = None,
    model_id: str | None = None,
    finished: bool = False,
    event: str | None = None,
    level: str = "info",
) -> None:
    fields: list[str] = ["updated_at = ?"]
    values: list[Any] = [utc_now()]

    if status is not None:
        fields.append("status = ?")
        values.append(status)
    if progress is not None:
        fields.append("progress = ?")
        values.append(progress)
    if message is not None:
        fields.append("message = ?")
        values.append(message)
    if metrics is not None:
        fields.append("metrics_json = ?")
        values.append(dumps(metrics))
    if error is not None:
        fields.append("error = ?")
        values.append(error)
    if model_id is not None:
        fields.append("model_id = ?")
        values.append(model_id)
    if finished:
        fields.append("finished_at = ?")
        values.append(utc_now())

    values.append(run_id)

    with connect() as conn:
        conn.execute(f"UPDATE training_runs SET {', '.join(fields)} WHERE id = ?", values)
        if event:
            conn.execute(
                "INSERT INTO run_events (run_id, level, message, created_at) VALUES (?, ?, ?, ?)",
                (run_id, level, event, utc_now()),
            )


def run_training_job(run_id: str, request: TrainingRequest) -> None:
    try:
        update_run(run_id, status="running", progress=3, message="Загрузка данных", event="Загрузка CSV-файла")
        metrics, model_id = _train_model(run_id, request)
        update_run(
            run_id,
            status="completed",
            progress=100,
            message="Обучение завершено",
            metrics=metrics,
            model_id=model_id,
            finished=True,
            event="Обучение успешно завершено",
        )
    except Exception as exc:
        update_run(
            run_id,
            status="failed",
            progress=100,
            message="Ошибка обучения",
            error=f"{exc}\n{traceback.format_exc()}",
            finished=True,
            event=f"Ошибка обучения: {exc}",
            level="error",
        )


def _train_model(run_id: str, request: TrainingRequest) -> tuple[dict[str, Any], str]:
    import torch
    from sklearn.metrics import classification_report, confusion_matrix, f1_score
    from torch.utils.data import DataLoader, TensorDataset

    from ..ml.dataset_builder import prepare_sequences, split_and_scale
    from ..ml.stgat_tcn import FocalLoss, STGAT_TCN

    seed = 42
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    update_run(run_id, progress=7, message=f"Устройство: {device}", event=f"Устройство обучения: {device}")

    path, delimiter, datetime_column = resolve_dataset_source(request.datasetId)
    df = load_aqi_dataframe(
        path, request.periodStart, request.periodEnd,
        delimiter=delimiter, datetime_column=datetime_column,
    )
    df = ensure_class_columns(df, request.sensors)

    prepared = prepare_sequences(
        df=df,
        sensors=request.sensors,
        seq_len=request.seqLen,
        pred_horizon=request.predHorizon,
        time_step_hours=request.timeStepHours,
        selected_features=request.features,
    )
    update_run(
        run_id,
        progress=18,
        message="Выборки сформированы",
        event=f"X={prepared['X'].shape}, y={prepared['y'].shape}, skipped={prepared['skipped']}",
    )

    split = split_and_scale(
        X=prepared["X"],
        y=prepared["y"],
        target_datetimes=prepared["target_datetimes"],
        node_feature_cols=prepared["node_feature_cols"],
        train_ratio=request.trainPercent / 100,
    )
    edge_index_np, edge_attr_np, dist_mat = build_weighted_graph(request.sensors, request.distanceThresholdKm)

    X_train_t = torch.from_numpy(split["X_train"]).float()
    y_train_t = torch.from_numpy(split["y_train"]).long()
    X_test_t = torch.from_numpy(split["X_test"]).float()
    y_test_t = torch.from_numpy(split["y_test"]).long()

    train_loader = DataLoader(
        TensorDataset(X_train_t, y_train_t),
        batch_size=request.batchSize,
        shuffle=True,
        drop_last=False,
    )

    edge_index_dev = torch.tensor(edge_index_np, dtype=torch.long, device=device)
    edge_attr_dev = torch.tensor(edge_attr_np, dtype=torch.float32, device=device) if request.useWeightedGraph else None
    use_weighted_graph = request.useWeightedGraph and edge_attr_dev is not None

    weights = _compute_class_weights(y_train_t, request.classWeightMode, device)
    weights = torch.clamp(weights, max=request.maxClassWeight)
    weights = weights / weights.min()
    multipliers = torch.tensor(request.classWeightMultipliers, dtype=torch.float32, device=device)
    weights = weights * multipliers
    weights = weights / weights.min()

    model = STGAT_TCN(
        n_feat=split["X_train"].shape[-1],
        n_classes=4,
        gat_hidden=request.gatHidden,
        gat_heads=request.gatHeads,
        gat_dropout=request.gatDropout,
        tcn_hidden=request.tcnHidden,
        tcn_kernel=request.tcnKernel,
        dropout=request.dropout,
        use_edge_attr=use_weighted_graph,
    ).to(device)

    criterion = FocalLoss(gamma=request.focalGamma, weight=weights)
    optimizer = torch.optim.AdamW(model.parameters(), lr=request.learningRate, weight_decay=request.weightDecay)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=request.epochs, eta_min=request.minLr)

    best_train_loss = float("inf")
    best_train_f1 = -1.0
    best_model_state = None
    best_epoch = 0
    best_reason = ""
    loss_no_improve = 0
    history = {"epoch": [], "loss": [], "lr": [], "train_macro_f1": []}

    update_run(run_id, progress=25, message="Обучение модели", event="Начало train loop")
    for epoch in range(1, request.epochs + 1):
        model.train()
        train_loss_sum = 0.0

        for batch_x, batch_y in train_loader:
            batch_x = batch_x.to(device, non_blocking=True)
            batch_y = batch_y.to(device, non_blocking=True)

            logits = model(
                batch_x,
                edge_index=edge_index_dev,
                num_nodes=batch_x.shape[2],
                edge_attr=edge_attr_dev if use_weighted_graph else None,
            )
            loss = criterion(logits.reshape(-1, 4), batch_y.reshape(-1))
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), request.gradClip)
            optimizer.step()
            train_loss_sum += loss.item() * batch_x.size(0)

        scheduler.step()
        train_loss = train_loss_sum / len(train_loader.dataset)
        current_lr = optimizer.param_groups[0]["lr"]

        if train_loss < best_train_loss - request.minDelta:
            best_train_loss = train_loss
            loss_no_improve = 0
        else:
            loss_no_improve += 1

        train_f1 = np.nan
        if epoch % request.f1CheckEvery == 0 or epoch == 1:
            train_f1 = _evaluate_macro_f1(
                model,
                X_train_t,
                y_train_t,
                edge_index_dev,
                edge_attr_dev,
                use_weighted_graph,
                device,
            )
            if train_f1 > best_train_f1 + 1e-4:
                best_train_f1 = train_f1
                best_model_state = copy.deepcopy(model.state_dict())
                best_epoch = epoch
                best_reason = "train_macro_f1"

        history["epoch"].append(epoch)
        history["loss"].append(float(train_loss))
        history["lr"].append(float(current_lr))
        history["train_macro_f1"].append(None if np.isnan(train_f1) else float(train_f1))

        progress = 25 + int((epoch / request.epochs) * 55)
        if epoch == 1 or epoch % max(request.f1CheckEvery, 1) == 0:
            update_run(
                run_id,
                progress=progress,
                message=f"Эпоха {epoch}/{request.epochs}: loss={train_loss:.4f}",
                event=f"[{epoch:03d}] loss={train_loss:.4f}, lr={current_lr:.2e}, train_macro_f1={train_f1}",
            )

        if loss_no_improve >= request.patienceLoss:
            update_run(run_id, progress=progress, message="Ранняя остановка", event=f"Early stopping at epoch {epoch}")
            break

    if best_model_state is None:
        best_model_state = copy.deepcopy(model.state_dict())
        best_epoch = history["epoch"][-1]
        best_reason = "last_epoch"

    model.load_state_dict(best_model_state)
    update_run(run_id, progress=84, message="Оценка на тестовой выборке", event="Запуск test evaluation")

    test_metrics = _evaluate_test(
        model=model,
        X_test_t=X_test_t,
        y_test_t=y_test_t,
        criterion=criterion,
        edge_index_dev=edge_index_dev,
        edge_attr_dev=edge_attr_dev,
        use_weighted_graph=use_weighted_graph,
        device=device,
        batch_size=request.batchSize,
    )

    y_true = test_metrics.pop("y_true")
    y_pred = test_metrics.pop("y_pred")
    report = classification_report(y_true.ravel(), y_pred.ravel(), digits=4, zero_division=0, output_dict=True)
    cm = confusion_matrix(y_true.ravel(), y_pred.ravel(), labels=[0, 1, 2, 3]).tolist()
    per_station_metrics = _build_per_station_metrics(request.sensors, y_true, y_pred)
    prediction_samples = _build_prediction_samples(
        request.sensors,
        y_true,
        y_pred,
        split["target_test"],
        max_points=100,
    )
    real_class_distribution = np.bincount(y_true.ravel(), minlength=4).astype(int).tolist()
    predicted_class_distribution = np.bincount(y_pred.ravel(), minlength=4).astype(int).tolist()

    metrics = {
        **test_metrics,
        "best_epoch": best_epoch,
        "best_train_macro_f1": float(best_train_f1),
        "best_train_loss": float(best_train_loss),
        "save_reason": best_reason,
        "classification_report": report,
        "confusion_matrix": cm,
        "per_station_metrics": per_station_metrics,
        "real_class_distribution": real_class_distribution,
        "predicted_class_distribution": predicted_class_distribution,
        "prediction_samples": prediction_samples,
        "history": history,
        "train_size": int(split["X_train"].shape[0]),
        "test_size": int(split["X_test"].shape[0]),
        "test_start": split["target_test"].iloc[0].isoformat(),
    }

    model_id = _save_artifacts(
        run_id=run_id,
        request=request,
        model=model,
        scaler=split["scaler"],
        metrics=metrics,
        prepared=prepared,
        edge_index=edge_index_np,
        edge_attr=edge_attr_np,
        dist_mat=dist_mat,
    )

    return metrics, model_id


def _build_per_station_metrics(sensors: list[str], y_true: np.ndarray, y_pred: np.ndarray) -> list[dict[str, Any]]:
    from sklearn.metrics import f1_score

    metrics = []
    for idx, sensor in enumerate(sensors):
        true_sensor = y_true[:, idx]
        pred_sensor = y_pred[:, idx]
        metrics.append(
            {
                "sensor": sensor,
                "accuracy": float((true_sensor == pred_sensor).mean()),
                "macroF1": float(f1_score(true_sensor, pred_sensor, average="macro", zero_division=0)),
            }
        )
    return metrics


def _build_prediction_samples(
    sensors: list[str],
    y_true: np.ndarray,
    y_pred: np.ndarray,
    target_datetimes,
    max_points: int = 80,
) -> list[dict[str, Any]]:
    sample_count = y_true.shape[0]
    if sample_count <= max_points:
        indices = np.arange(sample_count)
    else:
        indices = np.linspace(0, sample_count - 1, max_points).round().astype(int)

    return [
        {
            "sensor": sensor,
            "timestamps": [
                target_datetimes.iloc[int(index)].strftime("%Y-%m-%d")
                for index in indices
            ],
            "true": y_true[indices, idx].astype(int).tolist(),
            "predicted": y_pred[indices, idx].astype(int).tolist(),
        }
        for idx, sensor in enumerate(sensors)
    ]


def _compute_class_weights(y_train_t, mode: str, device):
    import torch

    y_flat = y_train_t.reshape(-1).long().cpu()
    counts = torch.bincount(y_flat, minlength=4).float()
    total = counts.sum().item()
    counts = torch.clamp(counts, min=1.0)

    if mode == "inverse":
        weights = total / (4 * counts)
    elif mode == "effective":
        beta = 0.9999
        effective_num = (1.0 - torch.pow(beta, counts)) / (1.0 - beta)
        weights = (total / effective_num) / 4
    else:
        weights = torch.sqrt(total / (4 * counts))

    weights = weights / weights.min()
    return weights.to(device)


def _evaluate_macro_f1(model, X_train_t, y_train_t, edge_index_dev, edge_attr_dev, use_weighted_graph, device):
    import torch
    from sklearn.metrics import f1_score
    from torch.utils.data import DataLoader, TensorDataset

    model.eval()
    preds = []
    true = []
    loader = DataLoader(TensorDataset(X_train_t, y_train_t), batch_size=64, shuffle=False, drop_last=False)
    with torch.no_grad():
        for batch_x, batch_y in loader:
            batch_x = batch_x.to(device, non_blocking=True)
            logits = model(
                batch_x,
                edge_index=edge_index_dev,
                num_nodes=batch_x.shape[2],
                edge_attr=edge_attr_dev if use_weighted_graph else None,
            )
            preds.append(logits.argmax(dim=-1).cpu())
            true.append(batch_y.cpu())
    y_pred = torch.cat(preds).numpy().ravel()
    y_true = torch.cat(true).numpy().ravel()
    return f1_score(y_true, y_pred, average="macro", zero_division=0)


def _evaluate_test(model, X_test_t, y_test_t, criterion, edge_index_dev, edge_attr_dev, use_weighted_graph, device, batch_size):
    import torch
    from sklearn.metrics import f1_score
    from torch.utils.data import DataLoader, TensorDataset

    model.eval()
    loader = DataLoader(TensorDataset(X_test_t, y_test_t), batch_size=batch_size, shuffle=False, drop_last=False)
    preds = []
    true = []
    test_loss_sum = 0.0
    total_samples = 0

    with torch.no_grad():
        for batch_x, batch_y in loader:
            batch_x = batch_x.to(device, non_blocking=True)
            batch_y = batch_y.to(device, non_blocking=True)
            logits = model(
                batch_x,
                edge_index=edge_index_dev,
                num_nodes=batch_x.shape[2],
                edge_attr=edge_attr_dev if use_weighted_graph else None,
            )
            loss = criterion(logits.reshape(-1, 4), batch_y.reshape(-1))
            test_loss_sum += loss.item() * batch_x.size(0)
            total_samples += batch_x.size(0)
            preds.append(logits.argmax(dim=-1).cpu())
            true.append(batch_y.cpu())

    y_pred = torch.cat(preds).numpy()
    y_true = torch.cat(true).numpy()

    return {
        "test_loss": float(test_loss_sum / total_samples),
        "accuracy": float((y_pred == y_true).mean()),
        "macro_f1": float(f1_score(y_true.ravel(), y_pred.ravel(), average="macro", zero_division=0)),
        "weighted_f1": float(f1_score(y_true.ravel(), y_pred.ravel(), average="weighted", zero_division=0)),
        "y_true": y_true,
        "y_pred": y_pred,
    }


def _save_artifacts(
    run_id: str,
    request: TrainingRequest,
    model,
    scaler,
    metrics: dict[str, Any],
    prepared: dict[str, Any],
    edge_index,
    edge_attr,
    dist_mat,
) -> str:
    import torch

    created_at = utc_now()
    stamp = created_at.replace(":", "").replace("-", "").replace("Z", "")
    run_suffix = run_id.rsplit("_", 1)[-1]
    model_id = f"stgat_tcn_{group_key(request.sensors).lower()}_{stamp}_{run_suffix}"
    model_path = settings.artifact_dir / "models" / f"{model_id}.pth"
    scaler_path = settings.artifact_dir / "scalers" / f"{model_id}_scaler.pkl"
    config_path = settings.artifact_dir / "configs" / f"{model_id}_config.json"
    report_path = settings.artifact_dir / "reports" / f"{model_id}_metrics.json"

    config = {
        "model_id": model_id,
        "training_run_id": run_id,
        "sensors": request.sensors,
        "group_key": group_key(request.sensors),
        "seq_len": request.seqLen,
        "pred_horizon": request.predHorizon,
        "time_step_hours": request.timeStepHours,
        "features_meteo": prepared["features_meteo"],
        "features_per_sensor": prepared["features_per_sensor"],
        "node_feature_cols": prepared["node_feature_cols"],
        "edge_index": edge_index.tolist(),
        "edge_attr": edge_attr.tolist(),
        "dist_mat": dist_mat.tolist(),
        "request": request.model_dump(),
        "test_start": metrics["test_start"],
    }

    torch.save({"model_state": model.state_dict(), "config": config, "metrics": metrics}, model_path)
    joblib.dump(scaler, scaler_path)
    config_path.write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")
    report_path.write_text(json.dumps(metrics, ensure_ascii=False, indent=2, default=str), encoding="utf-8")

    train_period = f"{request.periodStart} - {request.periodEnd}"
    display_name = (request.modelName or "").strip() or f"STGAT-TCN {group_key(request.sensors)}"
    description = (request.modelDescription or "").strip()
    passport = _build_model_passport(request, metrics, prepared)
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO saved_models
            (id, training_run_id, group_key, name, description, passport_json, model_type, sensors_json, train_period, metrics_json,
             config_path, model_path, scaler_path, report_path, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                model_id,
                run_id,
                group_key(request.sensors),
                display_name,
                description,
                dumps(passport),
                "STGAT-TCN",
                dumps(request.sensors),
                train_period,
                dumps(
                    {
                        "accuracy": metrics["accuracy"],
                        "macroF1": metrics["macro_f1"],
                        "weightedF1": metrics["weighted_f1"],
                        "testLoss": metrics["test_loss"],
                    }
                ),
                str(config_path),
                str(model_path),
                str(scaler_path),
                str(report_path),
                created_at,
            ),
        )

    return model_id


def _build_model_passport(
    request: TrainingRequest,
    metrics: dict[str, Any],
    prepared: dict[str, Any],
) -> dict[str, Any]:
    return {
        "stations": request.sensors,
        "groupKey": group_key(request.sensors),
        "period": {
            "start": request.periodStart,
            "end": request.periodEnd,
            "trainPercent": request.trainPercent,
            "testPercent": 100 - request.trainPercent,
        },
        "window": {
            "seqLen": request.seqLen,
            "predHorizon": request.predHorizon,
            "timeStepHours": request.timeStepHours,
            "historyHours": request.seqLen * request.timeStepHours,
            "horizonHours": request.predHorizon * request.timeStepHours,
        },
        "training": {
            "epochs": request.epochs,
            "batchSize": request.batchSize,
            "learningRate": request.learningRate,
            "weightDecay": request.weightDecay,
            "minLr": request.minLr,
            "patienceLoss": request.patienceLoss,
            "f1CheckEvery": request.f1CheckEvery,
        },
        "model": {
            "gatHidden": request.gatHidden,
            "gatHeads": request.gatHeads,
            "gatDropout": request.gatDropout,
            "tcnHidden": request.tcnHidden,
            "tcnKernel": request.tcnKernel,
            "dropout": request.dropout,
        },
        "graph": {
            "useWeightedGraph": request.useWeightedGraph,
            "distanceThresholdKm": request.distanceThresholdKm,
        },
        "loss": {
            "focalGamma": request.focalGamma,
            "classWeightMode": request.classWeightMode,
            "maxClassWeight": request.maxClassWeight,
            "classWeightMultipliers": request.classWeightMultipliers,
        },
        "features": {
            "selected": request.features,
            "meteo": prepared["features_meteo"],
            "perSensor": prepared["features_per_sensor"],
            "nodeFeatureCols": prepared["node_feature_cols"],
        },
        "data": {
            "trainSize": metrics.get("train_size"),
            "testSize": metrics.get("test_size"),
            "testStart": metrics.get("test_start"),
            "datasetId": request.datasetId,
            "skipped": prepared.get("skipped"),
        },
        "metrics": {
            "accuracy": metrics.get("accuracy"),
            "macroF1": metrics.get("macro_f1"),
            "weightedF1": metrics.get("weighted_f1"),
            "testLoss": metrics.get("test_loss"),
            "bestEpoch": metrics.get("best_epoch"),
            "saveReason": metrics.get("save_reason"),
        },
    }
