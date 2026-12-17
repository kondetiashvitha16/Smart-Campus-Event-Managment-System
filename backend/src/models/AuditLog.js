// AuditLog.js: a history line for every create, update and delete (hard rule 3)
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  collectionName: { type: String, required: true },
  recordId: { type: String, required: true },
  action: { type: String, required: true, enum: ["CREATE", "UPDATE", "DELETE"] },
  oldValue: { type: mongoose.Schema.Types.Mixed, default: null },
  newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  time: { type: Date, default: Date.now }
}, { collection: "auditlogs", versionKey: false });

auditLogSchema.index({ recordId: 1, time: 1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
