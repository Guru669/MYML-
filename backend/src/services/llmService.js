const pythonClient = require('../clients/pythonClient');

exports.chat = async (message, context) => {
  // Relay to Python service which handles LLM integration
  return pythonClient.post('/api/v1/assistant/chat', { message, context });
};
