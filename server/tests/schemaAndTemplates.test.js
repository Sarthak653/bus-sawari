const fs = require('fs');
const path = require('path');
const {
  CITIES,
  AMENITIES,
  SEAT_TEMPLATES,
  SAMPLE_ROUTES,
} = require('../src/db/seedData');

describe('Slice 02 — SQL Migration & Seed Integrity', () => {
  const migrationPath = path.join(
    __dirname,
    '../src/db/migrations/001_init.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  it('defines all 15 normalized core tables in 001_init.sql', () => {
    const expectedTables = [
      'users',
      'operators',
      'cities',
      'seat_templates',
      'amenities',
      'buses',
      'bus_amenities',
      'routes',
      'route_points',
      'trips',
      'seat_locks',
      'bookings',
      'booking_seats',
      'payments',
      'reviews',
    ];

    for (const table of expectedTables) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE ${table}\\s*\\(`, 'i'));
    }
  });

  it('enforces double-booking prevention with unique lock constraint and partial index', () => {
    expect(sql).toMatch(/CONSTRAINT uq_active_seat_lock UNIQUE \(trip_id, seat_code\)/i);
    expect(sql).toMatch(/CREATE UNIQUE INDEX uq_active_booking_seat/i);
    expect(sql).toMatch(/WHERE status = 'active'/i);
  });

  it('provides 3 valid SOP seat templates with exact seat counts and unique codes', () => {
    const expectedCounts = {
      STANDARD_2X2_35: 35,
      SOFA_2X1_27: 27,
      HIACE_14: 14,
    };

    expect(SEAT_TEMPLATES).toHaveLength(3);

    for (const tpl of SEAT_TEMPLATES) {
      expect(tpl.total_seats).toBe(expectedCounts[tpl.code]);
      expect(tpl.layout_json.seats).toHaveLength(tpl.total_seats);

      const codes = tpl.layout_json.seats.map((s) => s.seat_code);
      const uniqueCodes = new Set(codes);
      expect(uniqueCodes.size).toBe(tpl.total_seats);

      for (const seat of tpl.layout_json.seats) {
        expect(seat.row).toBeGreaterThan(0);
        expect(seat.col).toBeGreaterThan(0);
        expect(typeof seat.seat_code).toBe('string');
      }
    }
  });

  it('seeds Nepal cities, amenities, and routes referencing valid cities', () => {
    const cityNames = new Set(CITIES.map((c) => c.name));
    expect(CITIES.length).toBeGreaterThanOrEqual(8);
    expect(AMENITIES.length).toBeGreaterThanOrEqual(5);

    for (const route of SAMPLE_ROUTES) {
      expect(cityNames.has(route.origin)).toBe(true);
      expect(cityNames.has(route.destination)).toBe(true);
      expect(route.origin).not.toBe(route.destination);

      const boarding = route.points.filter((p) => p.point_type === 'boarding');
      const dropping = route.points.filter((p) => p.point_type === 'dropping');
      expect(boarding.length).toBeGreaterThanOrEqual(1);
      expect(dropping.length).toBeGreaterThanOrEqual(1);
    }
  });
});
