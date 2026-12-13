/* Ford Otosan'a Özel Projelerimiz — 5 başlık tek slaytta, ileri tuşuyla şak şak (2026-12-13).
 * →/PageDown/boşluk/tıklayıcı önce adımları ilerletir, son adımdan sonra sonraki slayta geçer.
 * Sağ üstteki halka sayaç her adımda o başlığın proje sayısını ekler: 12 → 18 → 22 → 26 → 29. */
(() => {
  const slide = document.querySelector(".slide-prx");
  if (!slide) return;
  const stage = slide.querySelector("#prxStage");
  const stepButtons = [...slide.querySelectorAll(".prx-steps [data-go]")];
  const totalEl = slide.querySelector(".prx-total");
  const totalOf = slide.querySelector(".prx-total-of");
  const ring = slide.querySelector(".prx-ring-fg");
  const myIndex = [...document.querySelectorAll(".slide")].indexOf(slide);
  const MAX = 5, TOTAL = 29;
  const SUMS = [0, 12, 18, 22, 26, 29];
  const COLORS = ["#1f6bd8", "#1f6bd8", "#0f9fb3", "#6a4fd6", "#14935c", "#d9831a"];
  const CIRC = 2 * Math.PI * 52;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0, pendingStep = 1, enterTimer = 0, lastFrom = -1, shown = 0, countRaf = 0;
  const isActive = () => slide.classList.contains("is-active");

  ring.style.strokeDasharray = CIRC.toFixed(2);
  ring.style.strokeDashoffset = CIRC.toFixed(2);

  function fit() {
    const w = slide.clientWidth || innerWidth, h = slide.clientHeight || innerHeight;
    const top = 70, bottom = 62;
    const s = Math.max(0.2, Math.min((w - 40) / 1600, (h - top - bottom) / 900));
    stage.style.setProperty("--prx-s", s.toFixed(4));
    stage.style.setProperty("--prx-x", ((w - 1600 * s) / 2 / s).toFixed(2) + "px");
    stage.style.setProperty("--prx-y", ((top + (h - top - bottom - 900 * s) / 2) / s).toFixed(2) + "px");
  }

  function paint(v) {
    const n = Math.round(v);
    totalEl.textContent = n;
    totalOf.textContent = n;
    ring.style.strokeDashoffset = (CIRC * (1 - v / TOTAL)).toFixed(2);
  }

  function countTo(target) {
    cancelAnimationFrame(countRaf);
    const from = shown, t0 = performance.now(), dur = reduced.matches ? 1 : 1100;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      shown = from + (target - from) * e;
      paint(shown);
      if (p < 1) countRaf = requestAnimationFrame(tick);
      else { shown = target; paint(target); }
    };
    countRaf = requestAnimationFrame(tick);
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
    stage.classList.remove("is-full");
    if (n === 0) { cancelAnimationFrame(countRaf); shown = 0; paint(0); return; }
    // Sayaç sahne açılışından az sonra artsın, göz önce yeni başlığı görsün.
    const target = SUMS[n];
    setTimeout(() => { if (step === n) { countTo(target); if (n === MAX) setTimeout(() => { if (step === MAX) stage.classList.add("is-full"); }, reduced.matches ? 0 : 1050); } }, reduced.matches ? 0 : 350);
  }

  /* script.js navigate() bunu sorar: true dönerse slayt değişmez. */
  window.projectsStep = dir => {
    if (!isActive()) return false;
    if (document.querySelector("dialog[open]") || document.querySelector("#overview.is-open")) return false;
    if (step === 0) { if (dir > 0) { clearTimeout(enterTimer); setStep(pendingStep); return true; } return false; }
    if (dir > 0 && step < MAX) { setStep(step + 1); return true; }
    if (dir < 0 && step > 1) { setStep(step - 1); return true; }
    return false;
  };

  function enter() {
    clearTimeout(enterTimer);
    fit();
    pendingStep = lastFrom > myIndex ? MAX : 1;   // geri gelişte son adımdan başla
    setStep(0);
    const chapter = document.querySelector("#chapterTransition");
    const go = () => { if (isActive() && step === 0) setStep(pendingStep); };
    enterTimer = setTimeout(go, (!chapter || chapter.hidden || reduced.matches) ? 150 : 3200);
  }

  document.addEventListener("presentation:slidewillchange", e => { lastFrom = e.detail?.from ?? -1; });
  document.addEventListener("presentation:slidechange", e => {
    if (e.detail?.index === myIndex) enter();
    else { clearTimeout(enterTimer); setStep(0); }
  });
  document.addEventListener("presentation:chapterend", e => {
    if (e.detail?.index === myIndex && isActive() && step === 0) { clearTimeout(enterTimer); setStep(pendingStep); }
  });

  stepButtons.forEach(b => b.addEventListener("click", e => { e.stopPropagation(); setStep(Number(b.dataset.go)); }));
  stage.addEventListener("click", e => {
    if (e.target.closest("button,a")) return;
    if (step > 0 && step < MAX) setStep(step + 1);
    else if (step === MAX) document.querySelector("#nextBtn")?.click();
  });

  addEventListener("resize", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(slide);
  fit();
  if (isActive()) enter();
})();
