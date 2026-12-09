from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, mean_absolute_error, mean_squared_error

from core.dataset import loader
from core.preprocessing.encoders import align_features_for_prediction
from services import model_storage

MAX_ROWS = 5000
MAX_GROUPS = 100


def _wilson_interval(successes: int, total: int) -> list[float] | None:
    if total < 1:
        return None
    z = 1.96
    rate = successes / total
    denominator = 1 + z * z / total
    center = (rate + z * z / (2 * total)) / denominator
    margin = z * np.sqrt((rate * (1 - rate) / total) + (z * z / (4 * total * total))) / denominator
    return [float(max(0, center - margin)), float(min(1, center + margin))]


def _encode_target(values: pd.Series, label_encoder, positive_label: str | None):
    if label_encoder is not None:
        raw_values = values.astype(str)
        try:
            encoded = label_encoder.transform(raw_values)
        except ValueError as error:
            raise ValueError("Selected data contains target labels unknown to the model") from error
        classes = list(label_encoder.classes_)
        chosen = positive_label if positive_label is not None else str(classes[-1])
        try:
            positive = int(label_encoder.transform([str(chosen)])[0])
        except ValueError as error:
            raise ValueError("positiveLabel is not a class in the selected dataset") from error
        return np.asarray(encoded), positive

    raw = values.to_numpy()
    classes = list(pd.unique(raw))
    if positive_label is None:
        try:
            positive = sorted(classes)[-1]
        except TypeError as error:
            raise ValueError("Provide positiveLabel for non-orderable target classes") from error
    else:
        matches = [value for value in classes if str(value) == str(positive_label)]
        if not matches:
            raise ValueError("positiveLabel is not a class in the selected dataset")
        positive = matches[0]
    return raw, positive


def _classification_group_metrics(
    truth: np.ndarray,
    prediction: np.ndarray,
    positive_label,
    groups: np.ndarray,
    min_group_size: int,
) -> dict:
    entries = []
    selection_rates = []
    true_positive_rates = []
    for group_value in pd.unique(groups):
        mask = groups == group_value
        count = int(mask.sum())
        label = str(group_value)[:80]
        if count < min_group_size:
            entries.append({"group": label, "count": count, "suppressed": True, "metrics": None})
            continue

        group_truth = truth[mask]
        group_prediction = prediction[mask]
        positives = group_truth == positive_label
        negatives = ~positives
        predicted_positive = group_prediction == positive_label
        selection_rate = float(predicted_positive.mean())
        true_positive_count = int((predicted_positive & positives).sum())
        false_positive_count = int((predicted_positive & negatives).sum())
        true_positive_rate = (
            float(true_positive_count / positives.sum()) if positives.sum() else None
        )
        false_positive_rate = (
            float(false_positive_count / negatives.sum()) if negatives.sum() else None
        )
        metrics = {
            "selectionRate": selection_rate,
            "selectionRate95CI": _wilson_interval(int(predicted_positive.sum()), count),
            "accuracy": float(accuracy_score(group_truth, group_prediction)),
            "accuracy95CI": _wilson_interval(
                int((group_truth == group_prediction).sum()),
                count,
            ),
            "truePositiveRate": true_positive_rate,
            "truePositiveRate95CI": _wilson_interval(
                true_positive_count,
                int(positives.sum()),
            ),
            "falsePositiveRate": false_positive_rate,
            "falsePositiveRate95CI": _wilson_interval(
                false_positive_count,
                int(negatives.sum()),
            ),
        }
        entries.append({"group": label, "count": count, "suppressed": False, "metrics": metrics})
        selection_rates.append(selection_rate)
        if true_positive_rate is not None:
            true_positive_rates.append(true_positive_rate)

    return {
        "groups": entries,
        "disparities": {
            "selectionRateGap": float(max(selection_rates) - min(selection_rates)) if len(selection_rates) > 1 else None,
            "truePositiveRateGap": float(max(true_positive_rates) - min(true_positive_rates)) if len(true_positive_rates) > 1 else None,
        },
    }


def _regression_group_metrics(
    truth: np.ndarray,
    prediction: np.ndarray,
    groups: np.ndarray,
    min_group_size: int,
) -> dict:
    entries = []
    errors = []
    for group_value in pd.unique(groups):
        mask = groups == group_value
        count = int(mask.sum())
        label = str(group_value)[:80]
        if count < min_group_size:
            entries.append({"group": label, "count": count, "suppressed": True, "metrics": None})
            continue
        group_truth = truth[mask]
        group_prediction = prediction[mask]
        mae = float(mean_absolute_error(group_truth, group_prediction))
        rmse = float(np.sqrt(mean_squared_error(group_truth, group_prediction)))
        entries.append({
            "group": label,
            "count": count,
            "suppressed": False,
            "metrics": {
                "meanAbsoluteError": mae,
                "rootMeanSquaredError": rmse,
                "meanPrediction": float(np.mean(group_prediction)),
            },
        })
        errors.append(mae)
    return {
        "groups": entries,
        "disparities": {
            "meanAbsoluteErrorGap": float(max(errors) - min(errors)) if len(errors) > 1 else None,
        },
    }


