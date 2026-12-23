// src/server.js
// This file starts the server.

// Load the values inside the .env file into process.env.
// This must run before the other files, because they need these values.
require('dotenv').config({ quiet: true });

const app = require('./app');
const supabase = require('./config/supabase');

// Use the port from .env. If there is none, use 5000.
const PORT = process.env.PORT || 5000;

// Count the movies to check that the database connection works.
async function checkDatabase() {
  const { count, error } = await supabase
    .from('movies')
    .select('id', { count: 'exact' })
    .limit(1);

  if (error) {
    console.error(`Database connection failed: ${error.message}`);
    return;
  }

  console.log(`Connected to Supabase. Movies saved: ${count}`);
}

app.listen(PORT, (error) => {
  // Show a clear message if the server cannot start,
  // for example when another program already uses the port.
  if (error) {
    console.error(`Server could not start: ${error.message}`);
    process.exit(1);
  }

  console.log(`Server is running at http://localhost:${PORT}`);
  checkDatabase();
});
