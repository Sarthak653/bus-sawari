# Bus Sawari — Standardized Seat Layout SOP

> **Operator Onboarding Standard Operating Procedure (SOP)**  
> All buses onboarded onto **Bus Sawari** must follow one of the three standardized seat numbering templates below so passengers experience consistent seat locations across every operator in Nepal.

## 1. Numbering Rules

- **Driver Side:** Front-right (standard Nepal right-hand drive).
- **Left Side (`A` series):** Odd numbers = **Window**, Even numbers = **Aisle** (front to back).
- **Right Side (`B` series):** Standard 2x2 has window/aisle pairs; Sofa 2x1 has single luxury seats (`B1–B7`).
- **Back Row (`L` series):** Numbered left-to-right (`L1, L2, ...`).
- **HiAce / Micro:** Front passenger beside driver is `F1`; cabin seats are `M1–M13`.

---

## 2. Template 1: `STANDARD_2X2_35` (35 Seats — Deluxe / AC / Tourist)

```text
  [ ENTRY ]                         [ DRIVER ]
  -------------------------------------------
  Row 1:  [ A1 ] [ A2 ]   |   [ B1 ] [ B2 ]
  Row 2:  [ A3 ] [ A4 ]   |   [ B3 ] [ B4 ]
  Row 3:  [ A5 ] [ A6 ]   |   [ B5 ] [ B6 ]
  Row 4:  [ A7 ] [ A8 ]   |   [ B7 ] [ B8 ]
  Row 5:  [ A9 ] [ A10]   |   [ B9 ] [ B10]
  Row 6:  [ A11] [ A12]   |   [ B11] [ B12]
  Row 7:  [ A13] [ A14]   |   [ B13] [ B14]
  Row 8:  [ A15] [ A16]   |
  Row 9:  [ L1 ] [ L2 ] [ L3 ] [ L4 ] [ L5 ]
```

---

## 3. Template 2: `SOFA_2X1_27` (27 Seats — Sofa / Luxury Coach)

```text
  [ ENTRY ]                         [ DRIVER ]
  -------------------------------------------
  Row 1:  [ A1 ] [ A2 ]   |          [ B1 ]
  Row 2:  [ A3 ] [ A4 ]   |          [ B2 ]
  Row 3:  [ A5 ] [ A6 ]   |          [ B3 ]
  Row 4:  [ A7 ] [ A8 ]   |          [ B4 ]
  Row 5:  [ A9 ] [ A10]   |          [ B5 ]
  Row 6:  [ A11] [ A12]   |          [ B6 ]
  Row 7:  [ A13] [ A14]   |          [ B7 ]
  Row 8:  [ A15] [ A16]   |
  Row 9:  [ L1 ] [ L2 ] [ L3 ]       [ L4 ]
```

---

## 4. Template 3: `HIACE_14` (14 Seats — HiAce / Micro)

```text
  [ F1 ]                            [ DRIVER ]
  -------------------------------------------
  Row 2:  [ M1 ] [ M2 ]              [ M3 ]
  Row 3:  [ M4 ] [ M5 ]              [ M6 ]
  Row 4:  [ M7 ] [ M8 ]              [ M9 ]
  Row 5:  [ M10] [ M11] [ M12]       [ M13]
```

## 5. Why Standardized Templates?

- Eliminates inconsistent hand-drawn charts across Nepali bus operators.
- Allows deterministic `JSONB` seat rendering in React from `seat_templates`.
- Enables strict server-side seat-code validation before creating a `seat_lock` or `booking_seat`.
