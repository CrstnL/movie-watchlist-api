// src/routes/movieRoutes.js
// This file matches each HTTP method and URL to a controller function.
// Every path here starts with /api/v1/movies (see app.js).

const express = require('express');
const movieController = require('../controllers/movieController');
const { validateMovieId, validateMovie } = require('../middleware/validateMovie');

const router = express.Router();

// This route must come before '/:id'.
// If it came after, Express would think that "stats" is a movie ID.
router.get('/stats', movieController.getMovieStats);

router.post('/', validateMovie, movieController.createMovie);
router.get('/', movieController.getMovies);
router.get('/:id', validateMovieId, movieController.getMovieById);
router.put('/:id', validateMovieId, validateMovie, movieController.updateMovie);
router.delete('/:id', validateMovieId, movieController.deleteMovie);

module.exports = router;
