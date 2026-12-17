// events.js: event cards, plus a form to add (POST) or edit (PATCH) an event, and delete (DELETE)

let events = [];
let editingId = null; // eventId being edited, or null when adding

function cardState(e) {
  if (e.confirmedCount < e.maxSeats) return { badge: "Open", style: "confirmed", button: "Register" };
  return { badge: "Full", style: "waiting", button: "Join waiting list" };
}

async function renderPage() {
  events = await api.get("/events");

  $("#eventCards").innerHTML = events.map(e => {
    const { badge, style, button } = cardState(e);
    const occupancy = Math.round((e.confirmedCount / e.maxSeats) * 100);
    return `
      <div class="col-md-6 col-xl-4">
        <article class="panel event-card">
          <div class="panel-head">
            <div>
              <h2>${esc(e.name)}</h2>
              <span class="text-secondary">${esc(e.eventId)}, ${esc(e.venue)}</span>
            </div>
            <span class="status-badge ${style}">${badge}</span>
          </div>
          <p class="event-time">${esc(e.date)} · ${esc(e.startTime)}–${esc(e.endTime)}</p>
          <div>
            <div class="occupancy-text"><span>${e.confirmedCount} of ${e.maxSeats} seats filled</span><span>${occupancy}%</span></div>
            ${progressBar({ name: e.name, occupancy })}
          </div>
          <div class="d-flex gap-2 mt-auto">
            <a class="btn btn-outline-primary flex-grow-1" href="register.html?event=${esc(e.eventId)}">${button}</a>
            <button type="button" class="btn btn-outline-secondary" data-edit="${esc(e.eventId)}">Edit</button>
            <button type="button" class="btn btn-outline-danger" data-delete="${esc(e.eventId)}">Delete</button>
          </div>
        </article>
      </div>`;
  }).join("") || `<div class="col-12"><div class="panel empty-state"><strong>No events</strong>Add one below, or run npm run seed.</div></div>`;
}

// ---------- Add or edit ----------

function readEventForm() {
  const form = $("#eventForm");
  return {
    eventId: form.eventId.value.trim().toUpperCase(),
    name: form.name.value.trim(),
    venue: form.venue.value.trim(),
    date: form.date.value,
    startTime: form.startTime.value,
    endTime: form.endTime.value,
    maxSeats: Number(form.maxSeats.value)
  };
}

function setEditMode(event) {
  const form = $("#eventForm");
  editingId = event ? event.eventId : null;
  form.reset();
  if (event) {
    ["eventId", "name", "venue", "date", "startTime", "endTime", "maxSeats"].forEach(f => { form[f].value = event[f]; });
  } else {
    form.date.value = events[0]?.date || "";
  }
  form.eventId.disabled = Boolean(event); // the ID can't change
  $("#eventFormTitle").textContent = event ? `Edit ${event.eventId}` : "Add an event";
  $("#eventSubmit").textContent = event ? "Save changes" : "Add event";
  $("#eventCancelEdit").hidden = !event;
  showFormErrors(form, {});
}

$("#eventForm").addEventListener("submit", async e => {
  e.preventDefault();
  const data = readEventForm();
  if (editingId) data.eventId = editingId;

  const errors = validateEvent(data);
  showFormErrors($("#eventForm"), errors);
  if (Object.keys(errors).length) return;

  try {
    if (editingId) {
      const { eventId, ...changes } = data;
      const result = await api.patch(`/events/${eventId}`, changes);
      showToast(`${eventId} saved.` + (result.promoted.length ? ` Promoted from the waiting list: ${result.promoted.join(", ")}.` : ""));
    } else {
      await api.post("/events", data);
      showToast(`${data.eventId} ${data.name} added.`);
    }
    setEditMode(null);
    await renderPage();
  } catch (error) {
    showError(error);
  }
});

$("#eventCancelEdit").addEventListener("click", () => setEditMode(null));

// ---------- Card buttons (event delegation) ----------

$("#eventCards").addEventListener("click", async e => {
  const editBtn = e.target.closest("[data-edit]");
  const deleteBtn = e.target.closest("[data-delete]");

  if (editBtn) {
    setEditMode(events.find(ev => ev.eventId === editBtn.dataset.edit));
    $("#eventFormPanel").scrollIntoView({ behavior: "smooth" });
  }

  if (deleteBtn) {
    const id = deleteBtn.dataset.delete;
    if (!(await askConfirm(`Delete ${id}?`, "The event is hidden from the app but kept in the database.", "Delete event"))) return;
    try {
      await api.delete(`/events/${id}`);
      showToast(`${id} deleted.`);
      await renderPage();
    } catch (error) {
      showError(error);
    }
  }
});

startPage().then(() => setEditMode(null));
