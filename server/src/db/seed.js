require('dotenv').config();
const { pool, withTransaction } = require('../config/db');
const { CITIES, AMENITIES, SEAT_TEMPLATES, SAMPLE_ROUTES } = require('./seedData');

async function seed() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Copy server/.env.example to server/.env and configure PostgreSQL.');
  }

  await withTransaction(async (client) => {
    // 1. Seed Cities
    for (const city of CITIES) {
      await client.query(
        `INSERT INTO cities (name, province)
         VALUES ($1, $2)
         ON CONFLICT (name) DO NOTHING`,
        [city.name, city.province]
      );
    }

    // 2. Seed Amenities
    for (const amenity of AMENITIES) {
      await client.query(
        `INSERT INTO amenities (code, label)
         VALUES ($1, $2)
         ON CONFLICT (code) DO NOTHING`,
        [amenity.code, amenity.label]
      );
    }

    // 3. Seed SOP Seat Templates
    for (const tpl of SEAT_TEMPLATES) {
      await client.query(
        `INSERT INTO seat_templates (code, label, total_seats, layout_json)
         VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (code) DO UPDATE
         SET label = EXCLUDED.label,
             total_seats = EXCLUDED.total_seats,
             layout_json = EXCLUDED.layout_json`,
        [tpl.code, tpl.label, tpl.total_seats, JSON.stringify(tpl.layout_json)]
      );
    }

    // 4. Lookup city IDs
    const { rows: cityRows } = await client.query('SELECT id, name FROM cities');
    const cityMap = new Map(cityRows.map((c) => [c.name, c.id]));

    // 5. Seed Sample Routes & Boarding/Dropping Points
    for (const route of SAMPLE_ROUTES) {
      const originId = cityMap.get(route.origin);
      const destId = cityMap.get(route.destination);

      const { rows: routeRows } = await client.query(
        `INSERT INTO routes (origin_city_id, destination_city_id, distance_km, est_duration_min)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (origin_city_id, destination_city_id) DO UPDATE
         SET distance_km = EXCLUDED.distance_km
         RETURNING id`,
        [originId, destId, route.distance_km, route.est_duration_min]
      );
      const routeId = routeRows[0].id;

      // Clear & re-insert points only if none exist yet (idempotent)
      const { rows: existingPoints } = await client.query(
        'SELECT COUNT(*)::int AS count FROM route_points WHERE route_id = $1',
        [routeId]
      );

      if (existingPoints[0].count === 0) {
        for (const pt of route.points) {
          await client.query(
            `INSERT INTO route_points (route_id, city_id, point_type, name, offset_minutes)
             VALUES ($1, $2, $3, $4, $5)`,
            [routeId, cityMap.get(pt.city), pt.point_type, pt.name, pt.offset_minutes]
          );
        }
      }
    }
  });

  console.log('[seed] Seeded cities, amenities, SOP seat templates, and sample routes.');
}

seed()
  .then(async () => {
    await pool.end();
  })
  .catch(async (err) => {
    console.error('[seed] Failed:', err.message);
    await pool.end();
    process.exit(1);
  });
