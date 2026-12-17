// dashboard.js: totals, statistics, every student's status in every event, and the department report

function deptList(list) {
  return list.length ? list.map(d => `${esc(d.dept)} ${d.count}`).join(", ") : "–";
}

async function renderPage() {
  // Two requests at the same time: the report and all registrations
  const [report, registrations] = await Promise.all([
    api.get("/reports/events"),
    api.get("/registrations")
  ]);

  renderCards("#summaryCards", [
    ["Confirmed (all)", report.totals.confirmed, "is-confirmed"],
    ["Waiting (all)", report.totals.waiting, "is-waiting"],
    ["Total events", report.totals.events, ""]
  ]);
  renderStats(report);

  // One row per student, one column per event, showing their LATEST registration there
  const events = report.events;
  $("#matrixHead").innerHTML = `<tr><th>Student</th>${events.map(e => `<th>${esc(e.eventId)} ${esc(e.name)}</th>`).join("")}</tr>`;

  const students = [];
  const latest = {}; // "101|E101" -> registration
  registrations.forEach(reg => {
    if (!students.some(s => s.studentId === reg.studentId)) students.push(reg);
    latest[`${reg.studentId}|${reg.eventId}`] = reg; // list is oldest first, so the last one wins
  });

  $("#matrixRows").innerHTML = students.map(s => `
    <tr>
      <td data-label="Student"><strong>${esc(s.name)}</strong> <small class="d-inline">${esc(s.studentId)}</small></td>
      ${events.map(e => {
        const reg = latest[`${s.studentId}|${e.eventId}`];
        return `<td data-label="${esc(e.eventId)}">${reg ? statusBadge(reg) : "–"}</td>`;
      }).join("")}
    </tr>`).join("");
  $("#matrixEmpty").hidden = students.length > 0;

  $("#deptRows").innerHTML = events.map(e => `
    <tr>
      <td data-label="Event"><strong>${esc(e.eventId)}</strong> ${esc(e.name)}</td>
      <td data-label="Confirmed">${deptList(e.confirmedByDept)}</td>
      <td data-label="Waiting">${deptList(e.waitingByDept)}</td>
    </tr>`).join("");
}

startPage();
