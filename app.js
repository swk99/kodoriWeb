/**
 * Kodori Study Timer — sessions in localStorage
 */

const STORAGE_KEY = "kodori_study_sessions_v1";

/** 기록·시간 표시 기준 (영국, BST/GMT 자동) */
const APP_TIMEZONE = "Europe/London";

const LEGACY_HERO_PATH = "images/kodori-hero.png";
const HOME_GALLERY_IDX_KEY = "kodori_home_idx";

/** `?svg=1` — image load 실패 시 이모지 대신 인라인 SVG(디버그) */
function wantsSvgMascotDebug() {
  try {
    const v = new URLSearchParams(location.search).get("svg");
    return v === "1" || v === "true";
  } catch {
    return false;
  }
}

/** 이미지 src 바꾸기 직전: 로드 결과 나올 때까지 이모지 표시 */
function showPendingMascot(img) {
  if (!img) return;
  const emojiWrap =
    img.id === "kodori-hero-img"
      ? document.getElementById("kodori-home-emoji-wrap")
      : document.getElementById("kodori-timer-emoji-wrap");
  const svg =
    img.id === "kodori-hero-img"
      ? document.getElementById("kodori-mascot-svg")
      : document.getElementById("kodori-timer-svg");
  if (!emojiWrap || !svg) return;
  img.hidden = true;
  svg.hidden = true;
  emojiWrap.hidden = false;
}

/** @typedef {"focus" | "sleepy" | "sparkle"} MoodTier */

/** @typedef {{ id: string, subject: string, startISO: string, endISO: string }} Session */

/** @type {Record<string, HTMLElement | null>} */
let els;

/** @type {{ subject: string, startMs: number } | null} */
let activeRun = null;
/** @type {ReturnType<typeof setInterval> | null} */
let tickId = null;

/** @type {MoodTier | null} */
let lastMoodTier = null;

/** @typedef {{ home: string[], timer: { focus: string[], sleepy: string[], sparkle: string[] } }} KodoriGallery */

/** @returns {KodoriGallery} */
function getGallery() {
  const raw = typeof window !== "undefined" ? window.KODORI_GALLERY : undefined;
  const o = raw && typeof raw === "object" ? /** @type {Record<string, unknown>} */ (raw) : {};
  const home = Array.isArray(o.home) ? filterPathStrings(/** @type {unknown[]} */ (o.home)) : [];
  const tr = o.timer && typeof o.timer === "object" ? /** @type {Record<string, unknown>} */ (o.timer) : {};
  return {
    home,
    timer: {
      focus: Array.isArray(tr.focus) ? filterPathStrings(/** @type {unknown[]} */ (tr.focus)) : [],
      sleepy: Array.isArray(tr.sleepy) ? filterPathStrings(/** @type {unknown[]} */ (tr.sleepy)) : [],
      sparkle: Array.isArray(tr.sparkle) ? filterPathStrings(/** @type {unknown[]} */ (tr.sparkle)) : [],
    },
  };
}

/** @param {unknown[]} arr */
function filterPathStrings(arr) {
  return arr
    .filter((x) => typeof x === "string" && /** @type {string} */ (x).trim().length > 0)
    .map((x) => /** @type {string} */ (x).trim());
}

/** @param {number} elapsedMin @returns {MoodTier} */
function moodTierForElapsed(elapsedMin) {
  if (elapsedMin < 25) return "focus";
  if (elapsedMin < 60) return "sleepy";
  return "sparkle";
}

/** @param {MoodTier} tier @param {KodoriGallery} gallery */
function resolveTimerMascotSrc(tier, gallery) {
  const tierList = gallery.timer[tier];
  if (tierList.length > 0) {
    return tierList[Math.floor(Math.random() * tierList.length)];
  }
  if (gallery.home.length > 0) return gallery.home[0];
  return LEGACY_HERO_PATH;
}

/** 이미지가 이미 캐시되어 있으면 load 이벤트 없이도 사진 표시 */
function revealMascotIfLoaded(img) {
  if (!img || img.naturalWidth <= 0) return;
  const emojiWrap =
    img.id === "kodori-hero-img"
      ? document.getElementById("kodori-home-emoji-wrap")
      : document.getElementById("kodori-timer-emoji-wrap");
  const svg =
    img.id === "kodori-hero-img"
      ? document.getElementById("kodori-mascot-svg")
      : document.getElementById("kodori-timer-svg");
  if (!emojiWrap || !svg) return;
  img.hidden = false;
  svg.hidden = true;
  emojiWrap.hidden = true;
}

