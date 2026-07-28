# api/routes/dataset_routes.py
from fastapi import APIRouter, UploadFile, File, Body, Request
from typing import Optional
from core.dataset import loader, validator
from utils.file_utils import save_upload

router = APIRouter()

@router.post("/upload")
async def upload_dataset(
    request: Request,
    file: Optional[UploadFile] = File(None)
):
    path = None
    content_type = request.headers.get("content-type", "")

    if "multipart/form-data" in content_type:
        form = await request.form()
        uploaded_file = form.get("file")
        if uploaded_file and isinstance(uploaded_file, UploadFile):
            path = await save_upload(uploaded_file)
    else:
        try:
            data = await request.json()
            path = data.get("filePath")
        except:
            pass

    if not path:
        return {"error": "No file or filePath provided"}, 400

    df = loader.load(path)
    return {
        "file_path": path,
        "row_count": len(df),
        "column_types": validator.detect_column_types(df),
        "missing_values": df.isnull().sum().to_dict(),
        "duplicates": int(df.duplicated().sum()),
        "outliers": validator.detect_outliers(df),
        "quality_score": validator.compute_data_quality_score(df),
        "correlation_matrix": validator.compute_correlation_matrix(df),
    }

@router.get("/preview")
async def preview_dataset(file_path: str, rows: int = 20):
    df = loader.load(file_path)
    return {"columns": list(df.columns), "rows": df.head(rows).to_dict(orient="records")}
