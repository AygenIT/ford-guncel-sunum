/* Supalan 3D — Aygen deposu + Supalan tır parkı, canlı giriş/çıkış simülasyonu (Three.js)
 * Birim: metre. +x doğu, +z güney. Drone fotoğraflarındaki yerleşime göre modellendi:
 * batıda (solda) dere + toprak yol + servis yolu, ortada uzun Aygen deposu, doğusunda mavi çitli tır parkı,
 * güneyde (önde) beton duvar + tel çit, dışarıda otopark ve yol; giriş kapısı deponun güneydoğu köşesinin yanında. */
import * as THREE from "./assets/vendor/three.module.min.js";

const host = document.getElementById("sp3dView");
const slide = host?.closest(".slide");
if (host && slide) boot();

function boot() {
  const slides = [...document.querySelectorAll(".slide")];
  const myIndex = slides.indexOf(slide);
  let app = null, running = false;
  const isActive = () => slide.classList.contains("is-active");
  const sync = () => {
    if (isActive() && !document.hidden) {
      if (!app) app = createApp();
      if (!running) { running = true; app.start(); }
    } else if (running) { running = false; app.stop(); }
  };
  document.addEventListener("presentation:slidechange", e => { if (e.detail?.index === myIndex || running) setTimeout(sync, 0); });
  document.addEventListener("visibilitychange", sync);
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ["class"] });
  sync();
}

