/* Supalan — 2 bölümlü sinematik anlatım (2026-12-18).
 * Adım 0: giriş (drone açısı, başlık + fotoğraflar). İleri → Bölüm 1 (Güvenlik & Giriş–Çıkış + Aycube Kayıt & Form),
 * ileri → Bölüm 2 (Gümrük & Bekleme + Rapor & E-posta), ileri → sonraki slayt. Geri tuşları adımları geri alır.
 * Her adımda 3D sahnenin kamerası (supalan-3d.js) "supalan:shot" olayıyla yeni çekime uçar. */
(() => {
  const slide = document.querySelector(".slide-supalan.sp3d-slide");
  if (!slide) return;
  const stepButtons = [...slide.querySelectorAll(".sp9-steps [data-go]")];
  const timer = slide.querySelector(".sp9-timer");
  const myIndex = [...document.querySelectorAll(".slide")].indexOf(slide);
  const MAX = 2;
  const SHOTS = ["intro", "gate", "bays"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0, lastFrom = -1, moveTimer = 0, enterTimer = 0, tick = 0, waitSec = 2 * 3600 + 14 * 60 + 36;
  const isActive = () => slide.classList.contains("is-active");

  function shot(name, fly = false) {
    window.__sp3dShot = { name, fly };
    document.dispatchEvent(new CustomEvent("supalan:shot", { detail: { name, fly } }));
    if (reduced.matches) return;
    clearTimeout(moveTimer);
    slide.classList.remove("is-moving"); void slide.offsetWidth;
    slide.classList.add("is-moving");
    moveTimer = setTimeout(() => slide.classList.remove("is-moving"), fly ? 3400 : 2700);
  }

  function paintTimer() {
    if (!timer) return;
    const h = Math.floor(waitSec / 3600), m = Math.floor(waitSec / 60) % 60, s = waitSec % 60;
    timer.textContent = [h, m, s].map(n => String(n).padStart(2, "0")).join(":");
  }

  function setStep(n, fly = false) {
    n = Math.max(0, Math.min(MAX, n));
    const changed = n !== step || fly;
    step = n;
    slide.dataset.spStep = String(n);
    slide.querySelectorAll(".sp9-ch").forEach(el => el.classList.toggle("is-on", Number(el.dataset.k) === n));
    stepButtons.forEach(b => {
      const k = Number(b.dataset.go);
      b.classList.toggle("is-current", k === n);
      b.classList.toggle("is-done", k < n);
      b.setAttribute("aria-current", k === n ? "step" : "false");
    });
    clearInterval(tick);
    if (n === 2) { paintTimer(); tick = setInterval(() => { waitSec++; paintTimer(); }, 1000); }
    if (changed) shot(SHOTS[n], fly);
  }

  /* script.js navigate() bunu sorar: true dönerse slayt değişmez. */
  window.supalanStep = dir => {
    if (!isActive()) return false;
    if (document.querySelector("dialog[open]") || document.querySelector("#overview.is-open")) return false;
    if (dir > 0 && step < MAX) { setStep(step + 1); return true; }
    if (dir < 0 && step > 0) { setStep(step - 1); return true; }
    return false;
  };

  function enter() {
    clearTimeout(enterTimer);
    const back = lastFrom > myIndex;
    step = -1;
    slide.dataset.spStep = back ? String(MAX) : "0";
    const go = () => { if (isActive()) setStep(back ? MAX : 0, !back); };
    const chapter = document.querySelector("#chapterTransition");
    // Bölüm geçiş sahnesi oynuyorsa kamera uçuşu onun bitişinde başlar (presentation:chapterend).
    if (!back && chapter && !chapter.hidden && !reduced.matches) { window.__sp3dShot = { name: "fly0" }; enterTimer = setTimeout(go, 3400); }
    else go();
  }

  document.addEventListener("presentation:slidewillchange", e => { lastFrom = e.detail?.from ?? -1; });
  document.addEventListener("presentation:slidechange", e => {
    if (e.detail?.index === myIndex) enter();
    else { clearTimeout(enterTimer); clearInterval(tick); }
  });
  document.addEventListener("presentation:chapterend", e => {
    if (e.detail?.index === myIndex && isActive() && step === -1) { clearTimeout(enterTimer); setStep(0, true); }
  });

  stepButtons.forEach(b => b.addEventListener("click", e => { e.stopPropagation(); setStep(Number(b.dataset.go)); }));

  slide.dataset.spStep = "0";
  if (isActive()) enter();
})();
