function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, _req, res, _next) {
  const status = error.statusCode || (error.name === "ValidationError" || error.code === 11000 ? 400 : 500);
  const message = error.name === "ValidationError"
    ? Object.values(error.errors).map((item) => item.message).join(", ")
    : error.code === 11000 ? "An account with this email already exists."
    : error.name === "CastError" ? "The requested record was not found." : error.message;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 && process.env.NODE_ENV === "production" ? "An unexpected server error occurred." : message });
}

module.exports = { notFound, errorHandler };