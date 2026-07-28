# core/evaluation/classification_metrics.py
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report, roc_curve, roc_auc_score,
)

MIN_TEST_SAMPLES = 20

def evaluate(model, X_test, y_test_enc, feature_names):
    y_pred = model.predict(X_test)

    # Determine if the problem is binary or multiclass
    # We check both the truth and predictions to be safe
    import numpy as np
    combined_labels = np.unique(np.concatenate([y_test_enc, y_pred]))
    is_binary = len(combined_labels) <= 2
    average = "binary" if is_binary else "weighted"

    metrics = {
        "accuracy": accuracy_score(y_test_enc, y_pred),
        "precision": precision_score(y_test_enc, y_pred, average=average, zero_division=0),
        "recall": recall_score(y_test_enc, y_pred, average=average, zero_division=0),
        "f1_score": f1_score(y_test_enc, y_pred, average=average, zero_division=0),
        "confusion_matrix": confusion_matrix(y_test_enc, y_pred).tolist(),
        "classification_report": classification_report(y_test_enc, y_pred, output_dict=True),
    }

    total_test = sum(sum(row) for row in metrics["confusion_matrix"])
    if total_test < MIN_TEST_SAMPLES:
        metrics["warning"] = f"Test set only contains {total_test} samples — metrics may not be statistically meaningful."

    if is_binary and hasattr(model, "predict_proba"):
        try:
            # For binary classification, we take the probability of the positive class
            y_proba = model.predict_proba(X_test)[:, 1]
            fpr, tpr, _ = roc_curve(y_test_enc, y_proba)
            metrics["roc_curve"] = {"fpr": fpr.tolist(), "tpr": tpr.tolist()}
            metrics["roc_auc"] = float(roc_auc_score(y_test_enc, y_proba))
        except Exception as e:
            print(f"ROC calculation failed: {e}")

    if hasattr(model, "feature_importances_"):
        metrics["feature_importance"] = dict(zip(feature_names, model.feature_importances_.tolist()))
    elif hasattr(model, "coef_"):
        metrics["feature_importance"] = dict(zip(feature_names, model.coef_.flatten().tolist()))

    return metrics
