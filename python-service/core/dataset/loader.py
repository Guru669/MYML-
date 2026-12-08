import pandas as pd
import os

import io

def load(file_path: str) -> pd.DataFrame:
    if file_path.startswith(('http://', 'https://')):
        try:
            import requests
            resp = requests.get(file_path, timeout=30)
            if resp.status_code != 200:
                raise FileNotFoundError(f"Remote dataset returned status {resp.status_code}: {file_path}")

            content = io.BytesIO(resp.content)
            if file_path.endswith('.csv') or '.csv' in file_path:
                return pd.read_csv(content)
            elif file_path.endswith('.json') or '.json' in file_path:
                return pd.read_json(content)
            elif file_path.endswith(('.xls', '.xlsx')) or '.xlsx' in file_path:
                return pd.read_excel(content)
            else:
                return pd.read_csv(content)
        except Exception as e:
            if "status" in str(e) or "FileNotFoundError" in type(e).__name__:
                raise
            raise FileNotFoundError(f"Failed to fetch dataset from URL {file_path}: {str(e)}")

    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    if file_path.endswith('.csv'):
        return pd.read_csv(file_path)
    elif file_path.endswith('.json'):
        return pd.read_json(file_path)
    elif file_path.endswith(('.xls', '.xlsx')):
        return pd.read_excel(file_path)
    else:
        raise ValueError("Unsupported file format")
