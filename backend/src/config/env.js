const path = require('path');
const dotenv = require('dotenv');

const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

const requiredEnv = ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
requiredEnv.forEach((name) => {
  if (!process.env[name]) {
    console.error(`FATAL ERROR: ${name} is not defined in .env file at ${envPath}`);
  }
});

module.exports = {
  PORT: process.env.PORT || 5001,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  PYTHON_SERVICE_URL: process.env.PYTHON_SERVICE_URL || (
    process.env.NODE_ENV === 'production'
      ? 'https://myml-python-service.onrender.com'
      : 'http://127.0.0.1:8000'
  ),
  PYTHON_SERVICE_TOKEN: process.env.PYTHON_SERVICE_TOKEN,
  get GROQ_API_KEY() {
    dotenv.config({ path: envPath });
    return process.env.GROQ_API_KEY;
  }
};
