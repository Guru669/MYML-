from pydantic import BaseModel
from typing import List, Dict, Any, Optional

class DatasetPreviewResponse(BaseModel):
    columns: List[str]
    rows: List[Dict[str, Any]]

class DatasetUploadResponse(BaseModel):
    file_path: str
    row_count: int
    column_types: Dict[str, str]
    missing_values: Dict[str, int]
    duplicates: int
    outliers: Dict[str, int]
    quality_score: float
    correlation_matrix: Dict[str, Dict[str, float]]
