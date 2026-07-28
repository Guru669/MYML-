# core/preprocessing/encoders.py
import pandas as pd
from sklearn.preprocessing import LabelEncoder

def encode_categorical_features(df: pd.DataFrame, strategy: str = "onehot"):
    """
    Aggressively encodes all object/category dtype columns AND columns containing strings.
    Returns the encoded DataFrame and a dict of fitted encoders (for reuse at prediction time).
    """
    df = df.copy()
    encoders = {}

    # 1. Identify columns with object/category dtypes
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()

    # 2. Aggressively check numeric-ish columns for hidden strings (e.g., mixed types)
    for col in df.columns:
        if col not in categorical_cols:
            # If any value is a string, we must treat it as categorical
            if df[col].apply(lambda x: isinstance(x, str)).any():
                categorical_cols.append(col)

    if not categorical_cols:
        return df, encoders

    if strategy == "onehot":
        # pd.get_dummies handles the encoding for all identified columns
        df = pd.get_dummies(df, columns=categorical_cols)
    elif strategy == "label":
        for col in categorical_cols:
            le = LabelEncoder()
            # Force everything to string before encoding to handle mixed types
            df[col] = le.fit_transform(df[col].astype(str))
            encoders[col] = le

    return df, encoders

def align_features_for_prediction(input_df: pd.DataFrame, feature_columns: list, strategy: str = "onehot", encoders: dict = None):
    """
    Applies the same encoding used during training to the prediction input.
    """
    df = input_df.copy()

    if strategy == "label" and encoders:
        for col, le in encoders.items():
            if col in df.columns:
                try:
                    df[col] = le.transform(df[col].astype(str))
                except ValueError:
                    df[col] = -1 # Unseen label fallback

    if strategy == "onehot":
        df = pd.get_dummies(df)

    # Reindex ensures exact column match (adds missing as 0, drops extras)
    df = df.reindex(columns=feature_columns, fill_value=0)

    return df

def assert_all_numeric(X: pd.DataFrame, stage: str = ""):
    """Diagnostic tool to catch non-numeric columns before they hit .fit()"""
    non_numeric = X.select_dtypes(exclude=["number", "bool"]).columns.tolist()
    if non_numeric:
        # Check for object columns that might actually be numeric but are typed wrong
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
