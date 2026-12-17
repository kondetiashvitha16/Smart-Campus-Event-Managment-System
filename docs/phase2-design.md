# Phase 2 design

Planned before building the backend.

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

Every URL starts with `/api/v1`. Planned APIs:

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

