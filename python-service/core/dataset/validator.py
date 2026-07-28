# core/dataset/validator.py
import pandas as pd

def compute_data_quality_score(df: pd.DataFrame) -> float:
    missing_ratio = df.isnull().sum().sum() / (df.shape[0] * df.shape[1]) if df.size > 0 else 0
    duplicate_ratio = df.duplicated().sum() / len(df) if len(df) > 0 else 0
    score = max(0.0, 1.0 - (missing_ratio * 0.6 + duplicate_ratio * 0.4))
    return round(score, 4)

def detect_column_types(df: pd.DataFrame) -> dict:
    return {col: str(df[col].dtype) for col in df.columns}

def detect_outliers(df: pd.DataFrame) -> dict:
    outliers = {}
    for col in df.select_dtypes(include="number").columns:
        q1, q3 = df[col].quantile([0.25, 0.75])
        iqr = q3 - q1
        lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        outliers[col] = int(((df[col] < lower) | (df[col] > upper)).sum())
    return outliers

def compute_correlation_matrix(df: pd.DataFrame) -> dict:
    numeric_df = df.select_dtypes(include="number")
    return numeric_df.corr().round(3).to_dict()
