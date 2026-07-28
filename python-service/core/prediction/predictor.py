# core/prediction/predictor.py
import pandas as pd
from services import model_storage
from core.preprocessing.encoders import align_features_for_prediction

def predict_single(model_name: str, input_data: dict):
    model, extra = model_storage.load(model_name)
    df_row = pd.DataFrame([input_data])

    # Ensure columns match training data and apply encoding
    feature_names = extra.get("feature_names")
    if feature_names:
        encoding_strategy = extra.get("encoding_strategy", "onehot")
        feature_encoders = extra.get("feature_encoders", {})
        df_row = align_features_for_prediction(df_row, feature_names, strategy=encoding_strategy, encoders=feature_encoders)

    prediction = model.predict(df_row)

    label_encoder = extra.get("label_encoder")
    if label_encoder:
        prediction = label_encoder.inverse_transform(prediction)

    confidence = None
    if hasattr(model, "predict_proba"):
        confidence = float(max(model.predict_proba(df_row)[0]))

    return {"prediction": prediction.tolist()[0], "confidence": confidence}

def predict_batch(model_name: str, df: pd.DataFrame):
    model, extra = model_storage.load(model_name)

    feature_names = extra.get("feature_names")
    if feature_names:
        encoding_strategy = extra.get("encoding_strategy", "onehot")
        feature_encoders = extra.get("feature_encoders", {})
        df = align_features_for_prediction(df, feature_names, strategy=encoding_strategy, encoders=feature_encoders)

    predictions = model.predict(df)

    label_encoder = extra.get("label_encoder")
    if label_encoder:
        predictions = label_encoder.inverse_transform(predictions)

    return predictions.tolist()
