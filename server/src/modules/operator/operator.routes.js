const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const {
  listBuses,
  createBus,
  listTrips,
  createTrip,
  getTripManifest,
} = require('./operator.controller');

const router = express.Router();

router.use(requireAuth, requireRole('operator'));

router.get('/buses', listBuses);
router.post('/buses', createBus);
router.get('/trips', listTrips);
router.post('/trips', createTrip);
router.get('/trips/:tripId/manifest', getTripManifest);

module.exports = router;
