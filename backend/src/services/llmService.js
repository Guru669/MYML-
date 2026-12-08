const pythonClient = require('../clients/pythonClient');
const env = require('../config/env');

exports.chat = async (message, context) => {
  const apiKey = (context && context.apiKey) || env.GROQ_API_KEY;
  const mergedContext = { ...(context || {}), apiKey };
  // Relay to Python service which handles LLM integration
  return pythonClient.post('/api/v1/assistant/chat', { message, context: mergedContext });
};
