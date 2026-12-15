const { api, resetDb, closeDb } = require('./helpers');

beforeAll(resetDb);
afterAll(closeDb);

describe('GET /health', () => {
  test('reports ok and database up', async () => {
    const res = await api().get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', service: 'sahayhub-api', db: 'up' });
  });
});

describe('error handling', () => {
  test('unknown route returns a standard 404', async () => {
    const res = await api().get('/api/v1/nothing').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('malformed JSON returns 400 INVALID_JSON', async () => {
    const res = await api()
      .post('/api/v1/auth/request-otp')
      .set('Content-Type', 'application/json')
      .send('{"phone":')
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});