# core/preprocessing/encoders.py
import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder

def encode_categorical_features(df: pd.DataFrame, strategy: str = "onehot"):
    """
    Encodes object/category dtype columns AND columns containing strings.
    Returns the encoded DataFrame and a dict of fitted encoders (for reuse at prediction time).
    """
    df = df.copy()
    encoders = {}

    # 1. Identify columns with object/category dtypes
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()

    # 2. Check remaining columns for hidden strings (mixed types)
    for col in df.columns:
        if col not in categorical_cols:
            if df[col].apply(lambda x: isinstance(x, str)).any():
                categorical_cols.append(col)

    if not categorical_cols:
        return df, encoders

    if strategy == "onehot":
        df = pd.get_dummies(df, columns=categorical_cols)
        for col in df.columns:
            if df[col].dtype == bool:
                df[col] = df[col].astype(int)
    elif strategy == "label":
        for col in categorical_cols:
            le = LabelEncoder()
            df[col] = le.fit_transform(df[col].astype(str))
            encoders[col] = le

    return df, encoders

def align_features_for_prediction(input_df: pd.DataFrame, feature_columns: list, strategy: str = "onehot", encoders: dict = None):
    """
    Applies the same encoding used during training to the prediction input DataFrame.
    """
    df = input_df.copy()

    # Convert numeric-like string values to float/int
    for col in df.columns:
        if df[col].dtype == object or str(df[col].dtype) == 'category':
            try:
                df[col] = pd.to_numeric(df[col])
            except (ValueError, TypeError):
                pass

    if strategy == "label" and encoders:
        for col, le in encoders.items():
            if col in df.columns:
                try:
                    df[col] = le.transform(df[col].astype(str))
                except ValueError:
                    df[col] = -1

    if strategy == "onehot":
        df = pd.get_dummies(df)

    # Reindex ensures exact column match (adds missing as 0, drops extras)
    df = df.reindex(columns=feature_columns, fill_value=0)

    for col in df.columns:
        if df[col].dtype == bool:
            df[col] = df[col].astype(int)

    return df

def assert_all_numeric(X: pd.DataFrame, stage: str = ""):
    """Diagnostic tool to catch non-numeric columns before training"""
    non_numeric = X.select_dtypes(exclude=["number", "bool"]).columns.tolist()
    if non_numeric:
        real_non_numeric = []
        for col in non_numeric:
            try:
                pd.to_numeric(X[col])
            except (ValueError, TypeError):
                real_non_numeric.append(col)

        if real_non_numeric:
            raise ValueError(
                f"[{stage}] Feature column(s) {real_non_numeric} are not numeric. "
                f"Categorical encoding failed to transform these columns."
            )
