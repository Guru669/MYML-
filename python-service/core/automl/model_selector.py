# core/automl/model_selector.py
import time
import numpy as np
from sklearn.model_selection import cross_val_score
from core.training.classification_models import MODELS as CLASSIFICATION_MODELS

def run_automl(X_train, y_train):
    leaderboard = []
    n_samples = len(y_train)
    # Adjust CV folds based on sample size
    cv_folds = min(5, n_samples) if n_samples >= 2 else 2
    
    for idx, (name, builder) in enumerate(CLASSIFICATION_MODELS.items()):
        try:
            start_time = time.time()
            model = builder({})
            
            if n_samples < cv_folds:
                # For very small datasets, use simple train/test split instead of CV
                from sklearn.model_selection import train_test_split
                if n_samples >= 2:
                    X_tr, X_val, y_tr, y_val = train_test_split(X_train, y_train, test_size=0.3, random_state=42)
                    model.fit(X_tr, y_tr)
                    score = model.score(X_val, y_val)
                    scores = np.array([score])
                else:
                    # Too few samples, use training score
                    model.fit(X_train, y_train)
                    score = model.score(X_train, y_train)
                    scores = np.array([score])
            else:
                scores = cross_val_score(model, X_train, y_train, cv=cv_folds, scoring="accuracy")
            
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
