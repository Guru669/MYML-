# core/training/task_router.py
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression, LinearRegression, Ridge, Lasso, ElasticNet, SGDClassifier
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import (
    RandomForestClassifier, RandomForestRegressor,
    GradientBoostingClassifier, GradientBoostingRegressor,
    AdaBoostClassifier, ExtraTreesClassifier
)
from sklearn.svm import SVC, SVR
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.cluster import KMeans, DBSCAN, AgglomerativeClustering, MeanShift, SpectralClustering, Birch
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import LabelEncoder

from core.evaluation import classification_metrics, regression_metrics, clustering_metrics

TASK_MAP = {
    # Regression
    "linear_regression": "regression", "linear": "regression",
    "polynomial_regression": "regression", "ridge": "regression",
    "lasso": "regression", "elastic_net": "regression",
    "decision_tree_regressor": "regression", "random_forest_regressor": "regression",
    "gradient_boosting_regressor": "regression", "svr": "regression",

    # Classification
    "logistic_regression": "classification", "logistic": "classification",
    "decision_tree": "classification", "random_forest": "classification",
    "svm": "classification", "naive_bayes": "classification",
    "knn": "classification", "gradient_boosting": "classification",
    "adaboost": "classification", "extra_trees": "classification",
    "neural_net": "classification", "mlp": "classification",
    "sgd": "classification",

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

    if task_type == "classification":
        le = LabelEncoder()
        # Fit on combined train+test to avoid unseen label errors
        if y_test is not None:
            all_y = pd.concat([pd.Series(y_train), pd.Series(y_test)])
            le.fit(all_y.astype(str))
        else:
            le.fit(y_train.astype(str))
        y_train_enc = le.transform(y_train.astype(str))

        if algorithm in ["logistic_regression", "logistic"]:
            model = LogisticRegression(max_iter=params.get("max_iter", 1000))
        elif algorithm == "decision_tree":
            model = DecisionTreeClassifier(max_depth=params.get("max_depth"), criterion=params.get("criterion", "gini"))
        elif algorithm == "random_forest":
            model = RandomForestClassifier(n_estimators=params.get("n_estimators", 100))
        elif algorithm == "svm":
            model = SVC(kernel=params.get("kernel", "rbf"), probability=True, C=params.get("C", 1.0))
        elif algorithm == "naive_bayes":
            model = GaussianNB()
        elif algorithm == "knn":
            model = KNeighborsClassifier(n_neighbors=params.get("n_neighbors", 5))
        elif algorithm == "gradient_boosting":
            model = GradientBoostingClassifier(n_estimators=params.get("n_estimators", 100), learning_rate=params.get("learning_rate", 0.1))
        elif algorithm == "adaboost":
            model = AdaBoostClassifier(n_estimators=params.get("n_estimators", 50))
        elif algorithm == "extra_trees":
            model = ExtraTreesClassifier(n_estimators=params.get("n_estimators", 100))
        elif algorithm in ["neural_net", "mlp"]:
            model = MLPClassifier(hidden_layer_sizes=params.get("hidden_layer_sizes", (100,)), max_iter=params.get("max_iter", 500))
        elif algorithm == "sgd":
            model = SGDClassifier(loss=params.get("loss", "hinge"), max_iter=params.get("max_iter", 1000))
        else:
            raise ValueError(f"Unsupported classification algorithm: {algorithm}")

        model.fit(X_train, y_train_enc)
        return model, le

    elif task_type == "regression":
        if algorithm in ["linear_regression", "linear"]:
            model = LinearRegression()
        elif algorithm == "ridge":
            model = Ridge(alpha=params.get("alpha", 1.0))
        elif algorithm == "lasso":
            model = Lasso(alpha=params.get("alpha", 1.0))
        elif algorithm == "elastic_net":
            model = ElasticNet(alpha=params.get("alpha", 1.0), l1_ratio=params.get("l1_ratio", 0.5))
        elif algorithm == "decision_tree_regressor":
            model = DecisionTreeRegressor(max_depth=params.get("max_depth"))
        elif algorithm == "random_forest_regressor":
            model = RandomForestRegressor(n_estimators=params.get("n_estimators", 100))
        elif algorithm == "gradient_boosting_regressor":
            model = GradientBoostingRegressor(n_estimators=params.get("n_estimators", 100), learning_rate=params.get("learning_rate", 0.1))
        elif algorithm == "svr":
            model = SVR(kernel=params.get("kernel", "rbf"), C=params.get("C", 1.0))
        else:
            raise ValueError(f"Unsupported regression algorithm: {algorithm}")

        model.fit(X_train, y_train)
        return model, None

    raise ValueError(f"Unsupported task type: {task_type}")

def build_and_fit_clustering(algorithm, X, params=None):
    params = params or {}

    if algorithm == "kmeans":
        model = KMeans(n_clusters=params.get("n_clusters", 3), n_init=10, random_state=42)
        labels = model.fit_predict(X)
    elif algorithm == "dbscan":
        model = DBSCAN(eps=params.get("eps", 0.5), min_samples=params.get("min_samples", 5))
        labels = model.fit_predict(X)
    elif algorithm == "agglomerative":
        model = AgglomerativeClustering(n_clusters=params.get("n_clusters", 3))
        labels = model.fit_predict(X)
    elif algorithm == "mean_shift":
        model = MeanShift(bandwidth=params.get("bandwidth"))
        labels = model.fit_predict(X)
    elif algorithm == "spectral":
        model = SpectralClustering(n_clusters=params.get("n_clusters", 3), random_state=42)
        labels = model.fit_predict(X)
    elif algorithm == "birch":
        model = Birch(n_clusters=params.get("n_clusters", 3))
        labels = model.fit_predict(X)
    elif algorithm == "gmm":
        model = GaussianMixture(n_components=params.get("n_components", 3), random_state=42)
        model.fit(X)
        labels = model.predict(X)
    else:
        raise ValueError(f"Unsupported clustering algorithm: {algorithm}")

    return model, labels

def evaluate(model, task_type, X_test, y_test, label_encoder, feature_names):
    if task_type == "classification":
        # Convert to string to handle mixed types and avoid unseen label errors
        y_test_enc = label_encoder.transform(y_test.astype(str))
        return classification_metrics.evaluate(model, X_test, y_test_enc, feature_names)
    elif task_type == "regression":
        return regression_metrics.evaluate(model, X_test, y_test)
    return {}

def evaluate_clustering(X, labels):
    return clustering_metrics.evaluate(X, labels)
