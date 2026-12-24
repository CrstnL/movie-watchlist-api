// tests/integration/health.test.js
// Integration tests for the health check that the CI/CD pipeline uses.

const request = require('supertest');

// The answer that the fake database will give. Each test sets its own.
let mockDatabaseResult;

// Use a fake database, so the tests never touch the real Supabase data.
jest.mock('../../src/config/supabase', () => ({
  from: () => ({
    select: () => ({
      limit: async () => mockDatabaseResult,
    }),
  }),
}));

const app = require('../../src/app');

describe('GET /api/v1/health', () => {
  test('returns 200 when the database is connected', async () => {
    mockDatabaseResult = { error: null };

    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe('connected');
  });

  test('returns 503 when the database is not reachable', async () => {
    mockDatabaseResult = { error: { message: 'fetch failed' } };
    // Keep the expected error message out of the test output.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).get('/api/v1/health');
    consoleError.mockRestore();

    expect(response.status).toBe(503);
    expect(response.body.data.database).toBe('disconnected');
  });
});
