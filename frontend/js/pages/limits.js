// limits.js: department-wise limits (Phase 1 surprise change), saved with PATCH /events/:eventId

let events = [];

async function renderPage() {
  const chosen = $("#limitEvent").value;
  events = await api.get("/events");
  fillSelect("#limitEvent", "", eventOptions(events));
  if (chosen) $("#limitEvent").value = chosen;
  renderLimits();
}

function renderLimits() {
  const event = events.find(e => e.eventId === $("#limitEvent").value);
  if (!event) return;
  $("#limitRows").innerHTML = DEPARTMENTS.map(dept => `
    <div>
      <label for="limit-${dept}" class="form-label">${dept}</label>
      <input id="limit-${dept}" data-dept="${dept}" type="number" min="1" step="1" class="form-control"
        placeholder="No limit" value="${event.deptLimits?.[dept] ?? ""}">
    </div>`).join("");
}

$("#limitEvent").addEventListener("change", renderLimits);

$("#limitForm").addEventListener("submit", async e => {
  e.preventDefault();
  const eventId = $("#limitEvent").value;
  const limits = {};
  let allValid = true;

  document.querySelectorAll("#limitRows input").forEach(input => {
    const value = Number(input.value);
    const isEmpty = input.value === "" && !input.validity.badInput;
    const isValid = isEmpty || (Number.isInteger(value) && value >= 1);
    input.classList.toggle("is-invalid", !isValid);
    if (!isValid) allValid = false;
    if (!isEmpty) limits[input.dataset.dept] = value;
  });

  if (!allValid) {
    showToast("Limits must be whole numbers from 1, or empty for no limit.", "error");
    return;
  }

  try {
    const result = await api.patch(`/events/${eventId}`, { deptLimits: limits });
    showToast(`Limits saved for ${eventId}.` + (result.promoted.length ? ` Promoted: ${result.promoted.join(", ")}.` : ""));
    await renderPage();
  } catch (error) {
    showError(error);
  }
});

startPage();
