# Bus Sawari — Technical Specification (`SPEC.md`)

> **Status:** Locked v1 Spec (Phase 1 complete — ready for Phase 2 Interactive HTML Mockups)  
> **Repository:** `https://github.com/Sarthak653/bus-sawari.git`  
> **Local Path:** `C:\dev\projects\bus-sawari`  
> **Stack:** PERN (PostgreSQL · Express · React + Vite + Tailwind CSS · Node.js) in JavaScript  
> **Workflow:** Iterative — **12 small vertical slices (~8% each)**, never one-shotted

---

## 1. Project Goals

**Bus Sawari** is a redBus-inspired online bus ticket booking web application built specifically for **Nepal**, supporting intercity travel (e.g., Kathmandu, Pokhara, Chitwan, Lumbini, Butwal, Biratnagar, Dharan, Ilam).

Core goals for v1:
- Allow **Passengers** to search routes with **AD / BS (Bikram Sambat)** date toggle, filter by bus category & amenities, select seats using standardized layouts, lock seats temporarily during checkout, pay via **eSewa / Khalti sandbox** (with simulated fallback for offline tests), download a **QR code PDF e-ticket**, cancel bookings with refund rules, and post trip reviews.
- Allow **Bus Operators** to register/manage their buses using **SOP-standardized seat templates**, define routes with multiple **boarding & dropping points**, create schedules/trips, and view bookings/manifests.
- Allow **Admins** to approve/reject operators, manage cities/amenities/templates, oversee bookings/refunds, and view platform analytics.
- Demonstrate strong engineering rigor for the 5th-semester project: normalized **PostgreSQL schema + ER diagram**, raw **`pg` SQL migrations**, **concurrency-safe seat locking**, **unit & API tests**, and clean **incremental Git history**.

---

## 2. Explicit Non-Goals (Parked for v2)

To keep the 6–10 week scope realistic and clean:
- **Round-trip / return ticket booking in a single checkout** (passengers book outbound and return as separate bookings in v1).
- **Live GPS bus tracking** (v2).
- **Real SMS gateway integration** (v1 logs/simulates notifications in-app & console; optional email stub).
- **Full Nepali (Devanagari) UI translation** (v1 uses English UI with Nepali cities/points and AD/BS date toggle).
- **Custom drag-and-drop seat map builder** (replaced intentionally by SOP-standardized seat templates — see Section 6).

---

## 3. Design System & Visual Direction

### Color Palette
| Token | Hex | Usage |
|---|---|---|
| **Navy** | `#14213D` | Primary dark surface, navbar (scrolled), About/footer sections, primary headings on light backgrounds |
| **Amber** | `#F5A524` | Highlights, ratings/stars, temporarily locked seat indicator, badges, warning states |
| **Teal** | `#0E9F8E` | Primary CTA buttons (`Search`, `Book Now`, `Confirm`), active states, available/selected accents |
| **Cloud** | `#EEF1F7` | Light page backgrounds, cards, form surfaces, subtle borders |
| **Danger Red** *(supporting)* | `#DC2626` | Error states, destructive actions (cancel/delete), sold/unavailable seat indicator |
| **White** *(supporting)* | `#FFFFFF` | Card interiors, text on Navy/Teal/Hero overlays |

### Typography
- **Headings:** `Poppins` — SemiBold (`600`), loaded via Google Fonts
- **Body & UI:** `Inter` — Regular (`400`) / Medium (`500`), loaded via Google Fonts

### Tailwind Theme Tokens (`client/tailwind.config.js`)
```js
colors: {
  navy: '#14213D',
  amber: {
    brand: '#F5A524',
  },
  teal: {
    brand: '#0E9F8E',
  },
  cloud: '#EEF1F7',
},
fontFamily: {
  heading: ['Poppins', 'sans-serif'],
  body: ['Inter', 'sans-serif'],
}
```

### Layout Reference Direction
- **Landing Hero:** Full-bleed scenic highway/bus background with transparent top nav (`Home`, `About`, `Booking`, `Contact`, Teal `Book Now` pill), bold white headline, `Log in` / `Sign Up` pills.
- **About Section:** Navy (`#14213D`) background with two-column bus image and platform copy.
- **Search Strip:** Clean rounded cards for `From`, `To`, `Date` (with AD/BS toggle), `Passengers`, and a prominent Teal `Search` button.
- **Dashboards (Operator/Admin):** Cloud (`#EEF1F7`) background, Navy sidebar/top header, white data cards with crisp borders.

