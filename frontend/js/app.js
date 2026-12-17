// app.js: runs on every page. It loads the data, then each page file
// supplies its own renderPage() function to show what that page needs.

renderLayout();

function startPage() {
  const loadedSafely = loadState();
  renderPage();
  if (!loadedSafely) showToast("Saved data was damaged, so the app started empty.", "error");
}

function saveAndRender() {
  if (!saveState()) showToast("The browser could not save this change.", "error");
  renderPage();
}

function promotedText(promoted) {
  return promoted.map(reg => ` ${reg.name} is promoted from the waiting list.`).join("");
}

// ---------- Keep open pages up to date ----------

function reloadData() {
  loadState();
  renderPage();
}

// Another tab of this app saved a change
window.addEventListener("storage", reloadData);

// The Back button can show an old copy of the page
window.addEventListener("pageshow", event => {
  if (event.persisted) reloadData();
});

// ---------- Sample data and clear all ----------

$("#sampleBtn").addEventListener("click", async () => {
  if (state.registrations.length > 0) {
    const yes = await askConfirm("Load sample data?", "This replaces all current registrations and limits.", "Replace data");
    if (!yes) return;
  }
  loadSampleData();
  window.resetPage?.(); // empties the forms, on pages that have them
  saveAndRender();
  showToast("Sample data loaded.");
});

$("#clearBtn").addEventListener("click", async () => {
  const yes = await askConfirm("Clear all data?", "This deletes every registration and department limit. It cannot be undone.", "Clear all data");
  if (!yes) return;
  clearData();
  window.resetPage?.();
  saveAndRender();
  showToast("All data is cleared.");
});
