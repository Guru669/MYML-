# api/routes/prediction_routes.py
from fastapi import APIRouter, Body
from core.prediction import predictor
from core.dataset import loader
from pydantic import BaseModel
import pandas as pd

router = APIRouter()

class SinglePredictionRequest(BaseModel):
    modelPath: str
    data: dict

class BatchPredictionRequest(BaseModel):
    modelPath: str
    filePath: str

@router.post("/single")
async def predict_single(request: SinglePredictionRequest):
    # predictor might expect model_name (basename) or full path
    # assuming it can handle the path
    return predictor.predict_single(request.modelPath, request.data)

@router.post("/batch")
async def predict_batch(request: BatchPredictionRequest):
    df = loader.load(request.filePath)
    predictions = predictor.predict_batch(request.modelPath, df)
    return {"predictions": predictions}
