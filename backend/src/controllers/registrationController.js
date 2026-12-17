// registrationController.js: /registrations
const Registration = require("../models/Registration");
const Student = require("../models/Student");
const Event = require("../models/Event");
const { STATUS } = require("../config/constants");
const { sendSuccess } = require("../utils/respond");
const service = require("../services/registrationService");

// GET /registrations?eventId=E101&dept=CSE&status=Waiting&studentId=10
async function getRegistrations(req, res) {
  const filter = {};
  if (req.query.eventId) filter.eventId = req.query.eventId;
  if (req.query.dept) filter.dept = req.query.dept;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.studentId) filter.studentId = { $regex: "^" + req.query.studentId.replace(/\D/g, "") };

  // Hide registrations of deleted events (hard rule 4)
  const liveEvents = await Event.find({ isDeleted: false }).select("eventId name");
  filter.eventId = filter.eventId || { $in: liveEvents.map(e => e.eventId) };

  const registrations = await Registration.find(filter).sort({ registeredAt: 1, _id: 1 });

  // Add each student's name, and each waiting student's place in the queue
  const students = await Student.find({ studentId: { $in: registrations.map(r => r.studentId) }, isDeleted: false });
  const nameOf = Object.fromEntries(students.map(s => [s.studentId, s.name]));
  const eventName = Object.fromEntries(liveEvents.map(e => [e.eventId, e.name]));

  const queues = {}; // eventId -> ids of Waiting registrations in order
  const allWaiting = await Registration.find({ status: STATUS.WAITING, isActive: true }).sort({ registeredAt: 1, _id: 1 });
  allWaiting.forEach(r => { (queues[r.eventId] ||= []).push(String(r._id)); });

  const data = registrations.map(r => ({
    ...r.toObject(),
    name: nameOf[r.studentId] || "",
    eventName: eventName[r.eventId] || r.eventId,
    waitingPosition: r.status === STATUS.WAITING ? queues[r.eventId].indexOf(String(r._id)) + 1 : null
  }));

  sendSuccess(res, 200, data);
}

// POST /registrations
async function createRegistration(req, res) {
  const { registration, student, event, waitingPosition } = await service.registerStudent(req.body);
  sendSuccess(res, 201, {
    ...registration.toObject(),
    name: student.name,
    eventName: event.name,
    waitingPosition
  });
}

// PATCH /registrations/:id/cancel
async function cancelRegistration(req, res) {
  const result = await service.cancelRegistration(req.params.id);
  sendSuccess(res, 200, {
    cancelled: result.cancelled,
    skipped: result.skipped,
    promoted: result.promoted[0] || null // one seat freed = at most one student promoted
  });
}

module.exports = { getRegistrations, createRegistration, cancelRegistration };
