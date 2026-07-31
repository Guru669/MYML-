# core/analysis/dataset_analyzer.py
import pandas as pd
import numpy as np

def run_sanity_checks(df: pd.DataFrame, target_column: str = None) -> dict:
    """
    Run data sanity checks and return warnings.
    Returns a dict with 'warnings' (list of warning objects) and 'blocking' (boolean).
    """
    warnings = []
    blocking = False

    # Check 1: Row count sufficiency
    if len(df) < 10:
        warnings.append({
            "type": "critical",
            "message": f"Dataset has only {len(df)} rows. Minimum 10 rows recommended for training.",
            "blocking": True
        })
        blocking = True
    elif len(df) < 50:
        warnings.append({
            "type": "warning",
            "message": f"Dataset has only {len(df)} rows. Model may not generalize well.",
            "blocking": False
        })

    # Check 2: Missing values
    missing_ratio = df.isnull().sum().sum() / (df.shape[0] * df.shape[1])
    if missing_ratio > 0.5:
        warnings.append({
            "type": "warning",
            "message": f"High missing value ratio: {missing_ratio:.1%}. Consider imputation.",
            "blocking": False
        })

    # Check 3: Target-specific checks
    if target_column and target_column in df.columns:
        y = df[target_column]

        # Check for target missing values
        target_missing = y.isnull().sum()
        if target_missing > 0:
            warnings.append({
                "type": "warning",
                "message": f"Target column has {target_missing} missing values ({target_missing/len(y):.1%}).",
                "blocking": False
            })

        # Check for class imbalance (if classification)
        if pd.api.types.is_numeric_dtype(y) and y.nunique() < 20:
            # Likely classification with numeric encoding
            class_counts = y.value_counts()
            if len(class_counts) >= 2:
                balance_ratio = class_counts.min() / class_counts.max()
                if balance_ratio < 0.1:
                    warnings.append({
                        "type": "warning",
                        "message": f"Severe class imbalance detected (ratio: {balance_ratio:.2f}). Consider class weights.",
                        "blocking": False
                    })
        elif pd.api.types.is_string_dtype(y) or pd.api.types.is_categorical_dtype(y):
            # Categorical classification
            class_counts = y.value_counts()
            if len(class_counts) >= 2:
                balance_ratio = class_counts.min() / class_counts.max()
                if balance_ratio < 0.1:
                    warnings.append({
                        "type": "warning",
                        "message": f"Severe class imbalance detected (ratio: {balance_ratio:.2f}). Consider class weights.",
                        "blocking": False
                    })

        # Check for outliers in numeric target (regression)
        if pd.api.types.is_numeric_dtype(y) and y.nunique() > 20:
            q1 = y.quantile(0.25)
            q3 = y.quantile(0.75)
            iqr = q3 - q1
            outliers = ((y < (q1 - 1.5 * iqr)) | (y > (q3 + 1.5 * iqr))).sum()
            if outliers > 0:
                warnings.append({
                    "type": "info",
                    "message": f"Target column has {outliers} potential outliers ({outliers/len(y):.1%}).",
                    "blocking": False
                })

    return {"warnings": warnings, "blocking": blocking}

def analyze_dataset(df: pd.DataFrame, target_column: str = None):
    analysis = {
        "row_count": len(df),
        "column_count": len(df.columns),
        "numeric_columns": df.select_dtypes(include="number").columns.tolist(),
        "categorical_columns": df.select_dtypes(include=["object", "category"]).columns.tolist(),
        "missing_value_ratio": round(df.isnull().sum().sum() / max(1, (df.shape[0] * df.shape[1])), 4),
    }

    if target_column and target_column in df.columns:
        y = df[target_column]
        analysis["target_dtype"] = str(y.dtype)
        analysis["target_unique_values"] = int(y.nunique())
        analysis["target_is_numeric"] = pd.api.types.is_numeric_dtype(y)

        if analysis["target_is_numeric"] and analysis["target_unique_values"] > 20:
            analysis["suggested_task_type"] = "regression"
        elif analysis["target_unique_values"] >= 2:
            analysis["suggested_task_type"] = "classification"
        else:
            analysis["suggested_task_type"] = None  # target has only 1 value

        if analysis["suggested_task_type"] == "classification":
            class_counts = y.value_counts()
            analysis["class_balance_ratio"] = round(float(class_counts.min()) / float(max(1, class_counts.max())), 3)

        # Calculate feature count (excluding target)
        feature_cols = [col for col in df.columns if col != target_column]
        analysis["feature_count"] = len(feature_cols)

        # Basic multicollinearity check (if enough numeric features)
        numeric_features = df[feature_cols].select_dtypes(include="number")
        if len(numeric_features.columns) >= 2:
            corr_matrix = numeric_features.corr().abs()
            # Find highly correlated pairs (>0.8)
            high_corr_pairs = []
            for i in range(len(corr_matrix.columns)):
                for j in range(i+1, len(corr_matrix.columns)):
                    if corr_matrix.iloc[i, j] > 0.8:
                        high_corr_pairs.append((corr_matrix.columns[i], corr_matrix.columns[j], corr_matrix.iloc[i, j]))
            analysis["high_multicollinearity"] = len(high_corr_pairs) > 0
            analysis["multicollinearity_count"] = len(high_corr_pairs)
        else:
            analysis["high_multicollinearity"] = False
            analysis["multicollinearity_count"] = 0
    else:
        analysis["suggested_task_type"] = "clustering"  # no target selected → assume unsupervised
        analysis["feature_count"] = len(df.columns)
        analysis["high_multicollinearity"] = False
        analysis["multicollinearity_count"] = 0

    return analysis
