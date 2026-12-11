/* İş Birliği slaytı: sahneyi ölçekler, slayta gelince giriş animasyonunu oynatır. */
(() => {
  const slide = document.querySelector(".slide-collab");
  if (!slide) return;
  const stage = slide.querySelector("#clbStage");
  const myIndex = [...document.querySelectorAll(".slide")].indexOf(slide);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;
  const isActive = () => slide.classList.contains("is-active");

  function fit() {
    const w = slide.clientWidth || innerWidth, h = slide.clientHeight || innerHeight;
    const top = 70, bottom = 70;
    const s = Math.max(0.2, Math.min((w - 40) / 1600, (h - top - bottom) / 900));
    stage.style.setProperty("--clb-s", s.toFixed(4));
    stage.style.setProperty("--clb-x", ((w - 1600 * s) / 2 / s).toFixed(2) + "px");
    stage.style.setProperty("--clb-y", ((top + (h - top - bottom - 900 * s) / 2) / s).toFixed(2) + "px");
  }
  const play = () => { if (isActive()) stage.dataset.play = "1"; };

  function enter() {
    clearTimeout(timer);
    fit();
    stage.dataset.play = "0";
    const chapter = document.querySelector("#chapterTransition");
    timer = setTimeout(play, (!chapter || chapter.hidden || reduced.matches) ? 120 : 3200);
  }

  document.addEventListener("presentation:slidechange", e => {
    if (e.detail?.index === myIndex) enter();
    else { clearTimeout(timer); stage.dataset.play = "0"; }
  });
  document.addEventListener("presentation:chapterend", e => {
    if (e.detail?.index === myIndex) { clearTimeout(timer); play(); }
  });

  addEventListener("resize", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(slide);
  fit();
  if (isActive()) enter();
})();
