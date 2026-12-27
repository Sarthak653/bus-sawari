const db = require('../../config/db');

const LOCK_TTL_MINUTES = 5;

async function lockSeats(req, res) {
  const { tripId } = req.params;
  const { seat_codes } = req.body || {};

  if (!Array.isArray(seat_codes) || seat_codes.length === 0) {
    return res.status(400).json({ error: 'seat_codes must be a non-empty array' });
  }

  const normalizedSeats = [...new Set(seat_codes.map((s) => String(s).trim().toUpperCase()))];

  try {
    const result = await db.withTransaction(async (client) => {
      // 1. Clean up expired locks on this trip
      await client.query(
        'DELETE FROM seat_locks WHERE trip_id = $1 AND expires_at <= NOW()',
        [tripId]
      );

      // 2. Check already booked seats
      const bookedRes = await client.query(
        `SELECT seat_code FROM booking_seats
         WHERE trip_id = $1 AND status = 'active' AND seat_code = ANY($2::text[])`,
        [tripId, normalizedSeats]
      );
      if (bookedRes.rows.length > 0) {
        const conflict = bookedRes.rows.map((r) => r.seat_code).join(', ');
        const err = new Error(`Seat(s) already booked: ${conflict}`);
        err.statusCode = 409;
        throw err;
      }

      // 3. Check locks held by other users
      const lockedRes = await client.query(
        `SELECT seat_code FROM seat_locks
         WHERE trip_id = $1 AND user_id <> $2 AND expires_at > NOW() AND seat_code = ANY($3::text[])`,
        [tripId, req.user.id, normalizedSeats]
      );
      if (lockedRes.rows.length > 0) {
        const conflict = lockedRes.rows.map((r) => r.seat_code).join(', ');
        const err = new Error(`Seat(s) temporarily locked by another passenger: ${conflict}`);
        err.statusCode = 409;
        throw err;
      }

      // 4. Replace current user's locks with a fresh 5-minute TTL
      await client.query(
        'DELETE FROM seat_locks WHERE trip_id = $1 AND user_id = $2',
        [tripId, req.user.id]
      );

      const expiresAt = new Date(Date.now() + LOCK_TTL_MINUTES * 60 * 1000).toISOString();
      for (const code of normalizedSeats) {
        await client.query(
          `INSERT INTO seat_locks (trip_id, user_id, seat_code, expires_at)
           VALUES ($1, $2, $3, $4)`,
          [tripId, req.user.id, code, expiresAt]
        );
      }

      return { seat_codes: normalizedSeats, expires_at: expiresAt, ttl_minutes: LOCK_TTL_MINUTES };
    });

    return res.status(201).json(result);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('[locks.lockSeats]', err.message);
    return res.status(500).json({ error: 'Failed to lock seats' });
  }
}

async function releaseLocks(req, res) {
  const { tripId } = req.params;
  try {
    await db.query(
      'DELETE FROM seat_locks WHERE trip_id = $1 AND user_id = $2',
      [tripId, req.user.id]
    );
    return res.status(200).json({ released: true, trip_id: tripId });
  } catch (err) {
    console.error('[locks.releaseLocks]', err.message);
    return res.status(500).json({ error: 'Failed to release seat locks' });
  }
}

module.exports = { lockSeats, releaseLocks, LOCK_TTL_MINUTES };
