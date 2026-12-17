// layout.js: the parts that are the same on every page (sidebar, header button, messages, dialog)

const PAGES = [
  ["index.html", "Dashboard"],
  ["events.html", "Events"],
  ["register.html", "Register student"],
  ["registrations.html", "Registrations"],
  ["limits.html", "Department limits"]
];

function renderLayout() {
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

  // Import button: shown only when this browser still has registrations saved by the earlier version
  if (localStorage.getItem(PHASE1_STORAGE_KEY)) {
    $(".page-header").insertAdjacentHTML("beforeend", `
      <div class="header-actions single">
        <button id="importBtn" type="button" class="btn btn-outline-primary">Import saved registrations</button>
      </div>`);
  }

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
