# MyML Studio

MyML Studio is a comprehensive platform designed to simplify the end-to-end machine learning workflow. It provides a user-friendly interface for dataset management, automated preprocessing, model training, and AI-powered recommendations.

## 🚀 Features

-   **Dataset Management**: Upload, preview, and analyze datasets (CSV, JSON, etc.).
-   **AI Assistant**: A specialized ML consultant powered by Groq (LLaMA 3) to help with coding, debugging, and ML theory.
-   **Model Recommendation Engine**: Intelligent algorithm suggestions based on your specific data profile (size, quality, and task type).
-   **AutoML**: Automatically search and rank the best models for your data.
-   **Interactive Preprocessing**: Apply transformations like encoding, scaling, and outlier handling with a few clicks.
-   **Model Registry**: Manage and deploy your trained models.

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
GROQ_API_KEY=your_groq_api_key
PYTHON_SERVICE_URL=http://127.0.0.1:8000
FRONTEND_URL=http://localhost:5173
```

### 3. ML Service Setup (Python)
```bash
cd ../python-service
pip install -r requirements.txt
```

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
