# services/model_storage.py
import joblib, os

STORAGE_DIR = "storage/models"

def save(model, model_name: str, extra: dict = None):
    os.makedirs(STORAGE_DIR, exist_ok=True)
    path = os.path.join(STORAGE_DIR, f"{model_name}.pkl")
    joblib.dump({"model": model, "extra": extra or {}}, path)
    return path

def load(model_name: str):
    if os.path.isabs(model_name) and os.path.exists(model_name):
        path = model_name
    else:
        path = os.path.join(STORAGE_DIR, f"{model_name}.pkl")
        if not os.path.exists(path):
            # Try without .pkl if it already has it
            if model_name.endswith(".pkl"):
                path = os.path.join(STORAGE_DIR, model_name)

            if not os.path.exists(path):
                 raise FileNotFoundError(f"Model not found: {model_name}")

    data = joblib.load(path)
    return data["model"], data["extra"]
