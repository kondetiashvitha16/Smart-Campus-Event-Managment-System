// index.js: every API route, mounted under /api/v1 in app.js
const express = require("express");

const router = express.Router();
router.use("/events", require("./eventRoutes"));
router.use("/registrations", require("./registrationRoutes"));

module.exports = router;
