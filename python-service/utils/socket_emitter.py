# utils/socket_emitter.py
import requests
import os

NODE_SERVICE_URL = os.getenv("NODE_SERVICE_URL", "http://localhost:5001").strip()
if not NODE_SERVICE_URL.startswith(("http://", "https://")):
    NODE_SERVICE_URL = f"http://{NODE_SERVICE_URL}"
NODE_SERVICE_URL = NODE_SERVICE_URL.rstrip("/")
PYTHON_SERVICE_TOKEN = os.getenv("PYTHON_SERVICE_TOKEN", "")

def emit_step(user_id, training_run_id, step_name, status, detail=None):
    if not user_id or not training_run_id:
        return

    try:
        response = requests.post(
            f"{NODE_SERVICE_URL}/internal/training-progress",
            json={
                "userId": user_id,
                "trainingRunId": training_run_id,
                "step": step_name,
                "status": status,
                "detail": detail
            },
            headers={"X-ML-Service-Token": PYTHON_SERVICE_TOKEN},
            timeout=2,
        )
        response.raise_for_status()
    except Exception as e:
        print(f"Failed to emit step {step_name}: {e}")
