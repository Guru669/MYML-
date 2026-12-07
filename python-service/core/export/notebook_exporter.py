# core/export/notebook_exporter.py
import json

def generate_training_notebook(algorithm: str, target_column: str, file_name: str = "dataset.csv", task_type: str = "classification"):
    """
    Generates a valid Jupyter Notebook (.ipynb JSON structure) for reproducing training.
    """
    cells = [
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [
                f"# Automated ML Pipeline Notebook\n",
                f"Generated for **{algorithm}** model training on target column **`{target_column}`**."
            ]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "import pandas as pd\n",
                "import numpy as np\n",
                "import matplotlib.pyplot as plt\n",
                "import seaborn as sns\n",
                "from sklearn.model_selection import train_test_split\n",
                "from sklearn.metrics import classification_report, confusion_matrix, r2_score, mean_squared_error\n",
                "import joblib"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": ["## 1. Load Dataset"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                f"file_path = '{file_name}'\n",
                "df = pd.read_csv(file_path)\n",
                "print('Dataset Shape:', df.shape)\n",
                "df.head()"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": ["## 2. Preprocessing & Encoding"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                f"target_col = '{target_column}'\n",
                "df = df.dropna(subset=[target_col])\n\n",
                "X = df.drop(columns=[target_col])\n",
                "y = df[target_col]\n\n",
                "# Categorical One-Hot Encoding\n",
                "X_encoded = pd.get_dummies(X, drop_first=True)\n",
                "X_encoded = X_encoded.fillna(X_encoded.mean())\n\n",
                "print('Encoded Features Shape:', X_encoded.shape)"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": ["## 3. Train / Test Split"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "X_train, X_test, y_train, y_test = train_test_split(X_encoded, y, test_size=0.2, random_state=42)\n",
                "print(f'Train samples: {len(X_train)}, Test samples: {len(X_test)}')"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": [f"## 4. Fit Model ({algorithm})"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                f"# Initialize model algorithm: {algorithm}\n",
                "from core.training.task_router import build_and_fit, TASK_MAP\n",
                f"task_type = TASK_MAP.get('{algorithm}', '{task_type}')\n",
                f"model, label_encoder = build_and_fit('{algorithm}', task_type, X_train, y_train)\n",
                "print('Model training complete!')"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": ["## 5. Model Evaluation"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                "y_pred = model.predict(X_test)\n",
                "if task_type == 'classification':\n",
                "    if label_encoder:\n",
                "        y_test_enc = label_encoder.transform(y_test.astype(str))\n",
                "    else:\n",
                "        y_test_enc = y_test\n",
                "    print(classification_report(y_test_enc, y_pred))\n",
                "    cm = confusion_matrix(y_test_enc, y_pred)\n",
                "    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues')\n",
                "    plt.title('Confusion Matrix')\n",
                "    plt.show()\n",
                "else:\n",
                "    print('R2 Score:', r2_score(y_test, y_pred))\n",
                "    print('MSE:', mean_squared_error(y_test, y_pred))"
            ]
        },
        {
            "cell_type": "markdown",
            "metadata": {},
            "source": ["## 6. Export Model Artifact"]
        },
        {
            "cell_type": "code",
            "execution_count": None,
            "metadata": {},
            "outputs": [],
            "source": [
                f"joblib.dump(model, '{algorithm}_model.joblib')\n",
                f"print('Model successfully saved to {algorithm}_model.joblib')"
            ]
        }
    ]

    notebook_data = {
        "cells": cells,
        "metadata": {
            "language_info": {
                "name": "python",
                "version": "3.11"
            }
        },
        "nbformat": 4,
        "nbformat_minor": 2
    }
    return notebook_data
