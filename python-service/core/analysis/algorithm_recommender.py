# core/analysis/algorithm_recommender.py

def recommend_algorithm(analysis: dict) -> dict:
    task_type = analysis.get("suggested_task_type")
    rows = analysis.get("row_count", 0)
    features = max(0, analysis.get("column_count", 1) - 1)

    if task_type == "regression":
        if rows < 200:
            return _rec("linear_regression", "Small dataset — simple linear model avoids overfitting.")
        elif features > 15:
            return _rec("random_forest", "Many features — tree ensembles handle non-linear interactions well.")
        else:
            return _rec("gradient_boosting", "Enough data for a boosting model to generalize well.")

    if task_type == "classification":
        balance = analysis.get("class_balance_ratio", 1.0)
        if rows < 200:
            return _rec("logistic_regression", "Small dataset — a simple, interpretable model is safest.")
        elif balance < 0.3:
            return _rec("random_forest", "Imbalanced classes — tree ensembles are more robust to imbalance than linear models.")
        elif features > 20:
            return _rec("gradient_boosting", "High-dimensional data — boosting handles many features effectively.")
        else:
            return _rec("random_forest", "Solid general-purpose choice for this dataset size and shape.")

    if task_type == "clustering":
        if rows > 5000:
            return _rec("kmeans", "Large dataset — K-Means scales efficiently.")
        else:
            return _rec("kmeans", "Smaller dataset — K-Means provides clear cluster centroids.")

    return _rec(None, "Could not determine a task type — check that a valid target column is selected.")


def _rec(algorithm, reason):
    return {"recommended_algorithm": algorithm, "reason": reason}
