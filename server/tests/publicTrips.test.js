const request = require('supertest');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');

describe('Slice 05 — Public Trip Search & Catalog API', () => {
  beforeEach(() => jest.clearAllMocks());

  it('GET /api/v1/cities returns list of cities', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Kathmandu', province: 'Bagmati' }],
    });

    const res = await request(app).get('/api/v1/cities');
    expect(res.statusCode).toBe(200);
    expect(res.body.cities).toHaveLength(1);
  });

  it('GET /api/v1/trips filters by origin, destination, and category', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 'trip-1',
          operator_name: 'Greenline Deluxe',
          category: 'tourist',
          origin: 'Kathmandu',
          destination: 'Pokhara',
          fare_npr: '1200.00',
          amenities: ['wifi', 'ac'],
        },
      ],
    });

    const res = await request(app).get('/api/v1/trips?from=Kathmandu&to=Pokhara&category=tourist');
    expect(res.statusCode).toBe(200);
    expect(res.body.trips).toHaveLength(1);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('GET /api/v1/trips/:tripId returns 404 when trip does not exist', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).get('/api/v1/trips/missing-id');
    expect(res.statusCode).toBe(404);
  });
});
