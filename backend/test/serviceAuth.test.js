const assert = require('node:assert/strict');
const test = require('node:test');

process.env.PYTHON_SERVICE_TOKEN = 'test-service-token';
const { requireServiceAuth } = require('../src/middleware/serviceAuth');

function runMiddleware(token) {
  const result = { nextCalled: false, status: null, body: null };
  const req = { get: () => token };
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    }
  };

  requireServiceAuth(req, res, () => { result.nextCalled = true; });
  return result;
}

test('service auth accepts the configured token', () => {
  const result = runMiddleware('test-service-token');
  assert.equal(result.nextCalled, true);
  assert.equal(result.status, null);
});

test('service auth rejects missing and invalid tokens', () => {
  const missing = runMiddleware(undefined);
  const invalid = runMiddleware('wrong-token');

  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
  assert.equal(missing.nextCalled, false);
  assert.equal(invalid.nextCalled, false);
});
