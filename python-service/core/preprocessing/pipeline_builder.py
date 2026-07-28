# core/preprocessing/pipeline_builder.py
from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.decomposition import PCA
import pandas as pd

SCALERS = {"standard": StandardScaler, "minmax": MinMaxScaler, "robust": RobustScaler}

def apply_preprocessing(df: pd.DataFrame, config: dict):
    df = df.copy()

    if config.get("drop_missing"):
        df = df.dropna()
    elif config.get("fill_missing"):
        df = df.fillna(df.mean(numeric_only=True))

    for col in config.get("one_hot_columns", []):
        df = pd.get_dummies(df, columns=[col])

    for col in config.get("label_encode_columns", []):
        df[col] = LabelEncoder().fit_transform(df[col])

    scaler_name = config.get("scaler")
    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    if scaler_name and scaler_name in SCALERS:
        scaler = SCALERS[scaler_name]()
        df[numeric_cols] = scaler.fit_transform(df[numeric_cols])

    if config.get("pca_components"):
        pca = PCA(n_components=config["pca_components"])
        transformed = pca.fit_transform(df[numeric_cols])
        # Update df to only include PCA components if that's what's requested,
        # or append them. Usually PCA replaces original features.
        df = pd.DataFrame(transformed, columns=[f"pc_{i}" for i in range(transformed.shape[1])])

    return df

def split_data(df: pd.DataFrame, target_column: str, test_size: float = 0.2):
    X, y = df.drop(columns=[target_column]), df[target_column]
    return train_test_split(X, y, test_size=test_size, random_state=42)
