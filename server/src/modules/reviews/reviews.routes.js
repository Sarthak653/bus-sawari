const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const { createReview, getTripReviews } = require('./reviews.controller');

const router = express.Router();

router.post('/bookings/:id/review', requireAuth, createReview);
router.get('/trips/:tripId/reviews', getTripReviews);

module.exports = router;
