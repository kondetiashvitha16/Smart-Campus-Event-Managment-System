# Smart Campus Event Management (Phase 2)

Team ABC's project for the HCL Full-Stack Team Challenge, Phase 2 (Project 1).

Phase 1 kept everything in the browser's LocalStorage. Phase 2 moves the data to **MongoDB** and the business rules to an **Express** server. The browser checks forms, calls the API with `fetch` and shows the results.

**Stack:** HTML5, CSS3, Bootstrap 5, JavaScript (ES6+), Node.js, Express, MongoDB, Mongoose. No frontend framework, no login.

## Setup

You need Node.js 20 or newer and MongoDB (local or Atlas).

```
cd backend
copy .env.example .env      (macOS/Linux: cp .env.example .env)
npm install
npm run seed                 resets the database to the sample data
npm start                    http://localhost:5000
```

Open **http://localhost:5000** in the browser. The Express server serves the frontend too.

To use Atlas, change `MONGO_URI` in `.env` to your Atlas connection string.

| Command | What it does |
|---|---|
| `npm start` | Starts the server |
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm run seed` | Resets the database to the PDF's sample data. The only action that erases records |
| `npm run check` | Runs the PDF's 5 steps and the hard-rule tests (server must be running; run `npm run seed` first and after) |
| `npm run same-time-test` | 10 students request the only seat of a new 1-seat event at once. Expected: 1 Confirmed, 9 Waiting |
| `npm run explain` | The same query without and with the `eventId + status` index |

## Project rules

| Event | Time | Seats |
|---|---|---|
| E101 Hackathon | 10:00–13:00 | 3 |
| E102 AI Workshop | 12:00–14:00 | 2 |
| E103 Web Development | 14:00–16:00 | 4 |

- A student can't be **Confirmed** in two events whose times overlap. Back-to-back events (14:00 end, 14:00 start) don't clash.
- A student **may wait** for an event that clashes.
- If a seat is free but taking it would clash, the request is rejected with `409 TIME_CLASH`.
- When a confirmed student cancels, the **first waiting student with no clash** is promoted. Skipped students keep their place.
- Each waiting student's position is shown (Waiting #1, #2…).
- The Phase 1 department limit still works (Department limits page), but is switched off for the sample data.

## API

Every URL starts with `/api/v1`.

| Method | URL | What it does | Success |
|---|---|---|---|
| GET | `/events` | All events | 200 |
| GET | `/events/:eventId` | One event, e.g. `/events/E101` | 200 |
| POST | `/events` | Create an event | 201 |
| PATCH | `/events/:eventId` | Change seats, time, name, venue or department limits | 200 |
| DELETE | `/events/:eventId` | Soft delete (only if it has no active registrations) | 200 |
| GET | `/registrations` | All registrations. Filters: `?eventId=E101&dept=CSE&status=Waiting&studentId=10` | 200 |
| POST | `/registrations` | Register a student. Body: `studentId, eventId`, plus `name, dept, email` for a new student | 201 |
| PATCH | `/registrations/:id/cancel` | Cancel, then promote the first waiting student with no clash | 200 |
| GET | `/reports/events` | Confirmed and waiting counts by event and department (aggregation pipeline) | 200 |
| GET | `/auditlogs?recordId=...` | History of one record | 200 |
| POST | `/import` | Migrate Phase 1 LocalStorage data: `{ "registrations": [...] }` | 200 |

POST requests accept an optional `Idempotency-Key` header. Sending the same key again returns the first response and creates nothing.

**Responses**

```
Success: { "success": true, "data": ... }
Error:   { "success": false, "error": { "code": "...", "message": "..." } }
```

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing or invalid input |
| 404 | `NOT_FOUND` | Wrong event or registration id, unknown URL |
| 409 | `DUPLICATE` | Already registered, Student ID belongs to someone else, event ID taken |
| 409 | `TIME_CLASH` | A free seat would clash with the student's confirmed event |
| 409 | `ALREADY_CANCELLED` | Cancelling twice |
| 409 | `DEPT_LIMIT` | Department limit reached (only when a limit is set) |
| 409 | `EVENT_IN_USE` | Deleting an event that still has active registrations |
| 500 | `SERVER_ERROR` | Anything unexpected (logged with its stack trace) |

## Database design

| Collection | Main fields | Indexes |
|---|---|---|
| `events` | eventId, name, venue, date, startTime, endTime, maxSeats, confirmedCount, deptLimits, isDeleted | unique `eventId` (where not deleted) |
| `students` | studentId, name, dept, email, isDeleted | unique `studentId` (where not deleted) |
| `registrations` | studentId, eventId, dept, status, isActive, promoted, reason, registeredAt | unique `studentId + eventId` where `isActive: true`; query index `eventId + status` |
| `auditlogs` | collectionName, recordId, action, oldValue, newValue, time | `recordId + time` |
| `idempotencykeys` | key, method, path, state, statusCode, body | unique `key` |

Status values: `Confirmed`, `Waiting`, `Cancelled`, `Rejected`. Only Confirmed and Waiting are active.

## How the hard rules are met

| # | Rule | Where |
|---|---|---|
| 1 | No double booking | `claimSeat()` in `registrationService.js`: one atomic `findOneAndUpdate` takes a seat only while `confirmedCount < maxSeats` |
| 2 | Safe retries | `middleware/idempotency.js` with the unique index on `idempotencykeys.key` |
| 3 | Audit trail | `services/auditService.js`, called on every create, update and delete |
| 4 | Soft delete | `isDeleted: true` on events and students; lists and reports leave them out |
| 5 | Central error handling | `middleware/errorHandler.js`; every error is logged to the console and `logs/app.log` |
| 6 | Migration | `POST /import`; matches on studentId + eventId + registeredAt, so importing twice adds nothing |
| 7 | Indexes | in the models; compare with `npm run explain` |
| 8 | Reports | `controllers/reportController.js`, aggregation pipeline with `$group`, `$lookup`, `$project` |

## Folders

```
backend/
  server.js              starts the app
  src/app.js             Express app: middleware, static frontend, /api/v1 routes
  src/config/            database connection, constants
  src/models/            Mongoose schemas and indexes
  src/routes/            URL -> controller
  src/controllers/       reads the request, sends the response
  src/services/          business rules (seats, clash, waiting list), audit
  src/middleware/        logging, idempotency, 404, errors
  src/utils/             error class, logger, time helpers
  scripts/               seed, checks, same-time test, explain
frontend/                the 5 pages (HTML, CSS, Bootstrap, JavaScript)
postman/                 Postman collection
```

## Postman

Import `postman/SmartCampusEvents.postman_collection.json`. Run `npm run seed`, then the folder **1. PDF sample steps** in order.

## Team ABC

- Battu Rekha (CSE-CS), 23R11A6206
- Kondenti Ashvitha (CSE-CS), 23R11A6224
- Kunchala Shiva Ram (CSE), 23R11A05Q8
- Kurremula Vaishnavi (CSE), 23R11A05Q9