---

## 4. User Roles & Permissions

| Role | Access |
|---|---|
| **Passenger** | Browse/search trips publicly; register/login to lock seats, book tickets, view QR e-tickets, cancel bookings, submit post-trip reviews. |
| **Bus Operator** | Pending Admin approval on signup. Once approved: manage own buses (using SOP templates), assign routes/boarding/dropping points, schedule trips, view trip passenger manifests. |
| **Admin** | Approve/suspend operators, manage cities & seat templates, view all bookings/payments/refunds, view platform summary stats. |

Authentication: **Email + Password (`bcrypt`) + JWT** (`Authorization: Bearer <token>`), role-checked via Express RBAC middleware (`requireAuth`, `requireRole('operator' | 'admin')`).

---

## 5. Core User Flows

### Passenger Flow
1. **Search Trips:** Pick `From` city, `To` city, `Departure Date` (AD/BS toggle synced via `nepali-date-converter` or equivalent), and passenger count.
2. **Browse & Filter:** View matching trips with price, departure/arrival time, operator rating, **bus category** (Tourist, Sofa, AC, Deluxe, HiAce/Micro), and **amenities** (WiFi, Charging Port, AC, Water, Blanket, Reclining).
3. **Select Seats:** View standardized SOP seat map showing real-time statuses: `Available`, `Selected`, `Locked (hold)`, `Booked`. Picking seats triggers a **10-minute temporary seat lock** (countdown timer displayed).
4. **Boarding & Dropping Points:** Choose specific pickup (e.g., Kalanki, Gongabu, Koteshwor) and drop-off points for the trip.
5. **Checkout & Payment:** Review fare summary → submit simulated payment (`Success` / `Fail` / `Timeout` testable in demo mode). Payment layer uses an adapter interface so eSewa/Khalti sandbox can be plugged in later.
6. **QR E-Ticket:** On success, booking moves to `confirmed`, a unique booking code + QR payload is generated, and passenger can view or **download PDF e-ticket**.
7. **Cancellation & Refund:** Passenger can cancel a confirmed booking before departure:
   - `≥ 24 hours` before departure → **80% refund**
   - `6 – 24 hours` before departure → **50% refund**
   - `< 6 hours` before departure → **0% (non-refundable)**
   Seats are immediately released back to `available`.
8. **Post-Trip Reviews:** After trip departure/completion, passengers with a confirmed booking can leave a 1–5 star rating and comment (one review per booking).

### Operator Flow
1. Register as Operator → status starts `pending` until Admin approves.
2. Add buses by choosing an **SOP Seat Template**, category, registration number, and amenities.
3. Create routes with ordered boarding & dropping points (name + offset minutes from departure).
4. Schedule trips (bus + route + departure/arrival timestamps + base fare).
5. View booking manifest & revenue summary for own trips.

### Admin Flow
1. Login to Admin dashboard → view KPIs (total users, active operators, bookings today, gross revenue).
2. Approve or reject pending Bus Operators.
3. Manage cities and inspect/toggle SOP seat templates & amenities.
4. Inspect bookings, cancellations, and simulated refund statuses.

---

## 6. Standardized Seat Layout SOP

Operators follow a standardized onboarding SOP so seat numbers match across all buses of the same type. No custom seat-map builder is needed in v1.

| Template Code | Vehicle Type | Seats | Layout Convention |
|---|---|---|---|
| `STANDARD_2X2_35` | Deluxe / AC / Tourist | 35 | Driver front-right; Left `A1–A16`, Right `B1–B14`, Last row `L1–L5` |
| `SOFA_2X1_27` | Sofa / Luxury | 27 | 2 seats left (`A`), aisle, 1 single seat right (`B`), Last row `L1–L4` |
| `HIACE_14` | HiAce / Micro | 14 | Front passenger `F1`, Rows 1–4 standard micro numbering `M1–M13` |

Each template stores a deterministic JSON/rows definition of `{ seat_code, row, col, side, type }` in `seat_templates` so the frontend renders any bus map accurately from the database.

---

## 7. Architecture & Folder Structure

