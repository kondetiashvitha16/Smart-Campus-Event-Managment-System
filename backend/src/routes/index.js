// index.js: every API route, mounted under /api/v1 in app.js
const express = require("express");
const { getAuditLogs } = require("../controllers/auditController");

const router = express.Router();
router.use("/events", require("./eventRoutes"));
router.use("/registrations", require("./registrationRoutes"));
router.get("/auditlogs", getAuditLogs);

module.exports = router;
