const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const {
  getStats,
  listOperators,
  updateOperatorStatus,
  createCity,
} = require('./admin.controller');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/stats', getStats);
router.get('/operators', listOperators);
router.patch('/operators/:id/status', updateOperatorStatus);
router.post('/cities', createCity);

module.exports = router;
