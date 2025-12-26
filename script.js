(() => {
  "use strict";

  const APP_NAME = "strobo";
  const STORAGE_KEY = "strobo:settings:v1";
  const ENABLE_SERVICE_WORKER = false; // Set to false to disable service worker registration

  const flashEl = document.getElementById("flash");
  const freqEl = document.getElementById("freq");
  const dutyEl = document.getElementById("duty");
  const freqNumEl = document.getElementById("freqNum");
  const dutyNumEl = document.getElementById("dutyNum");
  const freqReadoutEl = document.getElementById("freqReadout");
  const dutyReadoutEl = document.getElementById("dutyReadout");
  const toggleBtn = document.getElementById("toggle");
  const toggleText = document.getElementById("toggleText");

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round1 = (n) => Math.round(n * 10) / 10;

  const defaultSettings = { hz: 10.0, dutyPct: 50 };

  const loadSettings = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultSettings };
      const obj = JSON.parse(raw);
      const hz = clamp(Number(obj.hz ?? defaultSettings.hz), 0.5, 30);
      const dutyPct = clamp(
        Number(obj.dutyPct ?? defaultSettings.dutyPct),
        1,
        99
      );
      return { hz: round1(hz), dutyPct: Math.round(dutyPct) };
    } catch {
      return { ...defaultSettings };
    }
  };

  const saveSettings = (s) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {}
  };

  const setUI = (s) => {
    const hz = clamp(Number(s.hz), 0.5, 30);
    const dutyPct = clamp(Number(s.dutyPct), 1, 99);

    freqEl.value = String(hz);
    freqNumEl.value = String(hz);
    dutyEl.value = String(dutyPct);
    dutyNumEl.value = String(dutyPct);

    freqReadoutEl.textContent = `${hz.toFixed(1)} Hz`;
    dutyReadoutEl.textContent = `${dutyPct}%`;
  };

  const readUI = () => {
    const hz = round1(clamp(Number(freqEl.value), 0.5, 30));
    const dutyPct = Math.round(clamp(Number(dutyEl.value), 1, 99));
    return { hz, dutyPct };
  };

  let settings = loadSettings();
  setUI(settings);

  let running = false;
  let rafId = 0;

  // Phase anchoring:
  // Use performance.now() for stable, high-resolution timing and compute state from absolute phase.
  // Update DOM only when state changes, to minimise work.
  let t0 = 0;
  let lastIsWhite = false;

  const applyState = (isWhite) => {
    if (isWhite === lastIsWhite) return;
    lastIsWhite = isWhite;
    flashEl.classList.toggle("is-white", isWhite);
  };

  const tick = (tNow) => {
    if (!running) return;

    const hz = settings.hz;
    const duty = settings.dutyPct / 100;

    // Period in ms.
    const period = 1000 / hz;

    // Phase in [0, period).
    const phase = (tNow - t0) % period;

    // White for duty portion, black otherwise.
    const isWhite = phase < period * duty;

    applyState(isWhite);

    rafId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running) return;

    settings = readUI();
    setUI(settings);
    saveSettings(settings);

    running = true;
    toggleBtn.classList.add("is-running");
    toggleBtn.setAttribute("aria-pressed", "true");
    toggleText.textContent = "Stop";

    // Anchor to "now" to avoid a long first interval and reduce visible jitter.
    t0 = performance.now();
    lastIsWhite = false;
    applyState(false);

    // Keep the screen awake while running when supported.
    requestWakeLock();

    rafId = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (!running) return;

    running = false;
    cancelAnimationFrame(rafId);
    rafId = 0;

    releaseWakeLock();

    toggleBtn.classList.remove("is-running");
    toggleBtn.setAttribute("aria-pressed", "false");
    toggleText.textContent = "Start";

    // End on black to reduce afterimages.
    applyState(false);
  };

  const toggle = () => (running ? stop() : start());

  // Controls: keep range and number inputs in sync, store settings.
  const onSettingsChange = (source) => {
    if (source === "freqNum") freqEl.value = freqNumEl.value;
    if (source === "dutyNum") dutyEl.value = dutyNumEl.value;

    const s = readUI();
    settings = s;
    if (source === "freqRange") freqNumEl.value = freqEl.value;
    if (source === "dutyRange") dutyNumEl.value = dutyEl.value;

    setUI(settings);
    saveSettings(settings);

    // If running, keep phase continuous by re-anchoring to current visual phase.
    // That avoids a visible "jump" when changing hz/duty mid-run.
    if (running) {
      const now = performance.now();
      const oldHz = settings.hz;
      const oldPeriod = 1000 / oldHz;
      const currentPhase = (now - t0) % oldPeriod;

      // Re-anchor so currentPhase is preserved under the new period.
      const newPeriod = 1000 / settings.hz;
      t0 = now - (currentPhase % newPeriod);
    }
  };

  freqEl.addEventListener("input", () => onSettingsChange("freqRange"), {
    passive: true,
  });
  freqNumEl.addEventListener("input", () => onSettingsChange("freqNum"), {
    passive: true,
  });
  dutyEl.addEventListener("input", () => onSettingsChange("dutyRange"), {
    passive: true,
  });
  dutyNumEl.addEventListener("input", () => onSettingsChange("dutyNum"), {
    passive: true,
  });

  toggleBtn.addEventListener("click", toggle);

  // Tap/click on the flashing area toggles (handy on mobile).
  flashEl.addEventListener("click", (e) => {
    // Avoid toggling when clicking through the bottom bar.
    if (e.target.closest(".bar")) return;
    toggle();
  });

  // Stop if tab becomes hidden to avoid background CPU and weird timing.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });

  // Keyboard shortcuts (desktop).
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "Escape") stop();
  });

  // Wake Lock (optional).
  let wakeLock = null;
  async function requestWakeLock() {
    try {
      if (!("wakeLock" in navigator)) return;
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => {
        wakeLock = null;
      });
    } catch {}
  }
  async function releaseWakeLock() {
    try {
      if (wakeLock) await wakeLock.release();
    } catch {}
    wakeLock = null;
  }

  // Offline support (best-effort single-file service worker).
  // Notes:
  // - Some browsers restrict blob-based service workers; this attempts it and otherwise silently continues.
  // - When it works, it caches the current document for offline reload.
  async function registerServiceWorker() {
    if (!ENABLE_SERVICE_WORKER || !("serviceWorker" in navigator)) return;

    try {
      await navigator.serviceWorker.register("sw.js", { scope: "./" });
    } catch {}
  }

  registerServiceWorker();

  // Initialise readouts precisely.
  setUI(settings);
})();
