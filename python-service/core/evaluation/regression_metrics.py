# core/evaluation/regression_metrics.py
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import numpy as np

def evaluate(model, X_test, y_test, feature_names=None):
    y_pred = model.predict(X_test)
    metrics = {
        "mae": float(mean_absolute_error(y_test, y_pred)),
        "mse": float(mean_squared_error(y_test, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_test, y_pred))),
        "r2_score": float(r2_score(y_test, y_pred)),
    }

    if feature_names:
        if hasattr(model, "feature_importances_"):
            metrics["feature_importance"] = dict(zip(feature_names, [float(x) for x in model.feature_importances_]))
        elif hasattr(model, "coef_"):
            coefs = model.coef_.flatten().tolist()
            metrics["feature_importance"] = dict(zip(feature_names, [float(x) for x in coefs]))

    return metrics
