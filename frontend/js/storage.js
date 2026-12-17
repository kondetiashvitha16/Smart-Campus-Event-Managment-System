// storage.js: saves the state in LocalStorage and loads it safely

const STORAGE_KEY = "smartCampusEvents";

// Returns false if the browser refuses to save (storage full or blocked)
function saveState() {
  try {
    // LocalStorage stores only text, so the object is converted to JSON
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    return false;
  }
}

// Returns false if saved data exists but is damaged.
// The app then starts empty instead of crashing.
function loadState() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return true; // first visit, nothing saved yet

    const saved = JSON.parse(text);
    if (!saved.registrations.every(isValidSavedRegistration)) return false;

    state.registrations = saved.registrations;
    state.deptLimits = cleanLimits(saved.deptLimits);
    return true;
  } catch (error) {
    return false;
  }
}

function isValidSavedRegistration(reg) {
  return Number.isInteger(reg.id) &&
    [CONFIRMED, WAITING, CANCELLED].includes(reg.status) &&
    !Number.isNaN(Date.parse(reg.registeredAt)) &&
    Object.keys(validateRegistration(reg)).length === 0;
}

// Keeps only whole numbers from 1 upwards for known events and departments
function cleanLimits(savedLimits) {
  const limits = {};
  EVENTS.forEach(({ id }) => {
    limits[id] = {};
    DEPARTMENTS.forEach(dept => {
      const value = savedLimits?.[id]?.[dept];
      if (Number.isInteger(value) && value >= 1) limits[id][dept] = value;
    });
  });
  return limits;
}
