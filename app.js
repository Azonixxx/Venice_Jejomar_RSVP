/**
 * STEP 1: Your deployed Google Apps Script Web App URL.
 * Example: "https://script.google.com/macros/s/AKfycbx.../exec"
 */
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzgOEtGTjLRdJfHw7Hj4AGusVhCgkRZIU8ZKE35udMc4dboIgTQkBGmnJEcaAXt1phNyQ/exec";

// Local fallback storage (used only if GOOGLE_SCRIPT_URL is empty)
const STORAGE_KEY = "venice_jejomar_attendees_local";
let attendingGuests = loadLocalAttendees();
let pendingRemoveName = null;

// DOM elements
const rsvpForm = document.getElementById("rsvp-form");
const firstNameInput = document.getElementById("first-name");
const lastNameInput = document.getElementById("last-name");
const rsvpNote = document.getElementById("rsvp-note");
const formError = document.getElementById("form-error");
const submitBtn = document.getElementById("submit-btn");

const attendanceSubtitle = document.getElementById("attendance-subtitle");
const attendingListEl = document.getElementById("attending-list");
const attendingCountEl = document.getElementById("attending-count");

const modal = document.getElementById("rsvp-modal");
const modalCloseBtn = document.getElementById("modal-close");
const modalConfirmRemove = document.getElementById("modal-confirm-remove");
const confirmRemoveTitle = document.getElementById("confirm-remove-title");
const confirmRemoveMessage = document.getElementById("confirm-remove-message");
const removeError = document.getElementById("remove-error");
const confirmRemoveBtn = document.getElementById("confirm-remove-btn");
const cancelRemoveBtn = document.getElementById("cancel-remove-btn");
const modalSuccessView = document.getElementById("modal-success-view");
const successBadge = document.getElementById("success-badge");
const successTitle = document.getElementById("success-title");
const successMessage = document.getElementById("success-message");
const demoNotice = document.getElementById("demo-notice");
const successDoneBtn = document.getElementById("success-done-btn");

