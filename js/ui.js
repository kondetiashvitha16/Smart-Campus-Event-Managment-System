// ui.js: small display helpers that more than one page uses

const $ = selector => document.querySelector(selector);

// Choices for the dropdowns, as [value, text] pairs
const EVENT_OPTIONS = EVENTS.map(({ id, name }) => [id, `${name} (${id})`]);
const DEPT_OPTIONS = DEPARTMENTS.map(dept => [dept, dept]);
const STATUS_OPTIONS = [[CONFIRMED, "Confirmed"], [WAITING, "Waiting List"], [CANCELLED, "Cancelled"]];

function fillSelect(selector, firstOption, options) {
  const first = firstOption ? `<option value="">${firstOption}</option>` : "";
  $(selector).innerHTML = first +
    options.map(([value, text]) => `<option value="${value}">${text}</option>`).join("");
}

// Number cards, used on the Dashboard and Registrations pages
function renderCards(selector, cards) {
  $(selector).innerHTML = cards.map(([label, number, style]) => `
    <div class="panel summary-card ${style}">
      <span>${label}</span>
      <strong>${number}</strong>
    </div>`).join("");
}

function progressBar({ name, occupancy }) {
  return `
    <div class="progress" role="progressbar" aria-label="${name} occupancy" aria-valuenow="${occupancy}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar ${occupancy === 100 ? "full" : ""}" style="width: ${occupancy}%"></div>
    </div>`;
}

// The statistics table, used on the Dashboard and Register pages
function renderStats() {
  $("#statsRows").innerHTML = EVENTS.map(getEventStats).map(stats => `
    <tr>
      <td data-label="Event"><strong>${stats.name}</strong></td>
      <td data-label="Seats">${stats.maxSeats}</td>
      <td data-label="Confirmed">${stats.confirmed}</td>
      <td data-label="Waiting">${stats.waiting}</td>
      <td data-label="Cancelled">${stats.cancelled}</td>
      <td data-label="Available">${stats.available}</td>
      <td data-label="Occupancy"><div class="occupancy-cell">${progressBar(stats)}<span>${stats.occupancy}%</span></div></td>
    </tr>`).join("");
}

// ---------- Notifications and confirmation ----------

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast-message ${type}`;
  toast.textContent = message;
  $("#toasts").append(toast);
  setTimeout(() => toast.remove(), 5000);
}

// Opens the dialog and gives back true only if the user presses the red button
function askConfirm(title, text, yesText) {
  const dialog = $("#confirmDialog");
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = text;
  $("#confirmYes").textContent = yesText;
  dialog.returnValue = "no"; // pressing Esc counts as "no"
  dialog.showModal();

  return new Promise(resolve => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true });
  });
}
