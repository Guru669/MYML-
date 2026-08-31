import numpy as np
import pandas as pd

def audit_model(model, X_train, X_test, y_train, y_test, task_type):
    """
    Performs a comprehensive reliability audit on a trained model.
    Returns a health score and specific findings.
    """
    findings = []
    score = 100

    # 1. Overfitting Check
    train_score = model.score(X_train, y_train)
    test_score = model.score(X_test, y_test)
    gap = train_score - test_score

    if gap > 0.15:
        findings.append({
            "category": "Overfitting",
            "severity": "high",
            "message": f"Model performs {gap*100:.1f}% better on training data than test data.",
            "details": f"Train: {train_score:.3f}, Test: {test_score:.3f}"
        })
        score -= 20
    elif gap > 0.08:
        findings.append({
            "category": "Overfitting",
            "severity": "medium",
            "message": "Moderate overfitting detected.",
            "details": f"Score gap: {gap:.3f}"
        })
        score -= 10

    # 2. Suspicious Accuracy Check
    if test_score > 0.999:
        findings.append({
            "category": "Suspicious Performance",
            "severity": "critical",
            "message": "Near-perfect accuracy detected. This often indicates data leakage or duplicate records.",
            "details": f"Accuracy: {test_score:.5f}"
        })
        score -= 30

    # 3. Class Imbalance Check (Classification only)
    if task_type == "classification":
        counts = pd.Series(y_train).value_counts(normalize=True)
        imbalance = counts.max() / counts.min() if counts.min() > 0 else 100

        if imbalance > 10:
            findings.append({
                "category": "Imbalance",
                "severity": "medium",
                "message": f"Significant class imbalance (ratio {imbalance:.1f}:1).",
                "details": f"Dominant class: {counts.max()*100:.1f}% of data."
            })
            score -= 15

    # 4. Data Leakage (Basic Correlation Check)
    # We look for features that are TOO correlated with the target
    if task_type == "classification":
        try:
            # Simple check: does any single feature alone predict the target almost perfectly?
            for col in X_train.columns:
                corr = np.abs(pd.Series(y_train).corr(X_train[col]))
                if corr > 0.95:
                    findings.append({
                        "category": "Data Leakage",
                        "severity": "critical",
                        "message": f"Feature '{col}' is extremely correlated ({corr:.3f}) with target.",
                        "details": "This feature might contain information not available at prediction time."
                    })
                    score -= 25
        except:
            pass

    return {
        "health_score": max(0, score),
        "status": "healthy" if score > 80 else "warning" if score > 60 else "critical",
        "findings": findings
    }
