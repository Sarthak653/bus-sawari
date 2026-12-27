const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');
const { LOCK_TTL_MINUTES } = require('../src/modules/locks/locks.controller');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const userToken = jwt.sign({ id: 'u-1', role: 'passenger', email: 'u@bs.np' }, SECRET);

describe('Slice 06 — Seat Lock Engine (5-min TTL)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses a 5-minute TTL constant', () => {
    expect(LOCK_TTL_MINUTES).toBe(5);
  });

  it('POST /api/v1/trips/:tripId/locks requires auth (401)', async () => {
    const res = await request(app)
      .post('/api/v1/trips/trip-1/locks')
      .send({ seat_codes: ['A1'] });
    expect(res.statusCode).toBe(401);
  });

  it('locks available seats for 5 minutes', async () => {
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rows: [] }) // clean expired
        .mockResolvedValueOnce({ rows: [] }) // booked check
        .mockResolvedValueOnce({ rows: [] }) // other locks check
        .mockResolvedValueOnce({ rows: [] }) // delete old user locks
        .mockResolvedValueOnce({ rows: [] }), // insert A1
    };
    db.withTransaction.mockImplementationOnce(async (cb) => cb(client));

    const res = await request(app)
      .post('/api/v1/trips/trip-1/locks')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seat_codes: ['a1'] });

    expect(res.statusCode).toBe(201);
    expect(res.body.seat_codes).toEqual(['A1']);
    expect(res.body.ttl_minutes).toBe(5);
  });

  it('returns 409 when seat is already locked by another user', async () => {
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rows: [] }) // clean expired
        .mockResolvedValueOnce({ rows: [] }) // booked check
        .mockResolvedValueOnce({ rows: [{ seat_code: 'A1' }] }), // locked by other
    };
    db.withTransaction.mockImplementationOnce(async (cb) => cb(client));

    const res = await request(app)
      .post('/api/v1/trips/trip-1/locks')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seat_codes: ['A1'] });

    expect(res.statusCode).toBe(409);
  });

  it('DELETE /api/v1/trips/:tripId/locks releases user locks', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .delete('/api/v1/trips/trip-1/locks')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.released).toBe(true);
  });
});
