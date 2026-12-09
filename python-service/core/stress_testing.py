from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
)

from core.dataset import loader
from core.preprocessing.encoders import align_features_for_prediction
from services import model_storage

MAX_ROWS = 5000
MAX_SCENARIOS = 6
MAX_REPEATS = 3


def _validate_scenarios(scenarios: list[dict], columns: list[str]) -> None:
    if not scenarios or len(scenarios) > MAX_SCENARIOS:
        raise ValueError(f"Provide between 1 and {MAX_SCENARIOS} stress scenarios")
    for scenario in scenarios:
        kind = scenario.get("kind")
        severity = scenario.get("severity")
        if kind not in {"gaussian_noise", "feature_shuffle"}:
            raise ValueError(f"Unsupported stress scenario: {kind}")
        if not isinstance(severity, (int, float)) or not 0.01 <= severity <= 0.5:
            raise ValueError("Scenario severity must be between 0.01 and 0.5")
        if kind == "feature_shuffle" and scenario.get("column") and scenario.get("column") not in columns:
            raise ValueError("Feature-shuffle scenario must reference a dataset feature column")


def _apply_scenario(features: pd.DataFrame, scenario: dict, rng: np.random.Generator) -> pd.DataFrame:
    changed = features.copy()
    severity = float(scenario["severity"])
    if scenario["kind"] == "gaussian_noise":
        numeric_columns = []
        for column in changed.columns:
            converted = pd.to_numeric(changed[column], errors="coerce")
            if converted.notna().sum() > 0:
                deviation = float(converted.std(ddof=0))
                if not np.isnan(deviation) and deviation > 0:
                    numeric_columns.append((column, converted, deviation))

        if numeric_columns:
            for column, converted, deviation in numeric_columns:
                noise = rng.normal(0, deviation * severity, len(converted))
                changed[column] = converted + noise
            return changed

        # Fallback for non-numeric/categorical datasets: shuffle features across severity fraction of rows
        count = min(len(changed), max(2, int(round(len(changed) * severity))))
        for col in changed.columns:
            positions = rng.choice(len(changed), size=count, replace=False)
            vals = changed.iloc[positions][col].to_numpy(copy=True)
            rng.shuffle(vals)
            changed.iloc[positions, changed.columns.get_loc(col)] = vals
        return changed

    column = scenario.get("column")
    if not column or column not in changed.columns:
        column = changed.columns[0]
    if len(changed) < 2:
        return changed
    count = min(len(changed), max(2, int(round(len(changed) * severity))))
    positions = rng.choice(len(changed), size=count, replace=False)
    values = changed.iloc[positions][column].to_numpy(copy=True)
    rng.shuffle(values)
    changed.iloc[positions, changed.columns.get_loc(column)] = values
    return changed


def _score(model, features: pd.DataFrame, target: pd.Series, task_type: str) -> dict:
    predictions = model.predict(features)
    if task_type == "classification":
        labels = np.unique(np.concatenate([target, predictions]))
        average = "binary" if len(labels) == 2 else "weighted"
        pos_label = labels[-1] if average == "binary" else 1
        return {
            "accuracy": float(accuracy_score(target, predictions)),
            "precision": float(precision_score(target, predictions, average=average, pos_label=pos_label, zero_division=0)),
            "recall": float(recall_score(target, predictions, average=average, pos_label=pos_label, zero_division=0)),
            "f1": float(f1_score(target, predictions, average=average, pos_label=pos_label, zero_division=0)),
        }
    if task_type == "regression":
        target_num = pd.to_numeric(target, errors="coerce").fillna(0).to_numpy()
        pred_num = pd.to_numeric(predictions, errors="coerce").fillna(0).to_numpy()
        return {
            "mae": float(mean_absolute_error(target_num, pred_num)),
            "rmse": float(np.sqrt(mean_squared_error(target_num, pred_num))),
            "r2": float(r2_score(target_num, pred_num)),
        }
    raise ValueError("Stress testing supports classification and regression models only")


