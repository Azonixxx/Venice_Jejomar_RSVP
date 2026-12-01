/**
 * STEP 1: Paste your deployed Google Apps Script Web App URL below.
 * Example: "https://script.google.com/macros/s/AKfycbx.../exec"
 * Leave it empty ("") to test the website locally in Demo Mode first.
 */
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzgOEtGTjLRdJfHw7Hj4AGusVhCgkRZIU8ZKE35udMc4dboIgTQkBGmnJEcaAXt1phNyQ/exec";

/**
 * Guest & Wedding Entourage List
 * You can add more guests here anytime using the same format:
 * { name: "Full Name", group: "Group Name", role: "Role Title" }
 */
const GUESTS = [
  // ABAY
  { name: "Mark Bueno", group: "Abay", role: "Best Man" },
  { name: "Sydney Divinagracia", group: "Abay", role: "Bridesmaid" },
  { name: "Glen Car Espique", group: "Abay", role: "Abay" },
  { name: "Jemilyn Bajo", group: "Abay", role: "Abay" },
  { name: "Lee Robin Rosal", group: "Abay", role: "Abay" },
  { name: "China Divinagracia", group: "Abay", role: "Abay" },
  { name: "Ivan San Andress", group: "Abay", role: "Abay" },
  { name: "Mehai Bajo", group: "Abay", role: "Abay" },
  { name: "Charles Kent", group: "Abay", role: "Abay" },
  { name: "Ashka Cotoner", group: "Abay", role: "Abay" },

  // Flower Girl / Ring Bearer
  { name: "Aaliyah Star Zapanta", group: "Flower Girl / Ring Bearer", role: "Flower Girl / Ring Bearer" },
  { name: "Bryze Gideon Santos", group: "Flower Girl / Ring Bearer", role: "Flower Girl / Ring Bearer" },

  // Parents
  { name: "Norway", group: "Parents", role: "Parent" },
  { name: "Rodolfo", group: "Parents", role: "Parent" },
  { name: "Josephine", group: "Parents", role: "Parent" },
  { name: "Jimmy", group: "Parents", role: "Parent" },

  // Ninong
  { name: "Edwin Briones", group: "Ninong", role: "Ninong" },
  { name: "Jelly Topacio", group: "Ninong", role: "Ninong" },
  { name: "Marcelo Lualhati", group: "Ninong", role: "Ninong" },
  { name: "Antonio Baranda", group: "Ninong", role: "Ninong" },
  { name: "Edwin Bustillos", group: "Ninong", role: "Ninong" },
  { name: "Roberto Garlit", group: "Ninong", role: "Ninong" },
  { name: "Seferino Pertubal", group: "Ninong", role: "Ninong" },
  { name: "Celestino Bajo", group: "Ninong", role: "Ninong" },
  { name: "Moises Austria Manaluz", group: "Ninong", role: "Ninong" },
  { name: "Frederick Acorda", group: "Ninong", role: "Ninong" },

  // Ninang
  { name: "Paulina Carmona", group: "Ninang", role: "Ninang" },
  { name: "Grace Mendoza", group: "Ninang", role: "Ninang" },
  { name: "Carole Chula Garlit", group: "Ninang", role: "Ninang" },
  { name: "Corazon Rosal", group: "Ninang", role: "Ninang" },
  { name: "Elvie Estrada", group: "Ninang", role: "Ninang" },
  { name: "Conching Cabading", group: "Ninang", role: "Ninang" },
  { name: "Esmenia Rico", group: "Ninang", role: "Ninang" },
  { name: "Winalyn Urbano", group: "Ninang", role: "Ninang" },
  { name: "Tessie Moreno", group: "Ninang", role: "Ninang" },
  { name: "Wilda Eng", group: "Ninang", role: "Ninang" }
];

// Local fallback storage (used for Demo Mode when GOOGLE_SCRIPT_URL is empty)
const STORAGE_KEY = "venice_jejomar_rsvp_local";
let responsesByName = loadLocalResponses();
let selectedGuest = null;

// DOM elements
const searchInput = document.getElementById("guest-search");
const clearSearchBtn = document.getElementById("clear-search");
const searchHelper = document.getElementById("search-helper");
const searchResults = document.getElementById("search-results");

const attendanceSubtitle = document.getElementById("attendance-subtitle");
const attendingListEl = document.getElementById("attending-list");
const notAttendingListEl = document.getElementById("not-attending-list");
const attendingCountEl = document.getElementById("attending-count");
const notAttendingCountEl = document.getElementById("not-attending-count");

