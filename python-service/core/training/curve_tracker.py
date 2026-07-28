# core/training/curve_tracker.py
from sklearn.metrics import accuracy_score, mean_squared_error
import numpy as np
import time
from utils.socket_emitter import emit_step

def track_staged_metrics(model, X_train, X_test, y_train, y_test, user_id, run_id, task_type):
    """
    For boosting models with staged_predict (GradientBoosting, AdaBoost).
    Genuinely computes metrics at each real boosting stage.
    """
    try:
        # Pre-transform target for classification if needed
        # (Though y_train/y_test here should already be encoded if called from pipeline)

        train_stages = list(model.staged_predict(X_train))
        test_stages = list(model.staged_predict(X_test))

        for i, (train_pred, test_pred) in enumerate(zip(train_stages, test_stages)):
            if task_type == "classification":
                train_metric = float(accuracy_score(y_train, train_pred))
                val_metric = float(accuracy_score(y_test, test_pred))
                metric_name = "Accuracy"
            else: # regression
                train_metric = float(mean_squared_error(y_train, train_pred))
                val_metric = float(mean_squared_error(y_test, test_pred))
                metric_name = "MSE"

            emit_step(user_id, run_id, "training_curve", "progress", detail={
                "iteration": i + 1,
                "train_metric": train_metric,
                "val_metric": val_metric,
                "metric_name": metric_name
            })
            # Small sleep to allow frontend to breathe and show "live" updates
            # if the computation is near-instant (like with small datasets)
            if len(train_stages) < 50:
                time.sleep(0.01)

    except Exception as e:
        print(f"Error tracking staged metrics: {e}")

def track_mlp_curve(model, user_id, run_id):
    """
    MLPClassifier/Regressor exposes model.loss_curve_ after fit.
    """
    try:
        if hasattr(model, "loss_curve_"):
            total_epochs = len(model.loss_curve_)
            for i, loss in enumerate(model.loss_curve_):
                emit_step(user_id, run_id, "training_curve", "progress", detail={
                    "iteration": i + 1,
                    "train_metric": float(loss),
                    "val_metric": None,
                    "metric_name": "Loss (Cross-Entropy)"
                })
                if total_epochs < 50:
                    time.sleep(0.01)
    except Exception as e:
        print(f"Error tracking MLP curve: {e}")
