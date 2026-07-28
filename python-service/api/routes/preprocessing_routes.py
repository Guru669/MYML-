# api/routes/preprocessing_routes.py
from fastapi import APIRouter
from core.dataset import loader, validator
from core.preprocessing import pipeline_builder
import pandas as pd

router = APIRouter()

@router.get("/preview")
async def get_preprocessing_preview(file_path: str):
    df = loader.load(file_path)

    # 1. Missing values analysis
    missing = df.isnull().sum().to_dict()

    # 2. Categorical columns
    categorical = df.select_dtypes(include=["object", "category"]).columns.tolist()
    cat_info = {col: int(df[col].nunique()) for col in categorical}

    # 3. Numeric columns
    numeric = df.select_dtypes(include="number").columns.tolist()

    # 4. Generate AI-like suggestions
    suggestions = []
    for col, count in missing.items():
        if count > 0:
            pct = (count / len(df)) * 100
            if pct < 5:
                suggestions.append({"step": "Missing Values", "suggestion": f"Use mean imputation for '{col}' ({pct:.1f}% missing).", "type": "missing"})
            else:
                suggestions.append({"step": "Missing Values", "suggestion": f"Significant missing data in '{col}' ({pct:.1f}%). Consider dropping or advanced imputation.", "type": "missing"})

    for col in categorical:
        n = df[col].nunique()
        if n < 5:
            suggestions.append({"step": "Encoding", "suggestion": f"One-Hot encode '{col}' ({n} categories).", "type": "encoding"})
        else:
            suggestions.append({"step": "Encoding", "suggestion": f"Label encode '{col}' to avoid high dimensionality ({n} unique values).", "type": "encoding"})

    return {
        "missing_values": missing,
        "categorical_info": cat_info,
        "numeric_columns": numeric,
        "suggestions": suggestions[:10], # Cap suggestions
        "row_count": len(df)
    }

@router.post("/apply")
async def apply_preprocessing(payload: dict):
    file_path = payload.get("filePath")
    config = payload.get("config", {})

    df = loader.load(file_path)
    processed_df = pipeline_builder.apply_preprocessing(df, config)

    # Save the processed file
    new_path = f"storage/datasets/processed_{pd.Timestamp.now().strftime('%Y%m%d%H%M%S')}.csv"
    import os
    os.makedirs("storage/datasets", exist_ok=True)
    processed_df.to_csv(new_path, index=False)

    return {
        "filePath": new_path,
        "row_count": len(processed_df),
        "column_types": processed_df.dtypes.apply(lambda x: x.name).to_dict()
    }
