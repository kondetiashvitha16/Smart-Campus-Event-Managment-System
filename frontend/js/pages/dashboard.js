// dashboard.js: totals and event-wise statistics

function renderSummary() {
  const stats = getDashboardStats();
  renderCards("#summaryCards", [
    ["Total events", stats.events, ""],
    ["Total registrations", stats.registrations, ""],
    ["Confirmed", stats.confirmed, "is-confirmed"],
    ["On waiting lists", stats.waiting, "is-waiting"],
    ["Available seats", stats.available, "is-primary"]
  ]);
}

function renderPage() {
  renderSummary();
  renderStats();
}

startPage();
