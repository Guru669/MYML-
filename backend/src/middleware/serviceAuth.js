const crypto = require('crypto');
const { PYTHON_SERVICE_TOKEN } = require('../config/env');

exports.requireServiceAuth = (req, res, next) => {
  const supplied = req.get('X-ML-Service-Token');
  if (!PYTHON_SERVICE_TOKEN) {
    return res.status(503).json({ error: 'Service authentication is not configured' });
  }

  if (!supplied) {
    return res.status(401).json({ error: 'Unauthorized service request' });
  }

  const expectedBuffer = Buffer.from(PYTHON_SERVICE_TOKEN);
  const suppliedBuffer = Buffer.from(supplied);
  if (expectedBuffer.length !== suppliedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)) {
    return res.status(401).json({ error: 'Unauthorized service request' });
  }

  return next();
};
