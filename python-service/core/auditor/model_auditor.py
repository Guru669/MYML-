# core/auditor/model_auditor.py
import numpy as np
import pandas as pd

def audit_model(model, X_train, X_test, y_train, y_test, task_type):
    """
    Performs a genuine evidence-based reliability audit on a trained model.
    Evaluates train/test performance gap, target leakage, duplicate overlap,
    class imbalance, constant/high-cardinality features, suspicious scores,
    fairness attribute presence, and validation sample stability.
    """
    findings = []
    checks_summary = []
    score = 100

    # 1. Overfitting Check / Performance Gap
    train_score = None
    test_score = None
    try:
        train_score = float(model.score(X_train, y_train))
        test_score = float(model.score(X_test, y_test))
        gap = train_score - test_score

        if gap > 0.15:
            findings.append({
                "category": "Overfitting",
                "status": "warning",
                "severity": "high",
                "message": f"High performance gap ({gap*100:.1f}%) between training and test sets.",
                "details": f"Train score: {train_score:.3f}, Test score: {test_score:.3f}"
            })
            score -= 20
        elif gap > 0.08:
            findings.append({
                "category": "Overfitting",
                "status": "warning",
                "severity": "medium",
                "message": "Moderate training-test performance gap detected.",
                "details": f"Score gap: {gap:.3f} (Train: {train_score:.3f}, Test: {test_score:.3f})"
            })
            score -= 10
        else:
            checks_summary.append({"name": "Training-Validation Gap", "status": "passed", "details": f"Gap: {gap:.3f}"})
    except Exception as e:
        checks_summary.append({"name": "Training-Validation Gap", "status": "inconclusive", "details": f"Could not compute score: {e}"})

    # 2. Suspiciously High Performance
    if test_score is not None and test_score > 0.999:
        findings.append({
            "category": "Suspicious Performance",
            "status": "warning",
            "severity": "critical",
            "message": "Near-perfect score (100%). High likelihood of target leakage or duplicate rows.",
            "details": f"Test score: {test_score:.5f}"
        })
        score -= 30
    elif test_score is not None:
        checks_summary.append({"name": "Suspicious Performance Check", "status": "passed", "details": f"Test score: {test_score:.3f}"})

    # 3. Data Leakage (High Feature-Target Correlation)
    if task_type in ["classification", "regression"]:
        try:
            target_series = pd.Series(y_train).reset_index(drop=True)
            leaked_cols = []
            for col in X_train.columns:
                try:
                    feature_series = pd.Series(X_train[col]).reset_index(drop=True)
                    corr = np.abs(target_series.corr(feature_series))
                    if not np.isnan(corr) and corr > 0.95:
                        leaked_cols.append((col, corr))
                except Exception:
                    pass
            if leaked_cols:
                for col, corr in leaked_cols:
                    findings.append({
                        "category": "Target Leakage",
                        "status": "confirmed",
                        "severity": "critical",
                        "message": f"Feature '{col}' has extreme correlation ({corr:.3f}) with target.",
                        "details": "This feature likely leaks target information into training."
                    })
                score -= 25
            else:
                checks_summary.append({"name": "Target Leakage Check", "status": "passed", "details": "No single feature >0.95 correlation found."})
        except Exception as e:
            checks_summary.append({"name": "Target Leakage Check", "status": "inconclusive", "details": str(e)})

    # 4. Duplicate / Overlapping Records across Splits
    try:
        train_tuples = set(tuple(x) for x in X_train.values)
        test_tuples = set(tuple(x) for x in X_test.values)
        overlap_count = len(train_tuples.intersection(test_tuples))
        if overlap_count > 0:
            findings.append({
                "category": "Data Leakage (Overlap)",
                "status": "confirmed",
                "severity": "high",
                "message": f"Found {overlap_count} duplicate row(s) present in both train and test splits.",
                "details": f"{overlap_count} overlapping samples out of {len(X_test)} test samples."
            })
            score -= 15
        else:
            checks_summary.append({"name": "Data Split Overlap Check", "status": "passed", "details": "0 overlapping rows across splits."})
    except Exception as e:
        checks_summary.append({"name": "Data Split Overlap Check", "status": "inconclusive", "details": str(e)})

    # 5. Class Imbalance (Classification)
    if task_type == "classification":
        try:
            counts = pd.Series(y_train).value_counts(normalize=True)
            min_pct = counts.min() * 100
            max_pct = counts.max() * 100
            imbalance = counts.max() / counts.min() if counts.min() > 0 else 100

            if imbalance > 10:
                findings.append({
                    "category": "Class Imbalance",
                    "status": "confirmed",
                    "severity": "medium",
                    "message": f"Severe class imbalance (ratio {imbalance:.1f}:1).",
                    "details": f"Dominant class: {max_pct:.1f}%, Minor class: {min_pct:.1f}%."
                })
                score -= 15
            elif imbalance > 3:
                findings.append({
                    "category": "Class Imbalance",
                    "status": "warning",
                    "severity": "low",
                    "message": f"Moderate class imbalance (ratio {imbalance:.1f}:1).",
                    "details": f"Dominant class: {max_pct:.1f}%, Minor class: {min_pct:.1f}%."
                })
                score -= 5
            else:
                checks_summary.append({"name": "Class Imbalance Check", "status": "passed", "details": f"Balanced classes (ratio {imbalance:.1f}:1)."})
        except Exception as e:
            checks_summary.append({"name": "Class Imbalance Check", "status": "inconclusive", "details": str(e)})

    # 6. Constant & High-Cardinality Features
    try:
        constant_features = [col for col in X_train.columns if X_train[col].nunique() <= 1]
        high_card_features = [col for col in X_train.columns if X_train[col].nunique() > 0.9 * len(X_train)]

        if constant_features:
            findings.append({
                "category": "Constant Features",
                "status": "warning",
                "severity": "low",
                "message": f"Constant feature(s) detected: {', '.join(constant_features)}.",
                "details": "Constant features provide zero variance/signal for model training."
            })
            score -= 5

        if high_card_features:
            findings.append({
                "category": "High Cardinality",
                "status": "warning",
                "severity": "medium",
                "message": f"High-cardinality feature(s) detected: {', '.join(high_card_features)}.",
                "details": "Unique identifiers or high-cardinality features can cause overfitting."
            })
            score -= 10

        if not constant_features and not high_card_features:
            checks_summary.append({"name": "Feature Variance & Cardinality", "status": "passed", "details": "All features have normal variance."})
    except Exception as e:
        checks_summary.append({"name": "Feature Variance Check", "status": "inconclusive", "details": str(e)})

    # 7. Fairness Audit
    sensitive_cols = [c for c in X_train.columns if c.lower() in ["gender", "sex", "race", "age", "ethnicity"]]
    if sensitive_cols:
        checks_summary.append({
            "name": "Fairness Audit",
            "status": "warning",
            "details": f"Detected sensitive attributes ({', '.join(sensitive_cols)}). Verify group fairness metrics."
        })
    else:
        checks_summary.append({
            "name": "Fairness Audit",
            "status": "inconclusive",
            "details": "No sensitive attributes (e.g. gender, age, race) identified for fairness grouping."
        })

    # 8. Validation Stability
    if len(X_test) < 30:
        checks_summary.append({
            "name": "Validation Stability",
            "status": "inconclusive",
            "details": f"Test split is small ({len(X_test)} samples). Metrics may have high statistical variance."
        })
    else:
        checks_summary.append({
            "name": "Validation Stability",
            "status": "passed",
            "details": f"Sufficient test set size ({len(X_test)} samples)."
        })

    health_score = max(0, score)
    status = "healthy" if health_score >= 80 else "warning" if health_score >= 60 else "critical"

    return {
        "health_score": health_score,
        "status": status,
        "findings": findings,
        "checks_summary": checks_summary
    }
