// registrations.js: list with search and filters (GET /registrations), and Cancel (PATCH .../cancel)

let eventsLoaded = false;
let nameOf = {}; // studentId -> name, for the cancel message

function formatDate(isoText) {
  return new Date(isoText).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
  });
}

// Builds "?eventId=E101&dept=CSE" from the filters; the SERVER does the filtering
function filterQuery() {
  const params = new URLSearchParams();
  const values = {
    studentId: $("#searchId").value.trim(),
    eventId: $("#filterEvent").value,
    dept: $("#filterDept").value,
    status: $("#filterStatus").value
  };
  Object.entries(values).forEach(([key, value]) => { if (value) params.set(key, value); });
  return params.toString() ? `?${params}` : "";
}

async function renderPage() {
  if (!eventsLoaded) {
    const events = await api.get("/events");
    fillSelect("#filterEvent", "All events", eventOptions(events));
    fillSelect("#filterDept", "All departments", DEPT_OPTIONS);
    fillSelect("#filterStatus", "All statuses", STATUS_OPTIONS);
    eventsLoaded = true;
  }

  const eventId = $("#filterEvent").value;
  const [rows, report] = await Promise.all([api.get(`/registrations${filterQuery()}`), api.get("/reports/events")]);
  rows.forEach(r => { nameOf[r.studentId] = r.name; });

  // The 3 cards from the PDF: Confirmed (E101) / Waiting (E101) / Total events
  const chosen = eventId ? report.events.filter(e => e.eventId === eventId) : report.events;
  const label = eventId || "all";
  renderCards("#eventSummary", [
    [`Confirmed (${label})`, chosen.reduce((sum, e) => sum + e.confirmed, 0), "is-confirmed"],
    [`Waiting (${label})`, chosen.reduce((sum, e) => sum + e.waiting, 0), "is-waiting"],
    ["Total events", report.totals.events, ""]
  ]);
  $("#tableTitle").textContent = eventId ? `${chosen[0]?.name || eventId} – ${eventId}` : "All registrations";

  $("#registrationRows").innerHTML = rows.map(reg => `
    <tr>
      <td data-label="ID">${esc(reg.studentId)}</td>
      <td data-label="Student"><strong>${esc(reg.name)}</strong></td>
      <td data-label="Dept">${esc(reg.dept)}</td>
      <td data-label="Event">${esc(reg.eventName)} (${esc(reg.eventId)})</td>
      <td data-label="Status">${statusBadge(reg)}</td>
      <td data-label="Registered">${formatDate(reg.registeredAt)}</td>
      <td data-label="Action">${reg.isActive
        ? `<button type="button" class="btn btn-sm btn-outline-danger" data-cancel="${esc(reg._id)}" data-name="${esc(reg.name)}" data-event="${esc(reg.eventId)}">Cancel</button>`
        : `<span class="text-secondary">None</span>`}</td>
    </tr>`).join("");

  $("#resultCount").textContent = `${rows.length} shown`;
  $("#registrations table").hidden = rows.length === 0;
  $("#emptyState").hidden = rows.length > 0;
  $("#emptyState").innerHTML = "<strong>No matching registrations</strong>Change the search or clear the filters.";
}

// Filters: ask the server again whenever one changes
$("#filters").addEventListener("input", startPage);

$("#clearFiltersBtn").addEventListener("click", () => {
  document.querySelectorAll("#filters input, #filters select").forEach(field => { field.value = ""; });
  startPage();
});

// Cancel: one listener for every Cancel button (event delegation)
$("#registrationRows").addEventListener("click", async e => {
  const button = e.target.closest("[data-cancel]");
  if (!button) return;

  const { name, event } = button.dataset;
  if (!(await askConfirm("Cancel this registration?", `${name} will lose the place in ${event}.`, "Cancel registration"))) return;

  try {
    const result = await api.patch(`/registrations/${button.dataset.cancel}/cancel`);
    const who = id => `${nameOf[id] || "Student"} (${id})`;
    let text = `${name}'s registration for ${event} is cancelled.`;
    if (result.skipped.length) text += ` Skipped, still waiting: ${result.skipped.map(who).join(", ")}.`;
    if (result.promoted) text += ` Promoted to Confirmed: ${who(result.promoted)}.`;
    showToast(text);
    await renderPage();
  } catch (error) {
    showError(error);
  }
});

startPage();
