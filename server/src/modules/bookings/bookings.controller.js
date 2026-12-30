const crypto = require('crypto');
const db = require('../../config/db');
const paymentAdapter = require('../../services/paymentAdapter');

function generateBookingCode() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BS-${new Date().getFullYear()}-${rand}`;
}

/**
 * Refund policy tiers:
 *   >= 24 hours before departure -> 80%
 *   6 to <24 hours before departure -> 50%
 *   < 6 hours before departure -> 0%
 */
function calculateRefund(totalAmountNpr, departureAt, now = new Date()) {
  const total = Number(totalAmountNpr) || 0;
  const diffMs = new Date(departureAt).getTime() - now.getTime();
  const hoursRemaining = diffMs / (1000 * 60 * 60);

  let rate = 0;
  if (hoursRemaining >= 24) {
    rate = 0.8;
  } else if (hoursRemaining >= 6) {
    rate = 0.5;
  } else {
    rate = 0;
  }

  return {
    hours_remaining: Number(Math.max(0, hoursRemaining).toFixed(2)),
    refund_rate: rate,
    refund_amount_npr: Number((total * rate).toFixed(2)),
  };
}

async function createBooking(req, res) {
  const {
    trip_id,
    boarding_point_id,
    dropping_point_id,
    passengers,
    provider = 'esewa',
  } = req.body || {};

  if (!trip_id || !boarding_point_id || !dropping_point_id) {
    return res.status(400).json({
      error: 'trip_id, boarding_point_id, and dropping_point_id are required',
    });
  }

  if (!Array.isArray(passengers) || passengers.length === 0) {
    return res.status(400).json({ error: 'passengers must be a non-empty array' });
  }

  const allowedProviders = ['esewa', 'simulated'];
  if (!allowedProviders.includes(provider)) {
    return res.status(400).json({ error: 'Unsupported payment provider. Use esewa or simulated.' });
  }

  const normalizedPassengers = passengers.map((p) => ({
    seat_code: String(p.seat_code || '').trim().toUpperCase(),
    passenger_name: String(p.passenger_name || '').trim(),
    passenger_age: p.passenger_age ? Number(p.passenger_age) : null,
    passenger_gender: p.passenger_gender || null,
  }));

  if (normalizedPassengers.some((p) => !p.seat_code || !p.passenger_name)) {
    return res.status(400).json({
      error: 'Each passenger must include seat_code and passenger_name',
    });
  }

  const seatCodes = [...new Set(normalizedPassengers.map((p) => p.seat_code))];

  try {
    const result = await db.withTransaction(async (client) => {
      // 1. Fetch trip fare & schedule
      const tripRes = await client.query(
        'SELECT id, fare_npr, departure_at, status FROM trips WHERE id = $1',
        [trip_id]
      );
      if (tripRes.rows.length === 0) {
        const err = new Error('Trip not found');
        err.statusCode = 404;
        throw err;
      }
      const trip = tripRes.rows[0];
      if (trip.status !== 'scheduled') {
        const err = new Error('Trip is no longer open for booking');
        err.statusCode = 400;
        throw err;
      }

      // 2. Clean expired locks & confirm user holds active locks on requested seats
      await client.query(
        'DELETE FROM seat_locks WHERE trip_id = $1 AND expires_at <= NOW()',
        [trip_id]
      );
      const lockRes = await client.query(
        `SELECT seat_code FROM seat_locks
         WHERE trip_id = $1 AND user_id = $2 AND expires_at > NOW() AND seat_code = ANY($3::text[])`,
        [trip_id, req.user.id, seatCodes]
      );
      const heldSeats = new Set(lockRes.rows.map((r) => r.seat_code));
      const missingSeats = seatCodes.filter((s) => !heldSeats.has(s));
      if (missingSeats.length > 0) {
        const err = new Error(`Seat lock expired or missing for: ${missingSeats.join(', ')}`);
        err.statusCode = 409;
        throw err;
      }

      // 3. Create pending booking
      const bookingCode = generateBookingCode();
      const seatFare = Number(trip.fare_npr);
      const totalAmount = Number((seatFare * normalizedPassengers.length).toFixed(2));
      const bookingRes = await client.query(
        `INSERT INTO bookings
          (booking_code, user_id, trip_id, boarding_point_id, dropping_point_id, total_amount_npr, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')
         RETURNING id, booking_code, trip_id, boarding_point_id, dropping_point_id, total_amount_npr, status, created_at`,
        [bookingCode, req.user.id, trip_id, boarding_point_id, dropping_point_id, totalAmount]
      );
      const booking = bookingRes.rows[0];

      // 4. Insert booking seats
      for (const p of normalizedPassengers) {
        await client.query(
          `INSERT INTO booking_seats
            (booking_id, trip_id, seat_code, passenger_name, passenger_age, passenger_gender, seat_fare_npr, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
          [
            booking.id,
            trip_id,
            p.seat_code,
            p.passenger_name,
            p.passenger_age,
            p.passenger_gender,
            seatFare,
          ]
        );
      }

      // 5. Initiate payment (eSewa ePay v2 sandbox or simulated)
      const paymentInit = paymentAdapter.initiatePayment({
        provider,
        bookingId: booking.id,
        bookingCode: booking.booking_code,
        amountNpr: totalAmount,
      });

      const paymentRes = await client.query(
        `INSERT INTO payments (booking_id, provider, provider_ref, amount_npr, status)
         VALUES ($1, $2, $3, $4, 'initiated')
         RETURNING id, provider, provider_ref, amount_npr, status`,
        [booking.id, paymentInit.provider, paymentInit.transaction_uuid, totalAmount]
      );

      // 6. Release user's temporary locks (seats are now held by booking_seats)
      await client.query(
        'DELETE FROM seat_locks WHERE trip_id = $1 AND user_id = $2 AND seat_code = ANY($3::text[])',
        [trip_id, req.user.id, seatCodes]
      );

      return {
        booking,
        seats: normalizedPassengers,
        payment: {
          ...paymentRes.rows[0],
          gateway_url: paymentInit.gateway_url,
          form_fields: paymentInit.form_fields,
        },
      };
    });

    return res.status(201).json(result);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('[bookings.createBooking]', err.message);
    return res.status(500).json({ error: 'Failed to create booking' });
  }
}