function applyHomeMascotFromGallery() {
  const img = document.getElementById("kodori-hero-img");
  if (!img) return;
  const { home } = getGallery();
  if (home.length === 0) return;

  let idx = 0;
  try {
    const raw = sessionStorage.getItem(HOME_GALLERY_IDX_KEY);
    if (raw != null && raw !== "") idx = Number.parseInt(raw, 10) || 0;
  } catch {
    /* ignore */
  }
  idx = ((idx % home.length) + home.length) % home.length;
  const path = home[idx];
  try {
    sessionStorage.setItem(HOME_GALLERY_IDX_KEY, String((idx + 1) % home.length));
  } catch {
    /* ignore */
  }
  showPendingMascot(img);
  img.src = path;
  revealMascotIfLoaded(img);
}

/** @param {MoodTier} tier */
function applyTimerMascotForTier(tier) {
  const img = document.getElementById("kodori-timer-img");
  if (!img) return;
  const gallery = getGallery();
  const src = resolveTimerMascotSrc(tier, gallery);
  showPendingMascot(img);
  img.src = src;
  revealMascotIfLoaded(img);
}

/**
 * @param {HTMLImageElement | null} img
 * @param {SVGElement | null} svg
 * @param {HTMLElement | null} emojiWrap
 */
function wireMascotPair(img, svg, emojiWrap) {
  if (!img || !svg || !emojiWrap) return;
  const showEmoji = () => {
    img.hidden = true;
    svg.hidden = true;
    emojiWrap.hidden = false;
  };
  const showSvg = () => {
    img.hidden = true;
    svg.hidden = false;
    emojiWrap.hidden = true;
  };
  const showImg = () => {
    if (img.naturalWidth > 0) {
      img.hidden = false;
      svg.hidden = true;
      emojiWrap.hidden = true;
    }
  };
  const onError = () => {
    if (wantsSvgMascotDebug()) showSvg();
    else showEmoji();
  };
  const onLoad = () => {
    if (img.naturalWidth > 0) showImg();
    else onError();
  };
  img.addEventListener("error", onError);
  img.addEventListener("load", onLoad);
  if (img.complete) {
    if (img.naturalWidth === 0) onError();
    else showImg();
  }
}

const THEME_KEY = "kodori_theme";

function getStoredTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "light" || theme === "dark") {
    root.dataset.theme = theme;
  } else {
    delete root.dataset.theme;
  }
  updateThemeColorMeta();
}

function updateThemeColorMeta() {
  const isDark =
    document.documentElement.dataset.theme === "dark" ||
    (document.documentElement.dataset.theme !== "light" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const color = isDark ? "#1c2420" : "#f4f1e8";
  const meta = document.getElementById("meta-theme-color");
  if (meta) meta.setAttribute("content", color);
}

function initTheme() {
  const stored = getStoredTheme();
  if (stored === "light" || stored === "dark") {
    applyTheme(stored);
  } else {
    applyTheme(null);
  }
}

function toggleTheme() {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const current =
    document.documentElement.dataset.theme ||
    (prefersDark ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore */
  }
  applyTheme(next);
}

/** @returns {Session[]} */
function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidSession) : [];
  } catch {
    return [];
  }
}

/** @param {unknown} s */
function isValidSession(s) {
  if (!s || typeof s !== "object") return false;
  const o = /** @type {Record<string, unknown>} */ (s);
  return (
    typeof o.id === "string" &&
    typeof o.subject === "string" &&
    typeof o.startISO === "string" &&
    typeof o.endISO === "string"
  );
}

/** @param {Session[]} sessions */
function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function showView(name) {
  const views = { home: els.viewHome, timer: els.viewTimer, history: els.viewHistory };
  Object.entries(views).forEach(([key, el]) => {
    if (!el) return;
    const on = key === name;
    el.hidden = !on;
    el.setAttribute("aria-hidden", on ? "false" : "true");
  });
  els.shell.dataset.view = name;
  if (name === "home") {
    applyHomeMascotFromGallery();
  }
}

