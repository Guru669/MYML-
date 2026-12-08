from fastapi import APIRouter, Body, HTTPException
import os
import requests
import json
from typing import Optional
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    try:
        env_path = os.path.join(os.getcwd(), "..", "backend", ".env")
        if os.path.exists(env_path):
            with open(env_path, "r") as f:
                for line in f:
                    if line.startswith("GROQ_API_KEY="):
                        GROQ_API_KEY = line.split("=")[1].strip()
                        break
    except:
        pass

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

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
    if not GROQ_API_KEY:
        return {"response": "I'm sorry, but the AI service is not configured (missing API Key).", "error": "Missing API Key"}, 500

    prompt = f"User message: {message}\n"
    if context:
        prompt += f"Context: {context}\n"

    prompt += "\nYou are a helpful AI assistant for MyML Studio, a platform for machine learning. Answer concisely and professionally."

    try:
        response = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "llama3-8b-8192",
                "messages": [
                    {"role": "system", "content": "You are a helpful ML expert assistant."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.7
            },
            timeout=10
        )
        response.raise_for_status()
        data = response.json()
        return {"response": data["choices"][0]["message"]["content"]}
    except Exception as e:
        return {"response": f"Error connecting to AI service: {str(e)}", "error": str(e)}, 500

@router.post("/recommend")
async def recommend(dataset_profile: dict = Body(...), problem_type: str = Body(...)):
    if not GROQ_API_KEY:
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

    try:
        response = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "llama3-8b-8192",
                "messages": [
                    {"role": "system", "content": "You are an expert ML consultant. You respond ONLY with valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.2,
                "response_format": {"type": "json_object"}
            },
            timeout=15
        )
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        result = json.loads(content)
        if not isinstance(result, dict) or not isinstance(result.get("algorithms"), list):
            return _get_fallback_recommendations(dataset_profile, problem_type)
        return result
    except Exception as e:
        logger.warning(f"Groq API recommendation failed, using fallback: {str(e)}")
        return _get_fallback_recommendations(dataset_profile, problem_type)
