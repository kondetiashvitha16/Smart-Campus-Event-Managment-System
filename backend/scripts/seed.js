// seed.js: npm run seed
// Resets the database to the PDF's sample data (the state BEFORE the 5 new steps).
// This is the only action allowed to erase records.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const Event = require("../src/models/Event");
const Student = require("../src/models/Student");
const Registration = require("../src/models/Registration");
const AuditLog = require("../src/models/AuditLog");
const IdempotencyKey = require("../src/models/IdempotencyKey");

const DATE = process.env.EVENT_DATE || "2026-12-23"; // all events are on the same day

const events = [
  { eventId: "E101", name: "Hackathon", venue: "Main Auditorium", date: DATE, startTime: "10:00", endTime: "13:00", maxSeats: 3 },
  { eventId: "E102", name: "AI Workshop", venue: "Seminar Hall", date: DATE, startTime: "12:00", endTime: "14:00", maxSeats: 2 },
  { eventId: "E103", name: "Web Development", venue: "Computer Lab 1", date: DATE, startTime: "14:00", endTime: "16:00", maxSeats: 4 }
];

const students = [
  { studentId: "101", name: "Rahul", dept: "CSE", email: "rahul@college.edu" },
  { studentId: "102", name: "Priya", dept: "ECE", email: "priya@college.edu" },
  { studentId: "103", name: "Arjun", dept: "CSM", email: "arjun@college.edu" },
  { studentId: "104", name: "Sneha", dept: "CSE", email: "sneha@college.edu" },
  { studentId: "105", name: "Kiran", dept: "IT", email: "kiran@college.edu" }
];

// In signup order; one minute apart so the waiting-list order is clear
const registrations = [
  ["101", "E101", "Confirmed"],
  ["102", "E101", "Confirmed"],
  ["103", "E101", "Confirmed"],
  ["104", "E101", "Waiting"],
  ["105", "E102", "Confirmed"]
];

async function seed() {
  await connectDB();

  // 1. Empty every collection
  for (const Model of [Event, Student, Registration, AuditLog, IdempotencyKey]) {
    await Model.deleteMany({});
    await Model.syncIndexes(); // make sure the unique and query indexes exist
  }

  // 2. Insert the sample data
  await Student.insertMany(students);
  const deptOf = Object.fromEntries(students.map(s => [s.studentId, s.dept]));
  // Sign-up times a few minutes BEFORE now, one minute apart, so anyone who
  // registers after seeding is always later in the waiting list
  const start = new Date(Date.now() - (registrations.length + 1) * 60000);

  await Registration.insertMany(registrations.map(([studentId, eventId, status], i) => ({
    studentId, eventId, status, dept: deptOf[studentId], isActive: true,
    registeredAt: new Date(start.getTime() + i * 60000)
  })));

  // 3. Seat counters = confirmed registrations per event
  await Event.insertMany(events.map(e => ({
    ...e,
    confirmedCount: registrations.filter(([, eventId, status]) => eventId === e.eventId && status === "Confirmed").length
  })));

  console.log(`Seeded ${events.length} events, ${students.length} students, ${registrations.length} registrations.`);
  console.log("E101: Rahul, Priya, Arjun confirmed; Sneha waiting. E102: Kiran confirmed. E103: none.");
  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
