// src/docs/swagger.js
// This file describes the API using the OpenAPI Specification.
// Swagger UI reads it and builds the page at /api-docs.

const MOVIE_STATUSES = ['Plan to Watch', 'Watching', 'Completed'];

// ----- Example data used in the documentation -----

const exampleMovie = {
  id: '3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f',
  title: 'Interstellar',
  genre: 'Science Fiction',
  release_year: 2014,
  director: 'Christopher Nolan',
  description: 'A team travels through a wormhole to find a new home for humanity.',
  poster_url: null,
  status: 'Plan to Watch',
  rating: null,
  created_at: '2026-12-22T04:00:00.000000+00:00',
  updated_at: '2026-12-22T04:00:00.000000+00:00',
};

// ----- Small helpers that keep the descriptions below short -----

// Describe one JSON response.
function jsonResponse(description, schemaName, example) {
  return {
    description,
    content: {
      'application/json': {
        schema: { $ref: `#/components/schemas/${schemaName}` },
        example,
      },
    },
  };
}

// Describe a successful response that contains one movie.
function movieResponse(message, changes = {}) {
  return jsonResponse(message, 'MovieResponse', {
    success: true,
    message,
    data: { ...exampleMovie, ...changes },
  });
}

const invalidMovieResponse = jsonResponse(
  'The movie details or the ID are invalid. `errors` lists every field with a problem.',
  'ErrorResponse',
  {
    success: false,
    message: 'Invalid movie details',
    errors: [
      { field: 'title', message: 'Title is required.' },
      { field: 'rating', message: 'Rating must be a number from 1 to 5.' },
    ],
  }
);

const invalidIdResponse = jsonResponse('The ID is not a valid UUID.', 'ErrorResponse', {
  success: false,
  message: 'Invalid movie ID. The ID must be a UUID.',
});

const notFoundResponse = jsonResponse('No movie has this ID.', 'ErrorResponse', {
  success: false,
  message: 'Movie not found',
});

const serverErrorResponse = jsonResponse(
  'Unexpected server or database problem.',
  'ErrorResponse',
  {
    success: false,
    message: 'Something went wrong on the server. Please try again later.',
  }
);

const movieIdParameter = {
  name: 'id',
  in: 'path',
  required: true,
  description: 'The ID of the movie. Copy it from the response of GET /api/v1/movies.',
  schema: { type: 'string', format: 'uuid' },
};

// Describe the JSON body used by POST and PUT.
function movieRequestBody(example) {
  return {
    required: true,
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/MovieInput' },
        example,
      },
    },
  };
}

