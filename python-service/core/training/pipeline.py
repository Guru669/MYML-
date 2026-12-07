# core/training/pipeline.py
import pandas as pd
from sklearn.model_selection import train_test_split
from core.preprocessing.encoders import encode_categorical_features, align_features_for_prediction
from core.training import task_router
from core.training.curve_tracker import track_staged_metrics, track_mlp_curve
from core.auditor.model_auditor import audit_model
from utils.validation import validate_target_for_task, assert_all_numeric
from utils.socket_emitter import emit_step

STAGED_ALGORITHMS = {"gradient_boosting", "adaboost", "gradient_boosting_regressor"}
EPOCH_BASED_ALGORITHMS = {"mlp", "neural_net"}

def run_training(df: pd.DataFrame, request):
    user_id = request.userId
    run_id = request.trainingRunId
    task_type = task_router.get_task_type(request.algorithm)

    if task_type == "clustering":
        return _run_clustering(df, request, user_id, run_id)
    return _run_supervised(df, request, task_type, user_id, run_id)


def _run_supervised(df, request, task_type, user_id, run_id):
    emit_step(user_id, run_id, "load_dataset", "running")

    # Handle missing values in target column
    initial_rows = len(df)
    df = df.dropna(subset=[request.target_column])
    dropped = initial_rows - len(df)

    emit_step(user_id, run_id, "load_dataset", "completed",
              detail=f"{len(df)} rows" + (f" ({dropped} NaNs dropped from target)" if dropped > 0 else ""))

    emit_step(user_id, run_id, "validate_target", "running")
    y = df[request.target_column]
    validate_target_for_task(y, task_type)
    emit_step(user_id, run_id, "validate_target", "completed")

    emit_step(user_id, run_id, "split_data", "running")
    X_raw = df.drop(columns=[request.target_column])
    raw_feature_names = X_raw.columns.tolist()
    feature_schema = { col: str(X_raw[col].dtype) for col in X_raw.columns }

    stratify = y if task_type == "classification" else None
    if stratify is not None:
        if (y.value_counts() < 2).any():
            stratify = None

    test_size = request.test_size if (request.test_size and 0.05 <= request.test_size <= 0.5) else 0.2
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X_raw, y, test_size=test_size, random_state=42, stratify=stratify
    )
    emit_step(user_id, run_id, "split_data", "completed", detail=f"train={len(X_train_raw)}, test={len(X_test_raw)}")

    emit_step(user_id, run_id, "encode_features", "running")
    # Imputation fitted strictly on training data
    numeric_cols = X_train_raw.select_dtypes(include=['number']).columns
    categ_cols = X_train_raw.select_dtypes(include=['object', 'category']).columns

    num_means = X_train_raw[numeric_cols].mean() if len(numeric_cols) > 0 else pd.Series()
    cat_modes = {}
    for col in categ_cols:
        mode_val = X_train_raw[col].mode()
        cat_modes[col] = mode_val[0] if not mode_val.empty else "missing"

    X_train_filled = X_train_raw.copy()
    if len(numeric_cols) > 0:
        X_train_filled[numeric_cols] = X_train_filled[numeric_cols].fillna(num_means)
    for col, mode_val in cat_modes.items():
        X_train_filled[col] = X_train_filled[col].fillna(mode_val)

    X_test_filled = X_test_raw.copy()
    if len(numeric_cols) > 0:
        X_test_filled[numeric_cols] = X_test_filled[numeric_cols].fillna(num_means)
    for col, mode_val in cat_modes.items():
        if col in X_test_filled.columns:
            X_test_filled[col] = X_test_filled[col].fillna(mode_val)

    encoding_strategy = request.parameters.get("encoding_strategy", "onehot")
    # Fit preprocessing ONLY on training data
    X_train_encoded, feature_encoders = encode_categorical_features(X_train_filled, strategy=encoding_strategy)
    assert_all_numeric(X_train_encoded, "X_train")

    encoded_feature_columns = X_train_encoded.columns.tolist()
    X_test_encoded = align_features_for_prediction(
        X_test_filled,
        feature_columns=encoded_feature_columns,
        strategy=encoding_strategy,
        encoders=feature_encoders
    )
    assert_all_numeric(X_test_encoded, "X_test")

    emit_step(user_id, run_id, "encode_features", "completed", detail=f"{len(feature_encoders)} column(s) encoded")

    emit_step(user_id, run_id, "fit_model", "running")
    model, label_encoder = task_router.build_and_fit(
        request.algorithm, task_type, X_train_encoded, y_train, request.parameters, y_test
    )

    if request.algorithm in STAGED_ALGORITHMS:
        track_staged_metrics(model, X_train_encoded, X_test_encoded, y_train, y_test, user_id, run_id, task_type)
    elif request.algorithm in EPOCH_BASED_ALGORITHMS:
        track_mlp_curve(model, user_id, run_id)
    else:
        emit_step(user_id, run_id, "training_curve", "unavailable", detail={
            "reason": f"{request.algorithm} is a single-shot algorithm — no per-iteration curve exists."
        })

    emit_step(user_id, run_id, "fit_model", "completed")

    emit_step(user_id, run_id, "audit_reliability", "running")
    y_test_enc = label_encoder.transform(y_test.astype(str)) if label_encoder else y_test
    y_train_enc = label_encoder.transform(y_train.astype(str)) if label_encoder else y_train
    audit_results = audit_model(model, X_train_encoded, X_test_encoded, y_train_enc, y_test_enc, task_type)
    emit_step(user_id, run_id, "audit_reliability", "completed", detail=audit_results)

    emit_step(user_id, run_id, "predict", "running")
    metrics = task_router.evaluate(model, task_type, X_test_encoded, y_test, label_encoder, encoded_feature_columns)

    metrics["raw_feature_names"] = raw_feature_names
    metrics["feature_names"] = raw_feature_names
    metrics["feature_columns"] = encoded_feature_columns
    metrics["feature_schema"] = feature_schema
    metrics["audit"] = audit_results
    metrics["eval_split"] = {
        "train_samples": len(X_train_raw),
        "test_samples": len(X_test_raw),
        "test_size": test_size
    }

    emit_step(user_id, run_id, "predict", "completed")
    emit_step(user_id, run_id, "compute_metrics", "completed", detail=metrics)

    return {
        "model": model,
        "metrics": metrics,
        "task_type": task_type,
        "feature_encoders": feature_encoders,
        "label_encoder": label_encoder,
        "raw_feature_names": raw_feature_names,
        "feature_columns": encoded_feature_columns,
        "feature_schema": feature_schema,
        "encoding_strategy": encoding_strategy,
        "target_column": request.target_column,
        "num_means": num_means.to_dict(),
        "cat_modes": cat_modes
    }


