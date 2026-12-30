const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const passengerToken = jwt.sign(
  { id: 'user-1', role: 'passenger', email: 'p@test.com' },
  JWT_SECRET
);

describe('Slice 08 — Reviews API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/v1/bookings/:id/review creates a review for a confirmed booking', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: 'booking-1', user_id: 'user-1', trip_id: 'trip-1', status: 'confirmed' }],
      })
      .mockResolvedValueOnce({ rows: [] }) // no existing review
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'rev-1',
            booking_id: 'booking-1',
            trip_id: 'trip-1',
            rating: 5,
            comment: 'Smooth ride to Pokhara!',
          },
        ],
      });

    const res = await request(app)
      .post('/api/v1/bookings/booking-1/review')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rating: 5, comment: 'Smooth ride to Pokhara!' });

    expect(res.status).toBe(201);
    expect(res.body.review.rating).toBe(5);
  });

  test('POST /api/v1/bookings/:id/review rejects duplicate review with 409', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: 'booking-1', user_id: 'user-1', trip_id: 'trip-1', status: 'confirmed' }],
      })
      .mockResolvedValueOnce({ rows: [{ id: 'rev-existing' }] });

    const res = await request(app)
      .post('/api/v1/bookings/booking-1/review')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rating: 4 });

    expect(res.status).toBe(409);
  });

  test('GET /api/v1/trips/:tripId/reviews returns reviews and average rating', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        { id: 'r1', rating: 5, comment: 'Great', passenger_name: 'Sita' },
        { id: 'r2', rating: 4, comment: 'Good', passenger_name: 'Ram' },
      ],
    });

    const res = await request(app).get('/api/v1/trips/trip-1/reviews');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.average_rating).toBe(4.5);
  });
});
