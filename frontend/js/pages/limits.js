// limits.js: department-wise limits (the surprise change)

fillSelect("#limitEvent", "", EVENT_OPTIONS);

function renderPage() {
  const eventId = $("#limitEvent").value;
  $("#limitRows").innerHTML = DEPARTMENTS.map(dept => {
    const limit = getDeptLimit(eventId, dept);
    const used = countDept(getActive(), eventId, dept);
    return `
      <div>
        <label for="limit-${dept}" class="form-label">${dept}</label>
        <input id="limit-${dept}" data-dept="${dept}" type="number" min="1" step="1" class="form-control" placeholder="No limit" value="${limit === Infinity ? "" : limit}">
        <small class="text-secondary">${used} registered</small>
      </div>`;
  }).join("");
}

$("#limitEvent").addEventListener("change", renderPage);

$("#limitForm").addEventListener("submit", event => {
  event.preventDefault();
  const eventId = $("#limitEvent").value;
  const limits = {};
  let allValid = true;

  document.querySelectorAll("#limitRows input").forEach(input => {
    const value = Number(input.value);
    const isEmpty = input.value === "" && !input.validity.badInput;
    const isValid = isEmpty || (Number.isInteger(value) && value >= 1);
    input.classList.toggle("is-invalid", !isValid);
    if (!isValid) allValid = false;
    if (!isEmpty) limits[input.dataset.dept] = value;
  });

  if (!allValid) {
    showToast("Limits must be whole numbers from 1, or empty for no limit.", "error");
    return;
  }

  const promoted = setDeptLimits(eventId, limits);
  saveAndRender();
  showToast(`Limits saved for ${getEvent(eventId).name}.${promotedText(promoted)}`);
});

startPage();