```text
bus-sawari/
├── SPEC.md
├── docs/
│   ├── er-diagram.md          # Mermaid ER diagram + normalization notes
│   └── sop-seat-layout.md     # Operator onboarding seat numbering SOP
├── mockups/                   # Phase 2 frozen interactive HTML mockups
├── server/
│   ├── src/
│   │   ├── config/            # env & pg pool config
│   │   ├── db/
│   │   │   ├── migrations/    # numbered raw SQL files (001_init.sql, ...)
│   │   │   ├── migrate.js     # simple SQL migration runner
│   │   │   └── seed.js        # Nepal cities, templates, demo users & trips
│   │   ├── middleware/        # auth, rbac, error handler, validation
│   │   ├── modules/           # auth, users, operators, admin, cities, buses, routes, trips, bookings, payments, reviews
│   │   ├── services/
│   │   │   └── paymentAdapter.js  # simulated default + pluggable eSewa/Khalti hook
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                 # Jest + Supertest unit & API integration tests
│   └── package.json
└── client/
    ├── src/
    │   ├── api/               # axios instance & endpoint helpers
    │   ├── components/        # Navbar, Footer, SeatMap, DateToggleADBS, ProtectedRoute, UI primitives
    │   ├── context/           # AuthContext
    │   ├── pages/             # passenger/, operator/, admin/, auth/
    │   ├── utils/             # AD/BS helpers, refund calculator, PDF/QR helpers
    │   └── __tests__/         # Vitest + React Testing Library tests
    ├── tailwind.config.js
    └── package.json
```

### Concurrency & Seat Lock Strategy (PostgreSQL)
- Uses a `seat_locks` table with `expires_at` (`NOW() + INTERVAL '10 minutes'`) and a **unique constraint** on `(trip_id, seat_code)` for active locks, plus a unique partial index or constraint on confirmed `booking_seats (trip_id, seat_code)`.
- Locking and confirming bookings run inside **`BEGIN ... COMMIT` PostgreSQL transactions** with row-level locking (`SELECT ... FOR UPDATE` on expired lock cleanup + conflict check).
- Expired locks (`expires_at <= NOW()`) are ignored by availability queries and pruned cleanly inside lock attempts and a lightweight periodic cleanup job.

---

## 8. Database Schema & ER Diagram

