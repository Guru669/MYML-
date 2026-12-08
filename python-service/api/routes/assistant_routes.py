from fastapi import APIRouter, Body, HTTPException
import os
import requests
import json
from typing import Optional
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
# Groq model list ordered by active availability
GROQ_MODELS = [
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "mixtral-8x7b-32768"
]

def get_groq_api_key(context: Optional[dict] = None) -> Optional[str]:
    """Dynamically get Groq API key from request context, environment, or .env files."""
    # 0. Context passed from backend
    if context and isinstance(context, dict):
        ctx_key = context.get("apiKey")
        if ctx_key and ctx_key.strip() and ctx_key.strip() not in ["your_groq_api_key", "your_groq_api_key_here"]:
            return ctx_key.strip().strip('"').strip("'")

    # 1. Environment variable
    key = os.getenv("GROQ_API_KEY")
    if key and key.strip() and key.strip() not in ["your_groq_api_key", "your_groq_api_key_here"]:
        return key.strip().strip('"').strip("'")

    # 2. Check candidate .env paths
    candidate_paths = [
        os.path.join(os.getcwd(), ".env"),
        os.path.join(os.getcwd(), "backend", ".env"),
        os.path.join(os.getcwd(), "..", "backend", ".env"),
        os.path.join(os.getcwd(), "..", ".env"),
        os.path.join(os.path.dirname(__file__), "..", "..", "..", "backend", ".env"),
        os.path.join(os.path.dirname(__file__), "..", "..", ".env"),
    ]

    for path in candidate_paths:
        try:
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line.startswith("GROQ_API_KEY="):
                            val = line.split("=", 1)[1].strip().strip('"').strip("'")
                            if val and val not in ["your_groq_api_key", "your_groq_api_key_here"]:
                                return val
        except Exception:
            continue

    return None

def _get_smart_fallback_chat(message: str) -> str:
    msg_lower = message.lower()

    if any(k in msg_lower for k in ["model", "algorithm", "choose", "select"]):
        return (
            "For tabular classification, Random Forest or XGBoost/LightGBM are usually best. "
            "For simple baseline models, try Logistic Regression. "
            "For continuous numerical prediction, use Random Forest Regressor or Ridge Regression."
        )
    elif any(k in msg_lower for k in ["clean", "missing", "null", "preprocess", "impute"]):
        return (
            "To handle missing values, numerical columns can be imputed with median or mean values, "
            "while categorical columns can use mode imputation or a 'Missing' label. "
            "You can use the Preprocessing module in MyML Studio to apply these automatically!"
        )
    elif any(k in msg_lower for k in ["accuracy", "improve", "score", "performance", "tune"]):
        return (
            "To boost accuracy: 1) Perform feature engineering & scaling, 2) Remove multicollinear or irrelevant features, "
            "3) Hyperparameter tune your model (e.g. tree depth, learning rate), 4) Try Ensemble methods like Voting or Stacking."
        )
    elif any(k in msg_lower for k in ["error", "fail", "bug", "issue", "problem"]):
        return (
            "If training failed, check: 1) Missing target column, 2) Unhandled categorical string values without encoding, "
            "3) Memory limits on large datasets. Check the logs in MyML Studio for detailed error stack traces."
        )
    else:
        return (
            f"I am your MyML Studio ML Assistant! I can help you with model selection, data preprocessing, feature engineering, and model evaluation. "
            f"Regarding your query ('{message}'): You can explore the Training & Auto ML options in MyML Studio to run automated experiments."
        )

