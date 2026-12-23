// src/config/supabase.js
// This file creates one Supabase client that the whole API shares.

const { createClient } = require('@supabase/supabase-js');

// Read the settings that dotenv loaded from the .env file.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

// Stop early with a clear message if a setting is missing.
if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set in the .env file.');
}

// This API has no user login, so the client does not need to save a session.
const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

module.exports = supabase;
