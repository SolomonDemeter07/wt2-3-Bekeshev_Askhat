export function notFound(req, res, next) {
  const err = new Error(`Resource not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  err.error = 'NotFound';
  next(err);
}
