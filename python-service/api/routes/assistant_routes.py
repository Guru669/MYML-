from fastapi import APIRouter, Body, HTTPException
import os
import requests
import json
from typing import Optional

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    # Try to read from backend/.env as a fallback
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
        raise HTTPException(status_code=503, detail="AI recommendations are not configured (missing GROQ_API_KEY)")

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
            raise HTTPException(status_code=502, detail="AI provider returned an invalid recommendations response")
        return result
    except HTTPException:
        raise
    except (requests.RequestException, json.JSONDecodeError, KeyError, IndexError, TypeError) as e:
        raise HTTPException(status_code=502, detail=f"AI recommendation request failed: {e}") from e
