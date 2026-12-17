// auditController.js: GET /auditlogs?recordId=...
const AuditLog = require("../models/AuditLog");
const { sendSuccess } = require("../utils/respond");
const { badRequest } = require("../utils/AppError");

async function getAuditLogs(req, res) {
  const filter = {};
  if (req.query.recordId) filter.recordId = req.query.recordId;
  if (req.query.collection) filter.collectionName = req.query.collection;
  if (!filter.recordId && !filter.collectionName) throw badRequest("Give recordId or collection");

  sendSuccess(res, 200, await AuditLog.find(filter).sort({ time: 1 }));
}

module.exports = { getAuditLogs };