function loadLocalAttendees() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAttendees(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function cleanNamePart(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function formatDisplayName(firstName, lastName) {
  return `${cleanNamePart(firstName)} ${cleanNamePart(lastName)}`.trim();
}

function renderAttendingList(names) {
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  animateCountBadge(attendingCountEl, sorted.length);
  attendingListEl.innerHTML = "";

  if (sorted.length === 0) {
    const li = document.createElement("li");
    li.className = "attendance-empty";
    li.textContent = "Be the first to confirm your attendance above!";
    attendingListEl.appendChild(li);
    return;
  }

  sorted.forEach((name, index) => {
    const li = document.createElement("li");
    li.className = "attendance-item";
    li.style.setProperty("--stagger", String(Math.min(index, 16)));
    li.innerHTML = `
      <span class="attendance-guest-info">
        <span class="attendance-dot" aria-hidden="true"></span>
        <span class="attendance-guest-name">${escapeHtml(name)}</span>
      </span>
      <button type="button" class="guest-remove-btn" aria-label="Remove ${escapeHtml(name)}">Remove</button>
    `;
    const btn = li.querySelector(".guest-remove-btn");
    btn.addEventListener("click", () => openRemoveConfirmModal(name));
    attendingListEl.appendChild(li);
  });
}

/**
 * Fetches the current Attending guest list from Google Sheets on page load / refresh.
 */
async function loadAttendanceFromSheet() {
  if (!GOOGLE_SCRIPT_URL) {
    renderAttendingList(attendingGuests);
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
      throw new Error(data.error || "Could not load guest list.");
    }

    attendingGuests = Array.isArray(data.attending) ? data.attending : [];
    renderAttendingList(attendingGuests);
  } catch (err) {
    console.error("Failed to load attending list:", err);
    attendanceSubtitle.textContent = "Could not load guests right now. Please refresh the page to try again.";
    renderAttendingList([]);
  }
}

function openRemoveConfirmModal(fullName) {
  pendingRemoveName = fullName;
  modalSuccessView.hidden = true;
  modalConfirmRemove.hidden = false;
  removeError.hidden = true;
  removeError.textContent = "";
  confirmRemoveTitle.textContent = `Remove ${fullName}?`;
  confirmRemoveMessage.textContent = "This will remove the name from the attending guest list.";
  confirmRemoveBtn.disabled = false;
  cancelRemoveBtn.disabled = false;
  confirmRemoveBtn.textContent = "Yes, Remove";
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function openResultModal({ title, message, symbol, isDemo, celebrate }) {
  pendingRemoveName = null;
  modalConfirmRemove.hidden = true;
  modalSuccessView.hidden = false;
  successBadge.textContent = symbol || "✓";
  successTitle.textContent = title;
  successMessage.textContent = message;
  demoNotice.hidden = !isDemo;
  modal.hidden = false;
  document.body.style.overflow = "hidden";

  if (celebrate) {
    launchWeddingCelebration();
  }
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  pendingRemoveName = null;
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function clearError() {
  formError.hidden = true;
  formError.textContent = "";
}

function setBusy(isBusy) {
  submitBtn.disabled = isBusy;
  submitBtn.textContent = isBusy ? "Confirming attendance..." : "Confirm Attendance";
}

function upsertLocalGuest(fullName) {
  const lower = fullName.toLowerCase();
  const idx = attendingGuests.findIndex((n) => n.toLowerCase() === lower);
  if (idx === -1) {
    attendingGuests.push(fullName);
  } else {
    attendingGuests[idx] = fullName;
  }
  saveLocalAttendees(attendingGuests);
}

function removeLocalGuest(fullName) {
  const lower = fullName.toLowerCase();
  const before = attendingGuests.length;
  attendingGuests = attendingGuests.filter((n) => n.toLowerCase() !== lower);
  saveLocalAttendees(attendingGuests);
  return attendingGuests.length < before;
}

async function submitRsvp(event) {
  event.preventDefault();
  clearError();

  const firstName = cleanNamePart(firstNameInput.value);
  const lastName = cleanNamePart(lastNameInput.value);
  const note = rsvpNote.value.trim();

  if (!firstName || !lastName) {
    showError("Please enter both your first name and last name.");
    if (!firstName) firstNameInput.focus();
    else lastNameInput.focus();
    return;
  }

  const fullName = formatDisplayName(firstName, lastName);
  const payload = {
    action: "add",
    firstName,
    lastName,
    fullName,
    name: fullName,
    status: "Attending",
    note
  };

  setBusy(true);

  if (!GOOGLE_SCRIPT_URL) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    upsertLocalGuest(fullName);
    renderAttendingList(attendingGuests);
    rsvpForm.reset();
    setBusy(false);
    openResultModal({
      title: `See you there, ${firstName}!`,
      message: `${fullName} has been added to our guest list. We can't wait to celebrate with you on January 15, 2027 at Lokal ng Bueno at 3:00 PM.`,
      symbol: "✓",
      isDemo: true,
      celebrate: true
    });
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
      throw new Error(result.error || "Could not save your RSVP.");
    }

    upsertLocalGuest(fullName);
    renderAttendingList(attendingGuests);
    rsvpForm.reset();
    setBusy(false);

    openResultModal({
      title: `See you there, ${firstName}!`,
      message: `${fullName} has been added to our guest list. We can't wait to celebrate with you on January 15, 2027 at Lokal ng Bueno at 3:00 PM.`,
      symbol: "✓",
      isDemo: false,
      celebrate: true
    });
  } catch (err) {
    console.error("RSVP submission error:", err);
    showError("We couldn't save your response right now. Please check your internet connection and try again.");
    setBusy(false);
  }
}

async function confirmRemoveGuest() {
  if (!pendingRemoveName) return;

  const fullName = pendingRemoveName;
  const payload = {
    action: "remove",
    fullName,
    name: fullName
  };

  removeError.hidden = true;
  confirmRemoveBtn.disabled = true;
  cancelRemoveBtn.disabled = true;
  confirmRemoveBtn.textContent = "Removing...";

  if (!GOOGLE_SCRIPT_URL) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    removeLocalGuest(fullName);
    renderAttendingList(attendingGuests);
    openResultModal({
      title: "Guest Removed",
      message: `${fullName} has been removed from the attending list.`,
      symbol: "—",
      isDemo: true,
      celebrate: false
    });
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
      throw new Error(result.error || "Could not remove guest.");
    }

    removeLocalGuest(fullName);
    renderAttendingList(attendingGuests);

    openResultModal({
      title: "Guest Removed",
      message: `${fullName} has been removed from the attending list.`,
      symbol: "—",
      isDemo: false,
      celebrate: false
    });
  } catch (err) {
    console.error("Guest removal error:", err);
    removeError.textContent = "We couldn't remove this guest right now. Please check your internet connection and try again.";
    removeError.hidden = false;
    confirmRemoveBtn.disabled = false;
    cancelRemoveBtn.disabled = false;
    confirmRemoveBtn.textContent = "Yes, Remove";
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

// Form & Modal event listeners
rsvpForm.addEventListener("submit", submitRsvp);
confirmRemoveBtn.addEventListener("click", confirmRemoveGuest);
cancelRemoveBtn.addEventListener("click", closeModal);
modalCloseBtn.addEventListener("click", closeModal);
successDoneBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeModal();
});

