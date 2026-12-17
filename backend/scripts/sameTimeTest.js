// sameTimeTest.js: npm run same-time-test (the server must be running)
// Hard rule 1: 10 students request the only seat of a new 1-seat event at the same moment.
// Expected: 1 Confirmed, 9 Waiting. Run npm run seed afterwards.
require("dotenv").config();

const API = `http://localhost:${process.env.PORT || 5000}/api/v1`;
const DATE = process.env.EVENT_DATE || "2026-12-23";

async function post(path, body) {
  const response = await fetch(API + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  return { status: response.status, json: await response.json() };
}

async function run() {
  // A new event with only 1 seat, at a time no one else has booked
  const created = await post("/events", {
    eventId: "E199", name: "One Seat Test", venue: "Room 1", date: DATE, startTime: "17:00", endTime: "18:00", maxSeats: 1
  });
  if (created.status !== 201) {
    console.log("Could not create E199:", created.json.error?.message, "- run npm run seed first.");
    return;
  }

  // 10 new students, all sent together with Promise.all
  const requests = Array.from({ length: 10 }, (_, i) => post("/registrations", {
    studentId: String(901 + i), name: `Tester ${String.fromCharCode(65 + i)}`, dept: "CSE",
    email: `tester${i + 1}@college.edu`, eventId: "E199"
  }));
  const results = await Promise.all(requests);

  const count = status => results.filter(r => r.json.data?.status === status).length;
  results.forEach(r => console.log(r.status, r.json.data?.studentId, r.json.data?.status ?? r.json.error?.code));
  console.log(`\nConfirmed: ${count("Confirmed")}, Waiting: ${count("Waiting")} (expected 1 and 9)`);
}

run().catch(error => console.error("Is the server running? npm start\n", error.message));
