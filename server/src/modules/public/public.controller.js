const db = require('../../config/db');

async function listCities(req, res) {
  try {
    const { rows } = await db.query('SELECT id, name, province FROM cities ORDER BY name ASC');
    return res.status(200).json({ cities: rows });
  } catch (err) {
    console.error('[public.listCities]', err.message);
    return res.status(500).json({ error: 'Failed to load cities' });
  }
}

async function listAmenities(req, res) {
  try {
    const { rows } = await db.query('SELECT id, code, label FROM amenities ORDER BY id ASC');
    return res.status(200).json({ amenities: rows });
  } catch (err) {
    console.error('[public.listAmenities]', err.message);
    return res.status(500).json({ error: 'Failed to load amenities' });
  }
}

async function listSeatTemplates(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT id, code, label, total_seats, layout_json FROM seat_templates ORDER BY total_seats DESC'
    );
    return res.status(200).json({ seat_templates: rows });
  } catch (err) {
    console.error('[public.listSeatTemplates]', err.message);
    return res.status(500).json({ error: 'Failed to load seat templates' });
  }
}

async function searchTrips(req, res) {
  const { from, to, date, category } = req.query;
  const params = [];
  const clauses = ["t.status = 'scheduled'"];

  if (from) {
    params.push(from.trim());
    clauses.push(`LOWER(oc.name) = LOWER($${params.length})`);
  }
  if (to) {
    params.push(to.trim());
    clauses.push(`LOWER(dc.name) = LOWER($${params.length})`);
  }
  if (date) {
    params.push(date.trim());
    clauses.push(`DATE(t.departure_at) = $${params.length}::date`);
  }
  if (category) {
    params.push(category.trim().toLowerCase());
    clauses.push(`b.category = $${params.length}::bus_category`);
  }

  try {
    const { rows } = await db.query(
      `SELECT t.id, t.departure_at, t.arrival_at, t.fare_npr, t.status,
              b.name AS bus_name, b.category, b.reg_number,
              o.company_name AS operator_name,
              st.code AS template_code, st.total_seats,
              oc.name AS origin, dc.name AS destination,
              COALESCE(
                (SELECT array_agg(a.code)
                 FROM bus_amenities ba
                 JOIN amenities a ON a.id = ba.amenity_id
                 WHERE ba.bus_id = b.id),
                ARRAY[]::text[]
              ) AS amenities
       FROM trips t
       JOIN buses b ON b.id = t.bus_id
       JOIN operators o ON o.id = b.operator_id
       JOIN seat_templates st ON st.id = b.seat_template_id
       JOIN routes r ON r.id = t.route_id
       JOIN cities oc ON oc.id = r.origin_city_id
       JOIN cities dc ON dc.id = r.destination_city_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY t.departure_at ASC`,
      params
    );

    return res.status(200).json({ trips: rows });
  } catch (err) {
    console.error('[public.searchTrips]', err.message);
    return res.status(500).json({ error: 'Failed to search trips' });
  }
}

async function getTripDetail(req, res) {
  const { tripId } = req.params;
  try {
    const tripRes = await db.query(
      `SELECT t.id, t.departure_at, t.arrival_at, t.fare_npr, t.status, t.route_id,
              b.name AS bus_name, b.category,
              o.company_name AS operator_name,
              st.code AS template_code, st.total_seats, st.layout_json,
              oc.name AS origin, dc.name AS destination
       FROM trips t
       JOIN buses b ON b.id = t.bus_id
       JOIN operators o ON o.id = b.operator_id
       JOIN seat_templates st ON st.id = b.seat_template_id
       JOIN routes r ON r.id = t.route_id
       JOIN cities oc ON oc.id = r.origin_city_id
       JOIN cities dc ON dc.id = r.destination_city_id
       WHERE t.id = $1`,
      [tripId]
    );
    if (tripRes.rows.length === 0) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const trip = tripRes.rows[0];
    const [pointsRes, bookedRes, lockedRes] = await Promise.all([
      db.query(
        'SELECT id, point_type, name, offset_minutes FROM route_points WHERE route_id = $1 ORDER BY offset_minutes ASC',
        [trip.route_id]
      ),
      db.query(
        "SELECT seat_code FROM booking_seats WHERE trip_id = $1 AND status = 'active'",
        [tripId]
      ),
      db.query(
        'SELECT seat_code, expires_at FROM seat_locks WHERE trip_id = $1 AND expires_at > NOW()',
        [tripId]
      ),
    ]);

    return res.status(200).json({
      trip,
      route_points: pointsRes.rows,
      booked_seats: bookedRes.rows.map((r) => r.seat_code),
      locked_seats: lockedRes.rows.map((r) => r.seat_code),
    });
  } catch (err) {
    console.error('[public.getTripDetail]', err.message);
    return res.status(500).json({ error: 'Failed to load trip details' });
  }
}

module.exports = {
  listCities,
  listAmenities,
  listSeatTemplates,
  searchTrips,
  getTripDetail,
};
