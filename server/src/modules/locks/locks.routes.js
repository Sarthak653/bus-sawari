const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const { lockSeats, releaseLocks } = require('./locks.controller');

const router = express.Router();

router.post('/trips/:tripId/locks', requireAuth, lockSeats);
router.delete('/trips/:tripId/locks', requireAuth, releaseLocks);

module.exports = router;
