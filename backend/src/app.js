// app.js: builds the Express app. Order matters: middleware runs top to bottom.
const path = require("path");
const express = require("express");
const errorHandler = require("./middleware/errorHandler");
const apiRoutes = require("./routes");

const app = express();

app.use(express.json());   // read JSON request bodies

// The frontend pages are served by the same server, so fetch("/api/v1/...") just works
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

app.use("/api/v1", apiRoutes); // all API routes start with /api/v1

app.use(errorHandler); // must be last

module.exports = app;
