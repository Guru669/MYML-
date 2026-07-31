# core/analysis/algorithm_recommender.py

def recommend_algorithm(analysis: dict) -> dict:
    task_type = analysis.get("suggested_task_type")
    rows = analysis.get("row_count", 0)
    features = analysis.get("feature_count", max(0, analysis.get("column_count", 1) - 1))
    high_multicollinearity = analysis.get("high_multicollinearity", False)

    if task_type == "regression":
        if rows < 200:
            return _rec("linear_regression", f"Small dataset ({rows} rows) — simple linear model avoids overfitting.")
        elif high_multicollinearity:
            return _rec("ridge", f"High multicollinearity detected — Ridge regularization handles correlated features better than plain linear regression.")
        elif features > 15:
            return _rec("random_forest", f"Many features ({features}) — tree ensembles handle non-linear interactions well without feature selection.")
        else:
            return _rec("gradient_boosting", f"Balanced dataset ({rows} rows, {features} features) — boosting typically achieves strong performance on regression tasks.")

    if task_type == "classification":
        balance = analysis.get("class_balance_ratio", 1.0)
        if rows < 200:
            return _rec("logistic_regression", f"Small dataset ({rows} rows) — a simple, interpretable model is safest for limited data.")
        elif balance < 0.3:
            return _rec("random_forest", f"Imbalanced classes (ratio: {balance:.2f}) — tree ensembles are more robust to imbalance than linear models.")
        elif high_multicollinearity:
            return _rec("random_forest", f"High multicollinearity detected — tree-based models handle correlated features naturally without regularization.")
        elif features > 20:
            return _rec("gradient_boosting", f"High-dimensional data ({features} features) — boosting handles many features effectively with built-in feature selection.")
        else:
            return _rec("random_forest", f"Balanced dataset ({rows} rows, {features} features, class balance: {balance:.2f}) — solid general-purpose choice.")

    if task_type == "clustering":
        if rows > 5000:
            return _rec("kmeans", f"Large dataset ({rows} rows) — K-Means scales efficiently to big data.")
        else:
            return _rec("kmeans", f"Moderate dataset ({rows} rows) — K-Means provides clear, interpretable cluster centroids.")

    return _rec(None, "Could not determine a task type — check that a valid target column is selected.")


def _rec(algorithm, reason):
    return {"recommended_algorithm": algorithm, "reason": reason}
