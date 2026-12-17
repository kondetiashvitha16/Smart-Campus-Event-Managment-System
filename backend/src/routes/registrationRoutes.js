// registrationRoutes.js: URL -> controller function for /registrations
const express = require("express");
const c = require("../controllers/registrationController");

const router = express.Router();
router.get("/", c.getRegistrations);
router.post("/", c.createRegistration);
router.patch("/:id/cancel", c.cancelRegistration);

module.exports = router;
