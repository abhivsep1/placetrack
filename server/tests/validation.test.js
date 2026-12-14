// These tests never reach the database: requests are rejected by the
// validation / routing layer first, so no MongoDB connection is needed.
process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../src/app');

describe('Validation & error handling (no DB)', () => {
  test('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('POST with empty body returns 400 with field errors', async () => {
    const res = await request(app).post('/api/applications').send({});
    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'appliedDate']));
  });

  test('POST rejects invalid status', async () => {
    const res = await request(app).post('/api/applications').send({
      company: 'Acme', role: 'SDE', appliedDate: '2026-12-01', status: 'Hired',
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('status');
  });

  test('POST rejects a future applied date', async () => {
    const res = await request(app).post('/api/applications').send({
      company: 'Acme', role: 'SDE', appliedDate: '2099-01-01',
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch(/future/);
  });

  test('POST rejects negative package', async () => {
    const res = await request(app).post('/api/applications').send({
      company: 'Acme', role: 'SDE', appliedDate: '2026-12-01', package: -5,
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('package');
  });

  test('malformed JSON returns 400', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Malformed JSON/);
  });

  test('invalid id returns 400', async () => {
    const res = await request(app).get('/api/applications/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe('Invalid application id');
  });

  test('list rejects invalid status filter', async () => {
    const res = await request(app).get('/api/applications?status=Maybe');
    expect(res.status).toBe(400);
  });
});
