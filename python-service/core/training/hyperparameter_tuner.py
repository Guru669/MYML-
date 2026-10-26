# core/training/hyperparameter_tuner.py
from sklearn.model_selection import RandomizedSearchCV, GridSearchCV

DEFAULT_PARAM_GRIDS = {
    "random_forest": {
        "n_estimators": [50, 100, 200],
        "max_depth": [None, 5, 10, 20],
        "criterion": ["gini", "entropy"]
    },
    "random_forest_regressor": {
        "n_estimators": [50, 100, 200],
        "max_depth": [None, 5, 10, 20]
    },
    "decision_tree": {
        "max_depth": [3, 5, 10, None],
        "criterion": ["gini", "entropy"]
    },
    "logistic_regression": {
        "C": [0.01, 0.1, 1.0, 10.0],
        "max_iter": [500, 1000]
    },
    "svm": {
        "C": [0.1, 1.0, 10.0],
        "kernel": ["rbf", "linear"]
    },
    "knn": {
        "n_neighbors": [3, 5, 7, 9]
    },
    "gradient_boosting": {
        "n_estimators": [50, 100],
        "learning_rate": [0.01, 0.1, 0.2],
        "max_depth": [3, 5]
    },
    "xgboost": {
        "n_estimators": [50, 100, 200],
        "learning_rate": [0.01, 0.1, 0.2],
        "max_depth": [3, 6, 9]
    },
    "xgboost_regressor": {
        "n_estimators": [50, 100, 200],
        "learning_rate": [0.01, 0.1, 0.2],
        "max_depth": [3, 6, 9]
    }
}

def tune_hyperparameters(estimator, algorithm, X_train, y_train, custom_grid=None, task_type="classification", n_iter=10, cv=3):
    """
    Performs hyperparameter search for the given estimator.
    Returns the best fitted estimator and best parameters found.
    """
    param_grid = custom_grid or DEFAULT_PARAM_GRIDS.get(algorithm, {})

    if not param_grid:
        # No grid defined, return base estimator fitted
        estimator.fit(X_train, y_train)
        return estimator, {}

    scoring = "accuracy" if task_type == "classification" else "neg_mean_squared_error"

    # Limit n_iter to total possible combinations
    total_combinations = 1
    for values in param_grid.values():
        total_combinations *= len(values)

    actual_n_iter = min(n_iter, total_combinations)

    search = RandomizedSearchCV(
        estimator=estimator,
        param_distributions=param_grid,
        n_iter=actual_n_iter,
        cv=cv,
        scoring=scoring,
        random_state=42,
        n_jobs=-1
    )

    try:
        search.fit(X_train, y_train)
        return search.best_estimator_, search.best_params_
    except Exception as e:
        print(f"Hyperparameter tuning failed for {algorithm}: {e}. Falling back to default fit.")
        estimator.fit(X_train, y_train)
        return estimator, {}
