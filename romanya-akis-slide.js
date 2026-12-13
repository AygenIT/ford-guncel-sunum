/* Romanya slaytı (2026-12-13): açılışta Türkiye → Romanya harita geçişi (adım 0, kendiliğinden oynar
 * ve Romanya'ya "dalarak" 1. adıma geçer), ardından 5 başlık ileri tuşuyla adım adım.
 * Geri: 1. adımdan geri basınca harita yeniden oynar; haritadayken geri önceki slayta gider. */
(() => {
  const slide = document.querySelector(".slide-rox");
  if (!slide) return;
  const stage = slide.querySelector("#roxStage");
  const stepButtons = [...slide.querySelectorAll(".rox-steps [data-go]")];
  const fly = slide.querySelector("#roxFly");
  const route = slide.querySelector(".rox-route");
  const myIndex = [...document.querySelectorAll(".slide")].indexOf(slide);
  const MAX = 5, MAP_MS = 6200, FLY_AT = 1900;
  const COLORS = ["#d9a21b", "#1f6bd8", "#d9831a", "#0f9fb3", "#078c79", "#6a4fd6"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let step = -1, mapTimers = [], lastFrom = -1;
  const isActive = () => slide.classList.contains("is-active");
  const clearMap = () => { mapTimers.forEach(clearTimeout); mapTimers = []; };

  function fit() {
    const w = slide.clientWidth || innerWidth, h = slide.clientHeight || innerHeight;
    const top = 70, bottom = 62;
    const s = Math.max(0.2, Math.min((w - 40) / 1600, (h - top - bottom) / 900));
    stage.style.setProperty("--rox-s", s.toFixed(4));
    stage.style.setProperty("--rox-x", ((w - 1600 * s) / 2 / s).toFixed(2) + "px");
    stage.style.setProperty("--rox-y", ((top + (h - top - bottom - 900 * s) / 2) / s).toFixed(2) + "px");
  }

  function setStep(n) {
    n = Math.max(0, Math.min(MAX, n));
    step = n;
    stage.dataset.step = String(n);
    stage.style.setProperty("--acc", COLORS[n]);
    slide.querySelectorAll("[data-k]").forEach(el => el.classList.toggle("is-on", Number(el.dataset.k) === n));
    stepButtons.forEach(b => {
      const k = Number(b.dataset.go);
      b.classList.toggle("is-current", k === n);
      b.classList.toggle("is-done", k < n);
      b.setAttribute("aria-current", k === n ? "step" : "false");
    });
    if (n !== 0) { clearMap(); stage.classList.remove("map-run"); }
  }

  /* Harita: kamera Türkiye'den başlar, uçak Romanya'ya uçar, kamera Romanya'ya yaklaşır, sonra içeriğe dalar. */
  function playMap() {
    clearMap();
    setStep(0);
    if (reduced.matches) { mapTimers.push(setTimeout(() => { if (isActive() && step === 0) setStep(1); }, 1200)); return; }
    stage.classList.remove("map-run");
    void stage.offsetWidth;            // animasyonları baştan başlat
    stage.classList.add("map-run");
    try { fly.endElement(); } catch (e) {}
    mapTimers.push(setTimeout(() => { try { fly.beginElement(); } catch (e) {} }, FLY_AT));
    mapTimers.push(setTimeout(() => { if (isActive() && step === 0) setStep(1); }, MAP_MS));
  }

  /* script.js navigate() bunu sorar: true dönerse slayt değişmez. */
  window.romaniaStep = dir => {
    if (!isActive()) return false;
    if (document.querySelector("dialog[open]") || document.querySelector("#overview.is-open")) return false;
    if (step <= 0) { if (dir > 0) { setStep(1); return true; } return false; }
    if (dir > 0 && step < MAX) { setStep(step + 1); return true; }
    if (dir < 0 && step === 1) { playMap(); return true; }
    if (dir < 0 && step > 1) { setStep(step - 1); return true; }
    return false;
  };

  function enter() {
    fit();
    if (lastFrom > myIndex) setStep(MAX);   // geri gelişte haritayı atla, son başlıktan başla
    else playMap();
  }

  document.addEventListener("presentation:slidewillchange", e => { lastFrom = e.detail?.from ?? -1; });
  document.addEventListener("presentation:slidechange", e => {
    if (e.detail?.index === myIndex) enter();
    else if (step !== -1) { clearMap(); stage.classList.remove("map-run"); setStep(0); }
  });

  stepButtons.forEach(b => b.addEventListener("click", e => { e.stopPropagation(); setStep(Number(b.dataset.go)); }));
  route.addEventListener("click", e => { e.stopPropagation(); playMap(); });
  stage.addEventListener("click", e => {
    if (e.target.closest("button,a")) return;
    if (step < MAX) setStep(step + 1);
    else document.querySelector("#nextBtn")?.click();
  });

  addEventListener("resize", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(slide);
  fit();
  setStep(0);
  if (isActive()) enter();
})();