/** UK calendar day key YYYY-MM-DD for grouping */
function dayKey(iso) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Display like "5월 16일 (토)" (영국 시각 기준) */
function formatKoreanDayLabel(iso) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: APP_TIMEZONE,
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(d);
}

function formatTimeRange(startISO, endISO) {
  const fmt = new Intl.DateTimeFormat("ko-KR", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${fmt.format(new Date(startISO))} – ${fmt.format(new Date(endISO))}`;
}

function formatDurationMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}시간 ${m}분 ${s}초`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}

function formatDurationDaily(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts = [];
  if (h) parts.push(`${h}시간`);
  if (m) parts.push(`${m}분`);
  if (s || parts.length === 0) parts.push(`${s}초`);
  return parts.join(" ");
}

/** @param {number} elapsedMin */
function moodForElapsed(elapsedMin) {
  const tier = moodTierForElapsed(elapsedMin);
  if (tier === "focus") return { emoji: "😌", label: "편안한 시작", tier };
  if (tier === "sleepy") return { emoji: "😴", label: "오래 집중 중", tier };
  return { emoji: "✨", label: "정말 대단해요", tier };
}

function formatHMSFromMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function tick() {
  if (!activeRun) return;
  const now = Date.now();
  const elapsed = now - activeRun.startMs;
  els.timerDisplay.textContent = formatHMSFromMs(elapsed);
  const elapsedMin = elapsed / 60000;
  const mood = moodForElapsed(elapsedMin);
  els.moodEmoji.textContent = mood.emoji;
  els.moodLabel.textContent = mood.label;
  if (mood.tier !== lastMoodTier) {
    lastMoodTier = mood.tier;
    applyTimerMascotForTier(mood.tier);
  }
}

function startTimer(subject) {
  const trimmed = subject.trim();
  if (!trimmed) {
    els.subjectInput.focus();
    return;
  }
  closeModal();
  activeRun = { subject: trimmed, startMs: Date.now() };
  els.timerSubject.textContent = trimmed;
  lastMoodTier = null;
  tick();
  tickId = setInterval(tick, 1000);
  showView("timer");
}

function newSessionId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* non-secure contexts / older browsers */
  }
  return `kodori-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function stopTimer() {
  if (!activeRun) return;
  if (tickId) {
    clearInterval(tickId);
    tickId = null;
  }
  const endMs = Date.now();
  const session = {
    id: newSessionId(),
    subject: activeRun.subject,
    startISO: new Date(activeRun.startMs).toISOString(),
    endISO: new Date(endMs).toISOString(),
  };
  const all = loadSessions();
  all.push(session);
  saveSessions(all);
  activeRun = null;
  lastMoodTier = null;
  els.timerDisplay.textContent = "00:00:00";
  showView("home");
}

/** Focus trap state */
let modalFocusables = [];
let previouslyFocused = null;

function getFocusable(container) {
  const sel =
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(sel)).filter(
    (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
  );
}

function openModal() {
  if (activeRun) return;
  previouslyFocused = document.activeElement;
  els.modalBackdrop.hidden = false;
  els.modal.hidden = false;
  modalFocusables = getFocusable(els.modal);
  requestAnimationFrame(() => {
    els.subjectInput.value = "";
    els.subjectInput.focus();
  });
}

function closeModal() {
  els.modalBackdrop.hidden = true;
  els.modal.hidden = true;
  if (previouslyFocused && typeof previouslyFocused.focus === "function") {
    previouslyFocused.focus();
  }
  previouslyFocused = null;
  modalFocusables = [];
}

function isModalOpen() {
  return !els.modal.hidden;
}

function onModalKeydown(e) {
  if (!isModalOpen()) return;
  if (e.key === "Escape" && !activeRun) {
    e.preventDefault();
    closeModal();
    return;
  }
  if (e.key !== "Tab" || modalFocusables.length === 0) return;
  const first = modalFocusables[0];
  const last = modalFocusables[modalFocusables.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function renderHistory() {
  const sessions = loadSessions().sort(
    (a, b) => new Date(b.endISO) - new Date(a.endISO)
  );
  if (sessions.length === 0) {
    els.historyContent.innerHTML = "";
    els.historyEmpty.hidden = false;
    return;
  }
  els.historyEmpty.hidden = true;

  /** @type {Map<string, Session[]>} */
  const byDay = new Map();
  for (const s of sessions) {
    const key = dayKey(s.endISO);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(s);
  }

  const keys = Array.from(byDay.keys()).sort((a, b) => b.localeCompare(a));

  const frag = document.createDocumentFragment();
  for (const key of keys) {
    const list = byDay.get(key) || [];
    let dayMs = 0;
    for (const s of list) {
      dayMs += new Date(s.endISO) - new Date(s.startISO);
    }
    const sampleIso = list[0].endISO;
    const section = document.createElement("section");
    section.className = "day-block";
    section.innerHTML = `
      <h3 class="day-title">${formatKoreanDayLabel(sampleIso)}</h3>
      <p class="day-total">하루 합계: <strong>${formatDurationDaily(dayMs)}</strong></p>
    `;
    for (const s of list) {
      const dur = new Date(s.endISO) - new Date(s.startISO);
      const row = document.createElement("div");
      row.className = "session-row";
      row.innerHTML = `
        <span class="session-subject">${escapeHtml(s.subject)}</span>
        <span class="session-meta">${formatTimeRange(s.startISO, s.endISO)} · ${formatDurationMs(dur)}</span>
      `;
      section.appendChild(row);
    }
    frag.appendChild(section);
  }
  els.historyContent.innerHTML = "";
  els.historyContent.appendChild(frag);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol === "file:") return;
  const { hostname } = location;
  const isLoopback =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]";
  if (!isLoopback) return;
  navigator.serviceWorker.register("./sw.js").catch(() => {
    /* optional */
  });
}

function initHeroMascot() {
  const homeImg = document.getElementById("kodori-hero-img");
  const homeSvg = document.getElementById("kodori-mascot-svg");
  const homeEmoji = document.getElementById("kodori-home-emoji-wrap");
  const timerImg = document.getElementById("kodori-timer-img");
  const timerSvg = document.getElementById("kodori-timer-svg");
  const timerEmoji = document.getElementById("kodori-timer-emoji-wrap");
  wireMascotPair(homeImg, homeSvg, homeEmoji);
  wireMascotPair(timerImg, timerSvg, timerEmoji);
}

function init() {
  els = {
    shell: document.querySelector(".app-shell"),
    btnStartOpen: document.getElementById("btn-start-open"),
    btnHistory: document.getElementById("btn-history"),
    btnHistoryBack: document.getElementById("btn-history-back"),
    btnTheme: document.getElementById("btn-theme"),
    viewHome: document.getElementById("view-home"),
    viewTimer: document.getElementById("view-timer"),
    viewHistory: document.getElementById("view-history"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modal: document.getElementById("subject-dialog"),
    subjectInput: document.getElementById("subject-input"),
    btnModalCancel: document.getElementById("btn-modal-cancel"),
    btnModalStart: document.getElementById("btn-modal-start"),
    timerSubject: document.getElementById("timer-subject"),
    timerDisplay: document.getElementById("timer-display"),
    moodEmoji: document.getElementById("mood-emoji"),
    moodLabel: document.getElementById("mood-label"),
    btnStop: document.getElementById("btn-stop"),
    historyContent: document.getElementById("history-content"),
    historyEmpty: document.getElementById("history-empty"),
  };

  initHeroMascot();

  els.btnStartOpen.addEventListener("click", () => openModal());
  els.btnModalCancel.addEventListener("click", () => closeModal());
  els.btnModalStart.addEventListener("click", () =>
    startTimer(els.subjectInput.value)
  );
  els.subjectInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      startTimer(els.subjectInput.value);
    }
  });

  els.modalBackdrop.addEventListener("click", () => {
    if (!activeRun) closeModal();
  });

  els.btnStop.addEventListener("click", () => stopTimer());

  els.btnHistory.addEventListener("click", () => {
    renderHistory();
    showView("history");
  });

  els.btnHistoryBack.addEventListener("click", () => showView("home"));

  els.btnTheme.addEventListener("click", () => toggleTheme());

  document.addEventListener("keydown", onModalKeydown);

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!getStoredTheme()) updateThemeColorMeta();
  });

  initTheme();
  showView("home");
  registerServiceWorker();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
