from fastapi import APIRouter, HTTPException

router = APIRouter()

@router.post("/execute")
async def execute_code():
    raise HTTPException(
        status_code=503,
        detail="Python code execution is disabled until an isolated sandbox is configured.",
    )
