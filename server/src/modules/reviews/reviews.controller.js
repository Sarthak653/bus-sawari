const db = require('../../config/db');

async function createReview(req, res) {
  const { id: bookingId } = req.params;
  const { rating, comment } = req.body || {};

  const parsedRating = Number(rating);
  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    return res.status(400).json({ error: 'rating must be an integer between 1 and 5' });
  }

  try {
    const bookingRes = await db.query(
      'SELECT id, user_id, trip_id, status FROM bookings WHERE id = $1',
      [bookingId]
    );
    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    const booking = bookingRes.rows[0];
    if (booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: 'Only confirmed bookings can be reviewed' });
    }

    const existingRes = await db.query(
      'SELECT id FROM reviews WHERE booking_id = $1',
      [bookingId]
    );
    if (existingRes.rows.length > 0) {
      return res.status(409).json({ error: 'You have already reviewed this booking' });
    }

    const insertRes = await db.query(
      `INSERT INTO reviews (booking_id, user_id, trip_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, booking_id, trip_id, rating, comment, created_at`,
      [bookingId, req.user.id, booking.trip_id, parsedRating, comment ? String(comment).trim() : null]
    );

    return res.status(201).json({ review: insertRes.rows[0] });
  } catch (err) {
    console.error('[reviews.createReview]', err.message);
    return res.status(500).json({ error: 'Failed to submit review' });
  }
}

async function getTripReviews(req, res) {
  const { tripId } = req.params;
  try {
    const result = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS passenger_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.trip_id = $1
       ORDER BY r.created_at DESC`,
      [tripId]
    );
    const reviews = result.rows;
    const avg =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length).toFixed(2))
        : null;

    return res.status(200).json({ trip_id: tripId, count: reviews.length, average_rating: avg, reviews });
  } catch (err) {
    console.error('[reviews.getTripReviews]', err.message);
    return res.status(500).json({ error: 'Failed to load trip reviews' });
  }
}

module.exports = { createReview, getTripReviews };
