# core/training/clustering_models.py
import time
from sklearn.cluster import (
    KMeans,
    DBSCAN,
    AgglomerativeClustering,
    MeanShift,
    SpectralClustering,
    Birch
)
from sklearn.mixture import GaussianMixture
from core.evaluation import clustering_metrics

def fit_predict(algorithm, X, params):
    if algorithm == "kmeans":
        model = KMeans(
            n_clusters=params.get("n_clusters", 3),
            n_init=10,
            random_state=42
        )
        labels = model.fit_predict(X)
    elif algorithm == "dbscan":
        model = DBSCAN(
            eps=params.get("eps", 0.5),
            min_samples=params.get("min_samples", 5)
        )
        labels = model.fit_predict(X)
    elif algorithm == "agglomerative":
        model = AgglomerativeClustering(n_clusters=params.get("n_clusters", 3))
        labels = model.fit_predict(X)
    elif algorithm == "mean_shift":
        model = MeanShift(bandwidth=params.get("bandwidth"))
        labels = model.fit_predict(X)
    elif algorithm == "spectral":
        model = SpectralClustering(
            n_clusters=params.get("n_clusters", 3),
            random_state=42
        )
        labels = model.fit_predict(X)
    elif algorithm == "birch":
        model = Birch(n_clusters=params.get("n_clusters", 3))
        labels = model.fit_predict(X)
    elif algorithm == "gmm":
        model = GaussianMixture(
            n_components=params.get("n_components", 3),
            random_state=42
        )
        model.fit(X)
        labels = model.predict(X)
    else:
        raise ValueError(f"Unknown clustering algorithm: {algorithm}")

    return model, labels

def train(algorithm, df, params):
    """Legacy function."""
    start = time.time()
    model, labels = fit_predict(algorithm, df, params)
    training_time = time.time() - start
    metrics = clustering_metrics.evaluate(df, labels)
    return model, metrics, training_time
