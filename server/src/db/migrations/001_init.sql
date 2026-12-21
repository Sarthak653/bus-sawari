-- ============================================================================
-- Bus Sawari — Initial Relational Schema (001_init.sql)
-- PostgreSQL 14+ | Raw SQL Migration (Slice 02)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ENUM types
CREATE TYPE user_role AS ENUM ('passenger', 'operator', 'admin');
CREATE TYPE operator_status AS ENUM ('pending', 'approved', 'suspended');
CREATE TYPE bus_category AS ENUM ('tourist', 'sofa', 'ac', 'deluxe', 'hiace');
CREATE TYPE route_point_type AS ENUM ('boarding', 'dropping');
CREATE TYPE trip_status AS ENUM ('scheduled', 'departed', 'completed', 'cancelled');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled');
CREATE TYPE booking_seat_status AS ENUM ('active', 'cancelled');
CREATE TYPE passenger_gender AS ENUM ('male', 'female', 'other');
CREATE TYPE payment_provider AS ENUM ('simulated', 'esewa', 'khalti');
CREATE TYPE payment_status AS ENUM ('initiated', 'paid', 'failed', 'refunded');

-- 1. USERS
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(25),
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'passenger',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. OPERATORS
CREATE TABLE operators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(160) NOT NULL,
  license_no VARCHAR(80) NOT NULL UNIQUE,
  status operator_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CITIES
CREATE TABLE cities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  province VARCHAR(80) NOT NULL
);

-- 4. SEAT_TEMPLATES (SOP-standardized layouts)
CREATE TABLE seat_templates (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  layout_json JSONB NOT NULL
);

-- 5. AMENITIES
CREATE TABLE amenities (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  label VARCHAR(80) NOT NULL
);

-- 6. BUSES
CREATE TABLE buses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  seat_template_id INTEGER NOT NULL REFERENCES seat_templates(id),
  reg_number VARCHAR(40) NOT NULL UNIQUE,
  category bus_category NOT NULL,
  name VARCHAR(120) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. BUS_AMENITIES (join table)
CREATE TABLE bus_amenities (
  bus_id UUID NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
  amenity_id INTEGER NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (bus_id, amenity_id)
);

-- 8. ROUTES
CREATE TABLE routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  origin_city_id INTEGER NOT NULL REFERENCES cities(id),
  destination_city_id INTEGER NOT NULL REFERENCES cities(id),
  distance_km INTEGER NOT NULL CHECK (distance_km > 0),
  est_duration_min INTEGER NOT NULL CHECK (est_duration_min > 0),
  CONSTRAINT chk_distinct_cities CHECK (origin_city_id <> destination_city_id),
  CONSTRAINT uq_route_pair UNIQUE (origin_city_id, destination_city_id)
);

-- 9. ROUTE_POINTS (multiple boarding/dropping points per route)
CREATE TABLE route_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  city_id INTEGER NOT NULL REFERENCES cities(id),
  point_type route_point_type NOT NULL,
  name VARCHAR(140) NOT NULL,
  offset_minutes INTEGER NOT NULL DEFAULT 0 CHECK (offset_minutes >= 0)
);

-- 10. TRIPS
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_id UUID NOT NULL REFERENCES buses(id),
  route_id UUID NOT NULL REFERENCES routes(id),
  departure_at TIMESTAMPTZ NOT NULL,
  arrival_at TIMESTAMPTZ NOT NULL,
  fare_npr NUMERIC(10, 2) NOT NULL CHECK (fare_npr > 0),
  status trip_status NOT NULL DEFAULT 'scheduled',
  CONSTRAINT chk_trip_times CHECK (arrival_at > departure_at)
);

-- 11. SEAT_LOCKS (10-minute temporary hold during checkout)
CREATE TABLE seat_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_code VARCHAR(12) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_active_seat_lock UNIQUE (trip_id, seat_code)
);

-- 12. BOOKINGS
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code VARCHAR(32) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id),
  trip_id UUID NOT NULL REFERENCES trips(id),
  boarding_point_id UUID NOT NULL REFERENCES route_points(id),
  dropping_point_id UUID NOT NULL REFERENCES route_points(id),
  total_amount_npr NUMERIC(10, 2) NOT NULL CHECK (total_amount_npr >= 0),
  refund_amount_npr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (refund_amount_npr >= 0),
  status booking_status NOT NULL DEFAULT 'pending',
  qr_payload TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

-- 13. BOOKING_SEATS
CREATE TABLE booking_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  trip_id UUID NOT NULL REFERENCES trips(id),
  seat_code VARCHAR(12) NOT NULL,
  passenger_name VARCHAR(120) NOT NULL,
  passenger_age INTEGER CHECK (passenger_age IS NULL OR (passenger_age >= 1 AND passenger_age <= 120)),
  passenger_gender passenger_gender,
  seat_fare_npr NUMERIC(10, 2) NOT NULL CHECK (seat_fare_npr >= 0),
  status booking_seat_status NOT NULL DEFAULT 'active'
);

-- Prevent double-booking the same active seat on a trip
CREATE UNIQUE INDEX uq_active_booking_seat
  ON booking_seats (trip_id, seat_code)
  WHERE status = 'active';

-- 14. PAYMENTS
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  provider payment_provider NOT NULL DEFAULT 'simulated',
  provider_ref VARCHAR(120),
  amount_npr NUMERIC(10, 2) NOT NULL CHECK (amount_npr >= 0),
  status payment_status NOT NULL DEFAULT 'initiated',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. REVIEWS (one post-trip review per confirmed booking)
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  trip_id UUID NOT NULL REFERENCES trips(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Performance Indexes
-- ============================================================================
CREATE INDEX idx_trips_route_departure ON trips (route_id, departure_at);
CREATE INDEX idx_trips_status ON trips (status);
CREATE INDEX idx_seat_locks_expires_at ON seat_locks (expires_at);
CREATE INDEX idx_bookings_user_id ON bookings (user_id);
CREATE INDEX idx_bookings_trip_id ON bookings (trip_id);
CREATE INDEX idx_route_points_route_type ON route_points (route_id, point_type);
CREATE INDEX idx_reviews_trip_id ON reviews (trip_id);
