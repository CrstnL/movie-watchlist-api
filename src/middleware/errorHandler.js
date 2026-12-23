// src/middleware/errorHandler.js
// This file handles errors in one place, so every error has the same format.

// Runs when no route matches the URL.
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  });
}

// Runs when a route throws an error.
// Express knows this is an error handler because it has four parameters.
function errorHandler(error, req, res, next) {
  // The request body is not valid JSON, for example a comma is missing.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'The request body is not valid JSON.',
    });
  }

  // Other mistakes in the request, for example a body that is too large.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  // Everything else is a server problem.
  // Show the real cause only in the terminal, never to the user.
  console.error(`${req.method} ${req.path} failed:`, error.message);

  res.status(500).json({
    success: false,
    message: 'Something went wrong on the server. Please try again later.',
  });
}

module.exports = { notFoundHandler, errorHandler };