def run_fairness_evaluation(
    model_path: str,
    dataset_path: str,
    target_column: str,
    group_column: str,
    min_group_size: int = 5,
    positive_label: str | None = None,
    threshold: float | None = None,
) -> dict:
    if not 5 <= min_group_size <= 100:
        raise ValueError("minGroupSize must be between 5 and 100")
    if target_column == group_column:
        raise ValueError("Target and group columns must be different")

    model, extra = model_storage.load(model_path)
    frame = loader.load(dataset_path)
    if frame.empty or len(frame) > MAX_ROWS:
        raise ValueError(f"Fairness evaluation dataset must contain between 1 and {MAX_ROWS} rows")
    for column in (target_column, group_column):
        if column not in frame.columns:
            raise ValueError(f"Column '{column}' was not found in the selected dataset")

    missing_target_count = int(frame[target_column].isna().sum())
    usable = frame.dropna(subset=[target_column]).reset_index(drop=True)
    if len(usable) < min_group_size:
        raise ValueError("Not enough rows with target values for the configured minimum group size")
    task_type = extra.get("task_type", "classification")
    raw_features = usable.drop(columns=[target_column])
    feature_columns = extra.get("feature_names") or extra.get("raw_feature_names")
    if not feature_columns:
        raise ValueError("Model metadata does not include its trained feature columns")
    aligned = align_features_for_prediction(
        raw_features,
        feature_columns=feature_columns,
        strategy=extra.get("encoding_strategy", "onehot"),
        encoders=extra.get("feature_encoders", {}),
    )
    groups = usable[group_column].astype("string").fillna("(missing)").to_numpy()
    if len(pd.unique(groups)) > MAX_GROUPS:
        raise ValueError(f"Group column must contain no more than {MAX_GROUPS} distinct values")
    truth = usable[target_column]
    warnings = [
        "Group comparisons are descriptive and do not establish causality or legal compliance.",
        "Classification intervals are approximate Wilson intervals; regression metrics are point estimates.",
        "Intervals do not account for sampling design, model uncertainty, or repeated use of the same evaluation data.",
        "Small groups are suppressed; increase sample size before drawing conclusions.",
    ]

    if task_type == "classification":
        truth, positive = _encode_target(truth, extra.get("label_encoder"), positive_label)
        classes = np.unique(truth)
        if len(classes) != 2:
            raise ValueError("Fairness group rates currently support binary classification only")
        predictions = model.predict(aligned)
        before = _classification_group_metrics(truth, predictions, positive, groups, min_group_size)
        after = None
        if threshold is not None:
            if not 0 <= threshold <= 1:
                raise ValueError("threshold must be between 0 and 1")
            if not hasattr(model, "predict_proba"):
                raise ValueError("Candidate threshold comparison requires a model with predict_proba")
            model_classes = list(getattr(model, "classes_", classes))
            positive_indices = [index for index, value in enumerate(model_classes) if value == positive]
            if not positive_indices:
                raise ValueError("Model output classes do not include the selected positive label")
            probabilities = model.predict_proba(aligned)[:, positive_indices[0]]
            negative = next(value for value in classes if value != positive)
            adjusted_predictions = np.where(probabilities >= threshold, positive, negative)
            after = _classification_group_metrics(
                truth,
                adjusted_predictions,
                positive,
                groups,
                min_group_size,
            )
            warnings.append("Candidate-threshold results are a what-if comparison only; the model was not changed or deployed.")
        if threshold is None:
            warnings.append("Provide a candidate threshold to see a before/after decision-threshold comparison.")
        positive_label_output = str(positive)
    elif task_type == "regression":
        if threshold is not None or positive_label is not None:
            raise ValueError("positiveLabel and threshold apply only to binary classification")
        predictions = model.predict(aligned)
        before = _regression_group_metrics(
            np.asarray(truth),
            np.asarray(predictions),
            groups,
            min_group_size,
        )
        after = None
        positive_label_output = None
    else:
        raise ValueError("Fairness evaluation supports classification and regression models only")

    eligible_groups = sum(not entry["suppressed"] for entry in before["groups"])
    if eligible_groups < 2:
        warnings.append("Fewer than two groups meet the minimum size; group disparity cannot be estimated.")

    return {
        "taskType": task_type,
        "targetColumn": target_column,
        "groupColumn": group_column,
        "positiveLabel": positive_label_output,
        "sampleCount": int(len(usable)),
        "excludedMissingTargetCount": missing_target_count,
        "minGroupSize": min_group_size,
        "before": before,
        "after": after,
        "warnings": warnings,
    }
