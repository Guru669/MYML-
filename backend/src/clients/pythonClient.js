const axios = require('axios');
const { PYTHON_SERVICE_URL } = require('../config/env');

const client = axios.create({
  baseURL: PYTHON_SERVICE_URL || 'http://localhost:8000',
  timeout: 30000,
});

module.exports = {
  post: async (path, data) => (await client.post(path, data)).data,
  get: async (path, params) => (await client.get(path, { params })).data,
};
