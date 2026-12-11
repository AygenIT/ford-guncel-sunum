/* AYCUBE slaytı: 3 adım tek slaytta. →/PageDown/boşluk/tıklayıcı önce adımları ilerletir,
 * son adımdan sonra bir sonraki slayta geçer. Geri tuşları da adımları geri alır. */
(() => {
  const slide = document.querySelector(".slide-aycube");
  if (!slide) return;
  const stage = slide.querySelector("#aycStage");
  const app = document.querySelector(".app");
  const counter = slide.querySelector("#aycServiceCount");
  const stepButtons = [...slide.querySelectorAll(".ayc-steps [data-go]")];
  const slides = [...document.querySelectorAll(".slide")];
  const myIndex = slides.indexOf(slide);
  const MAX = 3;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0, pendingStep = 1, enterTimer = 0, introTimer = 0, countFrame = 0, lastFrom = -1;

  const isActive = () => slide.classList.contains("is-active");

  function fit() {
    const w = slide.clientWidth || innerWidth, h = slide.clientHeight || innerHeight;
    const top = 78, bottom = 66;
    const s = Math.max(0.2, Math.min((w - 40) / 1600, (h - top - bottom) / 900));
    // zoom'lu öğede left/top da zoom ile çarpılır; bu yüzden s'ye bölünür.
    stage.style.setProperty("--ayc-s", s.toFixed(4));
    stage.style.setProperty("--ayc-x", ((w - 1600 * s) / 2 / s).toFixed(2) + "px");
    stage.style.setProperty("--ayc-y", ((top + (h - top - bottom - 900 * s) / 2) / s).toFixed(2) + "px");
  }

  function countUp() {
    cancelAnimationFrame(countFrame);
    if (reduced.matches) { counter.textContent = "29"; return; }
    const start = performance.now(), dur = 1300, delay = 450;
    counter.textContent = "0";
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - start - delay) / dur));
      counter.textContent = String(Math.round(29 * (1 - Math.pow(1 - t, 3))));
      if (t < 1) countFrame = requestAnimationFrame(tick);
    };
    countFrame = requestAnimationFrame(tick);
  }

  function setStep(n) {
    n = Math.max(0, Math.min(MAX, n));
    const prev = step;
    step = n;
    if (prev === 0 && n > 0) {
      stage.classList.add("is-intro");
      clearTimeout(introTimer);
      introTimer = setTimeout(() => stage.classList.remove("is-intro"), 1600);
    }
    stage.dataset.step = String(n);
    stepButtons.forEach(b => {
      const k = Number(b.dataset.go);
      b.classList.toggle("is-current", k === n);
      b.classList.toggle("is-done", k < n);
      b.setAttribute("aria-current", k === n ? "step" : "false");
    });
    if (n === 2 && prev !== 2) countUp();
  }

  /* script.js navigate() bu fonksiyonu sorar: true dönerse slayt değişmez. */
  window.aycubeStep = dir => {
    if (!isActive() || step === 0) return false;
    if (document.querySelector("dialog[open]") || document.querySelector("#overview.is-open")) return false;
    if (dir > 0 && step < MAX) { setStep(step + 1); return true; }
    if (dir < 0 && step > 1) { setStep(step - 1); return true; }
    return false;
  };

  function enter() {
    clearTimeout(enterTimer);
    fit();
    // İleri gelişte 1. adımdan, geri dönüşte son adımdan başla (PowerPoint gibi).
    pendingStep = lastFrom > myIndex ? MAX : 1;
    setStep(0);
    const chapter = document.querySelector("#chapterTransition");
    const go = () => { if (isActive() && step === 0) setStep(pendingStep); };
    if (!chapter || chapter.hidden || reduced.matches) enterTimer = setTimeout(go, 120);
    else enterTimer = setTimeout(go, 3200); // yedek: bölüm sahnesi bitmezse
  }

  document.addEventListener("presentation:slidewillchange", e => { lastFrom = e.detail?.from ?? -1; });
  document.addEventListener("presentation:slidechange", e => {
    const here = e.detail?.index === myIndex;
    app?.classList.toggle("is-aycube", here);
    if (here) enter();
    else { clearTimeout(enterTimer); setStep(0); }
  });
  document.addEventListener("presentation:chapterend", e => {
    if (e.detail?.index === myIndex && isActive() && step === 0) { clearTimeout(enterTimer); setStep(pendingStep); }
  });

  stepButtons.forEach(b => b.addEventListener("click", e => { e.stopPropagation(); setStep(Number(b.dataset.go)); }));
  // Sahneye tıklamak da ilerletir (tıklayıcı/fare ile sunum için).
  stage.addEventListener("click", e => {
    if (e.target.closest("button,a")) return;
    if (step > 0 && step < MAX) setStep(step + 1);
    else if (step === MAX) document.querySelector("#nextBtn")?.click();
  });

  addEventListener("resize", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(slide);
  fit();
  if (isActive()) { app?.classList.add("is-aycube"); enter(); }
})();
