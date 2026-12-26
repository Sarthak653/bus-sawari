/**
 * Pure seed data & SOP seat template builders for Bus Sawari (Slice 02).
 * Exported separately so unit tests can verify integrity without a live DB.
 */

const CITIES = [
  { name: 'Kathmandu', province: 'Bagmati' },
  { name: 'Pokhara', province: 'Gandaki' },
  { name: 'Chitwan', province: 'Bagmati' },
  { name: 'Lumbini', province: 'Lumbini' },
  { name: 'Butwal', province: 'Lumbini' },
  { name: 'Biratnagar', province: 'Koshi' },
  { name: 'Dharan', province: 'Koshi' },
  { name: 'Ilam', province: 'Koshi' },
  { name: 'Janakpur', province: 'Madhesh' },
  { name: 'Nepalgunj', province: 'Lumbini' },
];

const AMENITIES = [
  { code: 'wifi', label: 'WiFi' },
  { code: 'ac', label: 'AC' },
  { code: 'charging', label: 'Charging Port' },
  { code: 'water', label: 'Water Bottle' },
  { code: 'blanket', label: 'Blanket' },
  { code: 'reclining', label: 'Reclining Seat' },
];

function buildStandard2x2Layout() {
  const seats = [];
  // Rows 1–7: Left A1..A14, Right B1..B14 (28 seats)
  for (let row = 1; row <= 7; row++) {
    const leftStart = (row - 1) * 2 + 1;
    seats.push({ seat_code: `A${leftStart}`, row, col: 1, side: 'left', type: 'window' });
    seats.push({ seat_code: `A${leftStart + 1}`, row, col: 2, side: 'left', type: 'aisle' });
    seats.push({ seat_code: `B${leftStart}`, row, col: 4, side: 'right', type: 'aisle' });
    seats.push({ seat_code: `B${leftStart + 1}`, row, col: 5, side: 'right', type: 'window' });
  }
  // Row 8: Left A15..A16 (2 seats)
  seats.push({ seat_code: 'A15', row: 8, col: 1, side: 'left', type: 'window' });
  seats.push({ seat_code: 'A16', row: 8, col: 2, side: 'left', type: 'aisle' });
  // Row 9 (Last row): L1..L5 (5 seats)
  for (let col = 1; col <= 5; col++) {
    seats.push({ seat_code: `L${col}`, row: 9, col, side: 'back', type: 'back' });
  }
  return { columns: 5, rows: 9, aisle_col: 3, seats };
}

function buildSofa2x1Layout() {
  const seats = [];
  // Rows 1–7: Left A1..A14, Right single sofa B1..B7 (21 seats)
  for (let row = 1; row <= 7; row++) {
    const leftStart = (row - 1) * 2 + 1;
    seats.push({ seat_code: `A${leftStart}`, row, col: 1, side: 'left', type: 'window' });
    seats.push({ seat_code: `A${leftStart + 1}`, row, col: 2, side: 'left', type: 'aisle' });
    seats.push({ seat_code: `B${row}`, row, col: 4, side: 'right', type: 'sofa_single' });
  }
  // Row 8: Left A15..A16 (2 seats)
  seats.push({ seat_code: 'A15', row: 8, col: 1, side: 'left', type: 'window' });
  seats.push({ seat_code: 'A16', row: 8, col: 2, side: 'left', type: 'aisle' });
  // Row 9 (Last row): L1..L4 (4 seats)
  for (let col = 1; col <= 4; col++) {
    seats.push({ seat_code: `L${col}`, row: 9, col, side: 'back', type: 'back' });
  }
  return { columns: 4, rows: 9, aisle_col: 3, seats };
}