def _degradation(baseline: float, tested: float, metric: str) -> float:
    return baseline - tested if metric in {"accuracy", "precision", "recall", "f1", "r2"} else tested - baseline


def run_stress_test(
    model_path: str,
    dataset_path: str,
    target_column: str,
    scenarios: list[dict],
    seed: int,
    repeats: int = 1,
) -> dict:
    if not 1 <= repeats <= MAX_REPEATS:
        raise ValueError(f"repeats must be between 1 and {MAX_REPEATS}")

    model, extra = model_storage.load(model_path)
    frame = loader.load(dataset_path)
    if frame.empty or len(frame) > MAX_ROWS:
        raise ValueError(f"Stress test dataset must contain between 1 and {MAX_ROWS} rows")
    if target_column not in frame.columns:
        raise ValueError(f"Target column '{target_column}' was not found in the selected dataset")

    usable = frame.dropna(subset=[target_column]).reset_index(drop=True)
    if len(usable) < 2:
        raise ValueError("At least two rows with a target value are required")
    raw_features = usable.drop(columns=[target_column])
    if raw_features.shape[1] == 0:
        raise ValueError("The dataset must contain at least one feature besides the target")
    _validate_scenarios(scenarios, list(raw_features.columns))

    task_type = extra.get("task_type", "classification")
    if task_type not in {"classification", "regression"}:
        raise ValueError("Stress testing supports classification and regression models only")

    feature_columns = extra.get("feature_names") or extra.get("raw_feature_names")
    if not feature_columns:
        raise ValueError("Model metadata does not include its trained feature columns")
    strategy = extra.get("encoding_strategy", "onehot")
    feature_encoders = extra.get("feature_encoders", {})
    target = usable[target_column]
    label_encoder = extra.get("label_encoder")
    if task_type == "classification" and label_encoder:
        try:
            target = label_encoder.transform(target.astype(str))
        except ValueError as error:
            raise ValueError("The selected dataset contains target labels unknown to this model") from error

    aligned = align_features_for_prediction(
        raw_features,
        feature_columns=feature_columns,
        strategy=strategy,
        encoders=feature_encoders,
    )
    baseline = _score(model, aligned, target, task_type)
    scenario_results = []

    for scenario_index, scenario in enumerate(scenarios):
        run_scores = []
        for repeat in range(repeats):
            rng = np.random.default_rng(seed + scenario_index * 1000 + repeat)
            corrupted = _apply_scenario(raw_features, scenario, rng)
            aligned_corrupted = align_features_for_prediction(
                corrupted,
                feature_columns=feature_columns,
                strategy=strategy,
                encoders=feature_encoders,
            )
            run_scores.append(_score(model, aligned_corrupted, target, task_type))

        metric_results = {}
        for metric, baseline_value in baseline.items():
            values = np.asarray([score[metric] for score in run_scores], dtype=float)
            mean_value = float(values.mean())
            metric_results[metric] = {
                "baseline": baseline_value,
                "mean": mean_value,
                "standardDeviation": float(values.std(ddof=1)) if repeats > 1 else 0.0,
                "degradation": float(_degradation(baseline_value, mean_value, metric)),
            }
        scenario_results.append({
            "kind": scenario["kind"],
            "column": scenario.get("column"),
            "severity": float(scenario["severity"]),
            "metrics": metric_results,
        })

    warnings = [
        "Baseline metrics are measured on the selected dataset and are not an independent holdout estimate.",
        "Stress scenarios are deterministic perturbations, not a guarantee of production robustness.",
    ]
    if len(usable) < 20:
        warnings.append("Fewer than 20 labeled rows are available; metric estimates are unstable.")

    return {
        "taskType": task_type,
        "sampleCount": int(len(usable)),
        "targetColumn": target_column,
        "seed": seed,
        "repeats": repeats,
        "baselineMetrics": baseline,
        "scenarios": scenario_results,
        "warnings": warnings,
    }