```mermaid
erDiagram
    USERS ||--o| OPERATORS : "owns profile"
    USERS ||--o{ BOOKINGS : "places"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ SEAT_LOCKS : "holds"

    CITIES ||--o{ ROUTES : "origin"
    CITIES ||--o{ ROUTES : "destination"
    CITIES ||--o{ ROUTE_POINTS : "located in"

    OPERATORS ||--o{ BUSES : "operates"
    SEAT_TEMPLATES ||--o{ BUSES : "defines layout"
    BUSES ||--o{ BUS_AMENITIES : "has"
    AMENITIES ||--o{ BUS_AMENITIES : "assigned to"

    ROUTES ||--o{ ROUTE_POINTS : "has boarding/dropping"
    ROUTES ||--o{ TRIPS : "scheduled on"
    BUSES ||--o{ TRIPS : "assigned to"

    TRIPS ||--o{ SEAT_LOCKS : "locks seats"
    TRIPS ||--o{ BOOKINGS : "booked for"
    TRIPS ||--o{ BOOKING_SEATS : "reserves"
    TRIPS ||--o{ REVIEWS : "reviewed on"

    BOOKINGS ||--|{ BOOKING_SEATS : "contains"
    BOOKINGS ||--o{ PAYMENTS : "paid via"
    BOOKINGS ||--o| REVIEWS : "generates"
    ROUTE_POINTS ||--o{ BOOKINGS : "boarding point"
    ROUTE_POINTS ||--o{ BOOKINGS : "dropping point"

    USERS {
        uuid id PK
        string full_name
        string email UK
        string phone
        string password_hash
        enum role "passenger|operator|admin"
        timestamp created_at
    }
    OPERATORS {
        uuid id PK
        uuid user_id FK
        string company_name
        string license_no UK
        enum status "pending|approved|suspended"
        timestamp created_at
    }
    CITIES {
        int id PK
        string name UK
        string province
    }
    SEAT_TEMPLATES {
        int id PK
        string code UK "STANDARD_2X2_35|SOFA_2X1_27|HIACE_14"
        string label
        int total_seats
        jsonb layout_json
    }
    AMENITIES {
        int id PK
        string code UK "wifi|ac|charging|water|blanket|reclining"
        string label
    }
    BUSES {
        uuid id PK
        uuid operator_id FK
        int seat_template_id FK
        string reg_number UK
        enum category "tourist|sofa|ac|deluxe|hiace"
        string name
        boolean is_active
    }
    BUS_AMENITIES {
        uuid bus_id FK
        int amenity_id FK
    }
    ROUTES {
        uuid id PK
        int origin_city_id FK
        int destination_city_id FK
        int distance_km
        int est_duration_min
    }
    ROUTE_POINTS {
        uuid id PK
        uuid route_id FK
        int city_id FK
        enum point_type "boarding|dropping"
        string name
        int offset_minutes
    }
    TRIPS {
        uuid id PK
        uuid bus_id FK
        uuid route_id FK
        timestamp departure_at
        timestamp arrival_at
        numeric fare_npr
        enum status "scheduled|departed|completed|cancelled"
    }
    SEAT_LOCKS {
        uuid id PK
        uuid trip_id FK
        uuid user_id FK
        string seat_code
        timestamp expires_at
        timestamp created_at
    }
    BOOKINGS {
        uuid id PK
        string booking_code UK
        uuid user_id FK
        uuid trip_id FK
        uuid boarding_point_id FK
        uuid dropping_point_id FK
        numeric total_amount_npr
        numeric refund_amount_npr
        enum status "pending|confirmed|cancelled"
        string qr_payload
        timestamp created_at
        timestamp cancelled_at
    }
    BOOKING_SEATS {
        uuid id PK
        uuid booking_id FK
        uuid trip_id FK
        string seat_code
        string passenger_name
        int passenger_age
        enum passenger_gender "male|female|other"
        numeric seat_fare_npr
        enum status "active|cancelled"
    }
    PAYMENTS {
        uuid id PK
        uuid booking_id FK
        string provider "simulated|esewa|khalti"
        string provider_ref
        numeric amount_npr
        enum status "initiated|paid|failed|refunded"
        timestamp created_at
    }
    REVIEWS {
        uuid id PK
        uuid booking_id FK UK
        uuid user_id FK
        uuid trip_id FK
        int rating "1..5"
        text comment
        timestamp created_at
    }
```

---

## 9. Core API Surface (`/api/v1`)

