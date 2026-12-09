from __future__ import annotations

from io import BytesIO
import base64

import numpy as np
import pandas as pd
from openpyxl import Workbook

from core.dataset import loader

MAX_ROWS = 500
MAX_COLUMNS = 30
MAX_CATEGORIES = 100
MAX_CATEGORY_LENGTH = 80


def _load_frame(file_path: str) -> pd.DataFrame:
    frame = loader.load(file_path)
    if frame.empty:
        raise ValueError("The source dataset contains no rows")
    if frame.shape[1] == 0 or frame.shape[1] > MAX_COLUMNS:
        raise ValueError(f"The source dataset must contain between 1 and {MAX_COLUMNS} columns")
    if not frame.columns.is_unique:
        raise ValueError("The source dataset contains duplicate column names")
    return frame


def _column_profile(series: pd.Series) -> dict:
    non_null = series.dropna()
    profile = {
        "name": str(series.name),
        "dtype": str(series.dtype),
        "missingCount": int(series.isna().sum()),
        "missingRate": float(series.isna().mean()),
        "uniqueCount": int(non_null.nunique()),
    }
    if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series):
        if not non_null.empty:
            profile["statistics"] = {
                "min": float(non_null.min()),
                "max": float(non_null.max()),
                "mean": float(non_null.mean()),
                "standardDeviation": float(non_null.std(ddof=0)),
            }
    else:
        profile["topCategories"] = [
            {"value": str(value)[:MAX_CATEGORY_LENGTH], "count": int(count)}
            for value, count in non_null.astype(str).value_counts().head(5).items()
        ]
    return profile


def analyze_dataset(file_path: str) -> dict:
    frame = _load_frame(file_path)
    return {
        "rowCount": int(len(frame)),
        "columnCount": int(len(frame.columns)),
        "columns": [_column_profile(frame[column]) for column in frame.columns],
        "limitations": [
            "The synthetic method samples each column independently; cross-column relationships are not preserved.",
            "This is not differential privacy and does not guarantee protection against disclosure.",
        ],
    }


def _sample_frame(frame: pd.DataFrame, row_count: int, seed: int) -> pd.DataFrame:
    if row_count < 1 or row_count > MAX_ROWS:
        raise ValueError(f"rowCount must be between 1 and {MAX_ROWS}")

    rng = np.random.default_rng(seed)
    sampled = {}
    distribution_metrics = {}

    for column in frame.columns:
        series = frame[column]
        missing_rate = float(series.isna().mean())
        non_null = series.dropna()

        if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series):
            if non_null.empty:
                values = np.full(row_count, np.nan)
            else:
                numeric = pd.to_numeric(non_null, errors="coerce").dropna().to_numpy(dtype=float)
                mean = float(np.mean(numeric))
                deviation = float(np.std(numeric))
                minimum = float(np.min(numeric))
                maximum = float(np.max(numeric))
                values = (
                    np.full(row_count, mean)
                    if deviation == 0
                    else np.clip(rng.normal(mean, deviation, row_count), minimum, maximum)
                )
                if np.all(np.equal(np.mod(numeric, 1), 0)):
                    values = np.rint(values).astype(np.int64)
                histogram_range = (minimum, maximum) if minimum != maximum else (minimum - 0.5, maximum + 0.5)
                real_hist, _ = np.histogram(numeric, bins=20, range=histogram_range)
                synthetic_hist, _ = np.histogram(values, bins=20, range=histogram_range)
                real_hist = real_hist / max(real_hist.sum(), 1)
                synthetic_hist = synthetic_hist / max(synthetic_hist.sum(), 1)
                distribution_metrics[str(column)] = {
                    "type": "numeric",
                    "histogramTotalVariation": float(np.abs(real_hist - synthetic_hist).sum() / 2),
                    "meanDifference": float(abs(np.mean(numeric) - np.mean(values))),
                }
            if missing_rate:
                values = values.astype(float, copy=False)
                values[rng.random(row_count) < missing_rate] = np.nan
            sampled[column] = values
        else:
            categories = non_null.astype(str)
            unique_count = int(categories.nunique())
            if unique_count > MAX_CATEGORIES:
                raise ValueError(f"Column '{column}' has too many distinct categories to synthesize safely")
            if categories.map(len).max() > MAX_CATEGORY_LENGTH:
                raise ValueError(f"Column '{column}' contains category values longer than {MAX_CATEGORY_LENGTH} characters")
            if len(categories):
                counts = categories.value_counts()
                values = rng.choice(counts.index.to_numpy(), size=row_count, p=(counts / counts.sum()).to_numpy())
                category_values = sorted(set(categories).union(set(values)))
                real_rates = categories.value_counts(normalize=True)
                synthetic_rates = pd.Series(values).value_counts(normalize=True)
                total_variation = sum(
                    abs(float(real_rates.get(value, 0)) - float(synthetic_rates.get(value, 0)))
                    for value in category_values
                ) / 2
                distribution_metrics[str(column)] = {
                    "type": "categorical",
                    "totalVariation": float(total_variation),
                }
            else:
                values = np.full(row_count, None, dtype=object)
            if missing_rate:
                values = values.astype(object, copy=False)
                missing = rng.random(row_count) < missing_rate
                values[missing] = None
            sampled[column] = values

    synthetic = pd.DataFrame(sampled, columns=frame.columns)
    rows = []
    for record in synthetic.to_dict(orient="records"):
        rows.append({
            str(key): None if pd.isna(value) else value.item() if isinstance(value, np.generic) else value
            for key, value in record.items()
        })

    return {
        "rowCount": row_count,
        "columns": [str(column) for column in frame.columns],
        "rows": rows,
        "distributionMetrics": distribution_metrics,
        "limitations": [
            "Columns are sampled independently; the generated data does not preserve joint relationships.",
            "This output is not differentially private. Rare values and sensitive categories can still create disclosure risk.",
            "Review the distribution metrics and remove sensitive or identifier-like columns before sharing.",
        ],
    }


def generate_dataset(file_path: str, row_count: int, seed: int) -> dict:
    frame = _load_frame(file_path)
    result = _sample_frame(frame, row_count, seed)
    result["sourceRowCount"] = int(len(frame))
    result["seed"] = seed
    result["method"] = "independent_marginal_sampling"
    return result


def export_xlsx(columns: list[str], rows: list[dict]) -> str:
    if not columns or len(columns) > MAX_COLUMNS or len(rows) > MAX_ROWS:
        raise ValueError("Export exceeds the supported size")

    workbook = Workbook(write_only=True)
    sheet = workbook.create_sheet("Synthetic data")
    sheet.append(columns)
    for row in rows:
        values = []
        for column in columns:
            value = row.get(column)
            if isinstance(value, str) and value.startswith(("=", "+", "-", "@")):
                value = "'" + value
            values.append(value)
        sheet.append(values)

    output = BytesIO()
    workbook.save(output)
    return base64.b64encode(output.getvalue()).decode("ascii")
