# core/training/algorithm_metadata.py

ALGORITHM_METADATA = {
    # Regression
    "linear_regression": {
        "label": "Linear Regression",
        "formula": "ŷ = Xβ, β = (XᵀX)⁻¹Xᵀy",
        "description": "Ordinary least squares: minimizes the sum of squared residuals.",
    },
    "polynomial_regression": {
        "label": "Polynomial Regression",
        "formula": "ŷ = β₀ + β₁x + β₂x² + ... + βₔxₔ",
        "description": "Expands features to polynomial terms, then fits a linear model.",
    },
    "ridge": {
        "label": "Ridge Regression",
        "formula": "β_ridge = argminᵦ (||y - Xβ||² + α||β||₂²)",
        "description": "Linear regression with L2 regularization penalty on coefficients.",
    },
    "lasso": {
        "label": "Lasso Regression",
        "formula": "β_lasso = argminᵦ (||y - Xβ||² + α||β||₁)",
        "description": "Linear regression with L1 regularization; can shrink coefficients to zero.",
    },
    "elastic_net": {
        "label": "Elastic Net",
        "formula": "β_en = argminᵦ (||y - Xβ||² + α·l1·||β||₁ + α(1-l1)||β||₂²)",
        "description": "Combines L1 and L2 regularization penalties.",
    },
    "decision_tree_regressor": {
        "label": "Decision Tree Regressor",
        "formula": "Variance(S) = (1/|S|) Σ (yᵢ - ȳₛ)²",
        "description": "Recursively splits data to minimize variance within each leaf.",
    },
    "random_forest_regressor": {
        "label": "Random Forest Regressor",
        "formula": "ŷ = (1/B) Σ T_b(x)",
        "description": "Average prediction across an ensemble of bootstrap-trained trees.",
    },
    "gradient_boosting_regressor": {
        "label": "Gradient Boosting Regressor",
        "formula": "Fₘ(x) = Fₘ₋₁(x) + η·hₘ(x)",
        "description": "Sequentially fits trees to the residuals of prior predictions.",
    },
    "svr": {
        "label": "Support Vector Regressor",
        "formula": "min (1/2)||w||² s.t. |yᵢ - (wxᵢ + b)| ≤ ε",
        "description": "Finds a function within an ε-margin tolerance around data points.",
    },
    "xgboost_regressor": {
        "label": "XGBoost Regressor",
        "formula": "L⁽ᵗ⁾ = Σ l(yᵢ, ŷᵢ⁽ᵗ⁻¹⁾ + fₜ(xᵢ)) + Ω(fₜ)",
        "description": "Extreme Gradient Boosting regressor with regularized objective function.",
    },

    # Classification
    "logistic_regression": {
        "label": "Logistic Regression",
        "formula": "P(y=1|x) = 1 / (1 + e⁻ˣᵝ)",
        "description": "Models class probability via the sigmoid function.",
    },
    "decision_tree": {
        "label": "Decision Tree",
        "formula": "Gini = 1 - Σ p꜀²",
        "description": "Splits data by maximizing information gain (Gini or Entropy).",
    },
    "random_forest": {
        "label": "Random Forest",
        "formula": "ŷ = mode{T₁(x), ..., Tᵦ(x)}",
        "description": "Majority vote across an ensemble of decision trees.",
    },
    "svm": {
        "label": "Support Vector Machine",
        "formula": "min (1/2)||w||² s.t. yᵢ(wxᵢ + b) ≥ 1",
        "description": "Finds the maximum-margin separating hyperplane between classes.",
    },
    "naive_bayes": {
        "label": "Naive Bayes",
        "formula": "P(y|x) ∝ P(y) Π P(xᵢ|y)",
        "description": "Applies Bayes' theorem assuming feature independence.",
    },
    "knn": {
        "label": "K-Nearest Neighbors",
        "formula": "d(x, xᵢ) = √Σ(xⱼ - xᵢⱼ)²",
        "description": "Classifies by majority vote of the k closest points.",
    },
    "gradient_boosting": {
        "label": "Gradient Boosting",
        "formula": "Fₘ(x) = Fₘ₋₁(x) + η·hₘ(x)",
        "description": "Additive boosting applied to class log-odds.",
    },
    "adaboost": {
        "label": "AdaBoost",
        "formula": "F(x) = sign(Σ αₘhₘ(x))",
        "description": "Reweights misclassified samples to focus on harder cases.",
    },
    "extra_trees": {
        "label": "Extra Trees",
        "formula": "ŷ = mode{T₁(x), ..., Tᵦ(x)}",
        "description": "Like Random Forest, but split thresholds are chosen randomly.",
    },
    "neural_net": {
        "label": "Neural Network (MLP)",
        "formula": "a⁽ˡ⁾ = σ(W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾)",
        "description": "Layered weighted sums with non-linear activation functions.",
    },
    "sgd": {
        "label": "SGD Classifier",
        "formula": "w ← w - η ∇ᵥ L(w; xᵢ, yᵢ)",
        "description": "Linear classifier optimized via Stochastic Gradient Descent.",
    },
    "xgboost": {
        "label": "XGBoost Classifier",
        "formula": "L⁽ᵗ⁾ = Σ l(yᵢ, ŷᵢ⁽ᵗ⁻¹⁾ + fₜ(xᵢ)) + Ω(fₜ)",
        "description": "Optimized distributed gradient boosting library for fast and accurate classification.",
    },

    # Clustering
    "kmeans": {
        "label": "K-Means",
        "formula": "argmin Σ Σ ||x - μᵢ||²",
        "description": "Minimizes the within-cluster sum of squares (WCSS).",
    },
    "dbscan": {
        "label": "DBSCAN",
        "formula": "N_ε(p) = {q : d(p,q) ≤ ε}",
        "description": "Density-based clustering; groups points within a radius.",
    },
    "agglomerative": {
        "label": "Agglomerative Clustering",
        "formula": "d(Cᵢ, Cⱼ) = min ||x - y||",
        "description": "Iteratively merges the closest clusters hierarchically.",
    },
    "mean_shift": {
        "label": "Mean Shift",
        "formula": "xₜ₊₁ = Σ K(xᵢ-xₜ)xᵢ / Σ K(xᵢ-xₜ)",
        "description": "Shifts points toward the mode of the local data density.",
    },
    "spectral": {
        "label": "Spectral Clustering",
        "formula": "L = D - W",
        "description": "Clusters based on eigenvectors of the graph Laplacian.",
    },
    "birch": {
        "label": "BIRCH",
        "formula": "CF = (N, LS, SS)",
        "description": "Incrementally summarizes data into a Clustering Feature tree.",
    },
    "gmm": {
        "label": "Gaussian Mixture Model",
        "formula": "p(x) = Σ πₖ N(x | μₖ, Σₖ)",
        "description": "Models data as a mixture of multiple Gaussian distributions.",
    },
}
