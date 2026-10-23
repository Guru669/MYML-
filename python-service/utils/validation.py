# utils/validation.py
import pandas as pd

def validate_target_for_task(y: pd.Series, task_type: str):
    col_name = y.name
    unique_count = y.nunique()

    if task_type == "regression":
        if not pd.api.types.is_numeric_dtype(y):
            try:
                pd.to_numeric(y)
            except (ValueError, TypeError):
                raise ValueError(
                    f"Target column '{col_name}' contains non-numeric values. "
                    f"Regression requires a numeric target."
                )

        if unique_count < 2:
            raise ValueError(f"Target column '{col_name}' has only one unique value. Models cannot learn from a constant.")

    elif task_type == "classification":
        if unique_count < 2:
            raise ValueError(f"Target column '{col_name}' has only one unique class. Need at least two classes.")

        if unique_count > 100:
            raise ValueError(
                f"Target column '{col_name}' has {unique_count} unique values. "
                f"This is too high for classification. If this is a number, please use a REGRESSION algorithm "
                f"(like Linear Regression or Random Forest Regressor) instead."
            )

def assert_all_numeric(X: pd.DataFrame, stage: str = ""):
    """Diagnostic tool to catch non-numeric columns before they hit .fit()"""
    non_numeric = X.select_dtypes(exclude=["number", "bool"]).columns.tolist()
    if non_numeric:
        real_non_numeric = []
        for col in non_numeric:
            try:
                pd.to_numeric(X[col])
            except (ValueError, TypeError):
                real_non_numeric.append(col)

        if real_non_numeric:
            prefix = f"[{stage}] " if stage else ""
            raise ValueError(
                f"{prefix}Feature column(s) {real_non_numeric} are not numeric. "
                f"Categorical encoding failed to transform these columns."
            )

def assert_sufficient_rows(X: pd.DataFrame, min_rows: int = 10, stage: str = ""):
    """Diagnostic tool to check row count before training"""
    if len(X) < min_rows:
        prefix = f"[{stage}] " if stage else ""
        raise ValueError(
            f"{prefix}Dataset has only {len(X)} rows after preprocessing. "
            f"At least {min_rows} rows are required to train reliably."
        )
