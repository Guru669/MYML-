# core/automl/model_selector.py
import time
import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score, KFold
from core.training.classification_models import MODELS as CLASSIFICATION_MODELS

def run_automl(X_train, y_train):
    leaderboard = []
    n_samples = len(y_train)

    # Use KFold instead of StratifiedKFold to avoid errors on small/imbalanced sets
    # Adjust CV folds based on sample size
    cv_folds = min(5, n_samples) if n_samples >= 2 else 2
    cv_strategy = KFold(n_splits=cv_folds, shuffle=True, random_state=42)

    for idx, (name, builder) in enumerate(CLASSIFICATION_MODELS.items()):
        try:
            start_time = time.time()
            model = builder({})
            
            if n_samples < 10: # Threshold for very small data
                # For very small datasets, use simple fit/score instead of CV
                model.fit(X_train, y_train)
                score = model.score(X_train, y_train)
                scores = np.array([score])
            else:
                scores = cross_val_score(model, X_train, y_train, cv=cv_strategy, scoring="accuracy")
            
            training_time = time.time() - start_time
            
            leaderboard.append({
                "rank": idx + 1,
                "name": name.replace("_", " ").title(),
                "algorithm": name,
                "accuracy": float(scores.mean()),
                "f1_score": float(scores.mean()),  # Using accuracy as proxy for F1 for now
                "training_time": training_time,
                "status": "best" if idx == 0 else "candidate"
            })
        except Exception as e:
            print(f"Failed to run {name} in AutoML: {e}")

    leaderboard.sort(key=lambda x: x["accuracy"], reverse=True)
    # Update ranks after sorting
    for idx, entry in enumerate(leaderboard):
        entry["rank"] = idx + 1
        entry["status"] = "best" if idx == 0 else "candidate"
    
    return {
        "leaderboard": leaderboard,
        "recommended": leaderboard[0]["algorithm"] if leaderboard else None
    }
