// src/controllers/movieController.js
// Each function here does the work for one endpoint:
// it calls the database, then sends a JSON response.
//
// If an async function throws an error, Express 5 sends it
// to errorHandler.js, so we do not need try/catch here.

const supabase = require('../config/supabase');
const { MOVIE_STATUSES } = require('../middleware/validateMovie');

const TABLE = 'movies';

// The fields that users are allowed to sort by.
const SORT_FIELDS = ['title', 'release_year', 'created_at'];

// Pick only the fields that users can change, and clean them.
// Other fields, such as id or created_at, are ignored.
function getMovieFields(body) {
  // Remove extra spaces. Save null if an optional field is empty.
  const cleanText = (value) => (value ? value.trim() || null : null);

  return {
    title: body.title.trim(),
    genre: body.genre.trim(),
    release_year: body.release_year,
    director: cleanText(body.director),
    description: cleanText(body.description),
    poster_url: cleanText(body.poster_url),
    status: body.status || 'Plan to Watch',
    rating: body.rating || null,
  };
}

// In a database search, % and _ have special meanings.
// Add a backslash so they are treated as normal characters.
function escapeSearchText(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// Stop and report the problem if Supabase returned an error.
function checkDatabaseError(error) {
  if (error) {
    throw new Error(`Database error: ${error.message}`);
  }
}

function sendMovieNotFound(res) {
  return res.status(404).json({ success: false, message: 'Movie not found' });
}

// POST /api/v1/movies
async function createMovie(req, res) {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(getMovieFields(req.body))
    .select()
    .single();

  checkDatabaseError(error);

  res.status(201).json({
    success: true,
    message: 'Movie added successfully',
    data,
  });
}

// GET /api/v1/movies
// Optional query parameters: search, genre, status, sort, order
async function getMovies(req, res) {
  const { search, genre, status, sort = 'created_at' } = req.query;
  // New movies come first by default. Other sorts go from low to high.
  const { order = sort === 'created_at' ? 'desc' : 'asc' } = req.query;

  // Check the query parameters.
  const errors = [];

  if ((search && typeof search !== 'string') || (genre && typeof genre !== 'string')) {
    errors.push({ field: 'query', message: 'Use search and genre only once each.' });
  }
  if (status && !MOVIE_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${MOVIE_STATUSES.join(', ')}.`,
    });
  }
  if (!SORT_FIELDS.includes(sort)) {
    errors.push({ field: 'sort', message: `Sort must be one of: ${SORT_FIELDS.join(', ')}.` });
  }
  if (!['asc', 'desc'].includes(order)) {
    errors.push({ field: 'order', message: 'Order must be asc or desc.' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid query parameters',
      errors,
    });
  }

  // Start with all movies, then add only the filters that were sent.
  let query = supabase.from(TABLE).select('*');

  if (search) {
    // ilike ignores uppercase and lowercase. % means "any text here".
    query = query.ilike('title', `%${escapeSearchText(search.trim())}%`);
  }
  if (genre) {
    query = query.ilike('genre', escapeSearchText(genre.trim()));
  }
  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query.order(sort, { ascending: order === 'asc' });

  checkDatabaseError(error);

  res.status(200).json({
    success: true,
    message: 'Movies retrieved successfully',
    count: data.length,
    data,
  });
}

// GET /api/v1/movies/stats
async function getMovieStats(req, res) {
  // Count the movies with one status. head: true asks for the count only, not the rows.
  async function countByStatus(status) {
    const { count, error } = await supabase
      .from(TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('status', status);

    checkDatabaseError(error);
    return count;
  }

  // Run the three counts at the same time.
  const [planToWatch, watching, completed] = await Promise.all([
    countByStatus('Plan to Watch'),
    countByStatus('Watching'),
    countByStatus('Completed'),
  ]);

  res.status(200).json({
    success: true,
    message: 'Movie statistics retrieved successfully',
    data: {
      total: planToWatch + watching + completed,
      watched: completed,
      unwatched: planToWatch + watching,
      plan_to_watch: planToWatch,
      watching,
      completed,
    },
  });
}

// GET /api/v1/movies/:id
async function getMovieById(req, res) {
  // maybeSingle() gives null, not an error, when no movie has this ID.
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  checkDatabaseError(error);

  if (!data) {
    return sendMovieNotFound(res);
  }

  res.status(200).json({
    success: true,
    message: 'Movie retrieved successfully',
    data,
  });
}

// PUT /api/v1/movies/:id
// PUT replaces the whole movie, so the request must include all the details to keep.
async function updateMovie(req, res) {
  const { data, error } = await supabase
    .from(TABLE)
    .update(getMovieFields(req.body))
    .eq('id', req.params.id)
    .select()
    .maybeSingle();

  checkDatabaseError(error);

  if (!data) {
    return sendMovieNotFound(res);
  }

  res.status(200).json({
    success: true,
    message: 'Movie updated successfully',
    data,
  });
}

// DELETE /api/v1/movies/:id
async function deleteMovie(req, res) {
  // select() returns the deleted movie, so we know that it existed.
  const { data, error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', req.params.id)
    .select()
    .maybeSingle();

  checkDatabaseError(error);

  if (!data) {
    return sendMovieNotFound(res);
  }

  res.status(200).json({
    success: true,
    message: 'Movie deleted successfully',
    data,
  });
}

module.exports = {
  createMovie,
  getMovies,
  getMovieStats,
  getMovieById,
  updateMovie,
  deleteMovie,
};
