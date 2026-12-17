// checkScenario.js: npm run check (the server must be running, and run npm run seed first)
// Runs the PDF's 5 new steps and the hard-rule tests against the API,
// and prints PASS or FAIL for each expected result.
require("dotenv").config();

const API = `http://localhost:${process.env.PORT || 5000}/api/v1`;
let passed = 0, failed = 0;

async function call(method, path, body, headers = {}) {
  const response = await fetch(API + path, {
    method, headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: response.status, json: await response.json() };
}

function check(label, condition, actual) {
  if (condition) { passed++; console.log(`PASS  ${label}`); }
  else { failed++; console.log(`FAIL  ${label}\n      got: ${JSON.stringify(actual)}`); }
}

async function statusOf(studentId, eventId) {
  const { json } = await call("GET", `/registrations?studentId=${studentId}&eventId=${eventId}`);
  const reg = json.data.filter(r => r.studentId === studentId).at(-1);
  if (!reg) return "none";
  if (reg.status === "Waiting") return `Waiting #${reg.waitingPosition}`;
  if (reg.status === "Confirmed" && reg.promoted) return "Promoted to Confirmed";
  return reg.status;
}

async function run() {
  // ---- Start state (after npm run seed) ----
  const start = await call("GET", "/reports/events");
  check("Start: 4 confirmed, 1 waiting, 3 events",
    start.json.data.totals.confirmed === 4 && start.json.data.totals.waiting === 1 && start.json.data.totals.events === 3,
    start.json.data.totals);

  // ---- The 5 new steps ----
  const s1 = await call("POST", "/registrations", { studentId: "103", name: "Arjun", eventId: "E102" });
  check("Step 1: Arjun -> E102 is 409 TIME_CLASH", s1.status === 409 && s1.json.error.code === "TIME_CLASH", s1);
  check("Step 1: message 'Arjun already has E101 at this time'", s1.json.error?.message === "Arjun already has E101 at this time", s1.json.error);

  const s2 = await call("POST", "/registrations", { studentId: "104", name: "Sneha", eventId: "E102" });
  check("Step 2: Sneha -> E102 Confirmed (201)", s2.status === 201 && s2.json.data.status === "Confirmed", s2);

  const s3 = await call("POST", "/registrations", { studentId: "106", name: "Meena", dept: "ECE", email: "meena@college.edu", eventId: "E101" });
  check("Step 3: Meena -> E101 Waiting #2", s3.status === 201 && s3.json.data.status === "Waiting" && s3.json.data.waitingPosition === 2, s3);

  const rahul = (await call("GET", "/registrations?studentId=101&eventId=E101")).json.data.find(r => r.isActive);
  const s4 = await call("PATCH", `/registrations/${rahul._id}/cancel`);
  check("Step 4: cancel Rahul -> 200 { cancelled 101, skipped [104], promoted 106 }",
    s4.status === 200 && s4.json.data.cancelled === "101" && JSON.stringify(s4.json.data.skipped) === '["104"]' && s4.json.data.promoted === "106", s4);

  const s5 = await call("POST", "/registrations", { studentId: "101", name: "Rahul", eventId: "E103" });
  check("Step 5: Rahul -> E103 Confirmed", s5.status === 201 && s5.json.data.status === "Confirmed", s5);

  // ---- Final screen ----
  const expected = [
    ["101", "E101", "Cancelled"], ["101", "E103", "Confirmed"],
    ["102", "E101", "Confirmed"],
    ["103", "E101", "Confirmed"], ["103", "E102", "Rejected"],
    ["104", "E101", "Waiting #1"], ["104", "E102", "Confirmed"],
    ["106", "E101", "Promoted to Confirmed"],
    ["105", "E102", "Confirmed"]
  ];
  for (const [id, ev, want] of expected) {
    const got = await statusOf(id, ev);
    check(`Final: ${id} ${ev} = ${want}`, got === want, got);
  }

  const report = (await call("GET", "/reports/events")).json.data;
  check("Final: 6 confirmed, 1 waiting", report.totals.confirmed === 6 && report.totals.waiting === 1, report.totals);
  const dept = id => {
    const e = report.events.find(x => x.eventId === id);
    const fmt = list => list.map(d => `${d.dept} ${d.count}`).join(", ");
    return `confirmed ${fmt(e.confirmedByDept)}; waiting ${fmt(e.waitingByDept)}`;
  };
  check("Report E101: confirmed CSM 1, ECE 2; waiting CSE 1", dept("E101") === "confirmed CSM 1, ECE 2; waiting CSE 1", dept("E101"));
  check("Report E102: confirmed CSE 1, IT 1", dept("E102") === "confirmed CSE 1, IT 1; waiting ", dept("E102"));
  check("Report E103: confirmed CSE 1", dept("E103") === "confirmed CSE 1; waiting ", dept("E103"));

  // ---- Hard rules ----
  const dup = await call("POST", "/registrations", { studentId: "102", name: "Priya", eventId: "E101" });
  check("Duplicate registration -> 409 DUPLICATE", dup.status === 409 && dup.json.error.code === "DUPLICATE", dup);

  const bad = await call("POST", "/registrations", { studentId: "12a", name: "X1", dept: "CSE", email: "bad", eventId: "E103" });
  check("Bad data -> 400 VALIDATION_ERROR", bad.status === 400 && bad.json.error.code === "VALIDATION_ERROR", bad);

  const missing = await call("PATCH", "/registrations/000000000000000000000000/cancel");
  check("Wrong registration id -> 404 NOT_FOUND", missing.status === 404 && missing.json.error.code === "NOT_FOUND", missing);
  const missingEvent = await call("GET", "/events/E999");
  check("Wrong event id -> 404 NOT_FOUND", missingEvent.status === 404, missingEvent);

  const again = await call("PATCH", `/registrations/${rahul._id}/cancel`);
  check("Cancel twice -> 409 ALREADY_CANCELLED", again.status === 409 && again.json.error.code === "ALREADY_CANCELLED", again);

  const key = { "Idempotency-Key": `check-${Date.now()}` };
  const first = await call("POST", "/registrations", { studentId: "107", name: "Ravi", dept: "IT", email: "ravi@college.edu", eventId: "E103" }, key);
  const second = await call("POST", "/registrations", { studentId: "107", name: "Ravi", dept: "IT", email: "ravi@college.edu", eventId: "E103" }, key);
  const raviCount = (await call("GET", "/registrations?studentId=107")).json.data.length;
  check("Same Idempotency-Key twice -> same response, 1 record",
    first.status === 201 && second.status === 201 && first.json.data._id === second.json.data._id && raviCount === 1,
    { first: first.status, second: second.status, raviCount });

  const audit = await call("GET", `/auditlogs?recordId=${rahul._id}`);
  check("Audit trail: Rahul's E101 registration has an UPDATE with old and new value",
    audit.json.data.some(a => a.action === "UPDATE" && a.oldValue.status === "Confirmed" && a.newValue.status === "Cancelled"), audit.json.data);

  const phase1 = { registrations: [
    { studentId: "108", name: "Lakshmi", dept: "EEE", email: "lakshmi@college.edu", eventId: "E103", status: "Confirmed", registeredAt: "2026-12-08T04:00:00.000Z" }
  ] };
  const imp1 = await call("POST", "/import", phase1);
  const imp2 = await call("POST", "/import", phase1);
  const lakshmi = (await call("GET", "/registrations?studentId=108")).json.data.length;
  check("Import twice -> 1 record, second import skips it",
    imp1.json.data.registrationsCreated === 1 && imp2.json.data.registrationsCreated === 0 && lakshmi === 1,
    { first: imp1.json.data, second: imp2.json.data, lakshmi });

  const made = await call("POST", "/events", { eventId: "E150", name: "Delete Me", venue: "Room 2", date: "2026-12-23", startTime: "18:00", endTime: "19:00", maxSeats: 5 });
  const del = await call("DELETE", "/events/E150");
  const listed = (await call("GET", "/events")).json.data.some(e => e.eventId === "E150");
  check("Soft delete: event created, deleted, hidden from the list", made.status === 201 && del.status === 200 && !listed, { made: made.status, del: del.status, listed });

  const unknown = await call("GET", "/nothing-here");
  check("Unknown URL -> 404 JSON error", unknown.status === 404 && unknown.json.success === false, unknown);

  console.log(`\n${passed} passed, ${failed} failed`);
  console.log("Now run: npm run seed   (to reset the data)");
}

run().catch(error => console.error("Is the server running? (npm start)\n", error));
