// register.js: the registration form. Sends POST /registrations and shows the answer.

fillSelect("#dept", "Choose a department", DEPT_OPTIONS);

async function renderPage() {
  const [events, report] = await Promise.all([api.get("/events"), api.get("/reports/events")]);

  const chosen = $("#eventId").value || new URLSearchParams(location.search).get("event");
  fillSelect("#eventId", "Choose an event", eventOptions(events));
  if (events.some(e => e.eventId === chosen)) $("#eventId").value = chosen;

  renderStats(report);
}

function showResult(text, style) {
  $("#result").className = `form-hint ${style}`;
  $("#result").textContent = text;
}

$("#registerForm").addEventListener("submit", async e => {
  e.preventDefault(); // stop the page reloading
  const form = e.target;

  const student = {};
  new FormData(form).forEach((value, name) => { student[name] = value.trim(); });

  const errors = validateRegistration(student);
  showFormErrors(form, errors);
  if (Object.keys(errors).length) return;

  try {
    const reg = await api.post("/registrations", student);
    const text = reg.status === CONFIRMED
      ? `${reg.name} is confirmed for ${reg.eventName}.`
      : `${reg.eventName} is full. ${reg.name} is waiting, number ${reg.waitingPosition} in line.`;
    showResult(text, reg.status === CONFIRMED ? "confirmed" : "waiting");
    showToast(text);
    form.reset();
  } catch (error) {
    // e.g. 409 TIME_CLASH: "Arjun already has E101 at this time"
    showResult(`${error.code}: ${error.message}`, "cancelled");
    showError(error);
  }
  await renderPage();
});

$("#registerForm").addEventListener("input", e => e.target.classList.remove("is-invalid"));

startPage();
