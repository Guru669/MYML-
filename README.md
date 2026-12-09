# MyML Studio

MyML Studio is a comprehensive platform designed to simplify the end-to-end machine learning workflow. It provides a user-friendly interface for dataset management, automated preprocessing, model training, and AI-powered recommendations.

## 🚀 Features

-   **Dataset Management**: Upload, preview, and analyze datasets (CSV, JSON, etc.).
-   **AI Assistant**: A specialized ML consultant powered by Groq (LLaMA 3) to help with coding, debugging, and ML theory.
-   **Model Recommendation Engine**: Intelligent algorithm suggestions based on your specific data profile (size, quality, and task type).
-   **AutoML**: Automatically search and rank the best models for your data.
-   **Interactive Preprocessing**: Apply transformations like encoding, scaling, and outlier handling with a few clicks.
-   **Model Registry**: Manage and deploy your trained models.
-   **AI/ML Labs**: Synthetic data, stress testing, fairness analysis, evidence-linked research, lineage graph exploration, and reproducible model simulations.
-   **Model Marketplace**: Private-by-default model metadata listings with owner-controlled publication and SHA-256 integrity verification; executable model artifacts are not imported or distributed.
-   **Durable Workflows**: MongoDB-backed job processing for training, approved research experiments, and digital-twin simulations.

## 🛠️ Tech Stack

-   **Frontend**: React, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons.
-   **Backend**: Node.js, Express, MongoDB, Socket.io (Real-time updates).
-   **ML Service**: Python, FastAPI, Scikit-learn, Pandas, Joblib.
-   **AI Engine**: Groq Cloud API (LLaMA 3).

## 📋 Prerequisites

-   **Node.js** (v18 or higher)
-   **Python** (3.9 or higher)
-   **MongoDB** (Local or Atlas)
-   **Groq API Key** (for AI features)

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd project
```

### 2. Backend Setup (Node.js)
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` folder:
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/myml-studio
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
GROQ_API_KEY=your_groq_api_key
PYTHON_SERVICE_URL=http://127.0.0.1:8000
PYTHON_SERVICE_TOKEN=replace-with-the-same-high-entropy-value-in-both-services
FRONTEND_URL=http://localhost:5173
```
Set the same `PYTHON_SERVICE_TOKEN` in the Python service environment. The Python service uses `NODE_SERVICE_URL=http://127.0.0.1:5001` to send authenticated training progress updates to Express.

### 3. ML Service Setup (Python)
```bash
cd ../python-service
pip install -r requirements.txt
```
Before starting FastAPI, set `PYTHON_SERVICE_TOKEN` in its process environment to the same high-entropy value configured in `backend/.env`. On PowerShell, for example:
```powershell
$env:PYTHON_SERVICE_TOKEN = "replace-with-the-same-high-entropy-value-from-backend-env"
$env:NODE_SERVICE_URL = "http://127.0.0.1:5001"
```
In Render, set `NODE_SERVICE_URL` to the actual backend service URL in the Python service's environment; it is intentionally manual to avoid a circular Render service reference.

### 4. Frontend Setup (Vite)
```bash
cd ..
npm install
```

## 🏃 Running the Application

1.  **Start MongoDB**: Ensure your MongoDB service is running.
2.  **Start Backend**:
    ```bash
    cd backend
    npm run dev
    ```
3.  **Start ML Service**:
    ```bash
    cd python-service
    # Set PYTHON_SERVICE_TOKEN to the same value configured in backend/.env.
    python main.py
    ```
4.  **Start Frontend**:
    ```bash
    npm run dev
    ```

Access the app at `http://localhost:5173`.

## 📂 Project Structure

-   `/src`: React frontend source code.
-   `/backend`: Node.js API and MongoDB logic.
-   `/python-service`: Python FastAPI service for ML operations.
-   `/python-service/core`: ML logic (training, preprocessing, reports).

## 🛡️ License

This project is licensed under the MIT License.
