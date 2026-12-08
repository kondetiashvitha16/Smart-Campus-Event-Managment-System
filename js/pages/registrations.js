// registrations.js: search, filter and cancel registrations

fillSelect("#filterEvent", "All events", EVENT_OPTIONS);
fillSelect("#filterDept", "All departments", DEPT_OPTIONS);
fillSelect("#filterStatus", "All statuses", STATUS_OPTIONS);

// ---------- Show the table ----------

function getFilters() {
  return {
    searchId: $("#searchId").value.trim(),
    eventId: $("#filterEvent").value,
    dept: $("#filterDept").value,
    status: $("#filterStatus").value
  };
}

// The words shown in the status badge
function getStatusText(reg) {
  if (reg.status === WAITING) return "Waiting List";
  return reg.promoted && reg.status === CONFIRMED ? "Promoted to Confirmed" : reg.status;
}

// Extra line under the badge: the student's place in the queue
function getStatusNote(reg) {
  if (reg.status !== WAITING) return "";

  const position = getByStatus(reg.eventId, WAITING).indexOf(reg) + 1;
  return canBePromoted(reg) ? `Number ${position} in line` : `Number ${position}, held by ${reg.dept} limit`;
}

function formatDate(isoText) {
  return new Date(isoText).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit"
  });
}

// Totals for the event chosen in the filter, or for all events
function renderEventSummary(eventId) {
  const chosen = filterRegistrations(state.registrations, { eventId });
  const count = status => chosen.filter(reg => reg.status === status).length;
  const label = eventId || "all events";

  renderCards("#eventSummary", [
    [`Confirmed (${label})`, count(CONFIRMED), "is-confirmed"],
    [`Waiting (${label})`, count(WAITING), "is-waiting"],
    ["Total events", EVENTS.length, ""]
  ]);
  $("#tableTitle").textContent = eventId ? `${getEvent(eventId).name} – ${eventId}` : "All registrations";
}

function renderPage() {
  const { searchId, ...filters } = getFilters();
  renderEventSummary(filters.eventId);
  const visible = filterRegistrations(searchByStudentId(state.registrations, searchId), filters);

  // data-label is shown by the CSS when the table becomes cards on small screens
  $("#registrationRows").innerHTML = visible.map(reg => `
    <tr>
      <td data-label="ID">${reg.studentId}</td>
      <td data-label="Student"><strong>${reg.name}</strong></td>
      <td data-label="Dept">${reg.dept}</td>
      <td data-label="Event">${getEvent(reg.eventId).name}</td>
      <td data-label="Email" class="break">${reg.email}</td>
      <td data-label="Status"><div><span class="status-badge ${reg.status.toLowerCase()}">${getStatusText(reg)}</span><small>${getStatusNote(reg)}</small></div></td>
      <td data-label="Registered">${formatDate(reg.registeredAt)}</td>
      <td data-label="Action">${reg.status === CANCELLED
        ? `<span class="text-secondary">None</span>`
        : `<button type="button" class="btn btn-sm btn-outline-danger" data-cancel="${reg.id}" aria-label="Cancel ${reg.name}">Cancel</button>`}</td>
    </tr>`).join("");

  const total = state.registrations.length;
  $("#resultCount").textContent = total ? `Showing ${visible.length} of ${total}` : "";
  $("#registrations table").hidden = visible.length === 0;
  $("#emptyState").hidden = visible.length > 0;
  $("#emptyState").innerHTML = total === 0
    ? "<strong>No registrations yet</strong>Add one on the <a href=\"register.html\">Register student</a> page, or load the sample data."
    : "<strong>No matching registrations</strong>Change the search or clear the filters.";
}

// ---------- Search and filters ----------

$("#filters").addEventListener("input", renderPage);

function resetPage() {
  document.querySelectorAll("#filters input, #filters select").forEach(field => { field.value = ""; });
}

$("#clearFiltersBtn").addEventListener("click", () => {
  resetPage();
  renderPage();
});

// ---------- Cancel a registration ----------

// Event delegation: one listener handles every Cancel button,
// including buttons that are created later
$("#registrationRows").addEventListener("click", async event => {
  const button = event.target.closest("[data-cancel]");
  if (!button) return;

  const id = Number(button.dataset.cancel);
  const reg = state.registrations.find(r => r.id === id);
  const yes = await askConfirm(
    "Cancel this registration?",
    `${reg.name} will lose the ${reg.status.toLowerCase()} place in ${getEvent(reg.eventId).name}.`,
    "Cancel registration"
  );
  if (!yes) return;

  const { cancelled, promoted } = cancelRegistration(id);
  saveAndRender();
  showToast(`${cancelled.name}'s registration is cancelled.${promotedText(promoted)}`);
});

startPage();
