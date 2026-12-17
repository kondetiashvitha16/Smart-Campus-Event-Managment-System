// app.js: runs on every page. Each page file supplies its own async renderPage().

renderLayout();

// Loads the page's data from the API and draws it. Any API error becomes a red message.
async function startPage() {
  try {
    await renderPage();
  } catch (error) {
    showError(error);
  }
}

// ---------- Import registrations saved in this browser ----------
// Reads the LocalStorage data of the earlier browser-only version once and sends it to POST /import.
// The server skips anything it already has, so pressing it twice is safe.

$("#importBtn")?.addEventListener("click", async () => {
  const yes = await askConfirm("Import saved registrations?",
    "Registrations saved in this browser will be added. Any that are already there are skipped.", "Import");
  if (!yes) return;

  try {
    const phase1 = JSON.parse(localStorage.getItem(PHASE1_STORAGE_KEY));
    const result = await api.post("/import", { registrations: phase1?.registrations || [] });
    showToast(`Imported ${result.registrationsCreated} registrations and ${result.studentsCreated} students. Skipped ${result.skipped}.`);
    await renderPage();
  } catch (error) {
    showError(error);
  }
});
