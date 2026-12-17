// ui.js: display helpers that more than one page uses

const $ = selector => document.querySelector(selector);

// Makes text safe to put inside innerHTML
const esc = text => String(text ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[ch]);

const DEPT_OPTIONS = DEPARTMENTS.map(dept => [dept, dept]);
const STATUS_OPTIONS = [[CONFIRMED, "Confirmed"], [WAITING, "Waiting"], [CANCELLED, "Cancelled"], [REJECTED, "Rejected"]];
const eventOptions = events => events.map(e => [e.eventId, `${e.name} (${e.eventId}, ${e.startTime}–${e.endTime})`]);

function fillSelect(selector, firstOption, options) {
  const first = firstOption ? `<option value="">${firstOption}</option>` : "";
  $(selector).innerHTML = first +
    options.map(([value, text]) => `<option value="${esc(value)}">${esc(text)}</option>`).join("");
}

// Number cards: [label, number, style]
function renderCards(selector, cards) {
  $(selector).innerHTML = cards.map(([label, number, style]) => `
    <div class="panel summary-card ${style}">
      <span>${esc(label)}</span>
      <strong>${number}</strong>
    </div>`).join("");
}

function progressBar({ name, occupancy }) {
  return `
    <div class="progress" role="progressbar" aria-label="${esc(name)} occupancy" aria-valuenow="${occupancy}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar ${occupancy === 100 ? "full" : ""}" style="width: ${occupancy}%"></div>
    </div>`;
}

// Status words exactly as the PDF shows them
function statusText(reg) {
  if (reg.status === CONFIRMED) return reg.promoted ? "Promoted to Confirmed" : "Confirmed";
  if (reg.status === WAITING) return `Waiting #${reg.waitingPosition}`;
  if (reg.status === REJECTED) return `Rejected: ${reg.reason || "not allowed"}`;
  return reg.status;
}

function statusBadge(reg) {
  const style = { Confirmed: "confirmed", Waiting: "waiting" }[reg.status] || "cancelled";
  return `<span class="status-badge ${style}">${esc(statusText(reg))}</span>`;
}

// The event-wise statistics table, from GET /reports/events
function renderStats(report) {
  $("#statsRows").innerHTML = report.events.map(e => `
    <tr>
      <td data-label="Event"><strong>${esc(e.name)} (${esc(e.eventId)})</strong><small>${esc(e.startTime)}–${esc(e.endTime)}</small></td>
      <td data-label="Confirmed / seats">${e.confirmed} / ${e.maxSeats}</td>
      <td data-label="Waiting">${e.waiting}</td>
      <td data-label="Cancelled">${e.cancelled}</td>
      <td data-label="Filled"><div class="occupancy-cell">${progressBar(e)}<span>${e.occupancy}%</span></div></td>
    </tr>`).join("");
}

// ---------- Notifications and confirmation ----------

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast-message ${type}`;
  toast.textContent = message;
  $("#toasts").append(toast);
  setTimeout(() => toast.remove(), 6000);
}

// Shows an API error as a red message: "Arjun already has E101 at this time"
function showError(error) {
  showToast(error.message, "error");
}

// Opens the dialog and gives back true only if the user presses the red button
function askConfirm(title, text, yesText) {
  const dialog = $("#confirmDialog");
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = text;
  $("#confirmYes").textContent = yesText;
  dialog.returnValue = "no";
  dialog.showModal();

  return new Promise(resolve => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true });
  });
}
