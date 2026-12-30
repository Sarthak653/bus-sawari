const express = require('express');
const cors = require('cors');
const authRoutes = require('./modules/auth/auth.routes');
const adminRoutes = require('./modules/admin/admin.routes');
const operatorRoutes = require('./modules/operator/operator.routes');
const publicRoutes = require('./modules/public/public.routes');
const locksRoutes = require('./modules/locks/locks.routes');
const bookingsRoutes = require('./modules/bookings/bookings.routes');
const reviewsRoutes = require('./modules/reviews/reviews.routes');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Health check endpoint (Slice 01)
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'bus-sawari-api',
    timestamp: new Date().toISOString(),
  });
});

// Public catalog & trip search routes (Slice 05)
app.use('/api/v1', publicRoutes);

// Seat lock engine routes (Slice 06)
app.use('/api/v1', locksRoutes);

// Bookings, eSewa sandbox & refund routes (Slice 07)
app.use('/api/v1/bookings', bookingsRoutes);

// Reviews routes (Slice 08)
app.use('/api/v1', reviewsRoutes);

// Auth routes (Slice 03)
app.use('/api/v1/auth', authRoutes);

// Admin & Operator core routes (Slice 04)
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/operator', operatorRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  });
});

module.exports = app;
