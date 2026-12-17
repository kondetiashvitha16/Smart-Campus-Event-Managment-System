// registrationService.js: the business rules of the project.
// Seats, time clashes, department limits, the waiting list and promotion all live here.
const Event = require("../models/Event");
const Student = require("../models/Student");
const Registration = require("../models/Registration");
const { STATUS } = require("../config/constants");
const { eventsOverlap } = require("../utils/time");
const { badRequest, notFound, conflict } = require("../utils/AppError");
const { logAudit } = require("./auditService");

// ---------- Seats (hard rule 1: no double booking) ----------

// Takes one seat ONLY IF one is free, in a single atomic database step.
// MongoDB checks "confirmedCount < maxSeats" and adds 1 together, so when 10
// requests arrive at once for the last seat, exactly one of them gets it.
async function claimSeat(eventId) {
  const event = await Event.findOneAndUpdate(
    { eventId, isDeleted: false, $expr: { $lt: ["$confirmedCount", "$maxSeats"] } },
    { $inc: { confirmedCount: 1 } },
    { returnDocument: "after" }
  );
  return event !== null; // null = no free seat
}

async function releaseSeat(eventId) {
  await Event.updateOne({ eventId, confirmedCount: { $gt: 0 } }, { $inc: { confirmedCount: -1 } });
}

async function hasFreeSeat(eventId) {
  const event = await Event.findOne({ eventId, isDeleted: false });
  return event.confirmedCount < event.maxSeats;
}

// ---------- Time clash ----------

// Returns the student's Confirmed event that overlaps this event, or null.
// Only Confirmed counts: a student may WAIT for an event that clashes.
async function findClash(studentId, event) {
  const confirmed = await Registration.find({
    studentId, status: STATUS.CONFIRMED, isActive: true, eventId: { $ne: event.eventId }
  });
  if (confirmed.length === 0) return null;

  const otherEvents = await Event.find({ eventId: { $in: confirmed.map(r => r.eventId) }, isDeleted: false });
  return otherEvents.find(other => eventsOverlap(other, event)) || null;
}

// ---------- Department limit (Phase 1 surprise change, off unless set) ----------

function getDeptLimit(event, dept) {
  return event.deptLimits?.get(dept) ?? Infinity; // no value = no limit
}

// ---------- Student ----------

// Finds the student, or creates them on their first registration.
async function getOrCreateStudent({ studentId, name, dept, email }) {
  const existing = await Student.findOne({ studentId, isDeleted: false });

  if (existing) {
    // The same ID can't belong to two different people
    if (name && existing.name.toLowerCase() !== name.trim().toLowerCase()) {
      throw conflict("DUPLICATE", `Student ID ${studentId} already belongs to ${existing.name}`);
    }
    return existing;
  }

  if (!name || !dept || !email) {
    throw badRequest(`Student ${studentId} is new, so name, dept and email are required`);
  }
  try {
    const student = await Student.create({ studentId, name, dept, email });
    await logAudit("students", student._id, "CREATE", null, student);
    return student;
  } catch (error) {
    // Two requests created the same new student at the same moment: use the one that won
    if (error.code === 11000) return Student.findOne({ studentId, isDeleted: false });
    throw error;
  }
}

// ---------- Register ----------

async function registerStudent(input) {
  const studentId = String(input.studentId ?? "").trim();
  const eventId = String(input.eventId ?? "").trim();
  if (!studentId) throw badRequest("studentId is required");
  if (!eventId) throw badRequest("eventId is required");

  const event = await Event.findOne({ eventId, isDeleted: false });
  if (!event) throw notFound(`Event ${eventId} not found`);

  const student = await getOrCreateStudent({ ...input, studentId });

  // 1. Duplicate: already Confirmed or Waiting for this event
  const active = await Registration.findOne({ studentId, eventId, isActive: true });
  if (active) {
    throw conflict("DUPLICATE", `${student.name} is already registered for ${eventId} (${active.status})`);
  }

  // 2. Department limit (counts Confirmed + Waiting)
  const limit = getDeptLimit(event, student.dept);
  if (limit !== Infinity) {
    const used = await Registration.countDocuments({ eventId, dept: student.dept, isActive: true });
    if (used >= limit) {
      throw conflict("DEPT_LIMIT", `${student.dept} has reached its limit of ${limit} for ${eventId}`);
    }
  }

  // 3. Seat or waiting list, with the time-clash rule
  const clash = await findClash(studentId, event);
  let status;

  if (clash) {
    if (await hasFreeSeat(eventId)) {
      // A seat is free but taking it would clash: reject, and record why
      await saveRegistration({ studentId, eventId, dept: student.dept, status: STATUS.REJECTED, reason: "time clash" });
      throw conflict("TIME_CLASH", `${student.name} already has ${clash.eventId} at this time`);
    }
    status = STATUS.WAITING; // full anyway: waiting for a clashing event is allowed
  } else {
    status = (await claimSeat(eventId)) ? STATUS.CONFIRMED : STATUS.WAITING;
  }

  try {
    const registration = await saveRegistration({ studentId, eventId, dept: student.dept, status });
    return { registration, student, event, waitingPosition: await getWaitingPosition(registration) };
  } catch (error) {
    if (status === STATUS.CONFIRMED) await releaseSeat(eventId); // give the seat back
    if (error.code === 11000) throw conflict("DUPLICATE", `${student.name} is already registered for ${eventId}`);
    throw error;
  }
}