const modal = document.getElementById("rsvp-modal");
const modalCloseBtn = document.getElementById("modal-close");
const modalFormView = document.getElementById("modal-form-view");
const modalSuccessView = document.getElementById("modal-success-view");
const modalGuestRole = document.getElementById("modal-guest-role");
const modalGuestName = document.getElementById("modal-guest-name");
const rsvpForm = document.getElementById("rsvp-form");
const rsvpNote = document.getElementById("rsvp-note");
const formError = document.getElementById("form-error");
const submitBtn = document.getElementById("submit-btn");
const removeBtn = document.getElementById("remove-btn");
const successTitle = document.getElementById("success-title");
const successMessage = document.getElementById("success-message");
const demoNotice = document.getElementById("demo-notice");
const successDoneBtn = document.getElementById("success-done-btn");

function loadLocalResponses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveLocalResponse(name, status) {
  responsesByName[name] = status;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(responsesByName));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function removeLocalResponse(name) {
  delete responsesByName[name];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(responsesByName));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function normalize(text) {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function renderSearchResults(query) {
  const cleanQuery = normalize(query);
  clearSearchBtn.hidden = cleanQuery.length === 0;
  searchResults.innerHTML = "";

  if (!cleanQuery) {
    searchHelper.textContent = "Start typing your first or last name to see matches.";
    return;
  }

  const matches = GUESTS.filter((guest) => {
    const haystack = normalize(`${guest.name} ${guest.role} ${guest.group}`);
    return haystack.includes(cleanQuery);
  });

  if (matches.length === 0) {
    searchHelper.textContent = "No matching name found.";
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent = "We couldn't find that name. Try typing just your first name or last name.";
    searchResults.appendChild(li);
    return;
  }

  searchHelper.textContent = `${matches.length} ${matches.length === 1 ? "match" : "matches"} found — tap your name to RSVP:`;

  matches.forEach((guest) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "result-btn";
    button.setAttribute("role", "option");

    const savedStatus = responsesByName[guest.name];
    const badgeClass = savedStatus ? "result-action answered" : "result-action";
    const badgeText = savedStatus ? `${savedStatus} (Edit)` : "Tap to RSVP";

    button.innerHTML = `
      <span>
        <span class="result-name">${escapeHtml(guest.name)}</span>
        <span class="result-role">${escapeHtml(guest.role)}</span>
      </span>
      <span class="${badgeClass}">${escapeHtml(badgeText)}</span>
    `;

    button.addEventListener("click", () => openModal(guest));
    li.appendChild(button);
    searchResults.appendChild(li);
  });
}

function renderAttendanceLists(attendingNames, notAttendingNames) {
  attendingCountEl.textContent = String(attendingNames.length);
  notAttendingCountEl.textContent = String(notAttendingNames.length);

  renderSingleAttendanceList(attendingListEl, attendingNames, "No confirmed guests yet.", false);
  renderSingleAttendanceList(notAttendingListEl, notAttendingNames, "No declines recorded.", true);
}

function renderSingleAttendanceList(listEl, names, emptyText, isOutlineDot) {
  listEl.innerHTML = "";

  if (names.length === 0) {
    const li = document.createElement("li");
    li.className = "attendance-empty";
    li.textContent = emptyText;
    listEl.appendChild(li);
    return;
  }

  names.forEach((name) => {
    const li = document.createElement("li");
    li.className = "attendance-item";
    const dotClass = isOutlineDot ? "attendance-dot attendance-dot-outline" : "attendance-dot";
    li.innerHTML = `<span class="${dotClass}" aria-hidden="true"></span><span>${escapeHtml(name)}</span>`;
    listEl.appendChild(li);
  });
}

function renderAttendanceFromMap() {
  const attending = [];
  const notAttending = [];

  Object.entries(responsesByName).forEach(([name, status]) => {
    if (status === "Attending") attending.push(name);
    else if (status === "Not Attending") notAttending.push(name);
  });

  attending.sort((a, b) => a.localeCompare(b));
  notAttending.sort((a, b) => a.localeCompare(b));
  renderAttendanceLists(attending, notAttending);
}

/**
 * Fetches the current Attending / Not Attending lists from Google Sheets on page load.
 */
async function loadAttendanceFromSheet() {
  if (!GOOGLE_SCRIPT_URL) {
    renderAttendanceFromMap();
    return;
  }

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "GET",
      redirect: "follow"
    });

    if (!response.ok) {
      throw new Error(`Status ${response.status}`);
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(data.error || "Could not load attendance list.");
    }

    const attending = Array.isArray(data.attending) ? data.attending : [];
    const notAttending = Array.isArray(data.notAttending) ? data.notAttending : [];

    // Sync map so search badges reflect live sheet responses
    responsesByName = {};
    attending.forEach((name) => {
      responsesByName[name] = "Attending";
    });
    notAttending.forEach((name) => {
      responsesByName[name] = "Not Attending";
    });

    renderAttendanceLists(attending, notAttending);
  } catch (err) {
    console.error("Failed to load attendance list:", err);
    attendanceSubtitle.textContent = "Could not load responses right now. Please refresh the page to try again.";
    renderAttendanceLists([], []);
  }
}

