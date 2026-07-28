# core/automl/model_selector.py
from sklearn.model_selection import cross_val_score
from core.training.classification_models import MODELS as CLASSIFICATION_MODELS

def run_automl(X_train, y_train):
    leaderboard = []
    for name, builder in CLASSIFICATION_MODELS.items():
        try:
            model = builder({})
            scores = cross_val_score(model, X_train, y_train, cv=5, scoring="accuracy")
            leaderboard.append({"algorithm": name, "mean_cv_accuracy": float(scores.mean()), "std": float(scores.std())})
        except Exception as e:
            print(f"Failed to run {name} in AutoML: {e}")

    leaderboard.sort(key=lambda x: x["mean_cv_accuracy"], reverse=True)
    return {"leaderboard": leaderboard, "recommended": leaderboard[0]["algorithm"] if leaderboard else None}
