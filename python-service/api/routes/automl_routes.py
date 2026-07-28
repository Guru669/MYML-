# api/routes/automl_routes.py
from fastapi import APIRouter, Body
from core.automl import model_selector
from core.dataset import loader
from core.preprocessing.pipeline_builder import split_data
from sklearn.preprocessing import LabelEncoder
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class AutoMLRequest(BaseModel):
    filePath: str
    config: Optional[dict] = {}

@router.post("/run")
async def run_automl(request: AutoMLRequest):
    file_path = request.filePath
    target_column = request.config.get("target_column")

    if not target_column:
        return {"error": "target_column is required in config"}, 400

    df = loader.load(file_path)
    X, y = df.drop(columns=[target_column]), df[target_column]

    # AutoML classification for now
    le = LabelEncoder()
    y_enc = le.fit_transform(y)

    result = model_selector.run_automl(X, y_enc)
    return result
