# core/training/pipeline.py
import pandas as pd
from sklearn.model_selection import train_test_split
from core.preprocessing.encoders import encode_categorical_features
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

    emit_step(user_id, run_id, "encode_features", "running")
    X = df.drop(columns=[request.target_column])

    # Fill missing values in features (Simple Imputation)
    X = X.fillna(X.mean(numeric_only=True))
    for col in X.select_dtypes(include=['object', 'category']):
        X[col] = X[col].fillna(X[col].mode()[0] if not X[col].mode().empty else "missing")

    encoding_strategy = request.parameters.get("encoding_strategy", "onehot")
    X_encoded, feature_encoders = encode_categorical_features(X, strategy=encoding_strategy)
    assert_all_numeric(X_encoded)
    emit_step(user_id, run_id, "encode_features", "completed", detail=f"{len(feature_encoders)} column(s) encoded")

    emit_step(user_id, run_id, "split_data", "running")
    stratify = y if task_type == "classification" else None
    if stratify is not None:
        if (y.value_counts() < 2).any():
            stratify = None

    X_train, X_test, y_train, y_test = train_test_split(
        X_encoded, y, test_size=request.test_size or 0.2, random_state=42, stratify=stratify
    )
    emit_step(user_id, run_id, "split_data", "completed", detail=f"train={len(X_train)}, test={len(X_test)}")

    emit_step(user_id, run_id, "fit_model", "running")
    model, label_encoder = task_router.build_and_fit(request.algorithm, task_type, X_train, y_train, request.parameters, y_test)

    # --- LIVE CURVE TRACKING ---
    if request.algorithm in STAGED_ALGORITHMS:
        track_staged_metrics(model, X_train, X_test, y_train, y_test, user_id, run_id, task_type)
    elif request.algorithm in EPOCH_BASED_ALGORITHMS:
        track_mlp_curve(model, user_id, run_id)
    else:
        emit_step(user_id, run_id, "training_curve", "unavailable", detail={
            "reason": f"{request.algorithm} is a single-shot algorithm — no per-iteration curve exists."
        })

    emit_step(user_id, run_id, "fit_model", "completed")

    emit_step(user_id, run_id, "audit_reliability", "running")
    # We need encoded labels for some audit checks
    y_test_enc = label_encoder.transform(y_test.astype(str)) if label_encoder else y_test
    y_train_enc = label_encoder.transform(y_train.astype(str)) if label_encoder else y_train
    audit_results = audit_model(model, X_train, X_test, y_train_enc, y_test_enc, task_type)
    emit_step(user_id, run_id, "audit_reliability", "completed", detail=audit_results)

    emit_step(user_id, run_id, "predict", "running")
    metrics = task_router.evaluate(model, task_type, X_test, y_test, label_encoder, X_encoded.columns.tolist())
    # Merge audit info into metrics
    metrics["audit"] = audit_results
    emit_step(user_id, run_id, "predict", "completed")

    emit_step(user_id, run_id, "compute_metrics", "completed", detail=metrics)

    return {
        "model": model,
        "metrics": metrics,
        "task_type": task_type,
        "feature_encoders": feature_encoders,
        "label_encoder": label_encoder,
        "feature_columns": X_encoded.columns.tolist(),
        "encoding_strategy": encoding_strategy
    }


def _run_clustering(df, request, user_id, run_id):
    emit_step(user_id, run_id, "load_dataset", "running")
    emit_step(user_id, run_id, "load_dataset", "completed", detail=f"{len(df)} rows")

    emit_step(user_id, run_id, "prepare_features", "running")
    X_raw = df.select_dtypes(include=["number", "bool", "object", "category"])
    encoding_strategy = request.parameters.get("encoding_strategy", "onehot")
    X_encoded, _ = encode_categorical_features(X_raw, strategy=encoding_strategy)
    assert_all_numeric(X_encoded)
    emit_step(user_id, run_id, "prepare_features", "completed", detail=f"{X_encoded.shape[1]} features")

    emit_step(user_id, run_id, "fit_predict", "running")
    model, labels = task_router.build_and_fit_clustering(request.algorithm, X_encoded, request.parameters)
    emit_step(user_id, run_id, "fit_predict", "completed", detail=f"{len(set(labels))} clusters found")

    emit_step(user_id, run_id, "compute_metrics", "running")
    metrics = task_router.evaluate_clustering(X_encoded, labels)
    emit_step(user_id, run_id, "compute_metrics", "completed", detail=metrics)

    return {
        "model": model,
        "metrics": metrics,
        "task_type": "clustering",
        "feature_columns": X_encoded.columns.tolist()
    }
