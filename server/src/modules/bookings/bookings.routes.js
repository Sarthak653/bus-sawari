const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const {
  createBooking,
  verifyBookingPayment,
  getMyBookings,
  getBookingById,
  cancelBooking,
} = require('./bookings.controller');

const router = express.Router();

router.use(requireAuth);

router.post('/', createBooking);
router.get('/me', getMyBookings);
router.get('/:id', getBookingById);
router.post('/:id/verify-payment', verifyBookingPayment);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
