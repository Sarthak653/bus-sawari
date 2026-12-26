const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || null,
    role: user.role,
    created_at: user.created_at,
  };
}

async function register(req, res) {
  const { full_name, email, phone, password } = req.body || {};
  if (!full_name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: 'full_name, email, and password (min 6 chars) are required' });
  }

  try {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'passenger')
       RETURNING id, full_name, email, phone, role, created_at`,
      [full_name.trim(), email.toLowerCase().trim(), phone || null, passwordHash]
    );

    const user = rows[0];
    return res.status(201).json({ user: sanitizeUser(user), token: signToken(user) });
  } catch (err) {
    console.error('[auth.register]', err.message);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

async function registerOperator(req, res) {
  const { full_name, email, phone, password, company_name, license_no } = req.body || {};
  if (!full_name || !email || !password || password.length < 6 || !company_name || !license_no) {
    return res.status(400).json({
      error: 'full_name, email, password (min 6 chars), company_name, and license_no are required',
    });
  }

  try {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.withTransaction(async (client) => {
      const userRes = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, 'operator')
         RETURNING id, full_name, email, phone, role, created_at`,
        [full_name.trim(), email.toLowerCase().trim(), phone || null, passwordHash]
      );
      const user = userRes.rows[0];
      const opRes = await client.query(
        `INSERT INTO operators (user_id, company_name, license_no, status)
         VALUES ($1, $2, $3, 'pending')
         RETURNING id, company_name, license_no, status`,
        [user.id, company_name.trim(), license_no.trim()]
      );
      return { user, operator: opRes.rows[0] };
    });

    return res.status(201).json({
      user: sanitizeUser(result.user),
      operator: result.operator,
      token: signToken(result.user),
    });
  } catch (err) {
    console.error('[auth.registerOperator]', err.message);
    return res.status(500).json({ error: 'Operator registration failed' });
  }
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const { rows } = await db.query(
      'SELECT id, full_name, email, phone, password_hash, role, created_at FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    return res.status(200).json({ user: sanitizeUser(user), token: signToken(user) });
  } catch (err) {
    console.error('[auth.login]', err.message);
    return res.status(500).json({ error: 'Login failed' });
  }
}

async function me(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    console.error('[auth.me]', err.message);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
}

module.exports = { register, registerOperator, login, me };
