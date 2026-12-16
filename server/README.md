# AQI backend for JupyterHub

This folder contains the FastAPI backend for the AQI client prototype.

## Run locally

```powershell
cd C:\Users\Admin\Documents\Codex\2026-05-14\jupiterhub-api-py-html-css-python\server
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run_server.py
```

If PyTorch is not installed in this environment, install the CPU build:

```powershell
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install torch-geometric
```

Open the full local application:

```text
http://127.0.0.1:8000/
```

The client and API are served from the same FastAPI process:

```text
GET  /ping
GET  /api/health
GET  /api/stations
POST /api/stations/period
GET  /api/models
POST /api/training/runs
GET  /api/training/runs/{run_id}
POST /api/forecast/runs
```

## Run on JupyterHub

```bash
cd server
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Install torch / torch-geometric according to the JupyterHub image.

cp .env.example .env
python run_server.py
```

If JupyterHub uses a proxy, the API will usually be available through a URL like:

```text
https://<jupyterhub-host>/user/<username>/proxy/8000/api
```

## Main endpoints

- `GET /api/health`
- `GET /api/stations`
- `POST /api/stations/period`
- `POST /api/training/runs`
- `GET /api/training/runs/{run_id}`
- `GET /api/models`
- `POST /api/forecast/runs`

The first backend version uses SQLite for metadata and the filesystem for heavy artifacts:

- model weights
- scaler
- training config
- metrics
