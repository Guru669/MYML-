# api/routes/automl_routes.py
from fastapi import APIRouter, Body, HTTPException
from core.automl import model_selector
from core.dataset import loader
from core.preprocessing.encoders import encode_categorical_features
from utils.validation import validate_target_for_task
from sklearn.preprocessing import LabelEncoder
from pydantic import BaseModel
from typing import Optional
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()

class AutoMLRequest(BaseModel):
    filePath: str
    config: Optional[dict] = {}

@router.post("/run")
async def run_automl(request: AutoMLRequest):
    try:
        file_path = request.filePath
        target_column = request.config.get("target_column") or request.config.get("targetColumn")

        if not target_column:
            raise HTTPException(status_code=400, detail="target_column is required in config")

        df = loader.load(file_path)
        
        if target_column not in df.columns:
            raise HTTPException(
                status_code=400, 
                detail=f"Target column '{target_column}' not found in dataset. Available columns: {list(df.columns)}"
            )

        # Drop rows with NaN in target
        df = df.dropna(subset=[target_column])

        y = df[target_column]
        validate_target_for_task(y, "classification")

        X = df.drop(columns=[target_column])

        # Simple Imputation
        X = X.fillna(X.mean(numeric_only=True))
        for col in X.select_dtypes(include=['object', 'category']):
            X[col] = X[col].fillna(X[col].mode()[0] if not X[col].mode().empty else "missing")

        if len(X) == 0:
            raise HTTPException(status_code=400, detail="Dataset is empty after removing missing values.")

        # Encode categorical features
        X_encoded, feature_encoders = encode_categorical_features(X, strategy="onehot")

        # AutoML classification for now
        le = LabelEncoder()
        y_enc = le.fit_transform(y.astype(str))

        result = model_selector.run_automl(X_encoded, y_enc)
        return result
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_msg = f"AutoML error: {str(e)}"
        logger.error(error_msg)
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))
