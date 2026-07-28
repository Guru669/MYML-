from pydantic import BaseModel
from typing import Optional, Any, Dict

class TrainRequest(BaseModel):
    file_path: str
    algorithm: str
    target_column: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = {}
    test_size: Optional[float] = 0.2
    model_name: str
    userId: Optional[str] = None
    trainingRunId: Optional[str] = None

class TrainResponse(BaseModel):
    metrics: Dict[str, Any]
    task_type: str
    training_time: float
    modelPath: str
