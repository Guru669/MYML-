# api/routes/report_routes.py
from fastapi import APIRouter, Body
from core.reports import pdf_generator
from pydantic import BaseModel
from typing import Optional
import time

router = APIRouter()

class ReportRequest(BaseModel):
    projectName: Optional[str] = "Project"
    type: Optional[str] = "general"
    data: Optional[dict] = {}
    metrics: Optional[dict] = {}

@router.post("/generate")
async def generate_report(request: ReportRequest):
    filename = f"report_{int(time.time())}.pdf"
    # Use metrics from request or data if metrics is empty
    metrics = request.metrics if request.metrics else request.data
    path = pdf_generator.generate_report(request.projectName, metrics, filename)
    return {"file_path": path, "filename": filename}