function openModal(guest) {
  selectedGuest = guest;
  modalGuestRole.textContent = guest.role;
  modalGuestName.textContent = guest.name;
  rsvpForm.reset();
  formError.hidden = true;
  modalFormView.hidden = false;
  modalSuccessView.hidden = true;
  submitBtn.disabled = false;
  submitBtn.textContent = "Confirm RSVP";
  removeBtn.disabled = false;
  removeBtn.textContent = "Remove My Response";

  // Pre-select their previous choice if they are updating
  const previous = responsesByName[guest.name];
  removeBtn.hidden = !previous;
  if (previous) {
    const radio = rsvpForm.querySelector(`input[name="attendance"][value="${previous}"]`);
    if (radio) radio.checked = true;
  }

  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  selectedGuest = null;
}

async function submitRsvp(event) {
  event.preventDefault();
  if (!selectedGuest) return;

  const selectedRadio = rsvpForm.querySelector('input[name="attendance"]:checked');
  if (!selectedRadio) {
    showError("Please choose whether you will be attending.");
    return;
  }

  const payload = {
    name: selectedGuest.name,
    group: selectedGuest.group,
    role: selectedGuest.role,
    status: selectedRadio.value,
    note: rsvpNote.value.trim()
  };

  formError.hidden = true;
  submitBtn.disabled = true;
  removeBtn.disabled = true;
  submitBtn.textContent = "Saving your RSVP...";

  // If no Google Script URL is configured yet, run in Demo Mode
  if (!GOOGLE_SCRIPT_URL) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    saveLocalResponse(payload.name, payload.status);
    showSuccess(payload, true);
    renderSearchResults(searchInput.value);
    renderAttendanceFromMap();
    return;
  }

  try {
    // Using text/plain avoids CORS preflight (OPTIONS) issues with Google Apps Script
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload),
      redirect: "follow"
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const result = await response.json();
    if (!result.ok) {
      throw new Error(result.error || "Could not save RSVP.");
    }

    responsesByName[payload.name] = payload.status;
    showSuccess(payload, false);
    renderSearchResults(searchInput.value);
    renderAttendanceFromMap();
  } catch (err) {
    console.error("RSVP submission error:", err);
    showError("We couldn't save your response right now. Please check your internet connection and try again.");
    submitBtn.disabled = false;
    removeBtn.disabled = false;
    submitBtn.textContent = "Confirm RSVP";
  }
}

async function removeRsvp() {
  if (!selectedGuest) return;

  const payload = {
    name: selectedGuest.name,
    group: selectedGuest.group,
    role: selectedGuest.role,
    status: "Pending",
    note: ""
  };

  formError.hidden = true;
  submitBtn.disabled = true;
  removeBtn.disabled = true;
  removeBtn.textContent = "Removing response...";

  if (!GOOGLE_SCRIPT_URL) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    removeLocalResponse(payload.name);
    showSuccess(payload, true);
    renderSearchResults(searchInput.value);
    renderAttendanceFromMap();
    return;
  }

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload),
      redirect: "follow"
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const result = await response.json();
    if (!result.ok) {
      throw new Error(result.error || "Could not remove RSVP.");
    }

    delete responsesByName[payload.name];
    showSuccess(payload, false);
    renderSearchResults(searchInput.value);
    renderAttendanceFromMap();
  } catch (err) {
    console.error("RSVP removal error:", err);
    showError("We couldn't remove your response right now. Please check your internet connection and try again.");
    submitBtn.disabled = false;
    removeBtn.disabled = false;
    removeBtn.textContent = "Remove My Response";
  }
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function showSuccess(payload, isDemo) {
  modalFormView.hidden = true;
  modalSuccessView.hidden = false;
  demoNotice.hidden = !isDemo;

  if (payload.status === "Pending") {
    successTitle.textContent = "Response Removed";
    successMessage.textContent =
      `Your RSVP response for ${payload.name} has been cleared. You can search your name anytime if you'd like to respond again.`;
  } else if (payload.status === "Attending") {
    successTitle.textContent = `See you there, ${payload.name.split(" ")[0]}!`;
    successMessage.textContent =
      "Your RSVP has been recorded as Attending. We look forward to celebrating with you at Lokal ng Bueno at 3:00 PM.";
  } else {
    successTitle.textContent = `Thank you, ${payload.name.split(" ")[0]}`;
    successMessage.textContent =
      "Your response has been recorded. We'll miss having you there, and we truly appreciate your love and prayers.";
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Event listeners
searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  renderSearchResults("");
  searchInput.focus();
});

rsvpForm.addEventListener("submit", submitRsvp);
removeBtn.addEventListener("click", removeRsvp);
modalCloseBtn.addEventListener("click", closeModal);
successDoneBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeModal();
});

// Load Attending & Not Attending lists whenever the page opens or refreshes
loadAttendanceFromSheet();
