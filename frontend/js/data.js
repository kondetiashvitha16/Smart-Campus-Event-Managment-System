// data.js: the data the app works with

const CONFIRMED = "Confirmed";
const WAITING = "Waiting";
const CANCELLED = "Cancelled";

const EVENTS = [
  { id: "E101", name: "Hackathon", venue: "Main Auditorium", maxSeats: 3 },
  { id: "E102", name: "AI Workshop", venue: "Seminar Hall", maxSeats: 2 },
  { id: "E103", name: "Web Development", venue: "Computer Lab 1", maxSeats: 4 }
];

const DEPARTMENTS = ["CSE", "ECE", "CSM", "IT", "EEE", "MECH", "CIVIL"];

// Everything that can change is kept in this one object.
const state = {
  // New registrations are added at the end, so the array order
  // is also the first-come-first-served order.
  registrations: [],

  // Example: { E101: { CSE: 2, ECE: 1 } }. A missing department has no limit.
  deptLimits: {}
};

const SAMPLE_REGISTRATIONS = [
  { studentId: "101", name: "Rahul", dept: "CSE", eventId: "E101", email: "rahul@college.edu" },
  { studentId: "102", name: "Priya", dept: "ECE", eventId: "E101", email: "priya@college.edu" },
  { studentId: "103", name: "Arjun", dept: "CSM", eventId: "E101", email: "arjun@college.edu" },
  { studentId: "104", name: "Sneha", dept: "CSE", eventId: "E101", email: "sneha@college.edu" },
  { studentId: "105", name: "Kiran", dept: "IT", eventId: "E102", email: "kiran@college.edu" }
];

// These limits still allow all five sample students.
const SAMPLE_LIMITS = { E101: { CSE: 2, ECE: 1 } };
