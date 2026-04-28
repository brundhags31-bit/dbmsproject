# Smart Library Management System

Full-stack web application for managing a modern library with role-based access, borrowing/reservations, analytics, and smart features.

## Tech Stack

- Frontend: React + Vite + CSS
- Backend: Node.js + Express
- Database: PostgreSQL

## Project Structure

- `backend/` - API server, SQL scripts, and business logic
- `frontend/` - React user interface

## ER Diagram (Description)

```mermaid
erDiagram
    USERS ||--o{ BORROW_RECORDS : borrows
    USERS ||--o{ RESERVATIONS : makes
    USERS ||--o{ REVIEWS : writes
    AUTHORS ||--o{ BOOKS : writes
    CATEGORIES ||--o{ BOOKS : classifies
    BOOKS ||--o{ BORROW_RECORDS : appears_in
    BOOKS ||--o{ RESERVATIONS : reserved_in
    BOOKS ||--o{ REVIEWS : reviewed_in

    USERS {
      int id PK
      varchar full_name
      varchar email
      varchar password_hash
      varchar role
      int points
      timestamp created_at
    }
    AUTHORS {
      int id PK
      varchar name
      text bio
    }
    CATEGORIES {
      int id PK
      varchar name
    }
    BOOKS {
      int id PK
      varchar title
      int author_id FK
      int category_id FK
      int total_copies
      int available_copies
      int popularity_score
      varchar mood_tag
      varchar qr_code_value
    }
    BORROW_RECORDS {
      int id PK
      int user_id FK
      int book_id FK
      date borrow_date
      date due_date
      date return_date
      numeric fine_amount
      varchar status
    }
    RESERVATIONS {
      int id PK
      int user_id FK
      int book_id FK
      int queue_position
      varchar status
      timestamp created_at
      timestamp fulfilled_at
    }
    REVIEWS {
      int id PK
      int user_id FK
      int book_id FK
      int rating
      text review_text
      timestamp created_at
    }
```

## Normalization (Up to 3NF)

1. **1NF**: All attributes are atomic (no repeating groups).
2. **2NF**: Non-key attributes depend on full primary keys. Junction-like behavior is handled through `borrow_records` and `reservations`.
3. **3NF**: No transitive dependencies:
   - Author details are stored in `authors`, not in `books`.
   - Category details are stored in `categories`.
   - User profile/role stays in `users`, while activity entries stay in transactional tables.

## Features Implemented

- Registration/login with JWT (Admin + Student roles)
- CRUD for books (admin controls mutating endpoints)
- Search by title/author/category
- Borrow and return workflows
- Reservation queue with auto-promotion
- AI-style recommendations from borrowing history
- Availability prediction based on average return delays
- Gamification points + leaderboard
- Mood-based finder
- Dynamic late fee rules (trigger/procedure)
- Reading analytics endpoints
- QR code value generation for issue/return flow
- Voice search in frontend (Web Speech API)
- Popularity heatmap view in frontend
- Dark/light mode toggle

## Setup

### 1) Database

Create a PostgreSQL database, then run:

- `backend/sql/schema.sql`
- `backend/sql/procedures.sql`
- `backend/sql/sample_data.sql`

### 2) Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

### 3) Frontend

```bash
cd frontend
npm install
npm run dev
```

## SQL Deliverables Included

- DDL: `schema.sql` (+ example ALTER and DROP statements)
- DML: `sample_data.sql` (INSERT/UPDATE/DELETE/SELECT with joins)
- Stored procedures/functions: `procedures.sql` (`issue_book`, `return_book`)
- Trigger: dynamic fine calculation + availability/queue updates

