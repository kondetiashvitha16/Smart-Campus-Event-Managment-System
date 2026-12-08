// register.js: the registration form

fillSelect("#eventId", "Choose an event", EVENT_OPTIONS);
fillSelect("#dept", "Choose a department", DEPT_OPTIONS);

// register.html?event=E101 opens the form with that event already chosen
const chosenEvent = new URLSearchParams(location.search).get("event");
if (getEvent(chosenEvent)) $("#eventId").value = chosenEvent;

function showFormErrors(errors) {
  $("#registerForm").querySelectorAll(".form-control, .form-select").forEach(field => {
    const message = errors[field.name] || "";
    field.classList.toggle("is-invalid", message !== "");
    $(`#${field.name}Error`).textContent = message;
  });
  $("#registerForm .is-invalid")?.focus();
}

// Shows what will happen for the chosen event and department
function renderFormHint() {
  const eventId = $("#eventId").value;
  const dept = $("#dept").value;
  const hint = $("#formHint");
  hint.className = "form-hint";
  hint.textContent = "";
  if (!eventId) return;

  const { name } = getEvent(eventId);
  if (dept && isDeptLimitReached(eventId, dept)) {
    hint.classList.add("cancelled");
    hint.textContent = `${dept} has used all ${getDeptLimit(eventId, dept)} of its places in ${name}.`;
  } else if (getAvailableSeats(eventId) === 0) {
    hint.classList.add("waiting");
    hint.textContent = `${name} is full. The student will join the waiting list.`;
  } else {
    hint.classList.add("confirmed");
    hint.textContent = `${name} has ${getAvailableSeats(eventId)} of ${getEvent(eventId).maxSeats} seats available.`;
  }
}

function renderPage() {
  renderFormHint();
  renderStats();
}

function resetPage() {
  $("#registerForm").reset();
  showFormErrors({});
}

$("#registerForm").addEventListener("submit", event => {
  event.preventDefault(); // stop the browser from reloading the page
  const form = event.target;

  // Read every field by its name and remove extra spaces
  const student = {};
  new FormData(form).forEach((value, name) => { student[name] = value.trim(); });

  const result = registerStudent(student);
  showFormErrors(result.errors);
  showToast(result.message, result.ok ? "success" : "error");

  if (result.ok) {
    form.reset();
    saveAndRender();
  }
});

// Remove a field's error as soon as the user starts correcting it
$("#registerForm").addEventListener("input", event => {
  event.target.classList.remove("is-invalid");
  renderFormHint();
});

startPage();
