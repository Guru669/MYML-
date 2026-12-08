# api/routes/visualization_routes.py
from fastapi import APIRouter, HTTPException, Query
from core.dataset import loader
import pandas as pd
import numpy as np
import json
import math

router = APIRouter()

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
    elif isinstance(obj, float) and (math.isnan(obj) or math.isinf(obj)):
        return None
    elif isinstance(obj, np.ndarray):
        return _sanitize_obj(obj.tolist())
    return obj

@router.get("/data")
async def get_visualization_data(
    file_path: str,
    type: str,
    config: str = "{}"
):
    try:
        df = loader.load(file_path)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=f"Dataset file not found: {exc}. Please re-upload the dataset."
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to load dataset for visualization: {str(exc)}"
        ) from exc

    conf = json.loads(config)

    if type == "histogram":
        num_cols = df.select_dtypes(include="number").columns
        if len(num_cols) == 0:
            return []
        col = conf.get("column") if conf.get("column") in df.columns else num_cols[0]
        counts, bins = pd.cut(df[col].dropna(), bins=10, retbins=True)
        bin_labels = [f"{bins[i]:.1f}-{bins[i+1]:.1f}" for i in range(len(bins)-1)]
        data = [{"bin": label, "count": int(count)} for label, count in zip(bin_labels, counts.value_counts().sort_index())]
        return _sanitize_obj(data)

    if type == "scatter":
        num_cols = df.select_dtypes(include="number").columns
        if len(num_cols) < 2:
            return []
        x = conf.get("x") if conf.get("x") in df.columns else num_cols[0]
        y = conf.get("y") if conf.get("y") in df.columns else num_cols[1]
        sample = df[[x, y]].dropna().sample(min(500, len(df[[x, y]].dropna())))
        return _sanitize_obj(sample.rename(columns={x: "x", y: "y"}).to_dict(orient="records"))

    if type == "line":
        num_cols = df.select_dtypes(include="number").columns
        if len(num_cols) == 0:
            return []
        col = conf.get("column") if conf.get("column") in df.columns else num_cols[0]
        sample = df[[col]].dropna().head(500)
        data = [{"index": idx, "value": float(val)} for idx, val in enumerate(sample[col])]
        return _sanitize_obj(data)

    if type == "heatmap":
        numeric_df = df.select_dtypes(include="number")
        if numeric_df.empty:
            return []

        corr = numeric_df.corr().round(2)
        records = []
        for i, feature in enumerate(corr.index):
            row = {"feature": feature}
            for column, value in corr.iloc[i].items():
                value = float(value)
                row[column] = value if math.isfinite(value) else None
            records.append(row)
        return _sanitize_obj(records)

    return {"error": "Unsupported visualization type"}
