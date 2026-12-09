from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from core.fairness import run_fairness_evaluation

router = APIRouter()


class FairnessRequest(BaseModel):
    modelPath: str = Field(min_length=1, max_length=2048)
    datasetPath: str = Field(min_length=1, max_length=2048)
    targetColumn: str = Field(min_length=1, max_length=128)
    groupColumn: str = Field(min_length=1, max_length=128)
    minGroupSize: int = Field(default=5, ge=5, le=100)
    positiveLabel: str | None = Field(default=None, max_length=80)
    threshold: float | None = Field(default=None, ge=0, le=1)


@router.post("/evaluate")
def evaluate_fairness(request: FairnessRequest):
    try:
        return run_fairness_evaluation(
            request.modelPath,
            request.datasetPath,
            request.targetColumn,
            request.groupColumn,
            request.minGroupSize,
            request.positiveLabel,
            request.threshold,
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except FileNotFoundError as fnfe:
        raise HTTPException(status_code=404, detail=str(fnfe))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
