const express = require('express');
const { register, registerOperator, login, me } = require('./auth.controller');
const { requireAuth } = require('../../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/register-operator', registerOperator);
router.post('/login', login);
router.get('/me', requireAuth, me);

module.exports = router;
