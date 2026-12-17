// registrationService.js: the business rules of the project.
// Seats, department limits, the waiting list and promotion all live here.
const Event = require("../models/Event");
const Student = require("../models/Student");
const Registration = require("../models/Registration");
const { STATUS } = require("../config/constants");
const { badRequest, notFound, conflict } = require("../utils/AppError");

// ---------- Seats (hard rule 1: no double booking) ----------

// Takes one seat ONLY IF one is free, in a single atomic database step.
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

// ---------- Department limit (Phase 1 surprise change, off unless set) ----------

function getDeptLimit(event, dept) {
  return event.deptLimits?.get(dept) ?? Infinity; // no value = no limit
}

// ---------- Student ----------

// Finds the student, or creates them on their first registration.
async function getOrCreateStudent({ studentId, name, dept, email }) {
  const existing = await Student.findOne({ studentId, isDeleted: false });

  if (existing) {
    if (name && existing.name.toLowerCase() !== name.trim().toLowerCase()) {
      throw conflict("DUPLICATE", `Student ID ${studentId} already belongs to ${existing.name}`);
    }
    return existing;
  }

  if (!name || !dept || !email) {
    throw badRequest(`Student ${studentId} is new, so name, dept and email are required`);
  }
  return Student.create({ studentId, name, dept, email });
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

  // 3. A free seat means Confirmed, otherwise the waiting list
  const status = (await claimSeat(eventId)) ? STATUS.CONFIRMED : STATUS.WAITING;

  try {
    const registration = await Registration.create({ studentId, eventId, dept: student.dept, status, isActive: true });
    return { registration, student, event };
  } catch (error) {
    if (status === STATUS.CONFIRMED) await releaseSeat(eventId); // give the seat back
    throw error;
  }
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
    throw conflict("ALREADY_CANCELLED", "This registration is already cancelled");
  }

  let result = { promoted: [], skipped: [] };
  if (before.status === STATUS.CONFIRMED) {
    await releaseSeat(before.eventId); // only a confirmed student frees a seat
    result = await promoteWaitingStudents(before.eventId);
  }

  return { cancelled: before.studentId, eventId: before.eventId, ...result };
}

// Fills free seats from the waiting list, first come first served.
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
    if (confirmedInDept >= limit) {
      skipped.push(reg.studentId);
      continue;
    }

    if (!(await claimSeat(eventId))) break;

    const updated = await Registration.findOneAndUpdate(
      { _id: reg._id, status: STATUS.WAITING, isActive: true },
      { $set: { status: STATUS.CONFIRMED, promoted: true } },
      { returnDocument: "after" }
    );
    if (!updated) { await releaseSeat(eventId); continue; }

    promoted.push(reg.studentId);
  }

  return { promoted, skipped };
}

module.exports = { registerStudent, cancelRegistration, promoteWaitingStudents };
