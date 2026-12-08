const pythonClient = require('../clients/pythonClient');
const { GROQ_API_KEY } = require('../config/env');

exports.chat = async (message, context) => {
  const mergedContext = { ...(context || {}), apiKey: GROQ_API_KEY };
  // Relay to Python service which handles LLM integration
  return pythonClient.post('/api/v1/assistant/chat', { message, context: mergedContext });
};
