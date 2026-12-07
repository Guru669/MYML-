# api/routes/prediction_routes.py
from fastapi import APIRouter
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

class MetadataRequest(BaseModel):
    modelPath: str

@router.post("/single")
async def predict_single(request: SinglePredictionRequest):
    return predictor.predict_single(request.modelPath, request.data)

@router.post("/batch")
async def predict_batch(request: BatchPredictionRequest):
    df = loader.load(request.filePath)
    return predictor.predict_batch(request.modelPath, df)

@router.post("/metadata")
async def get_metadata(request: MetadataRequest):
    return predictor.get_metadata(request.modelPath)
