// src/app.js
// This file builds the Express application and connects its parts.
// It does not start the server. That is the job of server.js.

const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');

const movieRoutes = require('./routes/movieRoutes');
const { checkHealth } = require('./controllers/healthController');
const swaggerDocument = require('./docs/swagger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Let Express read JSON data sent in the request body.
app.use(express.json());

// The interactive API documentation.
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// The CI/CD pipeline calls this after every deployment to check that the API works.
app.get('/api/v1/health', checkHealth);

// The movie endpoints.
app.use('/api/v1/movies', movieRoutes);

// The optional website. The API still works if the public folder is removed.
app.use(express.static(path.join(__dirname, '../public')));

// These two must stay last. They run when no route matched or when something failed.
app.use(notFoundHandler);
app.use(errorHandler);

// Export the app so server.js and the tests can use it.
module.exports = app;