async function verifyBookingPayment(req, res) {
  const { id } = req.params;
  const { provider = 'esewa', total_amount, transaction_uuid, signature, status } = req.body || {};

  try {
    const result = await db.withTransaction(async (client) => {
      const bookingRes = await client.query(
        'SELECT id, booking_code, user_id, total_amount_npr, status FROM bookings WHERE id = $1',
        [id]
      );
      if (bookingRes.rows.length === 0) {
        const err = new Error('Booking not found');
        err.statusCode = 404;
        throw err;
      }
      const booking = bookingRes.rows[0];
      if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
        const err = new Error('Forbidden');
        err.statusCode = 403;
        throw err;
      }
      if (booking.status === 'confirmed') {
        return { booking, already_confirmed: true };
      }
      if (booking.status === 'cancelled') {
        const err = new Error('Cannot pay for a cancelled booking');
        err.statusCode = 400;
        throw err;
      }

      const verification = paymentAdapter.verifyPayment({
        provider,
        totalAmount: total_amount ?? booking.total_amount_npr,
        transactionUuid: transaction_uuid,
        signature,
        status,
      });

      if (!verification.valid) {
        await client.query(
          `UPDATE payments SET status = 'failed' WHERE booking_id = $1`,
          [id]
        );
        const err = new Error(verification.reason || 'Payment verification failed');
        err.statusCode = 400;
        throw err;
      }

      const qrPayload = JSON.stringify({
        booking_code: booking.booking_code,
        booking_id: booking.id,
        verified_by: provider,
      });

      await client.query(
        `UPDATE payments SET status = 'paid', provider_ref = COALESCE($2, provider_ref)
         WHERE booking_id = $1`,
        [id, transaction_uuid || null]
      );
      const updatedRes = await client.query(
        `UPDATE bookings SET status = 'confirmed', qr_payload = $2
         WHERE id = $1
         RETURNING id, booking_code, status, total_amount_npr, qr_payload`,
        [id, qrPayload]
      );

      return { booking: updatedRes.rows[0], verified: true };
    });

    return res.status(200).json(result);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('[bookings.verifyBookingPayment]', err.message);
    return res.status(500).json({ error: 'Failed to verify payment' });
  }
}

