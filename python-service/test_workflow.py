import sys
import os

current_dir = os.path.dirname(os.path.abspath(__file__))
local_packages = os.path.join(current_dir, "local_packages")

if os.path.exists(local_packages):
    if local_packages not in sys.path:
        sys.path.insert(0, local_packages)

sys.path = [p for p in sys.path if "E:\\PythonPackages" not in p and "hermes-agent" not in p]

import pandas as pd
from pydantic import BaseModel
from core.dataset import loader
from core.training.pipeline import run_training
from core.prediction import predictor
from services import model_storage

class DummyRequest(BaseModel):
    algorithm: str
    target_column: str
    parameters: dict = {}
    test_size: float = 0.2
    model_name: str
    userId: str = "test_user"
    trainingRunId: str = "test_run"

def test_complete_ml_workflow():
    csv_path = "../customer_churn_sample.csv"
    if not os.path.exists(csv_path):
        csv_path = "customer_churn_sample.csv"

    df = loader.load(csv_path)
    print(f"Loaded dataset: {df.shape[0]} rows, {df.shape[1]} columns")

    # 1. Classification Workflow
    print("\n--- 1. Testing Classification Workflow ---")
    req_cls = DummyRequest(
        algorithm="random_forest",
        target_column="Churn",
        parameters={"n_estimators": 50},
        model_name="test_rf_churn"
    )
    result_cls = run_training(df.copy(), req_cls)

    saved_path_cls = model_storage.save(result_cls["model"], req_cls.model_name, extra={
        "label_encoder": result_cls.get("label_encoder"),
        "feature_encoders": result_cls.get("feature_encoders"),
        "feature_names": result_cls.get("feature_columns"),
        "raw_feature_names": result_cls.get("raw_feature_names"),
        "feature_schema": result_cls.get("feature_schema"),
        "encoding_strategy": result_cls.get("encoding_strategy"),
        "task_type": result_cls["task_type"],
        "target_column": req_cls.target_column
    })
    print(f"Classification Model saved to: {saved_path_cls}")
    print("Metrics:", {k: v for k, v in result_cls["metrics"].items() if k not in ["confusion_matrix", "classification_report", "audit"]})
    print("Audit Health Score:", result_cls["metrics"]["audit"]["health_score"])

    # Single Prediction
    input_row = {"Age": 35.0, "MonthlySpend": 75.0, "SubscriptionType": "VIP", "SupportTickets": 2, "Region": "West"}
    pred_single_cls = predictor.predict_single(saved_path_cls, input_row)
    print("Single Prediction Result:", pred_single_cls)
    assert "prediction" in pred_single_cls
    assert pred_single_cls["prediction"] in ["Yes", "No"]
    assert pred_single_cls["latency_ms"] >= 0

    # Batch Prediction
    test_df = df.drop(columns=["Churn"])
    pred_batch_cls = predictor.predict_batch(saved_path_cls, test_df)
    print(f"Batch Prediction Count: {len(pred_batch_cls['predictions'])}")
    assert len(pred_batch_cls["predictions"]) == len(test_df)

    # 2. Regression Workflow
    print("\n--- 2. Testing Regression Workflow ---")
    req_reg = DummyRequest(
        algorithm="linear_regression",
        target_column="MonthlySpend",
        parameters={},
        model_name="test_lr_spend"
    )
    result_reg = run_training(df.copy(), req_reg)

    saved_path_reg = model_storage.save(result_reg["model"], req_reg.model_name, extra={
        "label_encoder": result_reg.get("label_encoder"),
        "feature_encoders": result_reg.get("feature_encoders"),
        "feature_names": result_reg.get("feature_columns"),
        "raw_feature_names": result_reg.get("raw_feature_names"),
        "feature_schema": result_reg.get("feature_schema"),
        "encoding_strategy": result_reg.get("encoding_strategy"),
        "task_type": result_reg["task_type"],
        "target_column": req_reg.target_column
    })
    print(f"Regression Model saved to: {saved_path_reg}")
    print("Regression Metrics:", {k: v for k, v in result_reg["metrics"].items() if k not in ["audit"]})

    # Single Regression Prediction
    input_row_reg = {"Age": 40.0, "SubscriptionType": "Premium", "SupportTickets": 1, "Region": "East", "Churn": "No"}
    pred_single_reg = predictor.predict_single(saved_path_reg, input_row_reg)
    print("Single Regression Prediction Result:", pred_single_reg)
    assert isinstance(pred_single_reg["prediction"], (int, float))

    # Metadata check
    meta = predictor.get_metadata(saved_path_cls)
    print("Extracted Metadata:", meta)
    assert len(meta["raw_feature_names"]) > 0

    print("\n==========================================")
    print("ALL REAL ML WORKFLOW TESTS PASSED PERFECTLY!")
    print("==========================================")

if __name__ == "__main__":
    test_complete_ml_workflow()
