import sys
import os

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
from api.routes import (
    dataset_routes, preprocessing_routes, training_routes,
    evaluation_routes, prediction_routes, automl_routes,
    visualization_routes, report_routes, assistant_routes,
    deployment_routes, lab_routes
)

app = FastAPI(title="MyML Studio ML Service")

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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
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

@app.get("/health")
def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
