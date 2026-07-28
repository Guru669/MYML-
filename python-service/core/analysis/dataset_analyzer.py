# core/analysis/dataset_analyzer.py
import pandas as pd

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
    else:
        analysis["suggested_task_type"] = "clustering"  # no target selected → assume unsupervised

    return analysis