// ----- The OpenAPI document -----

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Movie Watchlist API',
    version: '1.0.0',
    description: [
      'A RESTful API for managing a personal movie watchlist.',
      '',
      'Every response is JSON and has a `success` value (true or false) and a `message`.',
      'Successful responses also have `data`. Validation errors also have `errors`.',
      '',
      'To try an endpoint, open it, click **Try it out**, then click **Execute**.',
      'This page uses the real database, so changes made here are saved.',
    ].join('\n'),
  },
  servers: [{ url: '/', description: 'This server' }],
  tags: [
    { name: 'Movies', description: 'Create, read, update and delete movies' },
    { name: 'Health', description: 'Check that the API is working' },
  ],

  paths: {
    '/api/v1/movies': {
      post: {
        tags: ['Movies'],
        summary: 'Add a movie',
        description: 'Required fields: `title`, `genre` and `release_year`.',
        requestBody: movieRequestBody({
          title: 'Interstellar',
          genre: 'Science Fiction',
          release_year: 2014,
          director: 'Christopher Nolan',
          description: 'A team travels through a wormhole to find a new home for humanity.',
          status: 'Plan to Watch',
        }),
        responses: {
          201: movieResponse('Movie added successfully'),
          400: invalidMovieResponse,
          500: serverErrorResponse,
        },
      },
      get: {
        tags: ['Movies'],
        summary: 'Get all movies',
        description: 'All parameters are optional and can be used together.',
        parameters: [
          {
            name: 'search',
            in: 'query',
            description: 'Find movies with this text in the title. Letter case does not matter.',
            schema: { type: 'string' },
          },
          {
            name: 'genre',
            in: 'query',
            description: 'Show only this genre. Letter case does not matter.',
            schema: { type: 'string' },
          },
          {
            name: 'status',
            in: 'query',
            description: 'Show only movies with this watching status.',
            schema: { type: 'string', enum: MOVIE_STATUSES },
          },
          {
            name: 'sort',
            in: 'query',
            description: 'The field to sort by.',
            schema: {
              type: 'string',
              enum: ['title', 'release_year', 'created_at'],
              default: 'created_at',
            },
          },
          {
            name: 'order',
            in: 'query',
            description:
              'asc is A to Z or oldest first. desc is Z to A or newest first. ' +
              'The default is desc for created_at and asc for the other fields.',
            schema: { type: 'string', enum: ['asc', 'desc'] },
          },
        ],
        responses: {
          200: jsonResponse('Movies retrieved successfully', 'MovieListResponse', {
            success: true,
            message: 'Movies retrieved successfully',
            count: 1,
            data: [exampleMovie],
          }),
          400: jsonResponse('A query parameter is invalid.', 'ErrorResponse', {
            success: false,
            message: 'Invalid query parameters',
            errors: [
              {
                field: 'status',
                message: 'Status must be one of: Plan to Watch, Watching, Completed.',
              },
            ],
          }),
          500: serverErrorResponse,
        },
      },
    },

    '/api/v1/movies/stats': {
      get: {
        tags: ['Movies'],
        summary: 'Get the number of movies',
        description:
          '`watched` counts Completed movies. ' +
          '`unwatched` counts Plan to Watch and Watching movies.',
        responses: {
          200: jsonResponse('Movie statistics retrieved successfully', 'StatsResponse', {
            success: true,
            message: 'Movie statistics retrieved successfully',
            data: {
              total: 3,
              watched: 1,
              unwatched: 2,
              plan_to_watch: 1,
              watching: 1,
              completed: 1,
            },
          }),
          500: serverErrorResponse,
        },
      },
    },

    '/api/v1/movies/{id}': {
      parameters: [movieIdParameter],
      get: {
        tags: ['Movies'],
        summary: 'Get one movie',
        responses: {
          200: movieResponse('Movie retrieved successfully'),
          400: invalidIdResponse,
          404: notFoundResponse,
          500: serverErrorResponse,
        },
      },
      put: {
        tags: ['Movies'],
        summary: 'Update a movie',
        description:
          'PUT replaces the whole movie. Send all the details you want to keep. ' +
          'Optional fields that you leave out become empty, and `status` goes back to Plan to Watch.',
        requestBody: movieRequestBody({
          title: 'Interstellar',
          genre: 'Science Fiction',
          release_year: 2014,
          director: 'Christopher Nolan',
          description: 'A team travels through a wormhole to find a new home for humanity.',
          status: 'Completed',
          rating: 5,
        }),
        responses: {
          200: movieResponse('Movie updated successfully', { status: 'Completed', rating: 5 }),
          400: invalidMovieResponse,
          404: notFoundResponse,
          500: serverErrorResponse,
        },
      },
      delete: {
        tags: ['Movies'],
        summary: 'Delete a movie',
        description: 'This cannot be undone. The response contains the deleted movie.',
        responses: {
          200: movieResponse('Movie deleted successfully'),
          400: invalidIdResponse,
          404: notFoundResponse,
          500: serverErrorResponse,
        },
      },
    },

    '/api/v1/health': {
      get: {
        tags: ['Health'],
        summary: 'Check the API and its database',
        description: '`version` is the Git commit that is running. It is `local` on your computer.',
        responses: {
          200: jsonResponse('API is healthy', 'HealthResponse', {
            success: true,
            message: 'API is healthy',
            data: { version: 'local', database: 'connected' },
          }),
          503: jsonResponse('The API is running but cannot reach the database.', 'HealthResponse', {
            success: false,
            message: 'API cannot reach the database',
            data: { version: 'local', database: 'disconnected' },
          }),
        },
      },
    },
  },

  components: {
    schemas: {
      // The fields that a user can send.
      MovieInput: {
        type: 'object',
        required: ['title', 'genre', 'release_year'],
        properties: {
          title: { type: 'string', maxLength: 255 },
          genre: { type: 'string', maxLength: 100 },
          release_year: {
            type: 'integer',
            minimum: 1888,
            description: 'Must not be later than the current year.',
          },
          director: { type: 'string', maxLength: 255, nullable: true },
          description: { type: 'string', nullable: true },
          poster_url: {
            type: 'string',
            format: 'uri',
            nullable: true,
            description: 'Must start with http:// or https://.',
          },
          status: { type: 'string', enum: MOVIE_STATUSES, default: 'Plan to Watch' },
          rating: {
            type: 'number',
            minimum: 1,
            maximum: 5,
            nullable: true,
            description: 'Can have one decimal place, for example 4.5.',
          },
        },
      },

      // A saved movie has the fields above plus the ones the database adds.
      Movie: {
        allOf: [
          { $ref: '#/components/schemas/MovieInput' },
          {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },

      MovieResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/Movie' },
        },
      },

      MovieListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          count: { type: 'integer', description: 'The number of movies in this response.' },
          data: { type: 'array', items: { $ref: '#/components/schemas/Movie' } },
        },
      },

      StatsResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              total: { type: 'integer' },
              watched: { type: 'integer' },
              unwatched: { type: 'integer' },
              plan_to_watch: { type: 'integer' },
              watching: { type: 'integer' },
              completed: { type: 'integer' },
            },
          },
        },
      },

      HealthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              version: { type: 'string' },
              database: { type: 'string', enum: ['connected', 'disconnected'] },
            },
          },
        },
      },

      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: {
            type: 'array',
            description: 'Included only when the input is invalid.',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};
