import pandas as pd
import os
import io
import requests
from utils.logger import get_logger

logger = get_logger(__name__)

STORAGE_DATASETS_DIR = os.path.join(os.getcwd(), "storage", "datasets")

def _resolve_local_file(file_path: str) -> str:
    """Checks multiple candidate locations for a local file."""
    if not file_path:
        return ""

    if os.path.exists(file_path):
        return file_path

    filename = os.path.basename(file_path)
    cwd = os.getcwd()

    candidates = [
        os.path.join(cwd, file_path),
        os.path.join(STORAGE_DATASETS_DIR, filename),
        os.path.join(cwd, "storage", "datasets", filename),
        os.path.join(cwd, "..", "backend", "uploads", filename),
        os.path.join(cwd, "..", "uploads", filename),
        os.path.join(cwd, "uploads", filename),
        os.path.join(cwd, filename),
        os.path.join(cwd, "..", filename),
    ]

    for cand in candidates:
        if cand and os.path.exists(cand):
            return cand

    return ""

def load(file_path: str) -> pd.DataFrame:
    if not file_path:
        raise ValueError("file_path cannot be empty")

    filename = os.path.basename(file_path)

    # 1. Handle Remote HTTP / HTTPS URLs
    if file_path.startswith(('http://', 'https://')):
        cached_local = os.path.join(STORAGE_DATASETS_DIR, filename)

        # Try downloading via HTTP with a standard browser User-Agent
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
            logger.info(f"Downloading dataset from URL: {file_path}")
            resp = requests.get(file_path, headers=headers, timeout=60)

            if resp.status_code == 200:
                content_bytes = resp.content

                # Cache locally for resilience against backend restarts
                try:
                    os.makedirs(STORAGE_DATASETS_DIR, exist_ok=True)
                    with open(cached_local, "wb") as f:
                        f.write(content_bytes)
                except Exception as cache_err:
                    logger.warning(f"Could not cache downloaded dataset to {cached_local}: {cache_err}")

                buffer = io.BytesIO(content_bytes)
                if file_path.endswith('.csv') or '.csv' in file_path:
                    return pd.read_csv(buffer)
                elif file_path.endswith('.json') or '.json' in file_path:
                    return pd.read_json(buffer)
                elif file_path.endswith(('.xls', '.xlsx')) or '.xlsx' in file_path:
                    return pd.read_excel(buffer)
                else:
                    return pd.read_csv(buffer)
            else:
                logger.warning(f"Remote dataset HTTP request returned status {resp.status_code} for URL {file_path}")
        except Exception as http_err:
            logger.warning(f"Failed to fetch dataset from URL {file_path}: {http_err}")

        # Fallback to local cache if available
        if os.path.exists(cached_local):
            logger.info(f"Using local cached dataset fallback: {cached_local}")
            return load(cached_local)

        # Fallback to candidate local files
        local_candidate = _resolve_local_file(filename)
        if local_candidate:
            logger.info(f"Using local dataset fallback for {filename}: {local_candidate}")
            return load(local_candidate)

        raise FileNotFoundError(f"File not found: {file_path}")

    # 2. Handle Local File Paths
    resolved_path = _resolve_local_file(file_path)
    if not resolved_path:
        raise FileNotFoundError(f"File not found: {file_path}")

    if resolved_path.endswith('.csv'):
        return pd.read_csv(resolved_path)
    elif resolved_path.endswith('.json'):
        return pd.read_json(resolved_path)
    elif resolved_path.endswith(('.xls', '.xlsx')):
        return pd.read_excel(resolved_path)
    else:
        try:
            return pd.read_csv(resolved_path)
        except Exception:
            raise ValueError(f"Unsupported file format for: {resolved_path}")
