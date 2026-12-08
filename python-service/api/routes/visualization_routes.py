# api/routes/visualization_routes.py
from fastapi import APIRouter, HTTPException, Query
from core.dataset import loader
import pandas as pd
import json
import math

router = APIRouter()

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
    conf = json.loads(config)

    if type == "histogram":
        col = conf.get("column") or df.select_dtypes(include="number").columns[0]
        # Calculate bins and counts
        counts, bins = pd.cut(df[col], bins=10, retbins=True)
        bin_labels = [f"{bins[i]:.1f}-{bins[i+1]:.1f}" for i in range(len(bins)-1)]
        data = [{"bin": label, "count": int(count)} for label, count in zip(bin_labels, counts.value_counts().sort_index())]
        return data

    if type == "scatter":
        x = conf.get("x") or df.select_dtypes(include="number").columns[0]
        y = conf.get("y") or df.select_dtypes(include="number").columns[1]
        # Sample for performance if huge
        sample = df[[x, y]].dropna().sample(min(500, len(df)))
        return sample.rename(columns={x: "x", y: "y"}).to_dict(orient="records")

    if type == "heatmap":
        numeric_df = df.select_dtypes(include="number")
        if numeric_df.empty:
            return []

        corr = numeric_df.corr().round(2)
        # Convert to records format suitable for heatmap UI
        records = []
        for i, feature in enumerate(corr.index):
            row = {"feature": feature}
            for column, value in corr.iloc[i].items():
                value = float(value)
                row[column] = value if math.isfinite(value) else None
            records.append(row)
        return records

    return {"error": "Unsupported visualization type"}
