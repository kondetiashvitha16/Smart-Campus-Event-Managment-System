// validate.js: checks a form in the browser before it is sent.
// The server checks everything again; this just gives quick feedback.

function validateRegistration({ studentId, name, dept, eventId, email }) {
  const errors = {};

  if (!studentId) errors.studentId = "Enter the student ID.";
  else if (!/^\d{3,10}$/.test(studentId)) errors.studentId = "Use numbers only, 3 to 10 digits.";

  if (!name) errors.name = "Enter the student name.";
  else if (!/^[A-Za-z][A-Za-z .'-]+$/.test(name)) errors.name = "Use letters and spaces only, at least 2 letters.";

  if (!DEPARTMENTS.includes(dept)) errors.dept = "Choose a department.";
  if (!eventId) errors.eventId = "Choose an event.";

  if (!email) errors.email = "Enter the email address.";
  else if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}$/.test(email)) errors.email = "Enter a valid email, like name@college.edu.";

  return errors;
}

function validateEvent({ eventId, name, startTime, endTime, maxSeats }) {
  const errors = {};
  if (!/^E\d{3}$/.test(eventId)) errors.eventId = "Use the format E101.";
  if (!name || name.length < 2) errors.name = "Enter the event name.";
  if (!startTime) errors.startTime = "Choose a start time.";
  if (!endTime) errors.endTime = "Choose an end time.";
  else if (startTime && endTime <= startTime) errors.endTime = "End time must be after the start time.";
  if (!Number.isInteger(maxSeats) || maxSeats < 1) errors.maxSeats = "Seats must be a whole number from 1.";
  return errors;
}

// Shows each message under its field and turns the field red (Bootstrap is-invalid)
function showFormErrors(form, errors) {
  form.querySelectorAll(".form-control, .form-select").forEach(field => {
    const message = errors[field.name] || "";
    field.classList.toggle("is-invalid", message !== "");
    const box = document.getElementById(`${field.name}Error`);
    if (box) box.textContent = message;
  });
  form.querySelector(".is-invalid")?.focus();
}