def _run_clustering(df, request, user_id, run_id):
    emit_step(user_id, run_id, "load_dataset", "running")
    emit_step(user_id, run_id, "load_dataset", "completed", detail=f"{len(df)} rows")

    emit_step(user_id, run_id, "prepare_features", "running")
    X_raw = df.select_dtypes(include=["number", "bool", "object", "category"])
    raw_feature_names = X_raw.columns.tolist()
    encoding_strategy = request.parameters.get("encoding_strategy", "onehot")
    X_encoded, _ = encode_categorical_features(X_raw, strategy=encoding_strategy)
    assert_all_numeric(X_encoded)
    emit_step(user_id, run_id, "prepare_features", "completed", detail=f"{X_encoded.shape[1]} features")

    emit_step(user_id, run_id, "fit_predict", "running")
    model, labels = task_router.build_and_fit_clustering(request.algorithm, X_encoded, request.parameters)
    emit_step(user_id, run_id, "fit_predict", "completed", detail=f"{len(set(labels))} clusters found")

    emit_step(user_id, run_id, "compute_metrics", "running")
    metrics = task_router.evaluate_clustering(X_encoded, labels)
    metrics["raw_feature_names"] = raw_feature_names
    metrics["feature_names"] = raw_feature_names
    metrics["feature_columns"] = X_encoded.columns.tolist()
    emit_step(user_id, run_id, "compute_metrics", "completed", detail=metrics)

    return {
        "model": model,
        "metrics": metrics,
        "task_type": "clustering",
        "raw_feature_names": raw_feature_names,
        "feature_columns": X_encoded.columns.tolist()
    }
