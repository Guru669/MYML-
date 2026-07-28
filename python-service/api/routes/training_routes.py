# api/routes/training_routes.py
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from api.schemas.training_schemas import TrainRequest, TrainResponse
from core.dataset.loader import load
from core.training.pipeline import run_training
from core.training.algorithm_metadata import ALGORITHM_METADATA
from core.analysis.dataset_analyzer import analyze_dataset
from core.analysis.algorithm_recommender import recommend_algorithm
from services import model_storage

router = APIRouter()

class AnalyzeRequest(BaseModel):
    file_path: str
    target_column: Optional[str] = None

@router.get("/algorithms")
async def get_algorithms():
    return ALGORITHM_METADATA

@router.post("/analyze")
async def analyze(request: AnalyzeRequest):
    df = load(request.file_path)
    analysis = analyze_dataset(df, request.target_column)
    recommendation = recommend_algorithm(analysis)
    return {"analysis": analysis, **recommendation}

@router.post("/train", response_model=TrainResponse)
async def train(request: TrainRequest):
    df = load(request.file_path)
    result = run_training(df, request)

    model_path = model_storage.save(result["model"], request.model_name, extra={
        "label_encoder": result.get("label_encoder"),
        "feature_encoders": result.get("feature_encoders"),
        "feature_columns": result.get("feature_columns"),
        "encoding_strategy": result.get("encoding_strategy"),
        "task_type": result["task_type"]
    })

    return TrainResponse(
        metrics=result["metrics"],
        task_type=result["task_type"],
        training_time=0.0,
        modelPath=model_path
    )