- **Auth:** `POST /auth/register`, `POST /auth/register-operator`, `POST /auth/login`, `GET /auth/me`
- **Public / Passenger:**
  - `GET /cities`, `GET /amenities`, `GET /seat-templates`
  - `GET /trips?from=&to=&date=&passengers=&category=&amenities=`
  - `GET /trips/:tripId` (trip details, boarding/dropping points, template, seat availability)
  - `POST /trips/:tripId/locks` (create/refresh 10-min seat lock)
  - `DELETE /trips/:tripId/locks` (release user's locks)
  - `POST /bookings` (confirm booking + payment adapter inside transaction)
  - `GET /bookings/me`, `GET /bookings/:id`, `POST /bookings/:id/cancel`
  - `POST /bookings/:id/review`, `GET /trips/:tripId/reviews`
- **Operator (`role = operator`, approved):**
  - `GET/POST/PATCH /operator/buses`
  - `GET/POST/PATCH /operator/routes` (+ boarding/dropping points)
  - `GET/POST/PATCH /operator/trips`
  - `GET /operator/trips/:tripId/manifest`
- **Admin (`role = admin`):**
  - `GET /admin/stats`
  - `GET /admin/operators`, `PATCH /admin/operators/:id/status`
  - `GET /admin/bookings`, `POST /admin/cities`

---

## 10. Unit & Integration Testing Strategy

- **Backend (`server/`):** **Jest + Supertest**
  - Unit tests for pure logic: refund tier calculation, AD/BS date helpers (where shared), seat-code validation against SOP templates, JWT/RBAC middleware.
  - Integration tests against a test PostgreSQL DB: auth flows, search filters, **concurrent seat-lock race condition test** (2 users attempting the same seat), booking confirmation rollback on payment failure, cancellation refund math, review eligibility.
- **Frontend (`client/`):** **Vitest + React Testing Library**
  - Component tests for `DateToggleADBS`, `SeatMap` (available/selected/locked/booked states), search form validation, protected route redirects, refund preview display.
- Every slice must include its relevant tests and pass before starting the next slice.

---

## 11. 4-Person Team Split (For Presentation & Viva)

| Member | Layer Ownership | Presentation Scope |
|---|---|---|
| **Member 1** | **Database & Data Modeling** | ER diagram, normalization, SQL migrations (`pg`), SOP seat templates, constraints/indexes, concurrency/transaction design, seed data |
| **Member 2** | **Backend (Express API & Tests)** | REST API architecture, JWT auth & RBAC, seat-lock & expiry logic, booking/refund rules, payment adapter, Jest + Supertest test suite |
| **Member 3** | **Frontend — Passenger Flow** | Landing/Hero & Search (AD/BS toggle), filters & amenities, interactive `SeatMap` + lock countdown timer, boarding/dropping points, checkout, QR PDF e-ticket, reviews |
| **Member 4** | **Frontend — Operator, Admin & Integration** | Auth pages, Operator dashboard (buses, routes, schedules, manifest), Admin dashboard (approvals, KPIs), Axios service layer, protected routes, Vitest UI tests |

---

## 12. Iterative Build Plan (12 Small Slices, ~8% Each)

Each slice maps to its own Git branch (`slice-01-...` to `slice-12-...`), verified and committed before moving to the next. **Never one-shot multiple slices.**

| Slice | % | Milestone | Key Deliverable & Verification |
|---|---|---|---|
| **01** | ~8% | Repo Scaffold & Design Tokens | `server/` + `client/` boilerplate, `.env.example`, Tailwind brand tokens (`#14213D`, `#F5A524`, `#0E9F8E`, `#EEF1F7`), Poppins/Inter fonts, `/api/v1/health` + smoke test |
| **02** | ~8% | DB Schema, Migrations & Seed | SQL migration `001_init.sql`, migration runner, Nepal cities/amenities/SOP seat templates seed, `docs/er-diagram.md` & `docs/sop-seat-layout.md` |
| **03** | ~8% | Auth & RBAC (Backend) | Register (passenger/operator), login, JWT middleware, `/auth/me`, Jest/Supertest auth tests |
| **04** | ~8% | Admin & Operator Core APIs | Operator approval, buses (SOP template validation), routes + boarding/dropping points, trips CRUD, manifest API + tests |
| **05** | ~8% | Public Search & Filters API | `/trips` search by origin/dest/date/passengers/category/amenities, trip detail + seat availability query + tests |
| **06** | ~8% | Seat Lock Engine & Transactions | `POST/DELETE /trips/:id/locks` with 10-min TTL, DB transaction + concurrency race-condition unit/integration test |
| **07** | ~8% | Bookings, eSewa/Khalti Sandbox & Refunds | `POST /bookings` transaction, `paymentAdapter.js` (**eSewa/Khalti sandbox** + simulated fallback for tests), cancellation refund tiers + Jest tests |
| **08** | ~8% | Reviews API & Backend Polish | `POST /bookings/:id/review`, `GET /trips/:id/reviews`, global error handler & validation audit |
| **09** | ~8% | Frontend Auth, Layout & Landing | Hero + Navy About + Search strip matching design system, Navbar/Footer, Login/Signup, `AuthContext`, protected routes |
| **10** | ~8% | Passenger Search & Seat Selection | AD/BS date toggle, trip cards + filters, interactive SOP `SeatMap` with 10-min lock countdown, boarding/dropping points + Vitest tests |
| **11** | ~8% | Checkout, QR PDF E-Ticket & Reviews | Simulated payment UI, booking history, **QR code PDF download**, cancellation refund preview, post-trip review form |
| **12** | ~8% | Operator & Admin Dashboards + Final QA | Operator CRUD & manifest UI, Admin approvals & KPIs, end-to-end manual walkthrough, full test run (`npm test`), README setup guide |

---

## 13. Drift-Check Gate (Phase 4 Rule)

At the end of every slice:
1. Run relevant unit/integration tests and verify the slice works manually.
2. Check changes against `SPEC.md` and the frozen Phase 2 HTML mockups.
3. If scope or architecture drifts meaningfully, **pause**, update `SPEC.md` explicitly with the user, and keep each commit clean and well-scoped.
