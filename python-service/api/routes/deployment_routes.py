from fastapi import APIRouter, Body
from services import model_storage
import time

router = APIRouter()

# Active deployments in memory for now
active_deployments = {}

@router.post("/deploy")
async def deploy_model(modelId: str = Body(...), modelPath: str = Body(...)):
    # In a real system, this might spin up a container or update a load balancer
    # Here we just register it as active
    active_deployments[modelId] = {
        "modelPath": modelPath,
        "deployedAt": time.time(),
        "status": "active"
    }

    # Generate a dummy public endpoint URL
    deployment_url = f"http://localhost:8000/api/v1/public/predict/{modelId}"

    return {
        "status": "deployed",
        "deploymentUrl": deployment_url
    }

@router.post("/public/predict/{modelId}")
async def public_predict(modelId: str, data: dict = Body(...)):
    # This acts as the generated REST API endpoint
    # For demo, we just use predictor.predict_single which already handles loading
    from core.prediction import predictor

    start_time = time.time()
    try:
        # Pass modelId which is often used as model_name
        result = predictor.predict_single(modelId, data)
        latency = (time.time() - start_time) * 1000 # ms

        return {
            "prediction": result["prediction"],
            "confidence": result.get("confidence"),
            "latency_ms": round(latency, 2),
            "model_version": "1.0.0",
            "status": "success"
        }
    except Exception as e:
        return {"status": "error", "error": str(e)}, 500

@router.get("/{modelId}/monitoring")
async def get_monitoring(modelId: str):
    # Mock monitoring data
    return {
        "avgLatency": 42.5,
        "totalPredictions": 1250,
        "errorCount": 2,
        "lastDriftScore": 0.04,
        "accuracyHistory": [0.94, 0.95, 0.94, 0.96, 0.95],
        "latencyHistory": [45, 48, 42, 50, 44],
        "cpuUsage": "12%",
        "ramUsage": "256MB"
    }
