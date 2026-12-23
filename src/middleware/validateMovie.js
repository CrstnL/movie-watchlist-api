// src/middleware/validateMovie.js
// These functions check the request before it reaches the controller.
// If something is wrong, they send a 400 response and the controller never runs.

const MOVIE_STATUSES = ['Plan to Watch', 'Watching', 'Completed'];

// The year of the oldest known film.
const EARLIEST_YEAR = 1888;

// A UUID looks like this: 3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Return true if the value was not sent, or was sent as empty.
function isEmpty(value) {
  return value === undefined || value === null || value === '';
}

// Return true if the value is a web address that starts with http or https.
function isWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Check the :id part of the URL.
function validateMovieId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid movie ID. The ID must be a UUID.',
    });
  }

  next();
}

// Check the movie details in the request body (used by POST and PUT).
function validateMovie(req, res, next) {
  // If no JSON was sent, use an empty object so the checks below still work.
  const body = req.body || {};
  const errors = [];

  // Check a text field and save an error if it is wrong.
  function checkText(field, label, { required = false, maxLength } = {}) {
    const value = body[field];

    if (isEmpty(value) || (typeof value === 'string' && value.trim() === '')) {
      if (required) {
        errors.push({ field, message: `${label} is required.` });
      }
      return;
    }

    if (typeof value !== 'string') {
      errors.push({ field, message: `${label} must be text.` });
    } else if (maxLength && value.trim().length > maxLength) {
      errors.push({ field, message: `${label} must be ${maxLength} characters or fewer.` });
    }
  }

  checkText('title', 'Title', { required: true, maxLength: 255 });
  checkText('genre', 'Genre', { required: true, maxLength: 100 });
  checkText('director', 'Director', { maxLength: 255 });
  checkText('description', 'Description');

  // Release year: required, a whole number, and not in the future.
  const currentYear = new Date().getFullYear();
  if (isEmpty(body.release_year)) {
    errors.push({ field: 'release_year', message: 'Release year is required.' });
  } else if (!Number.isInteger(body.release_year)) {
    errors.push({ field: 'release_year', message: 'Release year must be a whole number.' });
  } else if (body.release_year < EARLIEST_YEAR || body.release_year > currentYear) {
    errors.push({
      field: 'release_year',
      message: `Release year must be from ${EARLIEST_YEAR} to ${currentYear}.`,
    });
  }

  // Poster URL: optional, but it must be a real web address.
  if (!isEmpty(body.poster_url) && !isWebUrl(body.poster_url)) {
    errors.push({
      field: 'poster_url',
      message: 'Poster URL must start with http:// or https://.',
    });
  }

  // Status: optional, but it must be one of the three allowed values.
  if (!isEmpty(body.status) && !MOVIE_STATUSES.includes(body.status)) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${MOVIE_STATUSES.join(', ')}.`,
    });
  }

  // Rating: optional, from 1 to 5, with at most one decimal place.
  if (!isEmpty(body.rating)) {
    const isNumber = typeof body.rating === 'number';

    if (!isNumber || body.rating < 1 || body.rating > 5) {
      errors.push({ field: 'rating', message: 'Rating must be a number from 1 to 5.' });
    } else if (Number(body.rating.toFixed(1)) !== body.rating) {
      errors.push({ field: 'rating', message: 'Rating can have only one decimal place.' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid movie details',
      errors,
    });
  }

  next();
}

module.exports = { MOVIE_STATUSES, validateMovieId, validateMovie };
