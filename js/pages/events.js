// events.js: one card for each event

function getEventState(stats) {
  if (isEventClosed(stats.id)) {
    return { badge: "Closed", style: "cancelled", button: "Registration closed", note: "Every department has reached its limit." };
  }
  if (stats.available === 0) {
    return { badge: "Full", style: "waiting", button: "Join waiting list", note: "Seats are full. New students join the waiting list." };
  }
  return { badge: "Open", style: "confirmed", button: "Register", note: "Seats are available." };
}

function renderPage() {
  $("#eventCards").innerHTML = EVENTS.map(getEventStats).map(stats => {
    const { badge, style, button, note } = getEventState(stats);
    return `
      <div class="col-md-6 col-xl-4">
        <article class="panel event-card">
          <div class="panel-head">
            <div>
              <h2>${stats.name}</h2>
              <span class="text-secondary">${stats.id}, ${stats.venue}</span>
            </div>
            <span class="status-badge ${style}">${badge}</span>
          </div>
          <div>
            <div class="occupancy-text"><span>${stats.confirmed} of ${stats.maxSeats} seats filled</span><span>${stats.occupancy}%</span></div>
            ${progressBar(stats)}
          </div>
          <dl class="event-numbers">
            <div><dt>Capacity</dt><dd>${stats.maxSeats}</dd></div>
            <div><dt>Confirmed</dt><dd>${stats.confirmed}</dd></div>
            <div><dt>Waiting</dt><dd>${stats.waiting}</dd></div>
            <div><dt>Available</dt><dd>${stats.available}</dd></div>
          </dl>
          <p class="event-note">${note}</p>
          ${badge === "Closed"
            ? `<button type="button" class="btn btn-outline-primary" disabled>${button}</button>`
            : `<a class="btn btn-outline-primary" href="register.html?event=${stats.id}">${button}</a>`}
        </article>
      </div>`;
  }).join("");
}

startPage();
