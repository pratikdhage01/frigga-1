/**
 * Integration tests: real Express app + real MongoDB (the test database in
 * MONGODB_URI_TEST, wiped before each test). Each test checks the HTTP
 * response AND, where it matters, what actually ended up in the database.
 */
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Expense } from '../src/models/Expense.js';

process.env.NODE_ENV = 'test';
const app = createApp();

const today = new Date().toISOString().slice(0, 10);
const sample = (overrides = {}) => ({
  title: 'Groceries',
  amount: 1200.5,
  category: 'Food',
  date: '2026-03-10',
  note: 'Weekly shop',
  ...overrides,
});

async function insert(...items) {
  return Expense.insertMany(
    items.map((i) => ({ ...sample(), ...i, date: new Date(`${i.date ?? sample().date}T00:00:00Z`) })),
  );
}

before(async () => {
  await connectDB(config.mongoUriTest);
});

beforeEach(async () => {
  await Expense.deleteMany({});
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe('GET /api/health', () => {
  it('reports the API and database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.deepEqual(res.body, { status: 'ok', database: 'connected' });
  });
});

describe('POST /api/expenses', () => {
  it('creates an expense and stores it in MongoDB', async () => {
    const res = await request(app).post('/api/expenses').send(sample()).expect(201);

    assert.match(res.body.data.id, /^[a-f\d]{24}$/);
    assert.equal(res.headers.location, `/api/expenses/${res.body.data.id}`);
    assert.equal(res.body.data.date, '2026-03-10');
    assert.equal('_id' in res.body.data, false);

    const stored = await Expense.findById(res.body.data.id).lean();
    assert.equal(stored.title, 'Groceries');
    assert.equal(stored.amount, 1200.5);
    assert.equal(stored.date.toISOString(), '2026-03-10T00:00:00.000Z');
  });

  it('accepts today as a date', async () => {
    await request(app).post('/api/expenses').send(sample({ date: today })).expect(201);
  });

  it('returns 400 with per-field details and saves nothing', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ title: '', amount: -1, category: 'Nope', date: '2999-01-01' })
      .expect(400);

    assert.equal(res.body.error.message, 'Validation failed');
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['amount', 'category', 'date', 'title']);
    assert.equal(await Expense.countDocuments(), 0);
  });

  it('ignores fields the client is not allowed to set', async () => {
    const forcedId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .post('/api/expenses')
      .send({ ...sample(), _id: forcedId, createdAt: '2001-01-01' })
      .expect(201);
    assert.notEqual(res.body.data.id, forcedId);
    assert.notEqual(res.body.data.createdAt.slice(0, 4), '2001');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Content-Type', 'application/json')
      .send('{"title": "oops"')
      .expect(400);
    assert.equal(res.body.error.message, 'Request body is not valid JSON');
  });

  it('returns 413 for an oversized body', async () => {
    await request(app)
      .post('/api/expenses')
      .send({ ...sample(), note: 'x'.repeat(20_000) })
      .expect(413);
  });
});

describe('GET /api/expenses', () => {
  it('lists newest first with pagination and a filtered total', async () => {
    await insert(
      { title: 'A', date: '2026-01-01', amount: 10 },
      { title: 'B', date: '2026-03-01', amount: 20.1 },
      { title: 'C', date: '2026-02-01', amount: 30.2 },
    );

    const res = await request(app).get('/api/expenses?limit=2').expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['B', 'C']);
    assert.deepEqual(res.body.pagination, { page: 1, limit: 2, total: 3, totalPages: 2 });
    assert.equal(res.body.totalAmount, 60.3);

    const page2 = await request(app).get('/api/expenses?limit=2&page=2').expect(200);
    assert.deepEqual(page2.body.data.map((e) => e.title), ['A']);
  });

  it('filters by category, inclusive date range and title search', async () => {
    await insert(
      { title: 'Bus pass', category: 'Transport', date: '2026-02-01' },
      { title: 'Bus ticket', category: 'Transport', date: '2026-02-28' },
      { title: 'Taxi', category: 'Transport', date: '2026-03-01' },
      { title: 'Bus snack', category: 'Food', date: '2026-02-10' },
    );

    const res = await request(app)
      .get('/api/expenses')
      .query({ category: 'Transport', from: '2026-02-01', to: '2026-02-28', q: 'bus' })
      .expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title).sort(), ['Bus pass', 'Bus ticket']);
  });

  it('treats regex characters in the search as plain text', async () => {
    await insert({ title: 'Coffee (large)' }, { title: 'Coffee' });
    const res = await request(app).get('/api/expenses').query({ q: '(large)' }).expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Coffee (large)']);
  });

  it('rejects invalid query parameters', async () => {
    const res = await request(app)
      .get('/api/expenses')
      .query({ category: 'Nope', from: '2026-03-02', to: '2026-03-01', page: '0', limit: '500' })
      .expect(400);
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['category', 'limit', 'page', 'to']);
  });

  it('rejects repeated parameters instead of passing arrays to MongoDB', async () => {
    await request(app).get('/api/expenses?category=Food&category=Health').expect(400);
  });
});

