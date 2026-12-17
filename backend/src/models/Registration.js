// Registration.js: one document each time a student registers for an event
const mongoose = require("mongoose");
const { DEPARTMENTS, STATUS } = require("../config/constants");

const registrationSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  eventId: { type: String, required: true },
  dept: { type: String, required: true, enum: DEPARTMENTS }, // copied from the student, for reports

  status: { type: String, required: true, enum: Object.values(STATUS) },
  // true while Confirmed or Waiting. Cancelled and Rejected registrations are not active.
  isActive: { type: Boolean, required: true },
  promoted: { type: Boolean, default: false }, // moved up from the waiting list
  reason: { type: String, default: "" },       // why it was rejected, e.g. "time clash"

  // Waiting-list order = registeredAt, then _id (first come, first served)
  registeredAt: { type: Date, required: true, default: Date.now },
  cancelledAt: { type: Date }
}, { timestamps: true });

// A student can have only ONE active registration per event (hard rule 7: unique index).
// Partial: cancelled or rejected ones don't count, so a student can register again later.
registrationSchema.index(
  { studentId: 1, eventId: 1 },
  { unique: true, partialFilterExpression: { isActive: true }, name: "unique_active_student_event" }
);

// Query index: "all Waiting students of E101" is the most frequent query (hard rule 7)
registrationSchema.index({ eventId: 1, status: 1 }, { name: "event_status" });

module.exports = mongoose.model("Registration", registrationSchema);
