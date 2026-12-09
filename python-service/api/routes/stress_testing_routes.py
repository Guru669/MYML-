from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from core.stress_testing import run_stress_test

router = APIRouter()


class StressScenario(BaseModel):
    kind: Literal["gaussian_noise", "feature_shuffle"]
    severity: float = Field(ge=0.01, le=0.5)
    column: str | None = Field(default=None, max_length=128)


class StressTestRequest(BaseModel):
    modelPath: str = Field(min_length=1, max_length=2048)
    datasetPath: str = Field(min_length=1, max_length=2048)
    targetColumn: str = Field(min_length=1, max_length=128)
    scenarios: list[StressScenario] = Field(min_length=1, max_length=6)
    seed: int = Field(ge=0, le=4294967295)
    repeats: int = Field(default=1, ge=1, le=3)


@router.post("/run")
def stress_test(request: StressTestRequest):
    try:
        return run_stress_test(
            request.modelPath,
            request.datasetPath,
            request.targetColumn,
            [scenario.model_dump() for scenario in request.scenarios],
            request.seed,
            request.repeats,
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except FileNotFoundError as fnfe:
        raise HTTPException(status_code=404, detail=str(fnfe))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