def _get_fallback_recommendations(dataset_profile: dict, problem_type: str) -> dict:
    is_classification = str(problem_type).lower() == "classification"

    if is_classification:
        algorithms = [
            {
                "name": "Random Forest Classifier",
                "category": "Ensemble",
                "accuracy": 92,
                "trainTime": "~1 min",
                "interpretability": "Medium",
                "bestFor": "General tabular classification & feature interactions",
                "pros": ["Handles non-linear relationships well", "Robust against overfitting"],
                "cons": ["Slower on very large datasets"],
                "score": 95
            },
            {
                "name": "Gradient Boosting (XGBoost)",
                "category": "Boosting",
                "accuracy": 94,
                "trainTime": "~2 min",
                "interpretability": "Low",
                "bestFor": "Maximum predictive accuracy on structured data",
                "pros": ["Top-tier accuracy", "Built-in regularization"],
                "cons": ["Requires hyperparameter tuning"],
                "score": 90
            },
            {
                "name": "Logistic Regression",
                "category": "Linear",
                "accuracy": 85,
                "trainTime": "<10 sec",
                "interpretability": "High",
                "bestFor": "Fast baseline & interpretable linear classification",
                "pros": ["Extremely fast", "Easy to interpret coefficients"],
                "cons": ["Assumes linear decision boundaries"],
                "score": 80
            }
        ]
    else:
        algorithms = [
            {
                "name": "Random Forest Regressor",
                "category": "Ensemble",
                "accuracy": 90,
                "trainTime": "~1 min",
                "interpretability": "Medium",
                "bestFor": "Complex continuous numeric targets",
                "pros": ["Captures non-linear target patterns", "Robust to outliers"],
                "cons": ["Cannot extrapolate outside training range"],
                "score": 92
            },
            {
                "name": "Gradient Boosting Regressor",
                "category": "Boosting",
                "accuracy": 93,
                "trainTime": "~2 min",
                "interpretability": "Low",
                "bestFor": "High-precision numerical value estimation",
                "pros": ["High accuracy", "Handles missing values"],
                "cons": ["Slower training time"],
                "score": 90
            },
            {
                "name": "Ridge Regression",
                "category": "Linear",
                "accuracy": 82,
                "trainTime": "<10 sec",
                "interpretability": "High",
                "bestFor": "Linear trend estimation with regularization",
                "pros": ["Fast training", "Handles multicollinearity"],
                "cons": ["Limited to linear relationships"],
                "score": 78
            }
        ]
    return {"algorithms": algorithms}

@router.post("/chat")
async def chat(message: str = Body(..., embed=True), context: Optional[dict] = Body(None)):
    api_key = get_groq_api_key(context)

    if not api_key:
        fallback_resp = _get_smart_fallback_chat(message)
        note = "\n\n💡 *Note: To unlock live Groq AI responses, please add your GROQ_API_KEY (from https://console.groq.com) into backend/.env file.*"
        return {"response": fallback_resp + note}

    prompt = f"User message: {message}\n"
    if context:
        prompt_context = {key: value for key, value in context.items() if key != "apiKey"}
        if prompt_context:
            prompt += f"Context: {prompt_context}\n"

    prompt += "\nYou are a helpful AI assistant for MyML Studio, a platform for machine learning. Answer concisely and professionally."

    last_error = None
    for model in GROQ_MODELS:
        try:
            response = requests.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "You are a helpful ML expert assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.7
                },
                timeout=12
            )
            if response.status_code == 200:
                data = response.json()
                return {"response": data["choices"][0]["message"]["content"]}
            else:
                last_error = f"HTTP {response.status_code}: {response.text}"
                logger.warning(f"Groq API call with model {model} failed: {last_error}")
        except Exception as e:
            last_error = str(e)
            logger.warning(f"Groq API request error for model {model}: {str(e)}")

    # If all models failed or API key was rejected by Groq API
    fallback_resp = _get_smart_fallback_chat(message)
    note = f"\n\n💡 *Note: Groq API request failed ({last_error}). Using fallback ML assistant. Please verify your GROQ_API_KEY in backend/.env.*"
    return {"response": fallback_resp + note}

@router.post("/recommend")
async def recommend(dataset_profile: dict = Body(...), problem_type: str = Body(...)):
    api_key = get_groq_api_key()
    if not api_key:
        return _get_fallback_recommendations(dataset_profile, problem_type)

    prompt = f"""
    Analyze the following dataset profile and recommend the best machine learning algorithms for a {problem_type} task.
    Dataset Profile: {dataset_profile}

    Return a JSON object with an 'algorithms' key containing an array of objects, each representing an algorithm.
    Each object must have these fields:
    - name: string
    - category: string
    - accuracy: number (estimated 0-100)
    - trainTime: string (e.g., "~2 min")
    - interpretability: "High" | "Medium" | "Low"
    - bestFor: string
    - pros: string[]
    - cons: string[]
    - score: number (match score 0-100)

    Return at least 3-5 algorithms.
    """

    for model in GROQ_MODELS:
        try:
            response = requests.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "You are an expert ML consultant. You respond ONLY with valid JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"}
                },
                timeout=15
            )
            if response.status_code == 200:
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                result = json.loads(content)
                if isinstance(result, dict) and isinstance(result.get("algorithms"), list):
                    return result
        except Exception as e:
            logger.warning(f"Groq API recommendation failed for model {model}: {str(e)}")

    return _get_fallback_recommendations(dataset_profile, problem_type)
