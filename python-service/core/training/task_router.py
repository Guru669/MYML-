# core/training/task_router.py
import numpy as np
import pandas as pd
from sklearn.preprocessing import LabelEncoder

from core.training.classification_models import fit as fit_classification, MODELS as CLASSIFICATION_MODELS
from core.training.regression_models import fit as fit_regression, MODELS as REGRESSION_MODELS
from core.training.clustering_models import fit_predict as fit_predict_clustering
from core.training.hyperparameter_tuner import tune_hyperparameters
from core.evaluation import classification_metrics, regression_metrics, clustering_metrics

TASK_MAP = {
    # Regression
    "linear_regression": "regression", "linear": "regression",
    "polynomial_regression": "regression", "ridge": "regression",
    "lasso": "regression", "elastic_net": "regression",
    "decision_tree_regressor": "regression", "random_forest_regressor": "regression",
    "gradient_boosting_regressor": "regression", "svr": "regression",
    "xgboost_regressor": "regression",

    # Classification
    "logistic_regression": "classification", "logistic": "classification",
    "decision_tree": "classification", "random_forest": "classification",
    "svm": "classification", "naive_bayes": "classification",
    "knn": "classification", "gradient_boosting": "classification",
    "adaboost": "classification", "extra_trees": "classification",
    "neural_net": "classification", "mlp": "classification",
    "sgd": "classification",
    "xgboost": "classification", "xgboost_classifier": "classification",

    # Clustering
    "kmeans": "clustering", "dbscan": "clustering",
    "agglomerative": "clustering", "mean_shift": "clustering",
    "spectral": "clustering", "birch": "clustering",
    "gmm": "clustering",
}

def get_task_type(algorithm: str) -> str:
    if algorithm not in TASK_MAP:
        raise ValueError(f"Unknown algorithm: {algorithm}")
    return TASK_MAP[algorithm]

def build_and_fit(algorithm, task_type, X_train, y_train, params=None, y_test=None):
    params = params or {}
    should_tune = params.get("tune_hyperparameters") or params.get("hyperparameter_tuning") or False
    custom_grid = params.get("param_grid")

    if task_type == "classification":
        le = LabelEncoder()
        # Fit on combined train+test to avoid unseen label errors
        if y_test is not None:
            all_y = pd.concat([pd.Series(y_train), pd.Series(y_test)])
            le.fit(all_y.astype(str))
        else:
            le.fit(y_train.astype(str))
        y_train_enc = le.transform(y_train.astype(str))

        if should_tune:
            builder = CLASSIFICATION_MODELS.get(algorithm)
            if not builder:
                raise ValueError(f"Unsupported classification algorithm: {algorithm}")
            base_model = builder(params)
            model, best_params = tune_hyperparameters(
                base_model, algorithm, X_train, y_train_enc,
                custom_grid=custom_grid, task_type="classification"
            )
        else:
            model = fit_classification(algorithm, X_train, y_train_enc, params)

        return model, le

    elif task_type == "regression":
        if should_tune:
            builder = REGRESSION_MODELS.get(algorithm)
            if not builder:
                raise ValueError(f"Unsupported regression algorithm: {algorithm}")
            base_model = builder(params)
            model, best_params = tune_hyperparameters(
                base_model, algorithm, X_train, y_train,
                custom_grid=custom_grid, task_type="regression"
            )
        else:
            model = fit_regression(algorithm, X_train, y_train, params)

        return model, None

    raise ValueError(f"Unsupported task type: {task_type}")

def build_and_fit_clustering(algorithm, X, params=None):
    params = params or {}
    return fit_predict_clustering(algorithm, X, params)

def evaluate(model, task_type, X_test, y_test, label_encoder, feature_names):
    if task_type == "classification":
        y_test_enc = label_encoder.transform(y_test.astype(str))
        return classification_metrics.evaluate(model, X_test, y_test_enc, feature_names)
    elif task_type == "regression":
        return regression_metrics.evaluate(model, X_test, y_test)
    return {}

def evaluate_clustering(X, labels):
    return clustering_metrics.evaluate(X, labels)
