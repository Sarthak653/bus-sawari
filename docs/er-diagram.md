# Bus Sawari — Entity-Relationship Diagram & Schema Notes

> Prepared for **5th Semester Project Presentation & Viva** (Member 1 — Database & Data Modeling)  
> Migration source of truth: [`server/src/db/migrations/001_init.sql`](../server/src/db/migrations/001_init.sql)

## 1. ER Diagram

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
    SEAT_TEMPLATES ||--o{ BUSES : "defines SOP layout"
    BUSES ||--o{ BUS_AMENITIES : "has"
    AMENITIES ||--o{ BUS_AMENITIES : "assigned to"

    ROUTES ||--o{ ROUTE_POINTS : "has boarding/dropping"
    ROUTES ||--o{ TRIPS : "scheduled on"
    BUSES ||--o{ TRIPS : "assigned to"

    TRIPS ||--o{ SEAT_LOCKS : "temporarily locks"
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
        string code UK
        string label
        int total_seats
        jsonb layout_json
    }
    AMENITIES {
        int id PK
        string code UK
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

## 2. Normalization Notes (Up to 3NF)

- **1NF:** Every column is atomic (no comma-separated amenity lists or seat arrays inside `buses` or `bookings`). Repeating groups live in `bus_amenities`, `route_points`, and `booking_seats`.
- **2NF:** Composite primary key join table `bus_amenities(bus_id, amenity_id)` stores no non-key attributes, eliminating partial dependencies.
- **3NF:** Transitive dependencies are separated into lookup tables — `cities`, `amenities`, and `seat_templates` are referenced by ID rather than duplicated strings.

## 3. Double-Booking Prevention & Concurrency Design

1. **`seat_locks` (`UNIQUE (trip_id, seat_code)`):** Only one user can hold an active 10-minute checkout lock per seat on a trip. Expired locks (`expires_at <= NOW()`) are cleaned inside the lock transaction.
2. **Partial Unique Index `uq_active_booking_seat`:**
   ```sql
   CREATE UNIQUE INDEX uq_active_booking_seat
     ON booking_seats (trip_id, seat_code)
     WHERE status = 'active';
   ```
   Guarantees two concurrent transactions can never confirm the same seat twice, while allowing re-booking if a prior booking is `cancelled`.
3. **Check Constraints:** Enforces `origin_city_id <> destination_city_id`, `arrival_at > departure_at`, `fare_npr > 0`, `rating BETWEEN 1 AND 5`, and non-negative monetary values at the database level.

## 4. Key Query Indexes

| Index | Purpose |
|---|---|
| `idx_trips_route_departure` | Fast route + date passenger search |
| `idx_seat_locks_expires_at` | Efficient expired-lock cleanup |
| `idx_bookings_user_id` | Fast "My Bookings" history |
| `idx_route_points_route_type` | Fast boarding/dropping point lookup |
| `idx_reviews_trip_id` | Fast trip/operator rating aggregation |
