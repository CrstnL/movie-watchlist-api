// tests/integration/movie.test.js
// Integration tests: each one sends a real HTTP request through the whole Express app.
// They use a fake (mocked) database, so the real Supabase data is never changed.

const request = require('supertest');

// The answer that the fake database will give. Each test sets its own.
let mockDatabaseResult;

// The fake Supabase client. Every method returns the same object,
// so calls can be chained, for example: from().select().eq()
const mockSupabase = {
  from: jest.fn(() => mockSupabase),
  insert: jest.fn(() => mockSupabase),
  select: jest.fn(() => mockSupabase),
  update: jest.fn(() => mockSupabase),
  delete: jest.fn(() => mockSupabase),
  eq: jest.fn(() => mockSupabase),
  ilike: jest.fn(() => mockSupabase),
  order: jest.fn(() => mockSupabase),
  single: jest.fn(() => mockSupabase),
  maybeSingle: jest.fn(() => mockSupabase),
  // "await" calls then() to get the final answer.
  then: (resolve) => resolve(mockDatabaseResult),
};

// Use the fake client in place of src/config/supabase.js.
jest.mock('../../src/config/supabase', () => mockSupabase);

const app = require('../../src/app');

const MOVIE_ID = '3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f';

const newMovie = {
  title: 'Interstellar',
  genre: 'Science Fiction',
  release_year: 2014,
};

const savedMovie = {
  id: MOVIE_ID,
  ...newMovie,
  status: 'Plan to Watch',
  rating: null,
};

// Forget the calls from the previous test.
beforeEach(() => {
  jest.clearAllMocks();
});

describe('Movie Watchlist API', () => {
  test('POST /api/v1/movies creates a valid movie', async () => {
    mockDatabaseResult = { data: savedMovie, error: null };

    const response = await request(app).post('/api/v1/movies').send(newMovie);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual(savedMovie);
    // The API must send the right details and the default status to the database.
    expect(mockSupabase.insert).toHaveBeenCalledWith(
      expect.objectContaining({ ...newMovie, status: 'Plan to Watch' })
    );
  });

  test('GET /api/v1/movies returns all movies', async () => {
    mockDatabaseResult = { data: [savedMovie], error: null };

    const response = await request(app).get('/api/v1/movies');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data).toEqual([savedMovie]);
  });

  test('PUT /api/v1/movies/:id updates an existing movie', async () => {
    const changes = { ...newMovie, status: 'Completed', rating: 5 };
    mockDatabaseResult = { data: { ...savedMovie, ...changes }, error: null };

    const response = await request(app).put(`/api/v1/movies/${MOVIE_ID}`).send(changes);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('Completed');
    expect(response.body.data.rating).toBe(5);
    expect(mockSupabase.update).toHaveBeenCalledWith(expect.objectContaining(changes));
    expect(mockSupabase.eq).toHaveBeenCalledWith('id', MOVIE_ID);
  });

  test('DELETE /api/v1/movies/:id deletes an existing movie', async () => {
    mockDatabaseResult = { data: savedMovie, error: null };

    const response = await request(app).delete(`/api/v1/movies/${MOVIE_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Movie deleted successfully');
    expect(mockSupabase.delete).toHaveBeenCalledTimes(1);
    expect(mockSupabase.eq).toHaveBeenCalledWith('id', MOVIE_ID);
  });

  test('POST /api/v1/movies rejects invalid input', async () => {
    const response = await request(app)
      .post('/api/v1/movies')
      .send({ title: '', genre: 'Drama', release_year: 3000, status: 'Seen', rating: 6 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);

    const wrongFields = response.body.errors.map((error) => error.field);
    expect(wrongFields).toEqual(['title', 'release_year', 'status', 'rating']);

    // The invalid movie must never reach the database.
    expect(mockSupabase.insert).not.toHaveBeenCalled();
  });

  test('GET /api/v1/movies filters by title, genre and status', async () => {
    mockDatabaseResult = { data: [savedMovie], error: null };

    const response = await request(app)
      .get('/api/v1/movies')
      .query({ search: 'inter', genre: 'Science Fiction', status: 'Plan to Watch' });

    expect(response.status).toBe(200);
    expect(mockSupabase.ilike).toHaveBeenCalledWith('title', '%inter%');
    expect(mockSupabase.ilike).toHaveBeenCalledWith('genre', 'Science Fiction');
    expect(mockSupabase.eq).toHaveBeenCalledWith('status', 'Plan to Watch');
  });

  test('GET /api/v1/movies/:id returns 404 when the movie does not exist', async () => {
    mockDatabaseResult = { data: null, error: null };

    const response = await request(app).get(`/api/v1/movies/${MOVIE_ID}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Movie not found' });
  });

  test('a database error returns 500 without showing the real cause', async () => {
    mockDatabaseResult = { data: null, error: { message: 'secret database detail' } };
    // Keep the expected error message out of the test output.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).get('/api/v1/movies');
    consoleError.mockRestore();

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(JSON.stringify(response.body)).not.toContain('secret database detail');
  });
});
