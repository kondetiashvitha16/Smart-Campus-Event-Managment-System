// logic.js: all the rules and calculations. Nothing here touches the page.

// ---------- Small helpers ----------

function getEvent(eventId) {
  return EVENTS.find(event => event.id === eventId);
}

function getByStatus(eventId, status) {
  return state.registrations.filter(reg => reg.eventId === eventId && reg.status === status);
}

// Active means confirmed or waiting
function getActive() {
  return state.registrations.filter(reg => reg.status !== CANCELLED);
}

// ---------- Validation ----------

// Returns an object with one message for each wrong field, e.g. { email: "..." }
function validateRegistration({ studentId, name, dept, eventId, email }) {
  const errors = {};

  if (!studentId) errors.studentId = "Enter the student ID.";
  else if (!/^\d{3,10}$/.test(studentId)) errors.studentId = "Use numbers only, 3 to 10 digits.";

  if (!name) errors.name = "Enter the student name.";
  else if (!/^[A-Za-z][A-Za-z .'-]+$/.test(name)) errors.name = "Use letters and spaces only, at least 2 letters.";

  if (!DEPARTMENTS.includes(dept)) errors.dept = "Choose a department.";
  if (!getEvent(eventId)) errors.eventId = "Choose an event.";

  if (!email) errors.email = "Enter the email address.";
  else if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}$/.test(email)) errors.email = "Enter a valid email, like name@college.edu.";

  return errors;
}

// Same Student ID + same Event ID, ignoring cancelled registrations
function isDuplicate(studentId, eventId) {
  return getActive().some(reg => reg.studentId === studentId && reg.eventId === eventId);
}

// Finds a different person who is already using this Student ID
function findIdConflict({ studentId, name, dept }) {
  return getActive().find(reg =>
    reg.studentId === studentId &&
    (reg.name.toLowerCase() !== name.toLowerCase() || reg.dept !== dept)
  );
}

// ---------- Event capacity ----------

function getAvailableSeats(eventId) {
  return getEvent(eventId).maxSeats - getByStatus(eventId, CONFIRMED).length;
}

// ---------- Department limits ----------

// Infinity means "no limit", so the comparisons below need no special case
function getDeptLimit(eventId, dept) {
  return state.deptLimits[eventId]?.[dept] ?? Infinity;
}

function countDept(registrations, eventId, dept) {
  return registrations.filter(reg => reg.eventId === eventId && reg.dept === dept).length;
}

// For a NEW registration: confirmed and waiting students both count
function isDeptLimitReached(eventId, dept) {
  return countDept(getActive(), eventId, dept) >= getDeptLimit(eventId, dept);
}

// For a PROMOTION: the department's confirmed students must be below the limit
function canBePromoted({ eventId, dept }) {
  const confirmed = getByStatus(eventId, CONFIRMED);
  return countDept(confirmed, eventId, dept) < getDeptLimit(eventId, dept);
}

// Registration closes only when every department has used its limit
function isEventClosed(eventId) {
  return DEPARTMENTS.every(dept => isDeptLimitReached(eventId, dept));
}

// Replaces the limits of one event. Nobody is removed if a limit is lowered.
// Returns students who get a free seat because a limit was raised.
function setDeptLimits(eventId, limits) {
  state.deptLimits[eventId] = limits;
  return promoteWaitingStudents(eventId);
}

// ---------- Register ----------

function assignStatus(eventId) {
  return getAvailableSeats(eventId) > 0 ? CONFIRMED : WAITING;
}

function registerStudent(student, registeredAt = new Date().toISOString()) {
  const errors = validateRegistration(student);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, message: "Please correct the marked fields." };
  }

  const event = getEvent(student.eventId);

  if (isDuplicate(student.studentId, event.id)) {
    const message = `Student ${student.studentId} is already registered for ${event.name}.`;
    return { ok: false, errors: { studentId: message }, message };
  }

  const owner = findIdConflict(student);
  if (owner) {
    const message = `Student ID ${student.studentId} already belongs to ${owner.name} (${owner.dept}).`;
    return { ok: false, errors: { studentId: message }, message };
  }

  if (isDeptLimitReached(event.id, student.dept)) {
    const message = `${student.dept} has reached its limit of ${getDeptLimit(event.id, student.dept)} for ${event.name}.`;
    return { ok: false, errors: { dept: message }, message };
  }

  const status = assignStatus(event.id);
  const id = Math.max(0, ...state.registrations.map(reg => reg.id)) + 1;
  state.registrations.push({ id, ...student, status, promoted: false, registeredAt });

  const message = status === CONFIRMED
    ? `${student.name} is confirmed for ${event.name}.`
    : `${event.name} is full. ${student.name} is number ${getByStatus(event.id, WAITING).length} on the waiting list.`;
  return { ok: true, errors: {}, message };
}

// ---------- Cancel and promote ----------

function cancelRegistration(id) {
  const reg = state.registrations.find(r => r.id === id);
  reg.status = CANCELLED;
  const promoted = promoteWaitingStudents(reg.eventId);
  return { cancelled: reg, promoted };
}

// Fills free seats from the waiting list.
// find() checks from the start of the array, so it returns the earliest student
// who is allowed. A student blocked by a department limit is skipped but stays
// on the waiting list in the same place.
function promoteWaitingStudents(eventId) {
  const promoted = [];

  while (getAvailableSeats(eventId) > 0) {
    const next = getByStatus(eventId, WAITING).find(canBePromoted);
    if (!next) break;

    next.status = CONFIRMED;
    next.promoted = true;
    promoted.push(next);
  }

  return promoted;
}

// ---------- Search and filter ----------

function searchByStudentId(registrations, text) {
  return registrations.filter(reg => reg.studentId.startsWith(text));
}

// An empty filter matches everything
function filterRegistrations(registrations, { eventId, dept, status }) {
  return registrations.filter(reg =>
    (!eventId || reg.eventId === eventId) &&
    (!dept || reg.dept === dept) &&
    (!status || reg.status === status)
  );
}

// ---------- Statistics ----------

function getEventStats(event) {
  const confirmed = getByStatus(event.id, CONFIRMED).length;
  return {
    ...event,
    confirmed,
    waiting: getByStatus(event.id, WAITING).length,
    cancelled: getByStatus(event.id, CANCELLED).length,
    available: event.maxSeats - confirmed,
    occupancy: Math.round((confirmed / event.maxSeats) * 100)
  };
}

// Adds up the statistics of all events
function getDashboardStats() {
  return EVENTS.map(getEventStats).reduce((total, event) => ({
    events: total.events + 1,
    registrations: total.registrations + event.confirmed + event.waiting,
    confirmed: total.confirmed + event.confirmed,
    waiting: total.waiting + event.waiting,
    available: total.available + event.available
  }), { events: 0, registrations: 0, confirmed: 0, waiting: 0, available: 0 });
}

// ---------- Sample data and clear ----------

function clearData() {
  state.registrations = [];
  state.deptLimits = {};
}

function loadSampleData() {
  clearData();
  state.deptLimits = structuredClone(SAMPLE_LIMITS); // a copy, so the original never changes
  SAMPLE_REGISTRATIONS.forEach((student, index) => {
    registerStudent(student, `2026-12-08T0${index + 4}:30:00.000Z`);
  });
}