/* ------------------------------------------------------------------ */
function createApp() {
  const lang = () => (document.documentElement.lang === "en" ? "en" : "tr");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  host.prepend(renderer.domElement);
  const hud = host.querySelector(".sp3d-tags");
  const linkSvg = slide.querySelector(".sp3d-links");

  const scene = new THREE.Scene();
  const FOG = 0xe3eaf1;
  scene.fog = new THREE.Fog(FOG, 720, 1900);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 2400);
  const target = new THREE.Vector3(-18, 0, 4);

  /* Işık — bulutlu gün (fotoğraftaki gibi yumuşak) */
  scene.add(new THREE.HemisphereLight(0xf2f5f8, 0x8c8f86, 1.15));
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.3);
  sun.position.set(-90, 170, 120);
  sun.target.position.set(-10, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -190, right: 170, top: 160, bottom: -160, near: 10, far: 560 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const rnd = mulberry(11);
  const flags = [];
  const M = {
    grass: std(0x84a062, 1), grassDark: std(0x6f7f55, 1), reed: std(0xa89565, 1), water: std(0x3d4a4c, .25, .1),
    dirt: new THREE.MeshStandardMaterial({ map: dirtTexture(), roughness: 1 }), gravel: std(0xb3ab9a, 1),
    road: std(0xa6a8a9, .95), puddle: std(0x6f7678, .15, .2),
    concrete: new THREE.MeshStandardMaterial({ map: concreteTexture(), roughness: .95 }), apron: std(0xcfd0cd, .95),
    blue: std(0x1f43a0, .55), fence: std(0x2049a6, .55), meshFence: std(0x3b4d7a, .6), lowWall: std(0xa9adab, .9),
    white: std(0xf1f3f4, .6), red: std(0xb7363c, .7), dark: std(0x26292e, .7), glass: std(0x1d2a38, .25, .3),
    tyre: std(0x1d1f22, .9), steel: std(0x9aa3ad, .4, .6), yellow: std(0xf0c419, .7), lineW: std(0xf4f4ef, .8),
    darkWall: std(0x4b5058, .7), lightWall: std(0xe6e8ea, .75), orange: std(0xd9662c, .6), tree: std(0x6a7f52, 1),
    treeBare: std(0x7b6b5c, 1), trunk: std(0x5e4b3a, 1), hill: std(0x9aa29f, 1), pallet: std(0x9a7650, .9), palletBlue: std(0x2b56a6, .8),
    house: [std(0xe6dccd, .9), std(0xd9d2c7, .9), std(0xece8e1, .9), std(0xc9b9a5, .9)], tile: std(0xa45a44, .9),
  };
  const world = new THREE.Group(); scene.add(world);
  const V2 = (x, z) => new THREE.Vector3(x, 0, z);

  /* ---------- Zemin ---------- */
  const g0 = plane(1400, 1400, M.grass, -20, -0.06, -120, true);
  plane(16, 340, M.water, -128, -0.02, -40);                                  // dere
  plane(9, 340, M.grassDark, -116, -0.03, -40); plane(14, 340, M.grassDark, -143, -0.03, -40);
  for (let i = 0; i < 140; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.6 + rnd() * .5, 2 + rnd() * 1.4, 4), M.reed); r.position.set((rnd() < .5 ? -119 : -137) + rnd() * 5 - 2.5, 1, -200 + rnd() * 330); world.add(r); }
  world.add(box(18, 1.2, 9, M.lowWall, -128, 0.4, -42));                         // köprü
  const dirt = plane(28, 360, M.dirt, -98, -0.01, -30); dirt.material.map.repeat.set(2, 22);
  for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(1 + rnd() * 2.2, 14), M.puddle); p.rotation.x = -Math.PI / 2; p.scale.y = .6 + rnd() * .5; p.position.set(-106 + rnd() * 18, 0.01, -60 + rnd() * 140); world.add(p); }
  plane(12, 150, M.apron, -78, 0.005, -2);                                     // depo batı servis yolu
  plane(56, 14, M.apron, -56, 0.005, 72);                                      // depo önü (güney) beton
  stripe(0.35, 136, M.yellow, -72.6, -2.5);
  const yard = plane(100, 146, M.concrete, 22, 0, 2); yard.material.map.repeat.set(5, 7.3);
  plane(560, 12, M.road, 0, 0.012, 89);                                        // güneydeki yol
  plane(130, 9, M.gravel, -40, 0.008, 79.5); plane(70, 9, M.gravel, 45, 0.008, 79.5); // dış otopark
  plane(16, 16, M.road, 4, 0.014, 79);                                         // kapı ağzı

  /* ---------- Aygen deposu ---------- */
  const W = { x0: -72, x1: -28, z0: -70, z1: 65, h: 12, rise: 3.6 };
  buildWarehouse(W);
  buildSign(-63, 75);
  // bayrak direkleri (cephe önünde)
  const trFlag = new THREE.MeshStandardMaterial({ map: flagTexture("tr"), side: THREE.DoubleSide, roughness: .8 });
  const wFlag = new THREE.MeshStandardMaterial({ map: flagTexture("aygen"), side: THREE.DoubleSide, roughness: .8 });
  [[-57, trFlag], [-55.4, wFlag], [-53.8, wFlag]].forEach(([x, m]) => {
    world.add(box(0.14, 9, 0.14, M.steel, x, 4.5, 70));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5, 8, 2), m); f.position.set(x + 1.2, 8.1, 70); f.rotation.y = 0.35; world.add(f); flags.push(f);
  });
  // giriş saçağı + kapı
  world.add(box(3.6, 0.2, 2.2, M.steel, -51, 3.1, 66.2), box(2.2, 2.8, 0.15, M.glass, -51, 1.4, 65.1, false));

  /* ---------- Sınırlar ---------- */
  const F = 2.6;
  solidFence(-28, -70, -28, 62, false);                 // depo-park arası (dorseler buna dayanır)
  solidFence(72, -70, 72, 74); solidFence(-28, -70, 72, -70);
  solidFence(-28, 74, -16, 74); solidFence(12, 74, 72, 74);
  meshFence(-85, -70, -85, 78); meshFence(-85, 78, -28, 78, true);   // batı mavi tel çit, güneyde beton duvar + tel
  meshFence(-28, 78, -16, 78, true);

  /* ---------- Park yerleri + duran dorseler ---------- */
  const ang = THREE.MathUtils.degToRad(55);
  const westF = new THREE.Vector2(-Math.sin(ang), -Math.cos(ang)), eastF = new THREE.Vector2(Math.sin(ang), -Math.cos(ang));
  const northF = new THREE.Vector2(-Math.sin(THREE.MathUtils.degToRad(20)), -Math.cos(THREE.MathUtils.degToRad(20)));
  const parked = [];
  for (let z = -66; z <= 50; z += 4.6) parked.push({ x: -26.9, z, f: westF, fill: rnd() < .9 });
  for (let z = -60; z <= 54; z += 4.6) parked.push({ x: 71, z, f: eastF, fill: rnd() < .85 });
  for (let x = -6; x <= 56; x += 4.3) parked.push({ x, z: -69, f: northF, fill: rnd() < .8 });
  parked.forEach(slotLines);
  const trailerMats = [trailerTexture("#ffffff", "#1d58c4"), trailerTexture("#f4f5f6", null), trailerTexture("#eef1f4", "#2a9bd1"),
    trailerTexture("#ffffff", "#d03a3a"), trailerTexture("#1f3f86", null, true), trailerTexture("#f3f1ec", "#7d8a99")]
    .map(t => new THREE.MeshStandardMaterial({ map: t, roughness: .55 }));
  let parkedCount = 0;
  parked.filter(p => p.fill).forEach(p => {
    const t = trailerMesh(trailerMats[[0, 1, 1, 2, 3, 0, 5, 1, 4][Math.floor(rnd() * 9)]]);
    t.position.set(p.x, 0, p.z); t.rotation.y = Math.atan2(-p.f.y, p.f.x); world.add(t); parkedCount++;
  });

  /* İşlem / bekleme cepleri (hareketli tırlar için) */
  const bays = [8, 15.5, 23, 30.5].map((x, i) => ({ x, i, busy: null }));
  bays.forEach(b => stripe(0.25, 21, M.lineW, b.x + 3.75, -10)); stripe(0.25, 21, M.lineW, bays[0].x - 3.75, -10);
  stripe(30.4, 0.35, M.lineW, 19.25, -20.5);
  arrow(0, 50, Math.PI); arrow(0, 18, Math.PI); arrow(47, -10, 0); arrow(47, 32, 0);

  /* ---------- Güvenlik kulübesi, kapı, bariyerler, plaka kamerası ---------- */
  const guard = new THREE.Group();
  guard.add(box(7.5, 3.2, 5, M.white, 0, 1.6, 0), box(7.6, 1.2, 0.15, M.glass, 0, 2.05, 2.55, false), box(0.15, 1.2, 3.4, M.glass, 3.8, 2.05, 0, false));
  guard.add(box(7.8, 0.35, 5.3, M.blue, 0, 0.18, 0, false));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 1.6, 4, 1), M.red);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, .76); roof.position.y = 4; roof.castShadow = true; guard.add(roof);
  guard.position.set(-10, 0, 69); world.add(guard);
  world.add(box(1.4, 0.35, 14, std(0xd8dadc, .9), 4, 0.18, 73));
  const gateIn = barrier(-3.8, 75.2, 1), gateOut = barrier(11.8, 75.2, -1);
  const camPole = new THREE.Group();
  camPole.add(box(0.35, 7, 0.35, M.steel, 0, 3.5, 0), box(5, 0.22, 0.22, M.steel, 0, 6.9, 0), box(0.9, 0.5, 1.1, M.dark, -2.2, 6.6, 0.3), box(0.9, 0.5, 1.1, M.dark, 2.2, 6.6, -0.3));
  camPole.position.set(4, 0, 71); world.add(camPole);
  const scanMat = new THREE.MeshBasicMaterial({ color: 0x41c9ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const scanIn = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.2, 24, 1, true), scanMat);
  scanIn.position.set(1, 3.3, 75); scanIn.rotation.x = -0.5; world.add(scanIn);
  const scanOut = scanIn.clone(); scanOut.material = scanMat.clone(); scanOut.position.set(7, 3.3, 68.5); scanOut.rotation.x = 0.5; world.add(scanOut);
  // aydınlatma direkleri (fotoğraftaki gibi yüksek, çift projektörlü)
  [[-10, -40], [-10, 0], [-10, 38], [54, -36], [54, 6], [54, 46], [-14, 62]].forEach(([x, z]) => {
    world.add(box(0.35, 13, 0.35, M.steel, x, 6.5, z), box(2.2, 0.35, 0.5, M.dark, x, 13, z));
  });

  /* ---------- Çevre (drone fotoğraflarına göre) ---------- */
  const carCols = [0xf2f3f4, 0xd0d4d8, 0x2c3440, 0xe9eaeb, 0x2453a8, 0xbfc4c8];
  const E = {
    kerb: std(0xd9d8d3, .9), bike: std(0xa9574a, .95), verge: std(0x6f9157, 1), field: std(0x819d5e, 1),
    lot: new THREE.MeshStandardMaterial({ map: gridLotTexture(), roughness: .95 }), win: std(0x2a3442, .3, .2),
    blueRoof: "#3f6fb6", van: std(0xf4f5f6, .4, .2),
  };
  // güney yolu doğuda kuzeye kıvrılır (fotoğraf 2'deki ana yol)
  plane(12, 340, M.road, 127, 0.012, -80);
  const bend = new THREE.Mesh(new THREE.RingGeometry(0.01, 12, 24, 1, 0, Math.PI / 2), M.road); bend.rotation.x = -Math.PI / 2; bend.position.set(121, 0.013, 83); world.add(bend);
  plane(3, 330, E.kerb, 135, 0.02, -78); plane(2.4, 330, E.bike, 137.7, 0.022, -78); plane(9, 330, E.verge, 143.4, 0.015, -78);
  for (let z = -230; z < 80; z += 16 + rnd() * 6) world.add(treeMesh(143 + rnd() * 2, z, rnd() < .75));
  for (let z = -220; z < 80; z += 34) world.add(box(0.3, 10, 0.3, M.steel, 120.5, 5, z, false), box(2.4, 0.25, 0.4, M.dark, 121.6, 10, z, false));
  plane(220, 330, E.field, 255, -0.03, -80);
  // doğudaki çakıllı çekici parkı (fotoğraf 2: kapının doğusu)
  plane(46, 48, M.gravel, 98, 0.008, 58);
  [[82, 44, 0.3], [90, 40, -0.4], [99, 47, 2.6], [108, 42, 3.4], [85, 60, 1.2], [96, 63, 2.0], [107, 58, 0.6], [114, 70, 1.9], [88, 76, 0.1]].forEach(([x, z, r]) => {
    const t = tractorMesh(M.white); t.position.set(x, 0, z); t.rotation.y = r; world.add(t);
  });
  for (let x = 76; x < 120; x += 4 + rnd() * 3) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + rnd(), 0), M.tree); b.position.set(x, 1, 33 + rnd()); b.castShadow = true; world.add(b); }
  // boş beton saha (beyaz ızgaralı) + tel çit
  plane(46, 60, E.lot, 98, 0.006, 0);
  meshFence(75, -30, 121, -30); meshFence(121, -30, 121, 30); meshFence(75, 30, 121, 30);
  // kuzeydoğu: gri ana bina + koyu modern ofis bloğu
  neighbour({ x0: 76, x1: 122, z0: -118, z1: -62, h: 15, wall: M.lightWall, roofTone: "#e4e5e5", darkBand: true });
  const office = box(46, 12, 24, M.darkWall, 99, 6, -50); world.add(office);
  for (let y = 3; y < 12; y += 3) world.add(box(46.2, 1.1, 24.2, E.win, 99, y, -50, false));
  world.add(box(46.6, 0.6, 24.6, std(0x3a3f46, .6), 99, 12.3, -50, false));
  neighbour({ x0: 40, x1: 125, z0: -175, z1: -128, h: 14, wall: M.lightWall, roofTone: "#e1e2e2", doors: M.orange, darkBand: true });
  // doğu yol kenarı otopark (araba + minibüs)
  plane(38, 52, M.apron, 170, 0.006, 66);
  [[156, 48], [156, 56], [156, 64], [167, 80], [178, 52], [184, 70], [160, 88]].forEach(([x, z], i) => world.add(carMesh(carCols[i % carCols.length], x, z, Math.PI / 2)));
  { const v = new THREE.Group(); v.add(box(5.6, 2.2, 2.1, E.van, 0, 1.4, 0), box(1.2, 1, 2.0, M.glass, 2.3, 1.9, 0, false)); v.position.set(150, 0, 30); v.rotation.y = 0.2; world.add(v); }
  // yolda bekleyen tırlar (beyaz dorse, kırmızı şerit)
  [[127, 40, Math.PI / 2], [127, -10, Math.PI / 2], [96, 87.3, Math.PI]].forEach(([x, z, r]) => {
    const g = new THREE.Group(), tr = tractorMesh(M.white), tl = trailerMesh(trailerMats[3]); g.add(tr, tl); g.position.set(x, 0, z); g.rotation.y = r; world.add(g);
  });
  // batı: derenin karşısında mavi çatılı sanayi + palet yığınları (fotoğraf 1, sol üst)
  neighbour({ x0: -250, x1: -170, z0: -170, z1: -95, h: 10, wall: M.lightWall, roofTone: E.blueRoof, blueBand: true });
  neighbour({ x0: -245, x1: -172, z0: -80, z1: -20, h: 9, wall: M.lightWall, roofTone: E.blueRoof, blueBand: true });
  neighbour({ x0: -300, x1: -255, z0: -150, z1: -40, h: 8, wall: M.lightWall, roofTone: "#d5d8db", blueBand: true });
  plane(14, 150, M.apron, -161, 0.004, -95);
  for (let i = 0; i < 46; i++) world.add(box(2.2, 0.8 + rnd() * 2.2, 2.2, rnd() < .3 ? M.palletBlue : M.pallet, -166 + rnd() * 10, .9, -165 + rnd() * 140));
  // kuzeyde ikinci uzun depo (mevcut)
  neighbour({ x0: -80, x1: 45, z0: -150, z1: -100, h: 13, wall: M.lightWall, roofTone: "#e2e3e2" });
  neighbour({ x0: -55, x1: 30, z0: -215, z1: -175, h: 11, wall: M.lightWall, roofTone: "#e7e7e5" });
  // uzaktaki yoğun şehir: apartmanlar + kiremit çatılı evler
  for (let i = 0; i < 190; i++) {
    const x = -460 + rnd() * 920, z = -240 - rnd() * 300, apt = rnd() < .45, w = apt ? 12 + rnd() * 8 : 7 + rnd() * 6, h = apt ? 14 + rnd() * 14 : 5 + rnd() * 5;
    if (x > -270 && x < 130 && z > -230) continue;
    world.add(box(w, h, apt ? 12 + rnd() * 6 : 7 + rnd() * 5, M.house[i % 4], x, h / 2, z, false));
    if (!apt || rnd() < .5) { const r = new THREE.Mesh(new THREE.ConeGeometry(w * .75, 3, 4), M.tile); r.rotation.y = Math.PI / 4; r.position.set(x, h + 1.5, z); world.add(r); }
  }
  for (let i = 0; i < 60; i++) world.add(treeMesh(-440 + rnd() * 880, -235 - rnd() * 300, rnd() < .5));
  [[-360, -760, 260], [-60, -820, 300], [280, -780, 260], [560, -640, 230], [-620, -600, 220]].forEach(([x, z, r]) => {
    const h = new THREE.Mesh(new THREE.ConeGeometry(r, r * .5, 9), M.hill); h.position.set(x, r * .23, z); world.add(h);
  });
  // dış otopark: arabalar + çekiciler
  [[-70, 80, .1], [-62, 80.5, -.1], [-49, 79.5, 0], [-36, 80, .15], [30, 79.5, -.2], [38, 80, .1], [45, 79.8, 0], [-60, 70.5, 0]].forEach(([x, z, r], i) => world.add(carMesh(carCols[i % carCols.length], x, z, Math.PI / 2 + r)));
  const tracMats = [M.white, M.white, std(0xdfe4ea, .5)];
  [[54, 79.5, 1.9], [62, 80, 1.7], [-43, 80.5, 1.5], [-90, 40, 0.1], [70, 80, 1.6]].forEach(([x, z, r], i) => { const t = tractorMesh(tracMats[i % 3]); t.position.set(x, 0, z); t.rotation.y = r; world.add(t); });
  world.add(carMesh(0xf0f0f0, -93, 10, 0.05), carMesh(0xc8cdd2, -96, 28, -0.05));
  // paletler (batı servis yolu, depo duvarı boyunca)
  for (let z = -60; z < 50; z += 5 + rnd() * 6) world.add(box(1.3, 0.9 + rnd() * 1.6, 2.2, rnd() < .25 ? M.palletBlue : M.pallet, -74.2 - rnd() * 1.2, .8, z));
  // ağaçlar (çoğu çıplak, fotoğraftaki kış görünümü)
  for (let z = -200; z < 60; z += 9 + rnd() * 8) world.add(treeMesh(-110 + rnd() * 3, z, rnd() < .7));
  for (let z = -200; z < 60; z += 12 + rnd() * 10) world.add(treeMesh(-150 - rnd() * 6, z, rnd() < .6));
  for (let x = -60; x < 80; x += 18) world.add(treeMesh(x + rnd() * 5, -90 - rnd() * 5, true));

  /* ---------- Hareketli tırlar ---------- */
  const route = {
    approach: () => curve([V2(-260, 90.5), V2(-60, 90.5), V2(-22, 90.5), V2(-8, 89.5), V2(-1.6, 85.5), V2(0, 81)]),
    enter: b => curve([V2(0, 81), V2(0, 52), V2(0, 24), V2((b.x) / 2 - 1, 10), V2(b.x, 1), V2(b.x, -9), V2(b.x, -18)]),
    toGate: b => curve([V2(b.x, -18), V2(b.x, -33), V2(b.x + 5, -45), V2(b.x + 13, -49.5), V2(40, -50), V2(46.5, -44), V2(47, -30), V2(47, 40), V2(45, 52), V2(36, 58), V2(16, 60), V2(9.6, 63.5), V2(8, 68)]),
    leave: () => curve([V2(8, 68), V2(8, 78), V2(9, 84), V2(15, 87.3), V2(32, 87.5), V2(300, 87.5)]),
  };
  const trucks = [], plates = new Set();
  let rigNo = 0;
  const stats = { inside: 0, inn: 0, out: 0 };
  let exitLock = null, entryLock = null, lastSpawn = -99, clock = 0;

  function spawn(bay, opts = {}) {
    const rig = rigMesh();
    world.add(rig.root);
    const t = { rig, bay, plate: newPlate(), leg: null, s: 0, v: 0, wait: 0, state: "", axle: new THREE.Vector3() };
    bay.busy = t; trucks.push(t);
    if (opts.parked) { setLeg(t, route.enter(bay), "parked"); t.s = t.leg.len; placeRig(t, true); t.state = "parked"; t.wait = opts.wait ?? 6; }
    else { setLeg(t, route.approach(), "approach", 13); t.s = opts.s || 0; placeRig(t, true); entryLock = t; lastSpawn = clock; }
    return t;
  }
  function setLeg(t, c, state, vmax = 8.5) { t.leg = { c, len: c.getLength(), vmax }; t.s = 0; t.v = 0; t.state = state; }
  function placeRig(t, snap) {
    const u = Math.min(1, t.s / t.leg.len);
    const p = t.leg.c.getPointAt(u), tan = t.leg.c.getTangentAt(u);
    t.rig.tractor.position.copy(p); t.rig.tractor.rotation.y = Math.atan2(-tan.z, tan.x);
    if (snap) t.axle.copy(p).addScaledVector(tan, -9.8);
    else { const d = p.clone().sub(t.axle); d.y = 0; d.normalize(); t.axle.copy(p).addScaledVector(d, -9.8); }
    const d = p.clone().sub(t.axle);
    t.rig.trailer.position.copy(p); t.rig.trailer.rotation.y = Math.atan2(-d.z, d.x);
    t.rig.spin(t.v * 0.016);
  }
  function drive(t, dt) {
    const rem = t.leg.len - t.s;
    const vTarget = Math.min(t.leg.vmax, Math.sqrt(Math.max(0, 2 * 2.6 * rem)) + .2);
    t.v = t.v < vTarget ? Math.min(vTarget, t.v + 3.2 * dt) : vTarget;
    t.s = Math.min(t.leg.len, t.s + t.v * dt);
    placeRig(t, false);
    return t.s >= t.leg.len - 0.02;
  }
  const gateState = { inTimer: 0, outTimer: 0 };
  function step(dt) {
    clock += dt;
    const free = bays.filter(b => !b.busy);
    if (!entryLock && free.length && clock - lastSpawn > 6.5) spawn(free[Math.floor(rnd() * free.length)]);
    for (const t of [...trucks]) {
      switch (t.state) {
        case "approach": if (drive(t, dt)) { t.state = "gateIn"; t.wait = 2.3; openGate(gateIn, scanIn, t, true); } break;
        case "gateIn": if ((t.wait -= dt) <= 0) { setLeg(t, route.enter(t.bay), "enter"); stats.inn++; stats.inside++; gateState.inTimer = 4.2; } break;
        case "enter":
          if (t.s > 30 && entryLock === t) entryLock = null;
          if (drive(t, dt)) { t.state = "parked"; t.wait = 7 + rnd() * 7; if (entryLock === t) entryLock = null; }
          break;
        case "parked": if ((t.wait -= dt) <= 0 && !exitLock) { exitLock = t; setLeg(t, route.toGate(t.bay), "toGate"); } break;
        case "toGate":
          if (t.s > 40 && t.bay.busy === t) t.bay.busy = null;
          if (drive(t, dt)) { t.state = "gateOut"; t.wait = 2.3; openGate(gateOut, scanOut, t, false); }
          break;
        case "gateOut": if ((t.wait -= dt) <= 0) { setLeg(t, route.leave(), "leave", 12); stats.out++; stats.inside--; gateState.outTimer = 4.2; } break;
        case "leave":
          if (t.s > 26 && exitLock === t) exitLock = null;
          if (drive(t, dt)) { world.remove(t.rig.root); trucks.splice(trucks.indexOf(t), 1); plates.delete(t.plate); }
          break;
      }
    }
    for (const [g, key] of [[gateIn, "inTimer"], [gateOut, "outTimer"]]) {
      if (gateState[key] > 0) { gateState[key] -= dt; if (gateState[key] <= 0) g.open = false; }
      g.k += ((g.open ? 1 : 0) - g.k) * Math.min(1, dt * 3.2);
      g.arm.rotation.z = g.dir * g.k * 1.35;
    }
    for (const s of [scanIn, scanOut]) s.material.opacity = Math.max(0, s.material.opacity - dt * 0.28);
    for (const f of flags) { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1.15; p.setZ(i, Math.sin(clock * 3 + x * 2.2) * 0.14 * x); } p.needsUpdate = true; }
    updateStats();
  }
  function openGate(g, scan, t, entering) { g.open = true; scan.material.opacity = 0.42; showTag(t, entering); }

  /* ---------- HUD ---------- */
  const tags = [];
  function showTag(t, entering) {
    const el = document.createElement("div"), L = lang();
    el.className = "sp3d-plate " + (entering ? "is-in" : "is-out");
    el.innerHTML = `<b>${t.plate}</b><span>${entering ? (L === "en" ? "Plate read · Entry approved" : "Plaka okundu · Giriş onaylandı") : (L === "en" ? "Exit recorded in Aycube" : "Çıkış Aycube'a kaydedildi")}</span>`;
    hud.append(el); tags.push({ el, obj: t.rig.tractor, dy: 7, life: 3.6 });
  }
  const anchors = {
    gate: new THREE.Vector3(4, 11, 71), guard: new THREE.Vector3(-10, 4.5, 69), bays: new THREE.Vector3(19, 4.5, -12),
    sign: new THREE.Vector3(-63, 21, 75), yard: new THREE.Vector3(30, 5, 20), warehouse: new THREE.Vector3(-50, 16, 0),
    exit: new THREE.Vector3(47, 5.5, 22),
  };
  const labels = [...slide.querySelectorAll("[data-sp3d-label]")].map(el => ({ el, p: anchors[el.dataset.sp3dLabel] }));
  const cards = [...slide.querySelectorAll("[data-sp3d-anchor]")].map((el, i) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path"), dot = document.createElementNS("http://www.w3.org/2000/svg", "circle"), ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    line.setAttribute("class", "sp3d-link"); dot.setAttribute("class", "sp3d-dot"); dot.setAttribute("r", "5"); ring.setAttribute("class", "sp3d-ring"); ring.setAttribute("r", "5");
    ring.style.animationDelay = (i * .45) + "s";
    linkSvg?.append(line, ring, dot);
    return { el, p: anchors[el.dataset.sp3dAnchor], line, dot, ring };
  });
  const statEls = { inside: slide.querySelector("[data-sp3d='inside']"), inn: slide.querySelector("[data-sp3d='in']"), out: slide.querySelector("[data-sp3d='out']") };
  const shown = {};
  function updateStats() {
    const s = { inside: parkedCount + stats.inside, inn: stats.inn, out: stats.out };
    for (const k in s) if (shown[k] !== s[k] && statEls[k]) {
      statEls[k].textContent = s[k]; const first = shown[k] === undefined; shown[k] = s[k];
      if (!first) { statEls[k].parentElement.classList.remove("is-bump"); void statEls[k].offsetWidth; statEls[k].parentElement.classList.add("is-bump"); }
    }
  }
  const v = new THREE.Vector3();
  function toScreen(p) { v.copy(p).project(camera); return { x: (v.x + 1) / 2 * Wd, y: (1 - v.y) / 2 * Hd, ok: v.z < 1 }; }
  function place(el, s) { el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`; el.style.visibility = s.ok ? "visible" : "hidden"; }
  function updateOverlays(dt) {
    labels.forEach(l => place(l.el, toScreen(l.p)));
    for (const t of [...tags]) {
      t.life -= dt;
      const p = t.obj.getWorldPosition(new THREE.Vector3()); p.y += t.dy;
      place(t.el, toScreen(p));
      t.el.style.opacity = Math.max(0, Math.min(1, t.life / 0.5, (3.6 - t.life) / 0.25)).toFixed(2);
      if (t.life <= 0) { t.el.remove(); tags.splice(tags.indexOf(t), 1); }
    }
    // kart → sahne bağlantı çizgileri
    const hr = host.getBoundingClientRect();
    for (const c of cards) {
      if (!c.p) continue;
      const s = toScreen(c.p), r = c.el.getBoundingClientRect();
      const cx = r.left - hr.left, cy = r.top - hr.top, cw = r.width, ch = r.height;
      const ex = s.x < cx ? cx : s.x > cx + cw ? cx + cw : cx + cw / 2;
      const ey = s.x >= cx && s.x <= cx + cw ? (s.y < cy ? cy : cy + ch) : cy + ch / 2;
      const mx = (ex + s.x) / 2;
      const d = Math.abs(ex - s.x) > Math.abs(ey - s.y) ? `M${ex},${ey} C${mx},${ey} ${mx},${s.y} ${s.x},${s.y}` : `M${ex},${ey} C${ex},${(ey + s.y) / 2} ${s.x},${(ey + s.y) / 2} ${s.x},${s.y}`;
      c.line.setAttribute("d", d);
      for (const o of [c.dot, c.ring]) { o.setAttribute("cx", s.x.toFixed(1)); o.setAttribute("cy", s.y.toFixed(1)); }
      const on = c.el.matches(":hover,:focus-visible");
      c.line.classList.toggle("is-hot", on); c.dot.classList.toggle("is-hot", on);
    }
  }

  /* ---------- Kamera: sinematik çekimler (2026-12-18) ----------
   * intro = fotoğraftaki gibi güneybatıdan drone açısı; gate = kapı/plaka kamerası yakın plan;
   * bays = bekleme cepleri; fly0 = giriş uçuşunun başladığı yüksek/uzak nokta.
   * supalan-akis.js "supalan:shot" olayı gönderir; kamera vinç (crane) yayıyla yeni çekime uçar. */
  const SHOTS = {
    fly0: { tx: -30, ty: 0, tz: -20, az: -1.75, el: 1.22, r: 900, fov: 26 },
    intro: { tx: -18, ty: 0, tz: 4, az: -0.58, el: 0.6, r: 340, fov: 30 },
    gate: { tx: -11, ty: 3, tz: 71, az: 0.78, el: 0.3, r: 112, fov: 34 },
    bays: { tx: 22, ty: 0, tz: 4, az: 0.34, el: 0.6, r: 205, fov: 32 },
  };
  const KEYS = ["tx", "ty", "tz", "az", "el", "r", "fov"];
  const first = window.__sp3dShot || { name: "intro" };
  const cur = { ...(SHOTS[first.name] || SHOTS.intro) };
  let shotName = first.name in SHOTS ? first.name : "intro", tween = null;
  const cam = { dragAz: 0, dragEl: 0, zoom: 1 };
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function goShot(name, fly) {
    const to = SHOTS[name]; if (!to) return;
    if (fly && name === "intro") Object.assign(cur, SHOTS.fly0);
    const from = { ...cur };
    // en kısa yoldan dön
    while (to.az - from.az > Math.PI) from.az += Math.PI * 2;
    while (from.az - to.az > Math.PI) from.az -= Math.PI * 2;
    const far = Math.max(from.r, to.r);
    tween = { from, to, t: 0, dur: reduced ? 0.01 : (fly ? 3.4 : 2.7), lift: fly ? 0 : Math.min(160, far * 0.55), rise: fly ? 0 : 0.2 };
    shotName = name; cam.dragAz = 0; cam.dragEl = 0; cam.zoom = 1;
  }
  document.addEventListener("supalan:shot", e => goShot(e.detail?.name, e.detail?.fly));
  if (first.fly) goShot(first.name, true);
  let drag = null;
  host.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, az: cam.dragAz, el: cam.dragEl }; host.setPointerCapture(e.pointerId); host.classList.add("is-dragging"); });
  host.addEventListener("pointermove", e => { if (!drag) return; cam.dragAz = drag.az - (e.clientX - drag.x) * 0.005; cam.dragEl = THREE.MathUtils.clamp(drag.el + (e.clientY - drag.y) * 0.003, -0.3, 0.45); });
  const endDrag = () => { drag = null; host.classList.remove("is-dragging"); };
  host.addEventListener("pointerup", endDrag); host.addEventListener("pointercancel", endDrag);
  host.addEventListener("wheel", e => { e.preventDefault(); cam.zoom = THREE.MathUtils.clamp(cam.zoom * (e.deltaY > 0 ? 1.07 : 0.93), 0.5, 1.3); }, { passive: false });
  slide.querySelector("[data-sp3d-reset]")?.addEventListener("click", e => { e.stopPropagation(); cam.dragAz = 0; cam.dragEl = 0; cam.zoom = 1; });

  let t0 = 0, raf = 0, elapsed = 0, Wd = 1, Hd = 1;
  function resize() {
    const r = host.getBoundingClientRect(); Wd = Math.max(1, r.width); Hd = Math.max(1, r.height);
    renderer.setSize(Wd, Hd, false); camera.aspect = Wd / Hd;
    // sahneyi sağa kaydır: sol tarafta başlık/metin için yer kalsın
    const shift = Wd > 900 ? Wd * 0.1 : 0;
    camera.setViewOffset(Wd, Hd, -shift, -Hd * 0.03, Wd, Hd);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (t0 || now)) / 1000); t0 = now; elapsed += dt;
    if (!reduced) step(dt);
    let lift = 0, rise = 0, settle = 1;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur);
      const e = easeIO(tween.t), arc = Math.sin(Math.PI * tween.t);
      for (const k of KEYS) cur[k] = tween.from[k] + (tween.to[k] - tween.from[k]) * e;
      lift = arc * tween.lift; rise = arc * tween.rise; settle = tween.t;
      if (tween.t >= 1) tween = null;
    }
    // çekim içinde yavaş sinematik kayma (yakın planlarda daha sakin)
    const close = shotName !== "intro", amp = reduced ? 0 : (close ? 0.07 : 0.1) * settle;
    const az = cur.az + cam.dragAz + Math.sin(elapsed * (close ? 0.09 : 0.05)) * amp;
    const el = THREE.MathUtils.clamp(cur.el + rise + cam.dragEl + Math.sin(elapsed * 0.08) * 0.015, 0.12, 1.3);
    const r = (cur.r + lift) * cam.zoom * (Wd / Hd < 1.3 ? 1.35 : 1) * (close && !reduced ? 1 - 0.035 * Math.sin(elapsed * 0.11) * settle : 1);
    target.set(cur.tx, cur.ty, cur.tz);
    if (Math.abs(camera.fov - cur.fov) > 0.01) { camera.fov = cur.fov; camera.updateProjectionMatrix(); }
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * r, target.y + Math.sin(el) * r, target.z + Math.cos(az) * Math.cos(el) * r);
    camera.lookAt(target);
    renderer.render(scene, camera);
    updateOverlays(dt);
  }

  spawn(bays[1], { parked: true, wait: 3 });
  spawn(bays[3], { parked: true, wait: 11 });
  spawn(bays[0], { s: 210 });
  stats.inside = 2;
  step(0.016);

  return { start() { t0 = 0; resize(); raf = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(raf); } };

  /* ================= yardımcılar ================= */
  function std(c, r = .8, m = 0) { return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); }
  function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
  function plane(w, d, mat, x, y, z, recv = true) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = recv; world.add(m); return m; }
  function stripe(w, d, mat, x, z, y = 0.04) { const m = plane(w, d, mat, x, y, z); m.receiveShadow = false; return m; }
  function arrow(x, z, rot) {
    const s = new THREE.Shape(); s.moveTo(-0.9, 2); s.lineTo(0.9, 2); s.lineTo(0.9, -1); s.lineTo(2, -1); s.lineTo(0, -3.4); s.lineTo(-2, -1); s.lineTo(-0.9, -1); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), M.lineW); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.05, z); world.add(m);
  }
  function curve(pts) { const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"); c.arcLengthDivisions = 400; return c; }
  function runGroup(x0, z0, x1, z1) { const g = new THREE.Group(), len = Math.hypot(x1 - x0, z1 - z0); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); world.add(g); return { g, len }; }
  function solidFence(x0, z0, x1, z1) {
    const { g, len } = runGroup(x0, z0, x1, z1);
    g.add(box(len, F, 0.12, M.fence, 0, F / 2, 0));
    for (let s = -len / 2; s <= len / 2 + .01; s += 5) g.add(box(0.18, F + 0.3, 0.18, M.steel, s, (F + .3) / 2, 0.12, false));
  }
  function meshFence(x0, z0, x1, z1, wall = false) {
    const { g, len } = runGroup(x0, z0, x1, z1), base = wall ? 1.1 : 0;
    if (wall) g.add(box(len, 1.1, 0.3, M.lowWall, 0, 0.55, 0));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.9), new THREE.MeshStandardMaterial({ map: meshTexture(), transparent: true, side: THREE.DoubleSide, roughness: .6, depthWrite: false }));
    mesh.material.map.repeat.set(len / 2.5, 1); mesh.position.y = base + 0.95; g.add(mesh);
    g.add(box(len, 0.08, 0.08, M.meshFence, 0, base + 1.9, 0, false));
    for (let s = -len / 2; s <= len / 2 + .01; s += 3) g.add(box(0.12, 2.2, 0.12, M.meshFence, s, base + 1.1, 0, false));
  }
  function slotLines(p) {
    const len = 15, yaw = Math.atan2(-p.f.y, p.f.x);
    for (const off of [-1.7, 1.7]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.22), M.lineW); m.rotation.x = -Math.PI / 2; m.rotation.z = yaw;
      const n = new THREE.Vector2(-p.f.y, p.f.x).multiplyScalar(off);
      m.position.set(p.x - p.f.x * (len / 2 - 1) + n.x, 0.04, p.z - p.f.y * (len / 2 - 1) + n.y); world.add(m);
    }
  }
  function buildWarehouse({ x0, x1, z0, z1, h, rise }) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = new THREE.Group();
    const longTex = wallTexture(0.16); longTex.repeat.set(d / 10, 1);
    const endTex = wallTexture(0.5); endTex.repeat.set(w / 10, 1);
    const longMat = new THREE.MeshStandardMaterial({ map: longTex, roughness: .8 }), endMat = new THREE.MeshStandardMaterial({ map: endTex, roughness: .8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [longMat, longMat, M.white, M.white, endMat, endMat]);
    body.position.set(cx, h / 2, cz); body.castShadow = body.receiveShadow = true; g.add(body);
    // oluklu çatı (bej-gri, sırt boyunca)
    const half = w / 2, slope = Math.hypot(half, rise), a = Math.atan2(rise, half);
    for (const s of [-1, 1]) {
      const rt = roofTexture(s); rt.repeat.set(d / 9, slope / 22);
      const r = box(d + 1.4, 0.3, slope + 0.7, new THREE.MeshStandardMaterial({ map: rt, roughness: .75, metalness: .08 }), 0, 0, 0);
      r.rotation.set(0, Math.PI / 2, 0); const pivot = new THREE.Group(); pivot.add(r);
      pivot.position.set(cx + s * half / 2, h + rise / 2, cz); pivot.rotation.z = -s * a; g.add(pivot);
    }
    g.add(box(0.5, 0.4, d + 1.4, std(0xbfbcb3, .7), cx, h + rise + 0.05, cz));          // mahya
    // alın üçgenleri (mavi)
    const tri = new THREE.Shape(); tri.moveTo(-half, 0); tri.lineTo(half, 0); tri.lineTo(0, rise); tri.closePath();
    for (const z of [z0 - 0.02, z1 + 0.02]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), M.blue); m.position.set(cx, h, z); if (z < cz) m.rotation.y = Math.PI; g.add(m); }
    // çatı üstü baca/havalandırma (güney uca yakın, fotoğraftaki gibi)
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.2, 14), M.steel); vent.position.set(cx + 8, h + 2.6, z1 - 22); vent.castShadow = true; g.add(vent);
    g.add(box(2.4, 1.2, 2, M.steel, cx + 9, h + 1.6, z1 - 18));
    for (let z = z0 + 20; z < z1 - 30; z += 28) g.add(box(0.5, 1.5, 0.5, M.steel, cx - 6, h + rise * .7, z, false));
    // batı cephe: kapılar + sarı bariyer babaları
    for (let z = z0 + 10; z < z1 - 8; z += 12) {
      g.add(box(0.15, 4.4, 4.2, std(0xd5d8da, .6), x0 - 0.08, 2.2, z, false));
      g.add(box(0.25, 1.1, 0.25, M.yellow, x0 - 1.4, .55, z - 2.6, false), box(0.25, 1.1, 0.25, M.yellow, x0 - 1.4, .55, z + 2.6, false));
    }
    // güney cephe: küçük mavi kapılar + sarı korkuluk
    [x0 + 10, x0 + 26, x0 + 36].forEach(x => g.add(box(1.4, 2.4, 0.15, M.blue, x, 1.2, z1 + 0.08, false)));
    g.add(box(10, 0.12, 0.12, M.yellow, x0 + 30, 1, z1 + 2.2, false), box(4, 0.12, 0.12, M.yellow, x0 + 14, 1, z1 + 2.2, false));
    // sarı gaz borusu
    g.add(box(8, 0.2, 0.2, M.yellow, x0 + 30, 3, z1 + 0.15, false), box(0.2, 3, 0.2, M.yellow, x0 + 26, 1.5, z1 + 0.15, false));
    world.add(g);
  }
  function buildSign(x, z) {
    const g = new THREE.Group();
    // direk tabelanın altında biter, arkadan taşıyıcıyla tutar (önden tabelayı kesmez)
    const poleMat = std(0xb8bec4, .45, .4);
    g.add(box(0.9, 18.3, 0.9, poleMat, 0, 9.15, -0.2), box(0.5, 5, 0.4, poleMat, 0, 20.8, -0.6));
    const tex = signTexture();
    const front = new THREE.MeshStandardMaterial({ map: tex, roughness: .45, emissive: 0x0d0d0d });
    const board = new THREE.Mesh(new THREE.BoxGeometry(13, 5.6, 0.7), [M.steel, M.steel, M.steel, M.steel, front, front]);
    board.position.set(0, 21, 0); board.castShadow = true; g.add(board);
    g.position.set(x, 0, z); g.rotation.y = -0.62; world.add(g);
  }
  function neighbour({ x0, x1, z0, z1, h, wall, roofTone, doors, darkBand, blueBand }) {
    const g = new THREE.Group(), w = x1 - x0, d = z1 - z0;
    g.add(box(w, h, d, wall, (x0 + x1) / 2, h / 2, (z0 + z1) / 2));
    const rt = roofTexture(1, roofTone); rt.repeat.set(w / 9, 2);
    g.add(box(w + 1, 0.5, d + 1, new THREE.MeshStandardMaterial({ map: rt, roughness: .7 }), (x0 + x1) / 2, h + 0.25, (z0 + z1) / 2));
    if (darkBand) g.add(box(0.3, h * .45, d * .7, M.darkWall, x0 - 0.15, h * .22, (z0 + z1) / 2 + d * .1, false));
    if (blueBand) g.add(box(w + .2, 1.4, d + .2, M.blue, (x0 + x1) / 2, h - 1.2, (z0 + z1) / 2, false));
    if (doors) for (let z = z0 + 10; z < z1 - 5; z += 13) g.add(box(0.3, 4, 3.6, doors, x0 - 0.2, 2, z, false));
    world.add(g);
  }
  function wheel(r = 0.52, w = 0.38) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), M.tyre); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; }
  function tractorMesh(cabMat) {
    const g = new THREE.Group();
    g.add(box(6.2, 0.5, 2.1, M.dark, 1.6, 1.05, 0), box(2.5, 2.9, 2.5, cabMat, 3.45, 2.75, 0));
    g.add(box(0.06, 1.15, 2.2, M.glass, 4.72, 3.3, 0, false), box(1.6, 0.06, 2.46, M.glass, 3.45, 3.3, 1.26, false), box(1.6, 0.06, 2.46, M.glass, 3.45, 3.3, -1.26, false));
    g.add(box(2.3, 0.55, 2.46, cabMat, 3.35, 4.45, 0), box(0.1, 0.9, 2.3, M.steel, 4.74, 1.75, 0, false), box(0.2, 0.35, 2.5, M.dark, 4.82, 0.9, 0, false), box(1.4, 0.18, 1.6, M.steel, 0, 1.38, 0, false));
    for (const x of [3.9, -0.4, -1.75]) for (const z of [-1.08, 1.08]) { const w = wheel(); w.position.set(x, 0.52, z); g.add(w); }
    return g;
  }
  function trailerMesh(mat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(13.6, 2.85, 2.55), [M.white, M.white, M.white, M.white, mat, mat]);
    body.position.set(-5.8, 2.75, 0); body.castShadow = body.receiveShadow = true; g.add(body);
    g.add(box(12.6, 0.3, 1.2, M.dark, -6, 1.15, 0, false), box(0.12, 2.6, 2.45, std(0xd5d9de, .6), -12.62, 2.7, 0, false));
    g.add(box(0.3, 1.1, 0.2, M.steel, -1.2, 0.6, 0.9, false), box(0.3, 1.1, 0.2, M.steel, -1.2, 0.6, -0.9, false));
    for (const x of [-8.6, -9.85, -11.1]) for (const z of [-1.02, 1.02]) { const w = wheel(0.5, 0.42); w.position.set(x, 0.5, z); g.add(w); }
    return g;
  }
  function rigMesh() {
    const root = new THREE.Group();
    const cabs = [std(0x1f5fd6, .4, .2), std(0xc8282e, .4, .2), std(0x16306a, .4, .2), std(0xe58a1f, .45, .2), std(0xf3f5f8, .4, .1)];
    const tractor = tractorMesh(cabs[rigNo++ % cabs.length]);
    const trailer = trailerMesh(trailerMats[[0, 4, 2, 3, 1][rigNo % 5]]);
    const lamp = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff1c4, emissiveIntensity: 2.2 });
    tractor.add(box(0.12, 0.28, 0.5, lamp, 4.86, 1.25, 0.85, false), box(0.12, 0.28, 0.5, lamp, 4.86, 1.25, -0.85, false));
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xff9a00, emissiveIntensity: 1.6 }));
    beacon.position.set(3.4, 4.9, 0); tractor.add(beacon);
    root.add(tractor, trailer);
    const wheels = []; [tractor, trailer].forEach(o => o.traverse(c => { if (c.geometry?.type === "CylinderGeometry") wheels.push(c); }));
    return { root, tractor, trailer, spin: a => wheels.forEach(w => (w.rotation.y -= a)) };
  }
  function carMesh(color, x, z, yaw) {
    const g = new THREE.Group(), mat = std(color, .35, .3);
    g.add(box(4.4, 0.75, 1.8, mat, 0, 0.6, 0), box(2.4, 0.6, 1.62, M.glass, -0.2, 1.25, 0));
    for (const [a, b] of [[1.4, .85], [1.4, -.85], [-1.4, .85], [-1.4, -.85]]) { const w = wheel(0.34, 0.25); w.position.set(a, 0.34, b); g.add(w); }
    g.position.set(x, 0, z); g.rotation.y = yaw; return g;
  }
  function treeMesh(x, z, bare) {
    const g = new THREE.Group(), s = .8 + rnd() * .6;
    g.add(box(0.35 * s, 3 * s, 0.35 * s, M.trunk, 0, 1.5 * s, 0));
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry((bare ? 2.6 : 2.3) * s, 0), bare ? M.treeBare : M.tree);
    c.position.y = 4.4 * s; c.scale.y = bare ? 1.25 : 1; c.castShadow = true; g.add(c);
    g.position.set(x, 0, z); return g;
  }
  function barrier(x, z, dir) {
    const g = new THREE.Group();
    g.add(box(0.7, 1.3, 0.7, std(0xe9eef3, .6), 0, 0.65, 0));
    const pivot = new THREE.Group(); pivot.position.set(0, 1.15, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 0.22), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: .5 }));
    arm.position.x = dir * 3.6; arm.castShadow = true; pivot.add(arm); g.add(pivot);
    g.position.set(x, 0, z); world.add(g);
    return { arm: pivot, dir, k: 0, open: false };
  }
  function newPlate() {
    const codes = ["06", "16", "34", "35", "41", "54", "59", "81"], L = "ABCDEFGHKLMNPRSTUYZ";
    let p; do { p = `${codes[Math.floor(rnd() * codes.length)]} ${L[Math.floor(rnd() * L.length)]}${rnd() < .6 ? L[Math.floor(rnd() * L.length)] : ""} ${100 + Math.floor(rnd() * 9800)}`; } while (plates.has(p));
    plates.add(p); return p;
  }
}

/* ---------- prosedürel dokular ---------- */
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function concreteTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#c6c7c4"; g.fillRect(0, 0, w, h);
    const r = mulberry(3);
    for (let i = 0; i < 9000; i++) { const v = 176 + r() * 44 | 0; g.fillStyle = `rgba(${v},${v},${v - 2},.25)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = "rgba(120,124,128,.3)"; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    g.strokeStyle = "rgba(90,92,96,.06)"; g.lineWidth = 6;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * w, r() * h, 60 + r() * 140, r() * 6, r() * 6 + 2); g.stroke(); }
    g.fillStyle = "rgba(80,80,70,.06)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 10 + r() * 25, r() * 3, 0, 7); g.fill(); }
  });
}
function dirtTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#b9b1a0"; g.fillRect(0, 0, w, h);
    const r = mulberry(5);
    for (let i = 0; i < 5000; i++) { const v = 150 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 18},.3)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = "rgba(110,100,85,.25)"; g.lineWidth = 3; for (const x of [70, 86, 170, 186]) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, 80, x - 8, 170, x, h); g.stroke(); }
  });
}
function roofTexture(side = 1, tone = "#cfccc3") {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = tone; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, "rgba(0,0,0,.09)"); gr.addColorStop(.5, "rgba(255,255,255,.14)"); gr.addColorStop(1, "rgba(0,0,0,.09)"); g.fillStyle = gr; g.fillRect(x, 0, 8, h); }
    const r = mulberry(side > 0 ? 9 : 13);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${r() < .5 ? "0,0,0" : "255,255,255"},${.03 + r() * .05})`; g.fillRect(0, r() * h, w, 14 + r() * 40); }
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, 0, 2, h);
  });
}
function wallTexture(blueTop) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#eceeed"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1f43a0"; g.fillRect(0, 0, w, h * blueTop);
    g.fillStyle = "#9aa0a3"; g.fillRect(0, h * 0.95, w, h * 0.05);
    g.fillStyle = "rgba(0,0,0,.06)"; for (let x = 0; x < w; x += 10) g.fillRect(x, h * blueTop, 1, h * (0.95 - blueTop));
    g.fillStyle = "rgba(255,255,255,.08)"; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 1, h * blueTop);
    g.fillStyle = "rgba(0,0,0,.1)"; g.fillRect(0, h * blueTop - 2, w, 3);
  });
}
function signTexture() {
  const c = document.createElement("canvas"); c.width = 1300; c.height = 560;
  const g = c.getContext("2d");
  const paint = img => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height);
    if (img) { const s = Math.min(1100 / img.width, 300 / img.height); g.drawImage(img, (c.width - img.width * s) / 2, 40, img.width * s, img.height * s); }
    else { g.fillStyle = "#1f3f9a"; g.font = "italic 900 230px Arial"; g.textAlign = "center"; g.fillText("Aygen", c.width / 2, 300); }
    g.fillStyle = "#d32f2f"; g.fillRect(70, 372, c.width - 140, 12);
    g.fillStyle = "#1f3f9a"; g.fillRect(0, 410, c.width, 150);
    g.fillStyle = "#ffffff"; g.font = "700 64px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("AYGEN DEPOLAMA HİZMETLERİ A.Ş.", c.width / 2, 487);
    g.strokeStyle = "#c9ced4"; g.lineWidth = 10; g.strokeRect(5, 5, c.width - 10, c.height - 10);
  };
  paint(null);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const img = new Image(); img.onload = () => { paint(img); t.needsUpdate = true; }; img.src = "assets/aygen-color.png";
  return t;
}
function flagTexture(kind) {
  return canvasTex(150, 100, (g, w, h) => {
    if (kind === "tr") {
      g.fillStyle = "#e30a17"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff"; g.beginPath(); g.arc(52, 50, 25, 0, 7); g.fill();
      g.fillStyle = "#e30a17"; g.beginPath(); g.arc(58, 50, 20, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 4 : 10; g.lineTo(88 + Math.cos(a) * rr, 50 + Math.sin(a) * rr); } g.fill();
    } else { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f3f9a"; g.font = "italic 900 34px Arial"; g.textAlign = "center"; g.fillText("Aygen", w / 2, 60); }
  }, false);
}
function gridLotTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#c9cac7"; g.fillRect(0, 0, w, h);
    const r = mulberry(21); for (let i = 0; i < 6000; i++) { const v = 185 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = "rgba(250,250,246,.9)"; g.lineWidth = 3;
    for (let x = 16; x < w; x += 40) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, h - 20); g.stroke(); }
    for (let y = 20; y < h; y += 118) { g.beginPath(); g.moveTo(16, y); g.lineTo(w - 16, y); g.stroke(); }
  }, false);
}
function meshTexture() {
  return canvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(40,60,110,.55)"; g.lineWidth = 2;
    for (let x = -64; x < 128; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, h); g.moveTo(x + 64, 0); g.lineTo(x, h); g.stroke(); }
  });
}
function trailerTexture(base, band, curtain = false) {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (curtain) { g.fillStyle = "rgba(255,255,255,.08)"; for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 3, h); }
    else { g.fillStyle = "rgba(0,0,0,.05)"; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h); }
    if (band) { g.fillStyle = band; g.beginPath(); g.moveTo(w * .35, h * .78); g.lineTo(w, h * .52); g.lineTo(w, h * .7); g.lineTo(w * .35, h * .92); g.fill(); g.globalAlpha = .55; g.fillRect(w * .05, h * .2, w * .22, h * .1); g.globalAlpha = 1; }
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, h - 10, w, 10);
  }, false);
}
function stripeTexture() { return canvasTex(256, 16, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? "#ffffff" : "#d42b2b"; g.fillRect(x, 0, 32, h); } }, false); }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