async function getMyBookings(req, res) {
  try {
    const result = await db.query(
      `SELECT b.id, b.booking_code, b.trip_id, b.total_amount_npr, b.refund_amount_npr,
              b.status, b.created_at, b.cancelled_at, t.departure_at, t.arrival_at
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    return res.status(200).json({ bookings: result.rows });
  } catch (err) {
    console.error('[bookings.getMyBookings]', err.message);
    return res.status(500).json({ error: 'Failed to load bookings' });
  }
}

async function getBookingById(req, res) {
  const { id } = req.params;
  try {
    const bookingRes = await db.query(
      `SELECT b.id, b.booking_code, b.user_id, b.trip_id, b.boarding_point_id,
              b.dropping_point_id, b.total_amount_npr, b.refund_amount_npr,
              b.status, b.qr_payload, b.created_at, b.cancelled_at,
              t.departure_at, t.arrival_at
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       WHERE b.id = $1`,
      [id]
    );
    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    const booking = bookingRes.rows[0];
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const seatsRes = await db.query(
      `SELECT seat_code, passenger_name, passenger_age, passenger_gender, seat_fare_npr, status
       FROM booking_seats WHERE booking_id = $1 ORDER BY seat_code`,
      [id]
    );

    return res.status(200).json({ booking, seats: seatsRes.rows });
  } catch (err) {
    console.error('[bookings.getBookingById]', err.message);
    return res.status(500).json({ error: 'Failed to load booking' });
  }
}

async function cancelBooking(req, res) {
  const { id } = req.params;
  try {
    const result = await db.withTransaction(async (client) => {
      const bookingRes = await client.query(
        `SELECT b.id, b.booking_code, b.user_id, b.total_amount_npr, b.status, t.departure_at
         FROM bookings b
         JOIN trips t ON t.id = b.trip_id
         WHERE b.id = $1`,
        [id]
      );
      if (bookingRes.rows.length === 0) {
        const err = new Error('Booking not found');
        err.statusCode = 404;
        throw err;
      }
      const booking = bookingRes.rows[0];
      if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
        const err = new Error('Forbidden');
        err.statusCode = 403;
        throw err;
      }
      if (booking.status === 'cancelled') {
        const err = new Error('Booking is already cancelled');
        err.statusCode = 400;
        throw err;
      }

      const refund =
        booking.status === 'confirmed'
          ? calculateRefund(booking.total_amount_npr, booking.departure_at)
          : { hours_remaining: 0, refund_rate: 0, refund_amount_npr: 0 };

      const updatedRes = await client.query(
        `UPDATE bookings
         SET status = 'cancelled', refund_amount_npr = $2, cancelled_at = NOW()
         WHERE id = $1
         RETURNING id, booking_code, status, total_amount_npr, refund_amount_npr, cancelled_at`,
        [id, refund.refund_amount_npr]
      );

      await client.query(
        `UPDATE booking_seats SET status = 'cancelled' WHERE booking_id = $1`,
        [id]
      );

      if (refund.refund_amount_npr > 0) {
        await client.query(
          `UPDATE payments SET status = 'refunded' WHERE booking_id = $1`,
          [id]
        );
      }

      return { booking: updatedRes.rows[0], refund };
    });

    return res.status(200).json(result);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('[bookings.cancelBooking]', err.message);
    return res.status(500).json({ error: 'Failed to cancel booking' });
  }
}

module.exports = {
  calculateRefund,
  createBooking,
  verifyBookingPayment,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
