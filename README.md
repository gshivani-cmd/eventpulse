# EventPulse – Event Ticket Booking System

A full-stack event ticket booking platform that allows users to discover events, book tickets, manage reservations and handle event administration.

**Live Application:** https://event-ticket-booking-frontend-phi.vercel.app/

**Backend API:** https://event-ticket-booking-api-1vjs.onrender.com/

**GitHub Repository:** https://github.com/gshivani-cmd/eventpulse

## Features

### User
- User registration and login.
- Browse and search events.
- Filter events.
- View event details.
- Book event tickets.
- View booking history.
- Cancel bookings.
- Manage user profile.

### Administrator
- Admin dashboard.
- Create and manage events.
- Role-based access control.

## Technology Stack

**Frontend:** React, TypeScript, Vite, Tailwind CSS, Axios, React Router.

**Backend:** Node.js, Express, TypeScript, Prisma ORM, JWT, Zod.

**Database:**
- SQLite for local development.
- PostgreSQL (Neon) for production.

**Testing:** Vitest, React Testing Library, Supertest, Playwright.

**Deployment:**
- Frontend: Vercel.
- Backend: Render.
- Production database: Neon PostgreSQL.

## Project Structure

- `backend/` – REST API, Prisma schemas, migrations and tests.
- `frontend/` – React application and end-to-end tests.
- `screenshots/` – Application screenshots.
- `test-reports/` – Test reports.
- `prompts/` – AI prompts and development history.

## Local Setup

### Prerequisites
- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/gshivani-cmd/incubyte-event-ticket-booking.git
cd incubyte-event-ticket-booking
```

### 2. Install dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure environment variables

Copy `.env.example` to `backend/.env` and configure the required backend environment variables.

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:4000/api
```

Use a secure JWT secret. Never commit actual environment files or database credentials.

### 4. Set up the local database

The default local database uses SQLite.

```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate
npm --prefix backend run prisma:seed
```

### 5. Start the application

Terminal 1:

```bash
npm run dev:backend
```

Terminal 2:

```bash
npm run dev:frontend
```

Open http://localhost:5173.

## Production Deployment

### Frontend – Vercel
https://event-ticket-booking-frontend-phi.vercel.app/

### Backend – Render
https://event-ticket-booking-api-1vjs.onrender.com/

### Database – Neon PostgreSQL

The production backend uses PostgreSQL hosted on Neon. PostgreSQL-specific Prisma schema and