async function saveRegistration({ studentId, eventId, dept, status, reason = "" }) {
  const isActive = status === STATUS.CONFIRMED || status === STATUS.WAITING;
  const registration = await Registration.create({ studentId, eventId, dept, status, isActive, reason });
  await logAudit("registrations", registration._id, "CREATE", null, registration);
  return registration;
}

// Place in the queue: 1 = next in line. Order is registeredAt, then _id.
async function getWaitingPosition(registration) {
  if (registration.status !== STATUS.WAITING) return null;
  const waiting = await Registration.find({ eventId: registration.eventId, status: STATUS.WAITING, isActive: true })
    .sort({ registeredAt: 1, _id: 1 }).select("_id");
  return waiting.findIndex(r => r._id.equals(registration._id)) + 1;
}

// ---------- Cancel and promote ----------

async function cancelRegistration(id) {
  // Atomic: only an ACTIVE registration can be cancelled, and only once
  const before = await Registration.findOneAndUpdate(
    { _id: id, isActive: true },
    { $set: { status: STATUS.CANCELLED, isActive: false, cancelledAt: new Date() } },
    { returnDocument: "before" }
  );

  if (!before) {
    const exists = await Registration.exists({ _id: id });
    if (!exists) throw notFound(`Registration ${id} not found`);
    throw conflict("ALREADY_CANCELLED", "This registration is already cancelled or was rejected");
  }

  const after = await Registration.findById(id);
  await logAudit("registrations", id, "UPDATE", before, after);

  let result = { promoted: [], skipped: [] };
  if (before.status === STATUS.CONFIRMED) {
    await releaseSeat(before.eventId); // only a confirmed student frees a seat
    result = await promoteWaitingStudents(before.eventId);
  }

  return { cancelled: before.studentId, eventId: before.eventId, ...result };
}

// Fills free seats from the waiting list, first come first served.
// A student who would get a time clash or break a department limit is SKIPPED
// but stays on the waiting list in the same place.
async function promoteWaitingStudents(eventId) {
  const event = await Event.findOne({ eventId, isDeleted: false });
  const promoted = [];
  const skipped = [];
  if (!event) return { promoted, skipped };

  const waiting = await Registration.find({ eventId, status: STATUS.WAITING, isActive: true })
    .sort({ registeredAt: 1, _id: 1 });

  for (const reg of waiting) {
    if (!(await hasFreeSeat(eventId))) break;

    const limit = getDeptLimit(event, reg.dept);
    const confirmedInDept = limit === Infinity ? 0
      : await Registration.countDocuments({ eventId, dept: reg.dept, status: STATUS.CONFIRMED, isActive: true });
    if (confirmedInDept >= limit || await findClash(reg.studentId, event)) {
      skipped.push(reg.studentId);
      continue;
    }

    if (!(await claimSeat(eventId))) break; // someone else took the seat meanwhile

    const updated = await Registration.findOneAndUpdate(
      { _id: reg._id, status: STATUS.WAITING, isActive: true },
      { $set: { status: STATUS.CONFIRMED, promoted: true } },
      { returnDocument: "after" }
    );
    if (!updated) { await releaseSeat(eventId); continue; } // they cancelled meanwhile

    await logAudit("registrations", reg._id, "UPDATE", reg, updated);
    promoted.push(reg.studentId);
  }

  return { promoted, skipped };
}

module.exports = { registerStudent, cancelRegistration, promoteWaitingStudents, getWaitingPosition };
