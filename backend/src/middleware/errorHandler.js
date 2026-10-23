exports.errorHandler = (err, req, res, next) => {
  console.error('--- API ERROR ---');
  console.error(`Path: ${req.originalUrl}`);
  console.error(`Method: ${req.method}`);
  if (err.name === 'CastError') {
    console.error(`Database Cast Error: Invalid ${err.kind} at ${err.path}`);
  }
  console.error(err.stack || err);
  console.error('-----------------');

  let status = err.statusCode || 500;
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400;
  }

  res.status(status).json({
    error: err.name === 'CastError' ? `Invalid ID format for ${err.path}` : (err.message || 'Internal server error'),
    type: err.name,
    status: status,
    path: req.originalUrl
  });
};
