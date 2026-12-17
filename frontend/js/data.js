// data.js: fixed values the frontend needs. The real data now lives in MongoDB.

const DEPARTMENTS = ["CSE", "ECE", "CSM", "IT", "EEE", "MECH", "CIVIL"];

const CONFIRMED = "Confirmed";
const WAITING = "Waiting";
const CANCELLED = "Cancelled";
const REJECTED = "Rejected";

// The Phase 1 LocalStorage key, read once for migration
const PHASE1_STORAGE_KEY = "smartCampusEvents";
