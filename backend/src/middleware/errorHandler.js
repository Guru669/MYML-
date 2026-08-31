exports.errorHandler = (err, req, res, next) => {
  // Enhanced logging for debugging 500 errors
  console.error('--- API ERROR ---');
  console.error(`Path: ${req.originalUrl}`);
  console.error(`Method: ${req.method}`);
  if (err.name === 'CastError') {
    console.error(`Database Cast Error: Invalid ${err.kind} at ${err.path}`);
  }
  console.error(err.stack);
  console.error('-----------------');

  const status = err.statusCode || 500;

  // Return more info to help debug
  res.status(status).json({
    error: err.message || 'Internal server error',
    type: err.name,
    status: status,
    path: req.originalUrl
  });
};
