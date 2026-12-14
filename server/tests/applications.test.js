// Integration tests: full CRUD workflow against an in-memory MongoDB.
// mongodb-memory-server downloads a MongoDB binary on first run (needs internet once).
process.env.NODE_ENV = 'test';
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Application = require('../src/models/Application');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  await Application.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const sample = (overrides = {}) => ({
  company: 'Infosys',
  role: 'Systems Engineer',
  appliedDate: '2026-11-20',
  ...overrides,
});

describe('Applications CRUD workflow', () => {
  test('creates an application with default status "Applied"', async () => {
    const res = await request(app).post('/api/applications').send(sample());
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Applied');

    // Verify it was actually written to the DB
    const inDb = await Application.findById(res.body.data._id);
    expect(inDb.company).toBe('Infosys');
  });

  test('gets an application by id', async () => {
    const created = await request(app).post('/api/applications').send(sample({ status: 'Interview' }));
    const inDb = await Application.findById(created.body.data._id);

    const res = await request(app).get(`/api/applications/${inDb.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      _id: inDb.id,
      company: inDb.company,
      role: inDb.role,
      status: inDb.status,
    });
  });

  test('ignores fields that are not allowed (mass-assignment protection)', async () => {
    const res = await request(app).post('/api/applications').send(sample({ createdAt: '2000-01-01', hacker: true }));
    expect(res.status).toBe(201);
    expect(res.body.data.hacker).toBeUndefined();
    expect(new Date(res.body.data.createdAt).getFullYear()).not.toBe(2000);
  });

  test('lists, filters by status and searches by company', async () => {
    await request(app).post('/api/applications').send(sample());
    await request(app).post('/api/applications').send(sample({ company: 'Deloitte', status: 'Interview' }));
    await request(app).post('/api/applications').send(sample({ company: 'Accenture', status: 'OA' }));

    const all = await request(app).get('/api/applications');
    expect(all.body.count).toBe(3);

    const interviews = await request(app).get('/api/applications?status=Interview');
    expect(interviews.body.count).toBe(1);
    expect(interviews.body.data[0].company).toBe('Deloitte');

    const search = await request(app).get('/api/applications?search=acc');
    expect(search.body.count).toBe(1);
    expect(search.body.data[0].company).toBe('Accenture');
  });

  test.each([
    ['c++', 'C++ Systems'],
    ['(test', '(test Systems'],
  ])('search treats regex special characters in "%s" literally', async (search, company) => {
    await request(app).post('/api/applications').send(sample({ company }));

    const res = await request(app).get('/api/applications').query({ search });

    expect(res.status).toBe(200);
    expect(res.body.data.map((application) => application.company)).toEqual([company]);
  });

  test('updates status (pipeline move)', async () => {
    const created = await request(app).post('/api/applications').send(sample());
    const res = await request(app).put(`/api/applications/${created.body.data._id}`).send({ status: 'OA' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('OA');
    expect(res.body.data.company).toBe('Infosys'); // untouched fields preserved
  });

  test('update with invalid data returns 400 and does not change the DB', async () => {
    const created = await request(app).post('/api/applications').send(sample());
    const res = await request(app).put(`/api/applications/${created.body.data._id}`).send({ company: 'X' });
    expect(res.status).toBe(400);
    const inDb = await Application.findById(created.body.data._id);
    expect(inDb.company).toBe('Infosys');
  });

  test('update with invalid status returns 400 and leaves the document unchanged', async () => {
    const created = await request(app).post('/api/applications').send(sample());
    const id = created.body.data._id;
    const before = await Application.findById(id);

    const res = await request(app).put(`/api/applications/${id}`).send({ status: 'Hired' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('status');
    const after = await Application.findById(id);
    expect(after.toJSON()).toEqual(before.toJSON());
  });

  test('get / update / delete a non-existent id returns 404', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    expect((await request(app).get(`/api/applications/${id}`)).status).toBe(404);
    expect((await request(app).put(`/api/applications/${id}`).send({ status: 'OA' })).status).toBe(404);
    expect((await request(app).delete(`/api/applications/${id}`)).status).toBe(404);
  });

  test('deletes an application', async () => {
    const created = await request(app).post('/api/applications').send(sample());
    const res = await request(app).delete(`/api/applications/${created.body.data._id}`);
    expect(res.status).toBe(200);
    expect(await Application.countDocuments()).toBe(0);
  });

  test('GET /stats is not captured by /:id and returns counts by status', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const later = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await request(app).post('/api/applications').send(sample({ status: 'OA', nextDate: soon }));
    await request(app).post('/api/applications').send(sample({ company: 'TCS', nextDate: later }));
    await request(app).post('/api/applications').send(sample({ company: 'Wipro', status: 'Rejected', nextDate: soon }));

    const res = await request(app).get('/api/applications/stats');
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(3);
    expect(res.body.data.byStatus).toEqual({ Applied: 1, OA: 1, Interview: 0, Offer: 0, Rejected: 1 });
    expect(res.body.data.upcomingThisWeek).toBe(1); // rejected one is excluded
  });
});
