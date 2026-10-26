# core/training/classification_models.py
import time
import pandas as pd
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier,
    AdaBoostClassifier,
    ExtraTreesClassifier
)
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import LabelEncoder
from core.evaluation import classification_metrics

try:
    import xgboost as xgb
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

MODELS = {
    "logistic_regression": lambda p: LogisticRegression(max_iter=p.get("max_iter", 1000)),
    "logistic": lambda p: LogisticRegression(max_iter=p.get("max_iter", 1000)),
    "decision_tree": lambda p: DecisionTreeClassifier(
        max_depth=p.get("max_depth"),
        criterion=p.get("criterion", "gini")
    ),
    "random_forest": lambda p: RandomForestClassifier(n_estimators=p.get("n_estimators", 100)),
    "svm": lambda p: SVC(kernel=p.get("kernel", "rbf"), probability=True, C=p.get("C", 1.0)),
    "naive_bayes": lambda p: GaussianNB(),
    "knn": lambda p: KNeighborsClassifier(n_neighbors=p.get("n_neighbors", 5)),
    "gradient_boosting": lambda p: GradientBoostingClassifier(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1)
    ),
    "adaboost": lambda p: AdaBoostClassifier(n_estimators=p.get("n_estimators", 50)),
    "extra_trees": lambda p: ExtraTreesClassifier(n_estimators=p.get("n_estimators", 100)),
    "neural_net": lambda p: MLPClassifier(
        hidden_layer_sizes=p.get("hidden_layer_sizes", (100,)),
        max_iter=p.get("max_iter", 500)
    ),
    "mlp": lambda p: MLPClassifier(
        hidden_layer_sizes=p.get("hidden_layer_sizes", (100,)),
        max_iter=p.get("max_iter", 500)
    ),
    "sgd": lambda p: SGDClassifier(
        loss=p.get("loss", "hinge"),
        max_iter=p.get("max_iter", 1000)
    ),
}

if HAS_XGBOOST:
    MODELS["xgboost"] = lambda p: xgb.XGBClassifier(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1),
        max_depth=p.get("max_depth", 6),
        random_state=42,
        eval_metric="logloss"
    )
    MODELS["xgboost_classifier"] = MODELS["xgboost"]
else:
    MODELS["xgboost"] = lambda p: GradientBoostingClassifier(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1),
        max_depth=p.get("max_depth", 3)
    )
    MODELS["xgboost_classifier"] = MODELS["xgboost"]

def assert_all_numeric(X):
    non_numeric = X.select_dtypes(exclude=["number", "bool"]).columns.tolist()
    if non_numeric:
        raise ValueError(
            f"Feature column(s) {non_numeric} are not numeric. "
            f"Apply categorical encoding (one-hot or label encoding) before training."
        )

def fit(algorithm, X_train, y_train, params):
    if algorithm not in MODELS:
        raise ValueError(f"Unknown classification algorithm: {algorithm}")

    model = MODELS[algorithm](params or {})
    assert_all_numeric(X_train)
    model.fit(X_train, y_train)
    return model

def train(algorithm, X_train, X_test, y_train, y_test, params, feature_names):
    """
    Backward compatible train function.
    Handles target encoding on the combined set to avoid unseen label errors.
    """
    label_encoder = LabelEncoder()
    all_y = pd.concat([pd.Series(y_train), pd.Series(y_test)])
    label_encoder.fit(all_y.astype(str))

    y_train_enc = label_encoder.transform(y_train.astype(str))
    y_test_enc = label_encoder.transform(y_test.astype(str))

    start = time.time()
    model = fit(algorithm, X_train, y_train_enc, params)
    training_time = time.time() - start

    metrics = classification_metrics.evaluate(model, X_test, y_test_enc, feature_names)
    return model, label_encoder, metrics, training_time
