const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');
const paymentAdapter = require('../src/services/paymentAdapter');
const { calculateRefund } = require('../src/modules/bookings/bookings.controller');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const passengerToken = jwt.sign(
  { id: 'user-1', role: 'passenger', email: 'p@test.com' },
  JWT_SECRET
);

describe('Slice 07 — Bookings, eSewa ePay v2 Sandbox & Refunds', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('calculateRefund enforces 80% / 50% / 0% tiers', () => {
    const now = new Date('2026-12-30T10:00:00Z');
    expect(calculateRefund(1000, new Date('2026-12-31T12:00:00Z'), now).refund_amount_npr).toBe(800);
    expect(calculateRefund(1000, new Date('2026-12-30T20:00:00Z'), now).refund_amount_npr).toBe(500);
    expect(calculateRefund(1000, new Date('2026-12-30T14:00:00Z'), now).refund_amount_npr).toBe(0);
  });

  test('POST /api/v1/bookings creates pending booking & eSewa signature', async () => {
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [{ id: 'trip-1', fare_npr: '1200.00', departure_at: '2027-01-05T07:00:00Z', status: 'scheduled' }],
        })
        .mockResolvedValueOnce({ rows: [] }) // cleanup expired locks
        .mockResolvedValueOnce({ rows: [{ seat_code: 'A1' }] }) // active lock held by user
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'booking-1',
              booking_code: 'BS-2026-ABC123',
              trip_id: 'trip-1',
              boarding_point_id: 'bp-1',
              dropping_point_id: 'dp-1',
              total_amount_npr: '1200.00',
              status: 'pending',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // insert booking_seat
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'pay-1',
              provider: 'esewa',
              provider_ref: 'BS-2026-ABC123-1',
              amount_npr: '1200.00',
              status: 'initiated',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }), // delete locks
    };
    db.withTransaction.mockImplementation(async (fn) => fn(client));

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        trip_id: 'trip-1',
        boarding_point_id: 'bp-1',
        dropping_point_id: 'dp-1',
        provider: 'esewa',
        passengers: [{ seat_code: 'A1', passenger_name: 'Sita Sharma' }],
      });

    expect(res.status).toBe(201);
    expect(res.body.booking.status).toBe('pending');
    expect(res.body.payment.provider).toBe('esewa');
    expect(res.body.payment.form_fields.signature).toBeTruthy();
    expect(res.body.payment.gateway_url).toContain('esewa.com.np');
  });

  test('POST /api/v1/bookings/:id/verify-payment confirms booking with valid eSewa HMAC', async () => {
    const { productCode } = paymentAdapter.getEsewaConfig();
    const validSig = paymentAdapter.signEsewaPayload({
      totalAmount: '1200.00',
      transactionUuid: 'BS-2026-ABC123-1',
      productCode,
    });

    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'booking-1',
              booking_code: 'BS-2026-ABC123',
              user_id: 'user-1',
              total_amount_npr: '1200.00',
              status: 'pending',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // update payments
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'booking-1',
              booking_code: 'BS-2026-ABC123',
              status: 'confirmed',
              total_amount_npr: '1200.00',
              qr_payload: '{"booking_code":"BS-2026-ABC123"}',
            },
          ],
        }),
    };
    db.withTransaction.mockImplementation(async (fn) => fn(client));

    const res = await request(app)
      .post('/api/v1/bookings/booking-1/verify-payment')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        provider: 'esewa',
        total_amount: '1200.00',
        transaction_uuid: 'BS-2026-ABC123-1',
        signature: validSig,
        status: 'COMPLETE',
      });

    expect(res.status).toBe(200);
    expect(res.body.verified).toBe(true);
    expect(res.body.booking.status).toBe('confirmed');
  });

  test('POST /api/v1/bookings/:id/cancel applies 80% refund for >=24h before departure', async () => {
    const futureDeparture = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'booking-1',
              booking_code: 'BS-2026-ABC123',
              user_id: 'user-1',
              total_amount_npr: '1000.00',
              status: 'confirmed',
              departure_at: futureDeparture,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'booking-1',
              booking_code: 'BS-2026-ABC123',
              status: 'cancelled',
              total_amount_npr: '1000.00',
              refund_amount_npr: '800.00',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // cancel booking_seats
        .mockResolvedValueOnce({ rows: [] }), // refund payment
    };
    db.withTransaction.mockImplementation(async (fn) => fn(client));

    const res = await request(app)
      .post('/api/v1/bookings/booking-1/cancel')
      .set('Authorization', `Bearer ${passengerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.refund.refund_rate).toBe(0.8);
    expect(res.body.refund.refund_amount_npr).toBe(800);
  });
});