describe('GET /api/expenses/summary', () => {
  it('totals the month by category, ignoring other months', async () => {
    await insert(
      { category: 'Food', amount: 100.1, date: '2026-03-01' },
      { category: 'Food', amount: 200.2, date: '2026-03-31' },
      { category: 'Housing', amount: 1000, date: '2026-03-15' },
      { category: 'Food', amount: 999, date: '2026-04-01' },
      { category: 'Food', amount: 999, date: '2026-02-28' },
    );

    const res = await request(app).get('/api/expenses/summary?month=2026-03').expect(200);
    assert.deepEqual(res.body.data, {
      month: '2026-03',
      total: 1300.3,
      count: 3,
      byCategory: [
        { category: 'Housing', total: 1000, count: 1 },
        { category: 'Food', total: 300.3, count: 2 },
      ],
    });
  });

  it('returns zeros for an empty month and rejects a bad month', async () => {
    const res = await request(app).get('/api/expenses/summary?month=2020-01').expect(200);
    assert.deepEqual(res.body.data, { month: '2020-01', total: 0, count: 0, byCategory: [] });
    await request(app).get('/api/expenses/summary?month=2026-13').expect(400);
  });
});

describe('GET/PUT/DELETE /api/expenses/:id', () => {
  it('gets one expense', async () => {
    const [doc] = await insert({ title: 'Rent' });
    const res = await request(app).get(`/api/expenses/${doc.id}`).expect(200);
    assert.equal(res.body.data.title, 'Rent');
  });

  it('updates an expense and persists the change', async () => {
    const [doc] = await insert({ title: 'Old' });
    const res = await request(app)
      .put(`/api/expenses/${doc.id}`)
      .send(sample({ title: 'New', amount: 99, category: 'Other' }))
      .expect(200);
    assert.equal(res.body.data.title, 'New');

    const stored = await Expense.findById(doc.id).lean();
    assert.equal(stored.title, 'New');
    assert.equal(stored.amount, 99);
    assert.equal(stored.category, 'Other');
  });

  it('does not change the stored expense when the update is invalid', async () => {
    const [doc] = await insert({ title: 'Keep me' });
    await request(app).put(`/api/expenses/${doc.id}`).send(sample({ amount: 0 })).expect(400);
    assert.equal((await Expense.findById(doc.id).lean()).title, 'Keep me');
  });

  it('deletes an expense', async () => {
    const [doc] = await insert({});
    await request(app).delete(`/api/expenses/${doc.id}`).expect(204);
    assert.equal(await Expense.countDocuments(), 0);
    await request(app).delete(`/api/expenses/${doc.id}`).expect(404);
  });

  it('returns 404 for an id that does not exist', async () => {
    const missing = new mongoose.Types.ObjectId().toString();
    await request(app).get(`/api/expenses/${missing}`).expect(404);
    await request(app).put(`/api/expenses/${missing}`).send(sample()).expect(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/expenses/not-an-id').expect(400);
    assert.match(res.body.error.message, /not a valid expense id/);
  });
});

describe('Unknown routes and database outage', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    assert.equal(res.body.error.message, 'Route not found: GET /api/nope');
  });

  it('returns 503 when MongoDB is disconnected', async () => {
    await disconnectDB();
    try {
      const res = await request(app).get('/api/expenses').expect(503);
      assert.match(res.body.error.message, /Database is unavailable/);
    } finally {
      await connectDB(config.mongoUriTest);
    }
  });
});
