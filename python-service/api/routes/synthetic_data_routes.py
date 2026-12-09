from fastapi import APIRouter
from pydantic import BaseModel, Field

from core.synthetic_data import analyze_dataset, export_xlsx, generate_dataset

router = APIRouter()


class DatasetRequest(BaseModel):
    filePath: str = Field(min_length=1, max_length=2048)


class GenerateRequest(DatasetRequest):
    rowCount: int = Field(ge=1, le=500)
    seed: int = Field(ge=0, le=4294967295)


class ExportRequest(BaseModel):
    columns: list[str] = Field(min_length=1, max_length=30)
    rows: list[dict] = Field(max_length=500)


@router.post("/analyze")
def analyze(request: DatasetRequest):
    return analyze_dataset(request.filePath)


@router.post("/generate")
def generate(request: GenerateRequest):
    return generate_dataset(request.filePath, request.rowCount, request.seed)


@router.post("/export-xlsx")
def export(request: ExportRequest):
    return {"contentBase64": export_xlsx(request.columns, request.rows)}
