require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5001,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  FRONTEND_URL: process.env.FRONTEND_URL,
  PYTHON_SERVICE_URL: process.env.PYTHON_SERVICE_URL,
  GROQ_API_KEY: process.env.GROQ_API_KEY
};
