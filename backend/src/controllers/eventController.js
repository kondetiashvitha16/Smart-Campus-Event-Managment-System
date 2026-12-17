// eventController.js: CRUD for /events
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { sendSuccess } = require("../utils/respond");
const { badRequest, notFound, conflict } = require("../utils/AppError");
const { logAudit } = require("../services/auditService");
const { promoteWaitingStudents } = require("../services/registrationService");

const EDITABLE = ["name", "venue", "date", "startTime", "endTime", "maxSeats", "deptLimits"];

// Copies only the allowed fields from the request body
function pickEditable(body) {
  const data = {};
  EDITABLE.forEach(field => { if (body[field] !== undefined) data[field] = body[field]; });
  return data;
}

async function findEventOr404(eventId) {
  const event = await Event.findOne({ eventId, isDeleted: false });
  if (!event) throw notFound(`Event ${eventId} not found`);
  return event;
}

// GET /events
async function getEvents(req, res) {
  const events = await Event.find({ isDeleted: false }).sort({ date: 1, startTime: 1 });
  sendSuccess(res, 200, events);
}

// GET /events/:eventId
async function getEvent(req, res) {
  sendSuccess(res, 200, await findEventOr404(req.params.eventId));
}

// POST /events
async function createEvent(req, res) {
  if (!req.body.eventId) throw badRequest("eventId is required");

  const exists = await Event.exists({ eventId: req.body.eventId, isDeleted: false });
  if (exists) throw conflict("DUPLICATE", `Event ${req.body.eventId} already exists`);

  const event = await Event.create({ eventId: req.body.eventId, ...pickEditable(req.body) });
  await logAudit("events", event._id, "CREATE", null, event);
  sendSuccess(res, 201, event);
}

// PATCH /events/:eventId
async function updateEvent(req, res) {
  const event = await findEventOr404(req.params.eventId);
  const before = event.toObject();
  const changes = pickEditable(req.body);

  if (changes.maxSeats !== undefined && changes.maxSeats < event.confirmedCount) {
    throw badRequest(`maxSeats cannot be less than the ${event.confirmedCount} confirmed students`);
  }

  event.set(changes);
  await event.save(); // runs the schema validation
  await logAudit("events", event._id, "UPDATE", before, event);

  // More seats or a higher department limit may let waiting students in
  const { promoted } = await promoteWaitingStudents(event.eventId);
  sendSuccess(res, 200, { event: await findEventOr404(event.eventId), promoted });
}

// DELETE /events/:eventId (soft delete, hard rule 4)
async function deleteEvent(req, res) {
  const event = await findEventOr404(req.params.eventId);

  const active = await Registration.countDocuments({ eventId: event.eventId, isActive: true });
  if (active > 0) {
    throw conflict("EVENT_IN_USE", `${event.eventId} has ${active} active registrations. Cancel them first`);
  }

  const before = event.toObject();
  event.isDeleted = true;
  await event.save();
  await logAudit("events", event._id, "DELETE", before, event);
  sendSuccess(res, 200, { deleted: event.eventId });
}

module.exports = { getEvents, getEvent, createEvent, updateEvent, deleteEvent };
