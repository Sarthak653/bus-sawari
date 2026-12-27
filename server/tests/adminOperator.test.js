const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const adminToken = jwt.sign({ id: 'admin-1', role: 'admin', email: 'admin@bs.np' }, SECRET);
const operatorToken = jwt.sign({ id: 'op-user-1', role: 'operator', email: 'op@bs.np' }, SECRET);
const passengerToken = jwt.sign({ id: 'p-1', role: 'passenger', email: 'p@bs.np' }, SECRET);

describe('Slice 04 — Admin & Operator Core APIs', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rejects non-admin access to /api/v1/admin/stats with 403', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(res.statusCode).toBe(403);
  });

  it('PATCH /api/v1/admin/operators/:id/status approves an operator', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: 'op-1', company_name: 'Lumbini Yatra', license_no: 'NP-1', status: 'approved' }],
    });

    const res = await request(app)
      .patch('/api/v1/admin/operators/op-1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });

    expect(res.statusCode).toBe(200);
    expect(res.body.operator.status).toBe('approved');
  });

  it('POST /api/v1/operator/buses validates SOP template and creates bus', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 'op-1', company_name: 'Greenline', status: 'approved' }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, code: 'STANDARD_2X2_35', total_seats: 35 }] })
      .mockResolvedValueOnce({
        rows: [{ id: 'bus-1', reg_number: 'BA 1 PA 1024', category: 'tourist', name: 'Greenline Deluxe', is_active: true }],
      });

    const res = await request(app)
      .post('/api/v1/operator/buses')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        reg_number: 'ba 1 pa 1024',
        name: 'Greenline Deluxe',
        category: 'tourist',
        template_code: 'STANDARD_2X2_35',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.bus.template_code).toBe('STANDARD_2X2_35');
  });

  it('GET /api/v1/operator/trips/:tripId/manifest returns confirmed seats', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ seat_code: 'A1', passenger_name: 'Sita', booking_code: 'BSW-1', booking_status: 'confirmed' }],
    });

    const res = await request(app)
      .get('/api/v1/operator/trips/trip-1/manifest')
      .set('Authorization', `Bearer ${operatorToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.passengers).toHaveLength(1);
  });
});
