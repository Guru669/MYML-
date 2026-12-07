# core/analysis/drift_detector.py
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.ensemble import IsolationForest

def detect_data_drift(reference_df: pd.DataFrame, target_df: pd.DataFrame, threshold: float = 0.05):
    """
    Compares reference (training) dataset with target (production/test) dataset
    to compute feature-level drift scores using Kolmogorov-Smirnov test.
    """
    drift_report = {}
    drifted_features = []
    total_features = 0

    num_cols = reference_df.select_dtypes(include=["number"]).columns

    for col in num_cols:
        if col not in target_df.columns:
            continue

        ref_data = reference_df[col].dropna()
        tar_data = target_df[col].dropna()

        if len(ref_data) < 5 or len(tar_data) < 5:
            continue

        total_features += 1
        stat, p_value = stats.ks_2samp(ref_data, tar_data)
        has_drift = p_value < threshold

        if has_drift:
            drifted_features.append(col)

        drift_report[col] = {
            "ks_statistic": float(stat),
            "p_value": float(p_value),
            "drift_detected": bool(has_drift),
            "ref_mean": float(ref_data.mean()),
            "target_mean": float(tar_data.mean()),
            "ref_std": float(ref_data.std()),
            "target_std": float(tar_data.std())
        }

    drift_share = len(drifted_features) / total_features if total_features > 0 else 0.0

    return {
        "dataset_drift_detected": drift_share > 0.3,
        "drift_share": float(drift_share),
        "drifted_features_count": len(drifted_features),
        "total_numerical_features": total_features,
        "drifted_features": drifted_features,
        "feature_details": drift_report
    }

def detect_anomalies(df: pd.DataFrame, contamination: float = 0.05):
    """
    Identifies anomalous samples in dataset using Isolation Forest.
    """
    num_df = df.select_dtypes(include=["number", "bool"]).fillna(0)
    if num_df.empty or len(num_df) < 10:
        return {"anomalies_count": 0, "anomaly_indices": [], "scores": []}

    iso = IsolationForest(contamination=contamination, random_state=42)
    preds = iso.fit_predict(num_df)
    scores = iso.decision_function(num_df)

    anomaly_indices = np.where(preds == -1)[0].tolist()

    return {
        "anomalies_count": len(anomaly_indices),
        "anomaly_percentage": float(len(anomaly_indices) / len(df) * 100),
        "anomaly_indices": anomaly_indices,
        "anomaly_scores": scores.tolist()
    }
