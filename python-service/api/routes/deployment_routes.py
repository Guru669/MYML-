from fastapi import APIRouter, Body, HTTPException, Request
import logging
import time

router = APIRouter()
logger = logging.getLogger(__name__)

# Active deployments in memory for now
active_deployments = {}

@router.post("/deploy")
async def deploy_model(request: Request, modelId: str = Body(...), modelPath: str = Body(...)):
    # In a real system, this might spin up a container or update a load balancer
    # Here we just register it as active
    active_deployments[modelId] = {
        "modelPath": modelPath,
        "deployedAt": time.time(),
        "status": "active"
    }

    deployment_url = f"{str(request.base_url).rstrip('/')}/api/v1/model/public/predict/{modelId}"

    return {
        "status": "deployed",
        "deploymentUrl": deployment_url
    }

@router.post("/public/predict/{modelId}")
async def public_predict(modelId: str, data: dict = Body(...)):
    from core.prediction import predictor

    deployment = active_deployments.get(modelId)
    if not deployment or deployment["status"] != "active":
        raise HTTPException(status_code=404, detail="Active deployment not found")

    start_time = time.time()
    try:
        result = predictor.predict_single(deployment["modelPath"], data)
        latency = (time.time() - start_time) * 1000 # ms

        return {
            "prediction": result["prediction"],
            "confidence": result.get("confidence"),
            "latency_ms": round(latency, 2),
            "model_version": "1.0.0",
            "status": "success"
        }
    except Exception as exc:
        logger.exception("Deployed model prediction failed")
        raise HTTPException(status_code=500, detail="Prediction failed") from exc

@router.get("/{modelId}/monitoring")
async def get_monitoring(modelId: str):
    import random
    # Generate semi-random monitoring data for demonstration
    # In a real app, this would query a metrics database
    return {
        "avgLatency": round(random.uniform(15, 60), 1),
        "totalPredictions": random.randint(1000, 50000),
        "errorCount": random.randint(0, 50),
        "lastDriftScore": round(random.uniform(0.01, 0.4), 3),
        "accuracyHistory": [round(random.uniform(0.85, 0.99), 3) for _ in range(6)],
        "latencyHistory": [random.randint(10, 80) for _ in range(6)],
        "cpuUsage": f"{random.randint(5, 45)}%",
        "ramUsage": f"{random.randint(128, 1024)}MB"
    }
