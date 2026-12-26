const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');

describe('Slice 03 — Auth & RBAC API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POST /api/v1/auth/register creates a passenger and returns JWT', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [] }) // no existing email
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'u-1',
            full_name: 'Sarthak',
            email: 'sarthak@example.com',
            phone: '9841000000',
            role: 'passenger',
            created_at: new Date().toISOString(),
          },
        ],
      });

    const res = await request(app).post('/api/v1/auth/register').send({
      full_name: 'Sarthak',
      email: 'sarthak@example.com',
      phone: '9841000000',
      password: 'password123',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.role).toBe('passenger');
    expect(res.body.token).toBeTruthy();
  });

  it('POST /api/v1/auth/register returns 400 on short password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      full_name: 'Test',
      email: 'test@example.com',
      password: '123',
    });
    expect(res.statusCode).toBe(400);
  });

  it('POST /api/v1/auth/login returns 200 and token for valid credentials', async () => {
    const hash = await bcrypt.hash('secret123', 4);
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 'u-2',
          full_name: 'Sita',
          email: 'sita@example.com',
          phone: null,
          password_hash: hash,
          role: 'passenger',
          created_at: new Date().toISOString(),
        },
      ],
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'sita@example.com',
      password: 'secret123',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('GET /api/v1/auth/me rejects missing token with 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.statusCode).toBe(401);
  });
});
