const db = require('../../config/db');

const VALID_CATEGORIES = ['tourist', 'sofa', 'ac', 'deluxe', 'hiace'];

async function getApprovedOperator(userId) {
  const { rows } = await db.query(
    'SELECT id, company_name, status FROM operators WHERE user_id = $1',
    [userId]
  );
  return rows[0] || null;
}

async function listBuses(req, res) {
  try {
    const op = await getApprovedOperator(req.user.id);
    if (!op) return res.status(404).json({ error: 'Operator profile not found' });

    const { rows } = await db.query(
      `SELECT b.id, b.reg_number, b.category, b.name, b.is_active,
              st.code AS template_code, st.total_seats
       FROM buses b
       JOIN seat_templates st ON st.id = b.seat_template_id
       WHERE b.operator_id = $1
       ORDER BY b.created_at DESC`,
      [op.id]
    );
    return res.status(200).json({ buses: rows });
  } catch (err) {
    console.error('[operator.listBuses]', err.message);
    return res.status(500).json({ error: 'Failed to list buses' });
  }
}

async function createBus(req, res) {
  const { reg_number, name, category, template_code } = req.body || {};
  if (!reg_number || !name || !category || !template_code) {
    return res.status(400).json({ error: 'reg_number, name, category, and template_code are required' });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  try {
    const op = await getApprovedOperator(req.user.id);
    if (!op) return res.status(404).json({ error: 'Operator profile not found' });
    if (op.status !== 'approved') {
      return res.status(403).json({ error: 'Operator account must be approved before adding buses' });
    }

    const tplRes = await db.query('SELECT id, code, total_seats FROM seat_templates WHERE code = $1', [template_code]);
    if (tplRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid SOP seat template code' });
    }

    const { rows } = await db.query(
      `INSERT INTO buses (operator_id, seat_template_id, reg_number, category, name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, reg_number, category, name, is_active`,
      [op.id, tplRes.rows[0].id, reg_number.trim().toUpperCase(), category, name.trim()]
    );
    return res.status(201).json({
      bus: { ...rows[0], template_code: tplRes.rows[0].code, total_seats: tplRes.rows[0].total_seats },
    });
  } catch (err) {
    console.error('[operator.createBus]', err.message);
    return res.status(500).json({ error: 'Failed to create bus' });
  }
}

async function listTrips(req, res) {
  try {
    const op = await getApprovedOperator(req.user.id);
    if (!op) return res.status(404).json({ error: 'Operator profile not found' });

    const { rows } = await db.query(
      `SELECT t.id, t.departure_at, t.arrival_at, t.fare_npr, t.status,
              b.name AS bus_name, b.reg_number,
              oc.name AS origin, dc.name AS destination
       FROM trips t
       JOIN buses b ON b.id = t.bus_id
       JOIN routes r ON r.id = t.route_id
       JOIN cities oc ON oc.id = r.origin_city_id
       JOIN cities dc ON dc.id = r.destination_city_id
       WHERE b.operator_id = $1
       ORDER BY t.departure_at DESC`,
      [op.id]
    );
    return res.status(200).json({ trips: rows });
  } catch (err) {
    console.error('[operator.listTrips]', err.message);
    return res.status(500).json({ error: 'Failed to list trips' });
  }
}

async function createTrip(req, res) {
  const { bus_id, route_id, departure_at, arrival_at, fare_npr } = req.body || {};
  if (!bus_id || !route_id || !departure_at || !arrival_at || !fare_npr) {
    return res.status(400).json({ error: 'bus_id, route_id, departure_at, arrival_at, and fare_npr are required' });
  }

  try {
    const op = await getApprovedOperator(req.user.id);
    if (!op || op.status !== 'approved') {
      return res.status(403).json({ error: 'Approved operator account required' });
    }

    const { rows } = await db.query(
      `INSERT INTO trips (bus_id, route_id, departure_at, arrival_at, fare_npr)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, bus_id, route_id, departure_at, arrival_at, fare_npr, status`,
      [bus_id, route_id, departure_at, arrival_at, fare_npr]
    );
    return res.status(201).json({ trip: rows[0] });
  } catch (err) {
    console.error('[operator.createTrip]', err.message);
    return res.status(500).json({ error: 'Failed to create trip' });
  }
}

async function getTripManifest(req, res) {
  const { tripId } = req.params;
  try {
    const { rows } = await db.query(
      `SELECT bs.seat_code, bs.passenger_name, bs.passenger_age, bs.passenger_gender,
              bk.booking_code, bk.status AS booking_status
       FROM booking_seats bs
       JOIN bookings bk ON bk.id = bs.booking_id
       WHERE bs.trip_id = $1 AND bs.status = 'active' AND bk.status = 'confirmed'
       ORDER BY bs.seat_code ASC`,
      [tripId]
    );
    return res.status(200).json({ trip_id: tripId, passengers: rows });
  } catch (err) {
    console.error('[operator.getTripManifest]', err.message);
    return res.status(500).json({ error: 'Failed to load trip manifest' });
  }
}

module.exports = { listBuses, createBus, listTrips, createTrip, getTripManifest };
