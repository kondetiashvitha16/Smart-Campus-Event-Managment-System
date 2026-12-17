// auditService.js: saves one audit line (hard rule 3)
const AuditLog = require("../models/AuditLog");

// toObject() turns a Mongoose document into plain data we can store
const plain = doc => (doc && doc.toObject ? doc.toObject() : doc) || null;

async function logAudit(collectionName, recordId, action, oldValue, newValue) {
  await AuditLog.create({
    collectionName,
    recordId: String(recordId),
    action,
    oldValue: plain(oldValue),
    newValue: plain(newValue)
  });
}

module.exports = { logAudit };
