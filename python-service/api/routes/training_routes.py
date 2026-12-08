# api/routes/training_routes.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import numpy as np
from api.schemas.training_schemas import TrainRequest, TrainResponse
from core.dataset.loader import load
from core.training.pipeline import run_training
from core.training.task_router import build_and_fit, evaluate
from core.training.algorithm_metadata import ALGORITHM_METADATA
from core.analysis.dataset_analyzer import analyze_dataset, run_sanity_checks
from core.analysis.algorithm_recommender import recommend_algorithm
from services import model_storage
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()

class AnalyzeRequest(BaseModel):
    file_path: str
    target_column: Optional[str] = None

class CompareRequest(BaseModel):
    file_path: str
    algorithms: List[str]
    target_column: str
    test_size: float = 0.2

@router.get("/algorithms")
async def get_algorithms():
    return ALGORITHM_METADATA

def _sanitize_obj(obj):
    if isinstance(obj, dict):
        return {k: _sanitize_obj(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_sanitize_obj(v) for v in obj]
    elif isinstance(obj, (np.integer, np.int64, np.int32)):
        return int(obj)
    elif isinstance(obj, (np.floating, np.float64, np.float32)):
        if np.isnan(obj) or np.isinf(obj):
            return None
        return float(obj)
    elif isinstance(obj, float) and (np.isnan(obj) or np.isinf(obj)):
        return None
    elif isinstance(obj, np.ndarray):
        return _sanitize_obj(obj.tolist())
    return obj

@router.post("/analyze")
async def analyze(request: AnalyzeRequest):
    try:
        df = load(request.file_path)
        analysis = analyze_dataset(df, request.target_column)
        recommendation = recommend_algorithm(analysis)
        sanity_checks = run_sanity_checks(df, request.target_column)
        return _sanitize_obj({
            "analysis": analysis,
            **recommendation,
            "sanity_checks": sanity_checks
        })
    except FileNotFoundError as fnfe:
        raise HTTPException(status_code=404, detail=str(fnfe))
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Error in /training/analyze: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Dataset analysis failed: {str(e)}")

@router.post("/compare")
async def compare(request: CompareRequest):
    try:
        df = load(request.file_path)
        df = df.dropna(subset=[request.target_column])

        from sklearn.model_selection import train_test_split
        from sklearn.preprocessing import LabelEncoder
        from core.preprocessing.encoders import encode_categorical_features

        X = df.drop(columns=[request.target_column])
        y = df[request.target_column]

        X = X.fillna(X.mean(numeric_only=True))
        for col in X.select_dtypes(include=['object', 'category']):
            X[col] = X[col].fillna(X[col].mode()[0] if not X[col].mode().empty else "missing")

        X_encoded, encoders = encode_categorical_features(X, strategy="onehot")

        if y.dtype == "object" or str(y.dtype) == "category":
            le = LabelEncoder()
            y_encoded = le.fit_transform(y.astype(str))
        else:
            y_encoded = y
            le = None

        X_train, X_test, y_train, y_test = train_test_split(
            X_encoded, y_encoded, test_size=request.test_size, random_state=42
        )

        results = []
        for algo in request.algorithms:
            try:
                from core.training.task_router import get_task_type
                task_type = get_task_type(algo)

                model, label_encoder = build_and_fit(algo, task_type, X_train, y_train, y_test=y_test)
                metrics = evaluate(model, task_type, X_test, y_test, label_encoder, X_encoded.columns.tolist())

                results.append({
                    "algorithm": algo,
                    "metrics": _sanitize_obj(metrics),
                    "status": "success"
                })
            except Exception as e:
                results.append({
                    "algorithm": algo,
                    "error": str(e),
                    "status": "failed"
                })

        return {"results": results}
    except FileNotFoundError as fnfe:
        raise HTTPException(status_code=404, detail=f"Dataset file not found: {str(fnfe)}. Please re-upload your dataset.")
    except Exception as e:
        logger.error(f"Error in /training/compare: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Comparison failed: {str(e)}")

@router.post("/train", response_model=TrainResponse)
async def train(request: TrainRequest):
    try:
        df = load(request.file_path)
        result = run_training(df, request)

        model_path = model_storage.save(result["model"], request.model_name, extra={
            "label_encoder": result.get("label_encoder"),
            "feature_encoders": result.get("feature_encoders"),
            "feature_names": result.get("feature_columns"),
            "raw_feature_names": result.get("raw_feature_names"),
            "feature_schema": result.get("feature_schema"),
            "encoding_strategy": result.get("encoding_strategy"),
            "task_type": result["task_type"],
            "target_column": result.get("target_column"),
            "num_means": result.get("num_means"),
            "cat_modes": result.get("cat_modes")
        })

        return TrainResponse(
            metrics=_sanitize_obj(result["metrics"]),
            task_type=result["task_type"],
            training_time=0.0,
            modelPath=model_path
        )
    except FileNotFoundError as fnfe:
        raise HTTPException(status_code=404, detail=f"Dataset file not found: {str(fnfe)}. Please re-upload your dataset.")
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Error in /training/train: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")
