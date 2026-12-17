// Event.js: one document per campus event
const mongoose = require("mongoose");
const { toMinutes } = require("../utils/time");

const eventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, trim: true, match: [/^E\d{3}$/, "eventId must look like E101"] },
  name: { type: String, required: true, trim: true, minlength: 2 },
  venue: { type: String, trim: true, default: "" },
  date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"] },
  startTime: { type: String, required: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, "startTime must be HH:MM"] },
  endTime: { type: String, required: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, "endTime must be HH:MM"] },
  maxSeats: { type: Number, required: true, min: [1, "maxSeats must be at least 1"], validate: Number.isInteger },

  // How many seats are taken. Changed only with atomic $inc, so two requests
  // at the same moment can never both take the last seat (hard rule 1).
  confirmedCount: { type: Number, default: 0, min: 0 },

  // Phase 1 surprise change: { CSE: 2 } means at most 2 CSE students. Empty = switched off.
  deptLimits: { type: Map, of: Number, default: {} },

  isDeleted: { type: Boolean, default: false } // soft delete (hard rule 4)
}, { timestamps: true });

// An event must end after it starts
eventSchema.pre("validate", function () {
  if (this.startTime && this.endTime && toMinutes(this.endTime) <= toMinutes(this.startTime)) {
    this.invalidate("endTime", "endTime must be after startTime");
  }
});

// Unique eventId among events that are not deleted (hard rule 7: unique index)
eventSchema.index({ eventId: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });

module.exports = mongoose.model("Event", eventSchema);