/* =========================================================
   CINEMATIC WEDDING MOTION & SCROLLYTELLING ENGINE
   ========================================================= */
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Shared fullscreen FX particle system (handles both tap sparks & grand celebration fireworks)
const fxParticles = [];
let fxAnimating = false;

function ensureFxLoop() {
  if (fxAnimating || prefersReducedMotion) return;
  const canvas = document.getElementById("celebration-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  fxAnimating = true;

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFx();

  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.rotation += p.vRot;

      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - Math.pow(progress, 1.5));

      if (p.life >= p.maxLife) {
        fxParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === "star") {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === "diamond") {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.8);
        ctx.lineTo(s * 0.55, 0);
        ctx.lineTo(0, s * 0.8);
        ctx.lineTo(-s * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const flutter = Math.cos(p.life * 0.22 + p.phase);
        ctx.scale(1, Math.max(0.2, Math.abs(flutter)));
        ctx.fillRect(-p.size * 0.55, -p.size * 0.28, p.size * 1.1, p.size * 0.56);
      }

      ctx.restore();
    }

    if (fxParticles.length > 0) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      fxAnimating = false;
    }
  }

  requestAnimationFrame(tick);
}

function spawnBurst(x, y, count, speedScale, maxLifeBase) {
  if (prefersReducedMotion) return;
  const palette = ["#0a0a0a", "#ffffff", "#dcdcd8", "#555555", "#f3f3f0", "#a6a6a2"];
  const shapes = ["star", "diamond", "ribbon", "ribbon", "ring"];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (1.8 + Math.random() * 6.5) * speedScale;
    fxParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.6 * speedScale,
      gravity: 0.12 + Math.random() * 0.08,
      drag: 0.982,
      size: 4 + Math.random() * 7.5,
      color: palette[Math.floor(Math.random() * palette.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.26,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      phase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: maxLifeBase + Math.floor(Math.random() * 40)
    });
  }

  ensureFxLoop();
}

function launchWeddingCelebration() {
  if (prefersReducedMotion) return;
  const w = window.innerWidth;
  const h = window.innerHeight;

  spawnBurst(w * 0.5, h * 0.45, 70, 1.15, 95);

  setTimeout(() => {
    spawnBurst(w * 0.18, h * 0.55, 42, 1.05, 90);
    spawnBurst(w * 0.82, h * 0.55, 42, 1.05, 90);
  }, 240);

  setTimeout(() => {
    spawnBurst(w * 0.5, h * 0.25, 50, 0.95, 105);
  }, 520);
}

