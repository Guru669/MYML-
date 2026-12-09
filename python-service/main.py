import sys
import os
import hmac

# Absolute path to local_packages
current_dir = os.path.dirname(os.path.abspath(__file__))
local_packages = os.path.join(current_dir, "local_packages")

if os.path.exists(local_packages):
    # Just insert at the top, don't wipe sys.path
    if local_packages not in sys.path:
        sys.path.insert(0, local_packages)

# Only remove specific problematic paths that cause version conflicts
sys.path = [p for p in sys.path if "E:\\PythonPackages" not in p and "hermes-agent" not in p]

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv(os.path.join(current_dir, ".env"))

from api.routes import (
    dataset_routes, preprocessing_routes, training_routes,
    evaluation_routes, prediction_routes, automl_routes,
    visualization_routes, report_routes, assistant_routes,
    deployment_routes, lab_routes, synthetic_data_routes, stress_testing_routes,
    fairness_routes, marketplace_routes
)

app = FastAPI(title="MyML Studio ML Service")

@app.middleware("http")
async def require_service_auth(request: Request, call_next):
    path = request.url.path
    is_internal_api = path.startswith("/api/v1/")
    is_public_prediction = path.startswith("/api/v1/model/public/predict/")
    if is_internal_api and not is_public_prediction:
        service_token = os.getenv("PYTHON_SERVICE_TOKEN")
        if not service_token:
            return JSONResponse(
                status_code=503,
                content={"detail": "Service authentication is not configured"},
            )
        provided_token = request.headers.get("X-ML-Service-Token", "")
        if not hmac.compare_digest(provided_token, service_token):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized service request"})
    return await call_next(request)

@app.exception_handler(ValueError)
async def value_error_exception_handler(request: Request, exc: ValueError):
    return JSONResponse(
        status_code=400,
        content={"error": str(exc), "type": "ValueError"},
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": str(exc), "type": type(exc).__name__},
    )

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173,http://localhost:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(dataset_routes.router, prefix="/api/v1/dataset", tags=["dataset"])
app.include_router(preprocessing_routes.router, prefix="/api/v1/preprocessing", tags=["preprocessing"])
app.include_router(training_routes.router, prefix="/api/v1/training", tags=["training"])
app.include_router(evaluation_routes.router, prefix="/api/v1/evaluation", tags=["evaluation"])
app.include_router(prediction_routes.router, prefix="/api/v1/prediction", tags=["prediction"])
app.include_router(automl_routes.router, prefix="/api/v1/automl", tags=["automl"])
app.include_router(visualization_routes.router, prefix="/api/v1/visualization", tags=["visualization"])
app.include_router(report_routes.router, prefix="/api/v1/report", tags=["report"])
app.include_router(assistant_routes.router, prefix="/api/v1/assistant", tags=["assistant"])
app.include_router(deployment_routes.router, prefix="/api/v1/model", tags=["deployment"])
app.include_router(lab_routes.router, prefix="/api/v1/lab", tags=["lab"])
app.include_router(synthetic_data_routes.router, prefix="/api/v1/synthetic-data", tags=["synthetic-data"])
app.include_router(stress_testing_routes.router, prefix="/api/v1/stress-testing", tags=["stress-testing"])
app.include_router(fairness_routes.router, prefix="/api/v1/fairness", tags=["fairness"])
app.include_router(marketplace_routes.router, prefix="/api/v1/marketplace", tags=["marketplace"])

@app.get("/health")
def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
