# services/model_storage.py
import joblib, os

STORAGE_DIR = "storage/models"

def save(model, model_name: str, extra: dict = None):
    os.makedirs(STORAGE_DIR, exist_ok=True)
    if model_name.endswith(".pkl"):
        filename = model_name
    else:
        filename = f"{model_name}.pkl"
    path = os.path.join(STORAGE_DIR, os.path.basename(filename))
    joblib.dump({"model": model, "extra": extra or {}}, path)
    return os.path.abspath(path)

def load(model_name: str):
    path = None
    if os.path.exists(model_name):
        path = model_name
    else:
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        filename = os.path.basename(model_name)
        candidates = [
            os.path.join(STORAGE_DIR, f"{model_name}.pkl"),
            os.path.join(STORAGE_DIR, model_name),
            os.path.join(STORAGE_DIR, filename),
            os.path.join(STORAGE_DIR, f"{filename}.pkl"),
            os.path.join(base_dir, STORAGE_DIR, filename),
            os.path.join(base_dir, STORAGE_DIR, f"{filename}.pkl"),
        ]
        for cand in candidates:
            if os.path.exists(cand):
                path = cand
                break

    if not path or not os.path.exists(path):
        raise FileNotFoundError(f"Model artifact not found: {model_name}")

    data = joblib.load(path)
    return data["model"], data["extra"]