function initTapSparks() {
  if (prefersReducedMotion) return;
  document.addEventListener("pointerdown", (e) => {
    const target = e.target.closest(".spark-tap, .event-card, .hero-seal");
    if (!target) return;
    spawnBurst(e.clientX, e.clientY, 12, 0.55, 36);
  });
}

function initSplitTypography() {
  const words = document.querySelectorAll('[data-split="chars"]');
  words.forEach((wordEl) => {
    const text = wordEl.textContent || "";
    const baseDelay = parseFloat(wordEl.getAttribute("data-base-delay") || "0.2");
    wordEl.setAttribute("aria-label", text);
    wordEl.textContent = "";

    Array.from(text).forEach((char, idx) => {
      const span = document.createElement("span");
      span.className = "char-unit";
      span.textContent = char === " " ? "\u00A0" : char;
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--char-delay", `${(baseDelay + idx * 0.055).toFixed(3)}s`);
      wordEl.appendChild(span);
    });
  });
}

function initHeroAmbientCanvas() {
  if (prefersReducedMotion) return;
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const parent = canvas.parentElement;
  let width = 0;
  let height = 0;
  let pointerX = 0.5;
  let pointerY = 0.5;

  function resize() {
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize);

  parent.addEventListener("pointermove", (e) => {
    const rect = parent.getBoundingClientRect();
    pointerX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    pointerY = (e.clientY - rect.top) / Math.max(rect.height, 1);
  });

  const count = window.innerWidth < 600 ? 34 : 52;
  const motes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.9 + Math.random() * 2.6,
    vy: -(0.16 + Math.random() * 0.42),
    vx: (Math.random() - 0.5) * 0.22,
    twinkleSpeed: 0.015 + Math.random() * 0.03,
    phase: Math.random() * Math.PI * 2,
    isStar: Math.random() > 0.68
  }));

  function render() {
    ctx.clearRect(0, 0, width, height);

    const driftX = (pointerX - 0.5) * 0.35;
    const driftY = (pointerY - 0.5) * 0.2;

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.phase += m.twinkleSpeed;
      m.x += m.vx + Math.sin(m.phase * 0.7) * 0.16 + driftX;
      m.y += m.vy + driftY;

      if (m.y < -12) {
        m.y = height + 12;
        m.x = Math.random() * width;
      }
      if (m.x < -12) m.x = width + 12;
      if (m.x > width + 12) m.x = -12;

      const alpha = 0.18 + ((Math.sin(m.phase) + 1) * 0.5) * 0.65;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#ffffff";
      ctx.translate(m.x, m.y);

      if (m.isStar) {
        const s = m.r * 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
}

function initCardTilt() {
  if (prefersReducedMotion || window.matchMedia("(pointer: coarse)").matches) return;

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transition = "transform 0.12s ease-out, box-shadow 0.25s ease";
      card.style.transform = `perspective(700px) rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) translateY(-4px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transition = "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease";
      card.style.transform = "";
    });
  });
}

function animateCountBadge(el, targetValue) {
  const current = parseInt(el.textContent, 10) || 0;
  if (prefersReducedMotion || current === targetValue) {
    el.textContent = String(targetValue);
    return;
  }

  const duration = 680;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(current + (targetValue - current) * eased);
    el.textContent = String(value);

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.classList.add("is-pop");
      setTimeout(() => el.classList.remove("is-pop"), 380);
    }
  }

  requestAnimationFrame(tick);
}

function initIntroCurtain() {
  const curtain = document.getElementById("intro-curtain");
  if (!curtain || prefersReducedMotion) {
    document.body.classList.add("hero-ready");
    if (curtain) curtain.classList.add("is-done");
    return;
  }

  setTimeout(() => {
    curtain.classList.add("is-opening");
    document.body.classList.add("hero-ready");
  }, 820);

  setTimeout(() => {
    curtain.classList.add("is-done");
  }, 1950);
}

function initScrollStorytelling() {
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  const progressBar = document.getElementById("scroll-progress");
  const sealText = document.querySelector(".seal-text");
  const heroDarkContent = document.querySelector(".hero-dark-content");
  const heroLightContent = document.querySelector(".hero-light-content");
  const chapterDots = Array.from(document.querySelectorAll(".chapter-dot"));
  const sections = ["top", "dress-code", "gift-ideas", "rsvp", "entourage", "guest-responses"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -6% 0px"
      }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const ratio = Math.min(Math.max(scrollY / maxScroll, 0), 1);

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    const probe = scrollY + window.innerHeight * 0.42;
    let activeId = "top";
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) {
        activeId = sections[i].id;
      }
    }
    chapterDots.forEach((dot) => {
      dot.classList.toggle("is-active", dot.getAttribute("data-target") === activeId);
    });

    if (prefersReducedMotion) return;

    if (sealText) {
      sealText.style.transform = `rotate(${Math.min(scrollY * 0.22, 180)}deg)`;
    }
    if (scrollY < window.innerHeight * 1.3) {
      if (heroDarkContent) {
        heroDarkContent.style.transform = `translate3d(0, ${(scrollY * 0.11).toFixed(1)}px, 0)`;
      }
      if (heroLightContent) {
        heroLightContent.style.transform = `translate3d(0, ${(scrollY * 0.05).toFixed(1)}px, 0)`;
      }
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );

  updateOnScroll();
}

/**
 * Interactive Entourage category filter tabs (display showcase only — entourage is already invited).
 */
function initEntourageShowcase() {
  const tabs = Array.from(document.querySelectorAll(".entourage-tab"));
  const blocks = Array.from(document.querySelectorAll("#entourage [data-category]"));

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const filter = tab.getAttribute("data-filter") || "all";

      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });

      blocks.forEach((block) => {
        const category = block.getAttribute("data-category");
        const shouldShow = filter === "all" || category === filter;
        block.classList.toggle("entourage-hidden", !shouldShow);

        if (shouldShow) {
          block.classList.add("is-visible");
          block.querySelectorAll("[data-reveal]").forEach((child) => child.classList.add("is-visible"));
          block.classList.remove("entourage-pop");
          void block.offsetWidth;
          block.classList.add("entourage-pop");
        }
      });
    });
  });
}

/**
 * Background Wedding Music Controller (Automatic playback + clean Mute / Unmute toggle).
 */
function initBackgroundMusic() {
  const audio = document.getElementById("bg-music");
  const toggleBtn = document.getElementById("music-toggle");
  const labelEl = document.getElementById("music-label");
  if (!audio || !toggleBtn || !labelEl) return;

  const TARGET_VOLUME = 0.45;
  const INTRO_SILENCE_OFFSET = 1.15;
  let userMuted = false;
  let hasStarted = false;
  let isStarting = false;
  let skippedIntro = false;
  let warmUpActive = false;
  let fadeTimer = null;

  function skipLeadingSilence() {
    if (skippedIntro || audio.readyState < 1) return;
    if (audio.currentTime < INTRO_SILENCE_OFFSET) {
      try {
        audio.currentTime = INTRO_SILENCE_OFFSET;
        skippedIntro = true;
      } catch {
        // Retry once media becomes seekable
      }
    } else {
      skippedIntro = true;
    }
  }

  audio.addEventListener("loadedmetadata", skipLeadingSilence, { once: true });
  audio.addEventListener("playing", skipLeadingSilence, { once: true });
  skipLeadingSilence();

  function fadeVolume(toVolume, durationMs, onDone) {
    if (fadeTimer) clearInterval(fadeTimer);
    const steps = 16;
    const stepTime = Math.max(15, Math.round(durationMs / steps));
    const startVol = audio.volume;
    let step = 0;

    fadeTimer = setInterval(() => {
      step += 1;
      const ratio = step / steps;
      audio.volume = Math.max(0, Math.min(1, startVol + (toVolume - startVol) * ratio));
      if (step >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (onDone) onDone();
      }
    }, stepTime);
  }

  function updateButtonUI(muted) {
    toggleBtn.classList.toggle("is-playing", !muted);
    toggleBtn.classList.toggle("is-muted", muted);
    toggleBtn.classList.remove("is-waiting");
    toggleBtn.setAttribute("aria-pressed", muted ? "true" : "false");

    if (muted) {
      labelEl.textContent = "Unmute";
      toggleBtn.setAttribute("aria-label", "Unmute wedding music");
    } else {
      labelEl.textContent = "Mute";
      toggleBtn.setAttribute("aria-label", "Mute wedding music");
    }
  }

  async function tryAutoPlay() {
    if (userMuted || isStarting) return false;
    isStarting = true;
    warmUpActive = false;
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    try {
      audio.muted = false;
      audio.volume = TARGET_VOLUME;
      skipLeadingSilence();
      await audio.play();
      if (userMuted) {
        audio.pause();
        audio.muted = true;
        return false;
      }
      skipLeadingSilence();
      hasStarted = true;
      updateButtonUI(false);
      removeUnlockListeners();
      return true;
    } catch {
      return false;
    } finally {
      isStarting = false;
    }
  }

  function warmUpAudioBuffer() {
    if (hasStarted || isStarting || userMuted || !audio.paused) return;
    warmUpActive = true;
    audio.muted = true;
    audio.play().then(() => {
      skipLeadingSilence();
      if (warmUpActive && !hasStarted && !isStarting && !userMuted && audio.muted) {
        audio.pause();
      }
      warmUpActive = false;
    }).catch(() => {
      warmUpActive = false;
    });
  }

  function muteMusic() {
    userMuted = true;
    warmUpActive = false;
    updateButtonUI(true);
    removeUnlockListeners();
    fadeVolume(0, 260, () => {
      audio.pause();
      audio.muted = true;
    });
  }

  function removeUnlockListeners() {
    window.removeEventListener("pointerdown", unlockOnFirstGesture, true);
    window.removeEventListener("touchstart", unlockOnFirstGesture, true);
    window.removeEventListener("touchend", unlockOnFirstGesture, true);
    window.removeEventListener("click", unlockOnFirstGesture, true);
    window.removeEventListener("keydown", unlockOnFirstGesture, true);
  }

  function unlockOnFirstGesture(e) {
    if (e.target && e.target.closest && e.target.closest("#music-toggle")) {
      return;
    }
    if (!userMuted) {
      tryAutoPlay();
    }
  }

  toggleBtn.addEventListener("click", () => {
    if (!userMuted) {
      muteMusic();
    } else {
      userMuted = false;
      updateButtonUI(false);
      tryAutoPlay();
    }
  });

  // Pause if guest switches tabs or locks phone; resume automatically when back
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (!userMuted && !audio.paused) {
        audio.pause();
      }
    } else if (!userMuted && hasStarted) {
      audio.play().catch(() => {});
    }
  });

  updateButtonUI(false);
  // Attempt immediate autoplay right away; if blocked, warm up buffer while muted
  tryAutoPlay().then((started) => {
    if (!started) {
      warmUpAudioBuffer();
    }
  });

  // Silent fallback for browsers that require a first interaction to unlock sound
  window.addEventListener("pointerdown", unlockOnFirstGesture, { capture: true, passive: true });
  window.addEventListener("touchstart", unlockOnFirstGesture, { capture: true, passive: true });
  window.addEventListener("touchend", unlockOnFirstGesture, { capture: true, passive: true });
  window.addEventListener("click", unlockOnFirstGesture, { capture: true, passive: true });
  window.addEventListener("keydown", unlockOnFirstGesture, { capture: true });
}

initSplitTypography();
initHeroAmbientCanvas();
initIntroCurtain();
initScrollStorytelling();
initEntourageShowcase();
initTapSparks();
initCardTilt();
initBackgroundMusic();

// Load Who's Attending list whenever the page opens or refreshes
loadAttendanceFromSheet();
