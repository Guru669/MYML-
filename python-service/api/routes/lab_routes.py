import sys
import io
import traceback
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

class ExecuteRequest(BaseModel):
    code: str

@router.post("/execute")
async def execute_code(request: ExecuteRequest):
    # This is a basic execution environment.
    # Note: exec() can be dangerous in production.

    output_capture = io.StringIO()
    sys.stdout = output_capture
    sys.stderr = output_capture

    status = "success"
    try:
        # Create a persistent-like namespace for the execution
        # We can add common imports here
        import pandas as pd
        import numpy as np
        import sklearn

        namespace = {"pd": pd, "np": np, "sklearn": sklearn}
        exec(request.code, namespace)
    except Exception:
        status = "error"
        print(traceback.format_exc())
    finally:
        sys.stdout = sys.__stdout__
        sys.stderr = sys.__stderr__

    return {
        "output": output_capture.getvalue().splitlines(),
        "status": status
    }
