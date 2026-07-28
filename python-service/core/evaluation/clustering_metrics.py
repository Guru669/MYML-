# core/evaluation/clustering_metrics.py
from sklearn.metrics import silhouette_score, davies_bouldin_score

def evaluate(X, labels):
    unique_labels = set(labels) - {-1}
    if len(unique_labels) < 2:
        return {
            "silhouette_score": None,
            "n_clusters_found": len(unique_labels),
            "warning": "Fewer than 2 clusters were found — try adjusting eps/min_samples (DBSCAN) or n_clusters (KMeans).",
        }
    return {
        "silhouette_score": float(silhouette_score(X, labels)),
        "davies_bouldin_score": float(davies_bouldin_score(X, labels)),
        "n_clusters_found": int(len(unique_labels)),
        "n_noise_points": int((labels == -1).sum()) if -1 in labels else 0,
    }
