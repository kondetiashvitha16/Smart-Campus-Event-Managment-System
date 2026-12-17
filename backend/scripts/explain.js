// explain.js: npm run explain
// Hard rule 7: the same query without and with the query index (eventId + status).
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const Registration = require("../src/models/Registration");

const query = { eventId: "E101", status: "Waiting" };

function summary(label, explain) {
  const stats = explain.executionStats;
  const stage = JSON.stringify(explain.queryPlanner.winningPlan).match(/"stage":"(COLLSCAN|IXSCAN)"/)?.[1];
  console.log(`${label}\n  plan: ${stage}\n  documents examined: ${stats.totalDocsExamined}` +
    `\n  index keys examined: ${stats.totalKeysExamined}\n  documents returned: ${stats.nReturned}\n`);
}

async function run() {
  await connectDB();
  const total = await Registration.countDocuments();
  console.log(`Query: ${JSON.stringify(query)} on ${total} registrations\n`);

  // hint({ $natural: 1 }) forces MongoDB to read the whole collection, as if there were no index
  summary("WITHOUT the query index",
    await Registration.find(query).hint({ $natural: 1 }).explain("executionStats"));
  summary("WITH the query index (eventId + status)",
    await Registration.find(query).hint("event_status").explain("executionStats"));

  await mongoose.disconnect();
}

run().catch(async error => { console.error(error.message); await mongoose.disconnect(); });