function buildHiace14Layout() {
  const seats = [
    // Row 1: Front passenger beside driver
    { seat_code: 'F1', row: 1, col: 1, side: 'front', type: 'window' },
    // Row 2
    { seat_code: 'M1', row: 2, col: 1, side: 'left', type: 'window' },
    { seat_code: 'M2', row: 2, col: 2, side: 'center', type: 'aisle' },
    { seat_code: 'M3', row: 2, col: 4, side: 'right', type: 'window' },
    // Row 3
    { seat_code: 'M4', row: 3, col: 1, side: 'left', type: 'window' },
    { seat_code: 'M5', row: 3, col: 2, side: 'center', type: 'aisle' },
    { seat_code: 'M6', row: 3, col: 4, side: 'right', type: 'window' },
    // Row 4
    { seat_code: 'M7', row: 4, col: 1, side: 'left', type: 'window' },
    { seat_code: 'M8', row: 4, col: 2, side: 'center', type: 'aisle' },
    { seat_code: 'M9', row: 4, col: 4, side: 'right', type: 'window' },
    // Row 5 (Back bench)
    { seat_code: 'M10', row: 5, col: 1, side: 'back', type: 'back' },
    { seat_code: 'M11', row: 5, col: 2, side: 'back', type: 'back' },
    { seat_code: 'M12', row: 5, col: 3, side: 'back', type: 'back' },
    { seat_code: 'M13', row: 5, col: 4, side: 'back', type: 'back' },
  ];
  return { columns: 4, rows: 5, aisle_col: 3, seats };
}

const SEAT_TEMPLATES = [
  {
    code: 'STANDARD_2X2_35',
    label: 'Standard 2x2 Seater (Deluxe / AC / Tourist)',
    total_seats: 35,
    layout_json: buildStandard2x2Layout(),
  },
  {
    code: 'SOFA_2X1_27',
    label: 'Sofa 2x1 Luxury Coach',
    total_seats: 27,
    layout_json: buildSofa2x1Layout(),
  },
  {
    code: 'HIACE_14',
    label: 'HiAce / Micro 14-Seater',
    total_seats: 14,
    layout_json: buildHiace14Layout(),
  },
];

const SAMPLE_ROUTES = [
  {
    origin: 'Kathmandu',
    destination: 'Pokhara',
    distance_km: 200,
    est_duration_min: 420,
    points: [
      { city: 'Kathmandu', point_type: 'boarding', name: 'Koteshwor Chowk', offset_minutes: 0 },
      { city: 'Kathmandu', point_type: 'boarding', name: 'Gongabu Bus Park', offset_minutes: 20 },
      { city: 'Kathmandu', point_type: 'boarding', name: 'Kalanki', offset_minutes: 45 },
      { city: 'Pokhara', point_type: 'dropping', name: 'Prithvi Chowk', offset_minutes: 400 },
      { city: 'Pokhara', point_type: 'dropping', name: 'Tourist Bus Park, Lakeside', offset_minutes: 420 },
    ],
  },
  {
    origin: 'Kathmandu',
    destination: 'Chitwan',
    distance_km: 155,
    est_duration_min: 330,
    points: [
      { city: 'Kathmandu', point_type: 'boarding', name: 'Sorhakhutte', offset_minutes: 0 },
      { city: 'Kathmandu', point_type: 'boarding', name: 'Kalanki', offset_minutes: 30 },
      { city: 'Chitwan', point_type: 'dropping', name: 'Pulchowk, Narayangadh', offset_minutes: 305 },
      { city: 'Chitwan', point_type: 'dropping', name: 'Sauraha Tourist Stop', offset_minutes: 330 },
    ],
  },
  {
    origin: 'Pokhara',
    destination: 'Butwal',
    distance_km: 155,
    est_duration_min: 300,
    points: [
      { city: 'Pokhara', point_type: 'boarding', name: 'Prithvi Chowk', offset_minutes: 0 },
      { city: 'Butwal', point_type: 'dropping', name: 'Butwal Bus Park', offset_minutes: 300 },
    ],
  },
];

module.exports = {
  CITIES,
  AMENITIES,
  SEAT_TEMPLATES,
  SAMPLE_ROUTES,
};
