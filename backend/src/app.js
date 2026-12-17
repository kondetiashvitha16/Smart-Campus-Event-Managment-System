// app.js: builds the Express app. Order matters: middleware runs top to bottom.
const path = require("path");
const express = require("express");
const requestLogger = require("./middleware/requestLogger");
const idempotency = require("./middleware/idempotency");
const notFoundRoute = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const apiRoutes = require("./routes");

const app = express();

app.use(express.json());   // read JSON request bodies
app.use(requestLogger);    // log every request

// The frontend pages are served by the same server, so fetch("/api/v1/...") just works
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

app.use("/api/v1", idempotency, apiRoutes); // all API routes start with /api/v1
app.use("/api", notFoundRoute);             // unknown API URL -> 404

app.use(errorHandler); // must be last

module.exports = app;
