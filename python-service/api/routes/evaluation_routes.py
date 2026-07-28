# api/routes/evaluation_routes.py
from fastapi import APIRouter, HTTPException
from core.dataset import loader
from core.evaluation import regression_metrics, classification_metrics
from services import model_storage
import os

router = APIRouter()

@router.post("/run")
async def run_evaluation(model_name: str, dataset_path: str, target_column: str):
    try:
        model, extra = model_storage.load(model_name)
        df = loader.load(dataset_path)

        feature_names = extra.get("feature_names")
        if not feature_names:
            feature_names = [col for col in df.columns if col != target_column]

        X = df[feature_names]
        y = df[target_column]

        # Check model type to use correct metrics
        if "label_encoder" in extra:
            # Classification
            le = extra["label_encoder"]
            y_enc = le.transform(y)
            metrics = classification_metrics.evaluate(model, X, y_enc, feature_names)
        else:
            # Regression
            metrics = regression_metrics.evaluate(model, X, y)

        return {"metrics": metrics}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
