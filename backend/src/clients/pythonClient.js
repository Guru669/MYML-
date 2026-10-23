const axios = require('axios');
const { PYTHON_SERVICE_URL } = require('../config/env');

const client = axios.create({
  baseURL: PYTHON_SERVICE_URL || 'http://localhost:8000',
  timeout: 300000, // Increased to 5 minutes for heavy ML tasks
});

module.exports = {
  post: async (path, data) => {
    try {
      const response = await client.post(path, data);
      return response.data;
    } catch (error) {
      console.error('Python client error:', error.message);
      if (error.response) {
        console.error('Python service response:', error.response.status, error.response.data);
        // Preserve the error structure from Python service
        const message = error.response.data?.error || error.response.data?.detail || error.message;
        const errorObj = new Error(message);
        errorObj.response = error.response;
        errorObj.statusCode = error.response.status;
        throw errorObj;
      }
      throw error;
    }
  },
  get: async (path, params) => {
    try {
      const response = await client.get(path, { params });
      return response.data;
    } catch (error) {
      console.error('Python client error:', error.message);
      if (error.response) {
        console.error('Python service response:', error.response.status, error.response.data);
        const errorObj = new Error(error.response.data?.error || error.message);
        errorObj.response = error.response;
        throw errorObj;
      }
      throw error;
    }
  },
};
