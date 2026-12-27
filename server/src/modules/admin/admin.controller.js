const db = require('../../config/db');

const VALID_OPERATOR_STATUSES = ['pending', 'approved', 'suspended'];

async function getStats(req, res) {
  try {
    const [usersRes, opsRes, bookingsRes, revRes] = await Promise.all([
      db.query('SELECT COUNT(*)::int AS count FROM users'),
      db.query("SELECT COUNT(*)::int AS count FROM operators WHERE status = 'approved'"),
      db.query("SELECT COUNT(*)::int AS count FROM bookings WHERE status = 'confirmed'"),
      db.query("SELECT COALESCE(SUM(total_amount_npr), 0)::numeric AS total FROM bookings WHERE status = 'confirmed'"),
    ]);

    return res.status(200).json({
      total_users: usersRes.rows[0].count,
      approved_operators: opsRes.rows[0].count,
      confirmed_bookings: bookingsRes.rows[0].count,
      gross_revenue_npr: Number(revRes.rows[0].total),
    });
  } catch (err) {
    console.error('[admin.getStats]', err.message);
    return res.status(500).json({ error: 'Failed to load admin stats' });
  }
}

async function listOperators(req, res) {
  try {
    const { rows } = await db.query(
      `SELECT o.id, o.company_name, o.license_no, o.status, o.created_at,
              u.full_name AS owner_name, u.email AS owner_email
       FROM operators o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    );
    return res.status(200).json({ operators: rows });
  } catch (err) {
    console.error('[admin.listOperators]', err.message);
    return res.status(500).json({ error: 'Failed to list operators' });
  }
}

async function updateOperatorStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!VALID_OPERATOR_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_OPERATOR_STATUSES.join(', ')}` });
  }

  try {
    const { rows } = await db.query(
      `UPDATE operators SET status = $1 WHERE id = $2
       RETURNING id, company_name, license_no, status`,
      [status, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Operator not found' });
    }
    return res.status(200).json({ operator: rows[0] });
  } catch (err) {
    console.error('[admin.updateOperatorStatus]', err.message);
    return res.status(500).json({ error: 'Failed to update operator status' });
  }
}

async function createCity(req, res) {
  const { name, province } = req.body || {};
  if (!name || !province) {
    return res.status(400).json({ error: 'name and province are required' });
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO cities (name, province) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET province = EXCLUDED.province
       RETURNING id, name, province`,
      [name.trim(), province.trim()]
    );
    return res.status(201).json({ city: rows[0] });
  } catch (err) {
    console.error('[admin.createCity]', err.message);
    return res.status(500).json({ error: 'Failed to create city' });
  }
}

module.exports = { getStats, listOperators, updateOperatorStatus, createCity };
