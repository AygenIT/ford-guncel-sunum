/* Özel Projeler slaytı: 3 proje tek slaytta, ileri/geri tuşlarıyla adım adım anlatılır.
 * →/PageDown/boşluk/tıklayıcı önce adımları ilerletir, son adımdan sonra bir sonraki slayta geçer. */
(() => {
  const slide = document.querySelector(".slide-spx");
  if (!slide) return;
  const stage = slide.querySelector("#spxStage");
  const stepButtons = [...slide.querySelectorAll(".spx-steps [data-go]")];
  const typed = slide.querySelector(".spa-typed");
  const myIndex = [...document.querySelectorAll(".slide")].indexOf(slide);
  const MAX = 3;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0, pendingStep = 1, enterTimer = 0, typeTimer = 0, lastFrom = -1;
  const isActive = () => slide.classList.contains("is-active");

  function fit() {
    const w = slide.clientWidth || innerWidth, h = slide.clientHeight || innerHeight;
    const top = 70, bottom = 62;
    const s = Math.max(0.2, Math.min((w - 40) / 1600, (h - top - bottom) / 900));
    stage.style.setProperty("--spx-s", s.toFixed(4));
    stage.style.setProperty("--spx-x", ((w - 1600 * s) / 2 / s).toFixed(2) + "px");
    stage.style.setProperty("--spx-y", ((top + (h - top - bottom - 900 * s) / 2) / s).toFixed(2) + "px");
  }

  function typeSearch() {
    clearTimeout(typeTimer);
    const text = typed.dataset.text || "";
    if (reduced.matches) { typed.textContent = text; return; }
    typed.textContent = "";
    let i = 0;
    const tick = () => { typed.textContent = text.slice(0, ++i); if (i < text.length) typeTimer = setTimeout(tick, 55); };
    typeTimer = setTimeout(tick, 650);
  }

  function setStep(n) {
    n = Math.max(0, Math.min(MAX, n));
    step = n;
    stage.dataset.step = String(n);
    slide.querySelectorAll("[data-k]").forEach(el => el.classList.toggle("is-on", Number(el.dataset.k) === n));
    stepButtons.forEach(b => {
      const k = Number(b.dataset.go);
      b.classList.toggle("is-current", k === n);
      b.classList.toggle("is-done", k < n);
      b.setAttribute("aria-current", k === n ? "step" : "false");
    });
    if (n === 1) typeSearch(); else clearTimeout(typeTimer);
  }

  /* script.js navigate() bunu sorar: true dönerse slayt değişmez. */
  window.specialStep = dir => {
    if (!isActive()) return false;
    if (document.querySelector("dialog[open]") || document.querySelector("#overview.is-open")) return false;
    // Giriş sahnesi sürerken ileri basılırsa slaytı atlamak yerine ilk adımı hemen aç.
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
  // Detay düğmeleri mevcut proje pencerelerini açar.
  slide.querySelectorAll("[data-spx-open]").forEach(b => b.addEventListener("click", e => {
    e.stopPropagation();
    slide.querySelector(`.special-card[data-special="${b.dataset.spxOpen}"]`)?.click();
  }));
  // Sahneye tıklamak da ilerletir (fare/tıklayıcı ile sunum için).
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
