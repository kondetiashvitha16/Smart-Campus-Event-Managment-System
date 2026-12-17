// importController.js: POST /import (hard rule 6: migration from Phase 1 LocalStorage)
// Accepts the Phase 1 LocalStorage value { registrations: [...] } as the body.
// Matches on natural keys, so importing the same data twice creates no duplicates.
const Event = require("../models/Event");
const Student = require("../models/Student");
const Registration = require("../models/Registration");
const { STATUS } = require("../config/constants");
const { sendSuccess } = require("../utils/respond");
const { badRequest } = require("../utils/AppError");
const { logAudit } = require("../services/auditService");

// Phase 1 status words -> Phase 2 status words
const STATUS_MAP = {
  "Confirmed": STATUS.CONFIRMED,
  "Promoted to Confirmed": STATUS.CONFIRMED,
  "Waiting": STATUS.WAITING,
  "Waiting List": STATUS.WAITING,
  "Cancelled": STATUS.CANCELLED
};

async function importData(req, res) {
  const list = Array.isArray(req.body) ? req.body : req.body?.registrations;
  if (!Array.isArray(list)) throw badRequest("Send the LocalStorage data: { \"registrations\": [ ... ] }");

  const summary = { studentsCreated: 0, registrationsCreated: 0, skipped: 0, problems: [] };
  const touchedEvents = new Set();

  for (const [index, row] of list.entries()) {
    const studentId = String(row.studentId ?? row.studentID ?? "").trim();
    const eventId = String(row.eventId ?? row.eventID ?? "").trim();
    const status = STATUS_MAP[row.status];
    const where = `row ${index + 1} (${studentId || "no ID"}, ${eventId || "no event"})`;

    if (!studentId || !eventId || !status) {
      summary.skipped++; summary.problems.push(`${where}: missing studentId, eventId or a known status`); continue;
    }
    if (!(await Event.exists({ eventId, isDeleted: false }))) {
      summary.skipped++; summary.problems.push(`${where}: event does not exist`); continue;
    }

    try {
      // Student: natural key = studentId. Create only if new.
      let student = await Student.findOne({ studentId, isDeleted: false });
      if (!student) {
        student = await Student.create({ studentId, name: row.name, dept: row.dept, email: row.email });
        await logAudit("students", student._id, "CREATE", null, student);
        summary.studentsCreated++;
      }

      // Registration: natural key = studentId + eventId + registeredAt
      const registeredAt = row.registeredAt ? new Date(row.registeredAt) : null;
      const sameKey = { studentId, eventId, ...(registeredAt ? { registeredAt } : {}) };
      const isActive = status !== STATUS.CANCELLED;
      if (await Registration.exists(sameKey) || (isActive && await Registration.exists({ studentId, eventId, isActive: true }))) {
        summary.skipped++; continue; // already imported, or already active in the database
      }

      const registration = await Registration.create({
        studentId, eventId, dept: student.dept, status, isActive,
        promoted: row.promoted === true || row.status === "Promoted to Confirmed",
        registeredAt: registeredAt || new Date()
      });
      await logAudit("registrations", registration._id, "CREATE", null, registration);
      summary.registrationsCreated++;
      touchedEvents.add(eventId);
    } catch (error) {
      summary.skipped++;
      summary.problems.push(`${where}: ${error.code === 11000 ? "already exists" : error.message}`);
    }
  }

  // Seat counters must match the confirmed registrations after an import
  for (const eventId of touchedEvents) {
    const confirmed = await Registration.countDocuments({ eventId, status: STATUS.CONFIRMED, isActive: true });
    await Event.updateOne({ eventId }, { confirmedCount: confirmed });
  }

  sendSuccess(res, 200, summary);
}

module.exports = { importData };
