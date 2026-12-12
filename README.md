

\# EventPulse – Event Ticket Booking System



A full-stack Event Ticket Booking System developed for the Incubyte Software Craftsperson Apprenticeship Assessment.



\## Features



\### User

\- Register and log in.

\- Browse and search events.

\- Filter events.

\- View event details.

\- Book event tickets.

\- View and cancel bookings.

\- Manage user profile.



\### Administrator

\- Admin dashboard.

\- Create and manage events.

\- Role-based access control.



\## Technology Stack



\*\*Frontend:\*\* React, TypeScript, Vite, Tailwind CSS, Axios, React Router.



\*\*Backend:\*\* Node.js, Express, TypeScript, Prisma ORM, JWT, Zod.



\*\*Database:\*\* SQLite.



\*\*Testing:\*\* Vitest, React Testing Library, Supertest, Playwright.



\## Project Structure



\- `backend/` – REST API, Prisma schema, migrations and tests.

\- `frontend/` – React application and end-to-end tests.

\- `screenshots/` – Application screenshots.

\- `test-reports/` – Test reports.

\- `prompts/` – AI prompts and conversation history.



\## Setup



\### Prerequisites

\- Node.js

\- npm

\- Git



\### 1. Install dependencies



```bash

npm --prefix backend install

npm --prefix frontend install

```



\### 2. Configure environment



Copy `.env.example` to `backend/.env` and configure the environment variables.



Create `frontend/.env`:



```env

VITE\_API\_URL=http://localhost:4000/api

```



Use a secure JWT secret and do not commit environment files.



\### 3. Set up the database



```bash

npm --prefix backend run prisma:generate

npm --prefix backend run prisma:migrate

npm --prefix backend run prisma:seed

```



\### 4. Start the application



Terminal 1:



```bash

npm run dev:backend

```



Terminal 2:



```bash

npm run dev:frontend

```



Open http://localhost:5173.



\## Testing



Backend:



```bash

npm --prefix backend test

```



Frontend:



```bash

npm --prefix frontend test

```



End-to-end:



```bash

npm --prefix frontend run test:e2e

```



Build:



```bash

npm run build

```



Lint:



```bash

npm run lint

```



\## Verified Test Results



| Test | Result |

|---|---:|

| Backend tests | 52 passed |

| Frontend tests | 9 passed |

| Playwright E2E | 1 passed |

| Total | 62 passed |

| Backend build | Passed |

| Frontend build | Passed |

| Backend lint | Passed |

| Frontend lint | Passed |



\## Screenshots



The `screenshots/` directory contains:



1\. Home page

2\. Events dashboard

3\. Search and filter

4\. Event details

5\. My bookings

6\. Admin dashboard

7\. Mobile responsive view



\## Database



The application uses SQLite with Prisma ORM. The database schema contains User, Event and Booking models.



\## My AI Usage



AI assistance was used during development for application planning, implementation support, test generation, debugging and documentation.



Generated code and suggested fixes were checked through local builds, automated tests, end-to-end testing and lint checks.



The developer reviewed the implementation and corrected the Playwright test selector after identifying an ambiguous text locator.



The actual AI prompts and conversation history should be included in the `prompts/` directory. Only genuine conversation records should be submitted.



\## Development Approach



The Git history includes a Red/Green Test-Driven Development workflow, with test and implementation commits for authentication, event management, booking and frontend functionality.



\## Submission



Developed for the Incubyte Software Craftsperson Apprenticeship Assessment.