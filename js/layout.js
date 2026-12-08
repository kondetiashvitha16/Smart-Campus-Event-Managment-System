// layout.js: the parts that are the same on every page.
// Writing them once here avoids copying the same HTML into five files.

const PAGES = [
  ["index.html", "Dashboard"],
  ["events.html", "Events"],
  ["register.html", "Register student"],
  ["limits.html", "Department limits"],
  ["registrations.html", "Registrations"]
];

function renderLayout() {
  // "/projects/app/events.html" -> "events.html". An empty name means index.html.
  const currentFile = location.pathname.split("/").pop() || "index.html";

  const links = PAGES.map(([file, title]) => {
    const active = file === currentFile ? `class="active" aria-current="page"` : "";
    return `<a href="${file}" ${active}>${title}</a>`;
  }).join("");

  document.body.insertAdjacentHTML("afterbegin", `
    <aside class="sidebar">
      <div class="sidebar-top">
        <span class="brand">Smart Campus Event Management</span>
        <button id="menuBtn" type="button" class="btn menu-btn" aria-expanded="false" aria-controls="sideNav">Menu</button>
      </div>
      <nav id="sideNav" class="side-nav" aria-label="Pages">${links}</nav>
    </aside>`);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  $(".page-header").insertAdjacentHTML("beforeend", `
    <div class="header-actions">
      <span class="current-date">${today}</span>
      <button id="sampleBtn" type="button" class="btn btn-primary">Load sample data</button>
      <button id="clearBtn" type="button" class="btn btn-outline-danger">Clear all data</button>
    </div>`);

  // Notifications, and one dialog that is reused for every confirmation
  document.body.insertAdjacentHTML("beforeend", `
    <div id="toasts" class="toasts" role="status" aria-live="polite"></div>
    <dialog id="confirmDialog" class="confirm-dialog" aria-labelledby="confirmTitle">
      <form method="dialog">
        <h2 id="confirmTitle"></h2>
        <p id="confirmText"></p>
        <div class="dialog-actions">
          <button value="no" class="btn btn-outline-secondary">Go back</button>
          <button id="confirmYes" value="yes" class="btn btn-danger"></button>
        </div>
      </form>
    </dialog>`);

  $("#menuBtn").addEventListener("click", () => {
    const isOpen = $("#sideNav").classList.toggle("open");
    $("#menuBtn").setAttribute("aria-expanded", isOpen);
  });
}
