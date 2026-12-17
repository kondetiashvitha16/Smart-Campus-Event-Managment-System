// time.js: helpers for event times stored as "HH:MM" and dates as "YYYY-MM-DD"

// "10:30" -> 630 minutes after midnight
function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// Two events overlap only if each starts before the other ends.
// Back-to-back events (one ends 14:00, the next starts 14:00) do NOT overlap.
function eventsOverlap(a, b) {
  if (a.date !== b.date) return false;
  return toMinutes(a.startTime) < toMinutes(b.endTime) &&
         toMinutes(b.startTime) < toMinutes(a.endTime);
}

module.exports = { toMinutes, eventsOverlap };
