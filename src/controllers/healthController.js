// src/controllers/healthController.js
// This file reports if the API and its database are working.

const supabase = require('../config/supabase');

// GET /api/v1/health
async function checkHealth(req, res) {
  // The pipeline saves the Git commit in APP_VERSION when it builds the Docker image.
  const version = process.env.APP_VERSION || 'local';

  // Read one ID. This is a quick way to prove that the database answers.
  const { error } = await supabase.from('movies').select('id').limit(1);

  if (error) {
    console.error('Health check failed:', error.message);

    // 503 means "Service Unavailable".
    return res.status(503).json({
      success: false,
      message: 'API cannot reach the database',
      data: { version, database: 'disconnected' },
    });
  }

  res.status(200).json({
    success: true,
    message: 'API is healthy',
    data: { version, database: 'connected' },
  });
}

module.exports = { checkHealth };
