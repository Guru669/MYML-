from fastapi import APIRouter
from pydantic import BaseModel, Field

from core.marketplace_integrity import hash_model_artifact
from services import model_storage

router = APIRouter()


class ArtifactIntegrityRequest(BaseModel):
    modelPath: str = Field(min_length=1, max_length=4096)


@router.post("/verify-artifact")
async def verify_artifact(request: ArtifactIntegrityRequest):
    return hash_model_artifact(request.modelPath, model_storage.STORAGE_DIR)
