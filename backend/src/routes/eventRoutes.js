// eventRoutes.js: URL -> controller function for /events
const express = require("express");
const c = require("../controllers/eventController");

const router = express.Router();
router.get("/", c.getEvents);
router.post("/", c.createEvent);
router.get("/:eventId", c.getEvent);
router.patch("/:eventId", c.updateEvent);
router.delete("/:eventId", c.deleteEvent);

module.exports = router;
