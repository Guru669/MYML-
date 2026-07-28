# utils/socket_emitter.py
import requests
import os

NODE_SERVICE_URL = os.getenv("NODE_SERVICE_URL", "http://localhost:5001")

def emit_step(user_id, training_run_id, step_name, status, detail=None):
    if not user_id or not training_run_id:
        return

    try:
        requests.post(
            f"{NODE_SERVICE_URL}/internal/training-progress",
            json={
                "userId": user_id,
                "trainingRunId": training_run_id,
                "step": step_name,
                "status": status,
                "detail": detail
            },
            timeout=2,
        )
    except Exception as e:
        print(f"Failed to emit step {step_name}: {e}")
