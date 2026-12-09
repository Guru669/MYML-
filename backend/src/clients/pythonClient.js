const axios = require('axios');
const { PYTHON_SERVICE_URL, PYTHON_SERVICE_TOKEN } = require('../config/env');

const configuredServiceUrl = (
  PYTHON_SERVICE_URL
  || (process.env.NODE_ENV === 'production'
    ? 'https://myml-python-service.onrender.com'
    : 'http://localhost:8000')
).trim().replace(/\/+$/, '');
const baseURL = /^[a-z][a-z\d+.-]*:\/\//i.test(configuredServiceUrl)
  ? configuredServiceUrl
  : `http://${configuredServiceUrl}`;

const client = axios.create({
  baseURL,
  timeout: 300000, // Increased to 5 minutes for heavy ML tasks
  headers: PYTHON_SERVICE_TOKEN
    ? { 'X-ML-Service-Token': PYTHON_SERVICE_TOKEN }
    : {},
});

async function requestWithRetry(fn, retries = 5, delayMs = 5000) {
  try {
    return await fn();
  } catch (error) {
    const isTimeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
    const isNetworkOrColdStart =
      (!error.response && !isTimeout) || [502, 503, 504].includes(error.response?.status);
    if (retries > 0 && isNetworkOrColdStart) {
      console.warn(`Python ML service waking up or temporary network error (${error.message}). Retrying in ${delayMs}ms...`);
      await new Promise(res => setTimeout(res, delayMs));
      return requestWithRetry(fn, retries - 1, Math.min(delayMs * 1.5, 15000));
    }
    throw error;
  }
}

module.exports = {
  post: async (path, data) => {
    return requestWithRetry(async () => {
      try {
        const response = await client.post(path, data);
        return response.data;
      } catch (error) {
        console.error(`Python client POST ${path} error:`, error.message);
        if (error.response) {
          console.error('Python service response:', error.response.status, error.response.data);
          const message = error.response.data?.error || error.response.data?.detail || error.message;
          const errorObj = new Error(message);
          errorObj.response = error.response;
          errorObj.statusCode = error.response.status;
          throw errorObj;
        }
        throw error;
      }
    });
  },
  get: async (path, params) => {
    return requestWithRetry(async () => {
      try {
        const response = await client.get(path, { params });
        return response.data;
      } catch (error) {
        console.error(`Python client GET ${path} error:`, error.message);
        if (error.response) {
          console.error('Python service response:', error.response.status, error.response.data);
          const message = error.response.data?.error || error.response.data?.detail || error.message;
          const errorObj = new Error(message);
          errorObj.response = error.response;
          errorObj.statusCode = error.response.status;
          throw errorObj;
        }
        throw error;
      }
    });
  },
};
