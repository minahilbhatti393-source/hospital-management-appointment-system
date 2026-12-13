# Hospital Appointment Booking and Management System

Full-stack implementation of the project report, using the same technology stack:

| Layer | Technology |
|---|---|
| Frontend | React.js (Vite), HTML, CSS, JavaScript, React Router |
| Backend | Node.js + Express.js (MVC: models / controllers / routes) |
| Database | MongoDB (Mongoose, ObjectId references) |
| Real-time | Socket.IO (WebSockets) |
| Auth / security | JWT, bcrypt password hashing, role-based authorization, server-side validation |
| Testing / quality | Jest, Supertest, ESLint |
| DevOps | Git, GitHub Actions CI (`.github/workflows/ci.yml`), Docker Compose |

## Run with Docker (easiest)

```bash
docker compose up --build -d
```
- App: http://localhost:5173
- API: http://localhost:5000/api/health

Demo data is seeded on first start:

| Role | Email | Password |
|---|---|---|
| Admin | admin@hospital.com | Admin123! |
| Doctor | ayesha@hospital.com (also bilal@, sana@) | Doctor123! |
| Patient | patient@hospital.com | Patient123! |

## Run without Docker

Requires Node 20+ and a local MongoDB.

```bash
cd backend && cp .env.example .env && npm install && npm run dev
cd frontend && npm install && npm run dev      # new terminal
```

## Tests and lint

```bash
cd backend
npm test        # unit tests (validators) + integration tests (API, MongoDB, WebSocket)
npm run lint    # ESLint
```
Integration tests use an in-memory MongoDB (`mongodb-memory-server`), which downloads a MongoDB binary on the first run (internet needed once).

## Features (mapped to the report)

1. Registration and login (JWT; passwords hashed with bcrypt)
2. Role-based access: patient, doctor, admin
3. Patient profile management (Profile page)
4. Doctor profile create / edit / delete (admin; optional login account per doctor)
5. Browse doctors, filter by specialization
6. Booking from available 30-minute slots generated from the doctor's weekly availability
7. Appointment cancellation (patient, doctor, admin)
8. View / manage appointments: doctors confirm / complete, admin can delete records
9. Real-time notifications via Socket.IO (doctor notified of new bookings, patient of status changes, admin notified)
10. Admin dashboards: manage doctors and users

CRUD entities: **Users, Doctors, Appointments**.

## Data model

- `users`: name, email (unique), password (hash), role, contactNumber
- `doctors`: name, specialization, qualifications, availability [{day, startTime, endTime}], contactNumber, userId (ref users)
- `appointments`: patientId (ref users), doctorId (ref doctors), appointmentDate, appointmentTime, status, reason, slotKey

**Double booking** is prevented by a sparse unique index on `slotKey` (doctor + date + time) that exists only for active appointments; cancelling removes it and frees the slot.
**Deleting linked records** is restricted (409): a doctor/user with appointment history cannot be deleted.

## REST API summary

| Route | Access |
|---|---|
| POST /api/auth/register, /login | public |
| GET/PUT /api/auth/me | logged in |
| GET /api/doctors, /api/doctors/:id, /api/doctors/:id/slots?date=YYYY-MM-DD | public |
| GET /api/doctors/me, PUT /api/doctors/:id/availability | doctor (own) / admin |
| POST/PUT/DELETE /api/doctors | admin |
| GET/POST/PUT/DELETE /api/users | admin |
| GET /api/appointments | scoped to the user's role |
| POST /api/appointments | patient |
| PUT /api/appointments/:id/cancel | patient (own), doctor, admin |
| PUT /api/appointments/:id/status | doctor (own), admin |
| DELETE /api/appointments/:id | admin |

Socket.IO: connect with `io(url, { auth: { token } })`; server emits `notification` events.

## For the report

The report asks for evidence (Jest screenshots, ESLint output, GitHub Actions run, UAT). Run `npm test` and `npm run lint`, push to GitHub, and take screenshots of the real results yourself.
