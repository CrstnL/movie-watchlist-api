// tests/unit/validateMovie.test.js
// Unit tests for the validation rules.
// They call the functions directly, without a server or a database.

const { validateMovie, validateMovieId } = require('../../src/middleware/validateMovie');

const validMovie = {
  title: 'Interstellar',
  genre: 'Science Fiction',
  release_year: 2014,
};

// Run a middleware function with a fake request and response.
// Returns the status code, the JSON it sent, and if it called next().
function run(middleware, req) {
  const result = { status: null, body: null, nextCalled: false };

  const res = {
    status(code) {
      result.status = code;
      return res;
    },
    json(body) {
      result.body = body;
      return res;
    },
  };

  middleware(req, res, () => {
    result.nextCalled = true;
  });

  return result;
}

describe('validateMovie', () => {
  test('accepts a movie with only the required fields', () => {
    const result = run(validateMovie, { body: validMovie });

    expect(result.nextCalled).toBe(true);
    expect(result.status).toBeNull();
  });

  test('accepts the current year', () => {
    const body = { ...validMovie, release_year: new Date().getFullYear() };

    expect(run(validateMovie, { body }).nextCalled).toBe(true);
  });

  // Each row is: what is being tested, the field, and a wrong value.
  test.each([
    ['a missing title', 'title', undefined],
    ['a title with only spaces', 'title', '   '],
    ['a title that is too long', 'title', 'a'.repeat(256)],
    ['a missing genre', 'genre', undefined],
    ['a missing release year', 'release_year', undefined],
    ['a release year sent as text', 'release_year', '2014'],
    ['a release year in the future', 'release_year', new Date().getFullYear() + 1],
    ['an unknown status', 'status', 'Seen'],
    ['a rating below 1', 'rating', 0],
    ['a rating above 5', 'rating', 5.1],
    ['a rating with two decimal places', 'rating', 4.55],
    ['a poster URL that is not a web address', 'poster_url', 'javascript:alert(1)'],
  ])('rejects %s', (description, field, value) => {
    const result = run(validateMovie, { body: { ...validMovie, [field]: value } });

    expect(result.nextCalled).toBe(false);
    expect(result.status).toBe(400);
    expect(result.body.errors.map((error) => error.field)).toEqual([field]);
  });

  test('rejects a request without a body', () => {
    const result = run(validateMovie, {});

    expect(result.status).toBe(400);
    expect(result.body.errors).toHaveLength(3);
  });
});

describe('validateMovieId', () => {
  test('accepts a UUID', () => {
    const params = { id: '3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f' };

    expect(run(validateMovieId, { params }).nextCalled).toBe(true);
  });

  test('rejects an ID that is not a UUID', () => {
    const result = run(validateMovieId, { params: { id: '123' } });

    expect(result.nextCalled).toBe(false);
    expect(result.status).toBe(400);
  });
});
