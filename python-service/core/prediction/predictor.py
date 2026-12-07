# core/prediction/predictor.py
import time
import pandas as pd
import numpy as np
from services import model_storage
from core.preprocessing.encoders import align_features_for_prediction

def predict_single(model_name_or_path: str, input_data: dict):
    start_time = time.time()

    model, extra = model_storage.load(model_name_or_path)
    if model is None:
        raise ValueError(f"Could not load model artifact for {model_name_or_path}")

    df_row = pd.DataFrame([input_data])

    raw_feature_names = extra.get("raw_feature_names") or []
    encoded_feature_names = extra.get("feature_names") or []
    feature_schema = extra.get("feature_schema", {})
    encoding_strategy = extra.get("encoding_strategy", "onehot")
    feature_encoders = extra.get("feature_encoders", {})
    task_type = extra.get("task_type", "classification")
    num_means = extra.get("num_means", {})
    cat_modes = extra.get("cat_modes", {})

    # Ensure all expected raw feature columns exist in df_row
    for col in raw_feature_names:
        if col not in df_row.columns:
            df_row[col] = np.nan

    # Convert numeric fields where applicable & fill NaNs
    for col in df_row.columns:
        schema_type = str(feature_schema.get(col, "")).lower()
        if "int" in schema_type or "float" in schema_type or col in num_means:
            df_row[col] = pd.to_numeric(df_row[col], errors="coerce")
            if col in num_means:
                df_row[col] = df_row[col].fillna(num_means[col])

    for col, mode_val in cat_modes.items():
        if col in df_row.columns:
            df_row[col] = df_row[col].fillna(mode_val)

    target_columns = encoded_feature_names if encoded_feature_names else raw_feature_names
    if target_columns:
        df_row = align_features_for_prediction(
            df_row,
            feature_columns=target_columns,
            strategy=encoding_strategy,
            encoders=feature_encoders
        )

    raw_prediction = model.predict(df_row)

    label_encoder = extra.get("label_encoder")
    if task_type == "classification" and label_encoder is not None:
        try:
            prediction_label = label_encoder.inverse_transform(raw_prediction)[0]
        except Exception:
            prediction_label = raw_prediction[0]
    else:
        prediction_label = raw_prediction[0]

    if isinstance(prediction_label, (np.integer, np.floating, np.bool_)):
        prediction_label = prediction_label.item()

    probabilities = None
    confidence = None
    if task_type == "classification" and hasattr(model, "predict_proba"):
        try:
            proba_arr = model.predict_proba(df_row)[0]
            confidence = float(np.max(proba_arr))
            if label_encoder is not None and hasattr(label_encoder, "classes_"):
                classes = [str(c) for c in label_encoder.classes_]
            elif hasattr(model, "classes_"):
                classes = [str(c) for c in model.classes_]
            else:
                classes = [str(i) for i in range(len(proba_arr))]

            probabilities = {str(k): float(v) for k, v in zip(classes, proba_arr)}
        except Exception as e:
            print(f"predict_proba failed: {e}")

    latency_ms = round((time.time() - start_time) * 1000, 2)

    return {
        "prediction": prediction_label,
        "confidence": confidence,
        "probabilities": probabilities,
        "latency_ms": latency_ms,
        "task_type": task_type
    }


def predict_batch(model_name_or_path: str, df: pd.DataFrame):
    start_time = time.time()

    model, extra = model_storage.load(model_name_or_path)
    if model is None:
        raise ValueError(f"Could not load model artifact for {model_name_or_path}")

    raw_feature_names = extra.get("raw_feature_names") or extra.get("feature_names")
    encoded_feature_names = extra.get("feature_names")
    feature_schema = extra.get("feature_schema", {})
    encoding_strategy = extra.get("encoding_strategy", "onehot")
    feature_encoders = extra.get("feature_encoders", {})
    num_means = extra.get("num_means", {})
    cat_modes = extra.get("cat_modes", {})
    task_type = extra.get("task_type", "classification")

    if raw_feature_names:
        missing_cols = [col for col in raw_feature_names if col not in df.columns]
        if missing_cols:
            raise ValueError(f"Batch dataset is missing required feature column(s): {', '.join(missing_cols)}")

    df_clean = df.copy()

    for col in df_clean.columns:
        schema_type = str(feature_schema.get(col, "")).lower()
        if "int" in schema_type or "float" in schema_type or col in num_means:
            df_clean[col] = pd.to_numeric(df_clean[col], errors="coerce")
            if col in num_means:
                df_clean[col] = df_clean[col].fillna(num_means[col])

    for col, mode_val in cat_modes.items():
        if col in df_clean.columns:
            df_clean[col] = df_clean[col].fillna(mode_val)

    target_columns = encoded_feature_names if encoded_feature_names else raw_feature_names
    df_aligned = align_features_for_prediction(
        df_clean,
        feature_columns=target_columns,
        strategy=encoding_strategy,
        encoders=feature_encoders
    )

    raw_predictions = model.predict(df_aligned)

    label_encoder = extra.get("label_encoder")
    if task_type == "classification" and label_encoder is not None:
        try:
            predictions = label_encoder.inverse_transform(raw_predictions).tolist()
        except Exception:
            predictions = raw_predictions.tolist()
    else:
        predictions = raw_predictions.tolist()

    clean_predictions = []
    for p in predictions:
        if isinstance(p, (np.integer, np.floating, np.bool_)):
            clean_predictions.append(p.item())
        else:
            clean_predictions.append(p)

    probabilities = None
    if task_type == "classification" and hasattr(model, "predict_proba"):
        try:
            proba_matrix = model.predict_proba(df_aligned)
            probabilities = proba_matrix.tolist()
        except Exception as e:
            print(f"Batch predict_proba failed: {e}")

    latency_ms = round((time.time() - start_time) * 1000, 2)

    return {
        "predictions": clean_predictions,
        "probabilities": probabilities,
        "count": len(clean_predictions),
        "latency_ms": latency_ms,
        "task_type": task_type
    }


def get_metadata(model_name_or_path: str):
    model, extra = model_storage.load(model_name_or_path)
    raw_feature_names = extra.get("raw_feature_names")
    encoded_feature_names = extra.get("feature_names")

    if not raw_feature_names:
        if hasattr(model, "feature_names_in_"):
            raw_feature_names = model.feature_names_in_.tolist()
        elif hasattr(model, "named_steps"):
            for step in model.named_steps.values():
                if hasattr(step, "feature_names_in_"):
                    raw_feature_names = step.feature_names_in_.tolist()
                    break

    if not encoded_feature_names:
        encoded_feature_names = raw_feature_names

    raw_names = raw_feature_names or encoded_feature_names or []
    feature_schema = extra.get("feature_schema", {})
    if not feature_schema and raw_names:
        feature_schema = { col: "string/numeric" for col in raw_names }

    return {
        "raw_feature_names": raw_names,
        "feature_names": raw_names,
        "feature_columns": encoded_feature_names or raw_names,
        "feature_schema": feature_schema,
        "task_type": extra.get("task_type", "classification"),
        "target_column": extra.get("target_column"),
        "encoding_strategy": extra.get("encoding_strategy", "onehot")
    }
