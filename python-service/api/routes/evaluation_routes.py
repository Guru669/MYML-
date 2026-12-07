# api/routes/evaluation_routes.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from core.dataset import loader
from core.evaluation import regression_metrics, classification_metrics
from core.preprocessing.encoders import align_features_for_prediction
from services import model_storage
import pandas as pd

router = APIRouter()

class EvaluationRequest(BaseModel):
    modelPath: Optional[str] = None
    model_name: Optional[str] = None
    datasetPath: Optional[str] = None
    dataset_path: Optional[str] = None
    target_column: Optional[str] = None

@router.post("/run")
async def run_evaluation(request: EvaluationRequest):
    try:
        model_path = request.modelPath or request.model_name
        dataset_path = request.datasetPath or request.dataset_path

        if not model_path or not dataset_path:
            raise HTTPException(status_code=400, detail="modelPath/model_name and datasetPath/dataset_path are required")

        model, extra = model_storage.load(model_path)
        df = loader.load(dataset_path)

        target_column = request.target_column or extra.get("target_column")
        if target_column and target_column in df.columns:
            X_raw = df.drop(columns=[target_column])
            y = df[target_column]
        else:
            X_raw = df
            y = None

        encoded_feature_names = extra.get("feature_names") or extra.get("raw_feature_names")
        encoding_strategy = extra.get("encoding_strategy", "onehot")
        feature_encoders = extra.get("feature_encoders", {})
        task_type = extra.get("task_type", "classification")

        X_aligned = align_features_for_prediction(
            X_raw,
            feature_columns=encoded_feature_names,
            strategy=encoding_strategy,
            encoders=feature_encoders
        )

        if y is not None:
            label_encoder = extra.get("label_encoder")
            if task_type == "classification":
                y_enc = label_encoder.transform(y.astype(str)) if label_encoder else y
                metrics = classification_metrics.evaluate(model, X_aligned, y_enc, encoded_feature_names)
            else:
                metrics = regression_metrics.evaluate(model, X_aligned, y, encoded_feature_names)
        else:
            metrics = {}

        return {"metrics": metrics}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
