# api/routes/dataset_routes.py
from fastapi import APIRouter, UploadFile, File, Body, Request
from typing import Optional
from core.dataset import loader, validator
from utils.file_utils import save_upload

import pandas as pd
import numpy as np

router = APIRouter()

def _sanitize_df(df: pd.DataFrame):
    """Replaces NaN/Inf with None for JSON compliance"""
    return df.replace({np.nan: None, np.inf: None, -np.inf: None})

@router.post("/upload")
async def upload_dataset(
    request: Request,
    file: Optional[UploadFile] = File(None)
):
    path = None
    content_type = request.headers.get("content-type", "")

    if "multipart/form-data" in content_type:
        form = await request.form()
        uploaded_file = form.get("file")
        if uploaded_file and isinstance(uploaded_file, UploadFile):
            path = await save_upload(uploaded_file)
    else:
        try:
            data = await request.json()
            path = data.get("filePath")
        except:
            pass

    if not path:
        return {"error": "No file or filePath provided"}, 400

    df = loader.load(path)

    correlation = validator.compute_correlation_matrix(df)
    # Sanitize correlation matrix (which is a dict of dicts)
    sanitized_corr = {
        col: {k: (v if not (isinstance(v, float) and (np.isnan(v) or np.isinf(v))) else None)
              for k, v in row.items()}
        for col, row in correlation.items()
    }

    return {
        "file_path": path,
        "row_count": len(df),
        "column_types": validator.detect_column_types(df),
        "missing_values": df.isnull().sum().to_dict(),
        "duplicates": int(df.duplicated().sum()),
        "outliers": validator.detect_outliers(df),
        "quality_score": validator.compute_data_quality_score(df),
        "correlation_matrix": sanitized_corr,
    }

@router.get("/preview")
async def preview_dataset(file_path: str, rows: int = 20):
    df = loader.load(file_path)
    sanitized_df = _sanitize_df(df.head(rows))
    return {"columns": list(df.columns), "rows": sanitized_df.to_dict(orient="records")}
