// reportController.js: GET /reports/events (hard rule 8: aggregation pipeline)
const Registration = require("../models/Registration");
const Event = require("../models/Event");
const { sendSuccess } = require("../utils/respond");

// Confirmed and waiting counts for every event, split by department.
// All the counting happens inside MongoDB.
async function eventReport(req, res) {
  const liveEvents = await Event.find({ isDeleted: false }).select("eventId");

  const rows = await Registration.aggregate([
    // Stage 1: only registrations of live events
    { $match: { eventId: { $in: liveEvents.map(e => e.eventId) } } },

    // Stage 2: count per event + status + department
    { $group: { _id: { eventId: "$eventId", status: "$status", dept: "$dept" }, count: { $sum: 1 } } },

    // Stage 3: one row per event, with totals and the department breakdown
    { $group: {
      _id: "$_id.eventId",
      confirmed: { $sum: { $cond: [{ $eq: ["$_id.status", "Confirmed"] }, "$count", 0] } },
      waiting: { $sum: { $cond: [{ $eq: ["$_id.status", "Waiting"] }, "$count", 0] } },
      cancelled: { $sum: { $cond: [{ $eq: ["$_id.status", "Cancelled"] }, "$count", 0] } },
      byDept: { $push: { status: "$_id.status", dept: "$_id.dept", count: "$count" } }
    } },

    // Stage 4: bring in the event's name, seats and time
    { $lookup: { from: "events", localField: "_id", foreignField: "eventId", as: "event",
      pipeline: [{ $match: { isDeleted: false } }] } },
    { $unwind: "$event" },

    // Stage 5: the final shape
    { $project: {
      _id: 0,
      eventId: "$_id",
      name: "$event.name",
      startTime: "$event.startTime",
      endTime: "$event.endTime",
      maxSeats: "$event.maxSeats",
      confirmed: 1,
      waiting: 1,
      cancelled: 1,
      available: { $subtract: ["$event.maxSeats", "$confirmed"] },
      occupancy: { $round: [{ $multiply: [{ $divide: ["$confirmed", "$event.maxSeats"] }, 100] }, 0] },
      confirmedByDept: { $filter: { input: "$byDept", cond: { $eq: ["$$this.status", "Confirmed"] } } },
      waitingByDept: { $filter: { input: "$byDept", cond: { $eq: ["$$this.status", "Waiting"] } } }
    } },
    { $sort: { eventId: 1 } }
  ]);

  // Events with no registrations at all still appear, with zeros
  const all = await Event.find({ isDeleted: false }).sort({ eventId: 1 });
  const report = all.map(event => rows.find(r => r.eventId === event.eventId) || {
    eventId: event.eventId, name: event.name, startTime: event.startTime, endTime: event.endTime,
    maxSeats: event.maxSeats, confirmed: 0, waiting: 0, cancelled: 0,
    available: event.maxSeats, occupancy: 0, confirmedByDept: [], waitingByDept: []
  });

  // Department lists: [{ dept, count }] sorted by department name
  report.forEach(r => {
    r.confirmedByDept = r.confirmedByDept.map(({ dept, count }) => ({ dept, count })).sort((a, b) => a.dept.localeCompare(b.dept));
    r.waitingByDept = r.waitingByDept.map(({ dept, count }) => ({ dept, count })).sort((a, b) => a.dept.localeCompare(b.dept));
  });

  // Totals for all events, also counted by MongoDB
  const [counts] = await Registration.aggregate([
    { $match: { eventId: { $in: liveEvents.map(e => e.eventId) }, isActive: true } },
    { $group: {
      _id: null,
      confirmed: { $sum: { $cond: [{ $eq: ["$status", "Confirmed"] }, 1, 0] } },
      waiting: { $sum: { $cond: [{ $eq: ["$status", "Waiting"] }, 1, 0] } }
    } }
  ]);
  const totals = { events: liveEvents.length, confirmed: counts?.confirmed || 0, waiting: counts?.waiting || 0 };

  sendSuccess(res, 200, { totals, events: report });
}

module.exports = { eventReport };
