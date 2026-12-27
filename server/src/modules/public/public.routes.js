const express = require('express');
const {
  listCities,
  listAmenities,
  listSeatTemplates,
  searchTrips,
  getTripDetail,
} = require('./public.controller');

const router = express.Router();

router.get('/cities', listCities);
router.get('/amenities', listAmenities);
router.get('/seat-templates', listSeatTemplates);
router.get('/trips', searchTrips);
router.get('/trips/:tripId', getTripDetail);

module.exports = router;
