# core/training/regression_models.py
import time
from sklearn.linear_model import LinearRegression, Ridge, Lasso, ElasticNet
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.svm import SVR
from sklearn.preprocessing import PolynomialFeatures
from sklearn.pipeline import make_pipeline
from core.evaluation import regression_metrics

try:
    import xgboost as xgb
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

MODELS = {
    "linear_regression": lambda p: LinearRegression(),
    "linear": lambda p: LinearRegression(),
    "polynomial_regression": lambda p: make_pipeline(
        PolynomialFeatures(degree=p.get("degree", 2)),
        LinearRegression()
    ),
    "ridge": lambda p: Ridge(alpha=p.get("alpha", 1.0)),
    "lasso": lambda p: Lasso(alpha=p.get("alpha", 1.0)),
    "elastic_net": lambda p: ElasticNet(
        alpha=p.get("alpha", 1.0),
        l1_ratio=p.get("l1_ratio", 0.5)
    ),
    "decision_tree_regressor": lambda p: DecisionTreeRegressor(max_depth=p.get("max_depth")),
    "random_forest_regressor": lambda p: RandomForestRegressor(n_estimators=p.get("n_estimators", 100)),
    "gradient_boosting_regressor": lambda p: GradientBoostingRegressor(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1)
    ),
    "svr": lambda p: SVR(kernel=p.get("kernel", "rbf"), C=p.get("C", 1.0)),
}

if HAS_XGBOOST:
    MODELS["xgboost_regressor"] = lambda p: xgb.XGBRegressor(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1),
        max_depth=p.get("max_depth", 6),
        random_state=42
    )
    MODELS["xgboost"] = MODELS["xgboost_regressor"]
else:
    MODELS["xgboost_regressor"] = lambda p: GradientBoostingRegressor(
        n_estimators=p.get("n_estimators", 100),
        learning_rate=p.get("learning_rate", 0.1),
        max_depth=p.get("max_depth", 3)
    )
    MODELS["xgboost"] = MODELS["xgboost_regressor"]

def assert_all_numeric(X):
    non_numeric = X.select_dtypes(exclude=["number", "bool"]).columns.tolist()
    if non_numeric:
        raise ValueError(
            f"Feature column(s) {non_numeric} are not numeric. "
            f"Apply categorical encoding (one-hot or label encoding) before training."
        )

def fit(algorithm, X_train, y_train, params):
    if algorithm not in MODELS:
        raise ValueError(f"Unknown regression algorithm: {algorithm}")

    model = MODELS[algorithm](params or {})
    assert_all_numeric(X_train)
    model.fit(X_train, y_train)
    return model

def train(algorithm, X_train, X_test, y_train, y_test, params):
    """Backward compatible train function."""
    start = time.time()
    model = fit(algorithm, X_train, y_train, params)
    training_time = time.time() - start
    metrics = regression_metrics.evaluate(model, X_test, y_test)
    return model, metrics, training_time
