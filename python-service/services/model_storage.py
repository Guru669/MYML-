import joblib
import os
import requests
from utils.logger import get_logger

logger = get_logger(__name__)

STORAGE_DIR = os.path.join(os.getcwd(), "storage", "models")


def save(model, model_name: str, extra: dict = None):
    os.makedirs(STORAGE_DIR, exist_ok=True)
    if model_name.endswith(".pkl"):
        filename = model_name
    else:
        filename = f"{model_name}.pkl"
    path = os.path.join(STORAGE_DIR, os.path.basename(filename))
    joblib.dump({"model": model, "extra": extra or {}}, path)
    return os.path.abspath(path)


def _resolve_local_model_path(model_name: str) -> str:
    if not model_name:
        return ""
    if os.path.exists(model_name):
        return model_name

    cwd = os.getcwd()
    filename = os.path.basename(model_name)
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

    candidates = [
        os.path.join(cwd, model_name),
        os.path.join(STORAGE_DIR, filename),
        os.path.join(STORAGE_DIR, f"{filename}.pkl" if not filename.endswith(".pkl") else filename),
        os.path.join(base_dir, "storage", "models", filename),
        os.path.join(cwd, "..", "backend", "uploads", filename),
        os.path.join(cwd, "..", "uploads", filename),
        os.path.join(cwd, "backend", "uploads", filename),
        os.path.join(cwd, "uploads", filename),
        os.path.join(cwd, filename),
    ]

    for cand in candidates:
        if cand and os.path.exists(cand):
            return cand

    return ""


def load(model_name: str):
    if not model_name:
        raise ValueError("model_name cannot be empty")

    filename = os.path.basename(model_name)

    # 1. Handle Remote HTTP / HTTPS URLs
    if model_name.startswith(('http://', 'https://')):
        cached_local = os.path.join(STORAGE_DIR, filename)
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
            logger.info(f"Downloading model artifact from URL: {model_name}")
            resp = requests.get(model_name, headers=headers, timeout=60)
            if resp.status_code == 200:
                os.makedirs(STORAGE_DIR, exist_ok=True)
                with open(cached_local, "wb") as f:
                    f.write(resp.content)
                data = joblib.load(cached_local)
                return data["model"], data["extra"]
            else:
                logger.warning(f"Remote model HTTP request returned status {resp.status_code} for URL {model_name}")
        except Exception as http_err:
            logger.warning(f"Failed to fetch model from URL {model_name}: {http_err}")

        # Fallback to local cache if available
        if os.path.exists(cached_local):
            logger.info(f"Using local cached model fallback: {cached_local}")
            data = joblib.load(cached_local)
            return data["model"], data["extra"]

        # Fallback to candidate local files
        local_candidate = _resolve_local_model_path(filename)
        if local_candidate:
            logger.info(f"Using local model fallback for {filename}: {local_candidate}")
            data = joblib.load(local_candidate)
            return data["model"], data["extra"]

        raise FileNotFoundError(f"Model artifact not found: {model_name}")

    # 2. Handle Local File Paths
    resolved_path = _resolve_local_model_path(model_name)
    if not resolved_path:
        raise FileNotFoundError(f"Model artifact not found: {model_name}")

    data = joblib.load(resolved_path)
    return data["model"], data["extra"]
