// Karakter stickman gaya B2 Colorful Hand-Drawn (skill stickman-video-director,
// doorlessai MIT) untuk what-if Juragan (2 Jan 2027). Menggantikan gaya TOI v4
// atas perintah Juragan: "Di skill kamu ada gaya stickman. Gunakan itu."
//
// Patokan resmi (style-check B2 16:9 + approved-style-board.jpg + sampel
// b2-colorful-sleep.mp4 / b2-colorful-phone-weather.mp4 + drawB2Stickman di
// scripts/b-code-motion-kit.mjs skill tersebut):
// - kepala PUTIH BULAT, mata titik terpisah, mulut garis pendek
// - badan/tangan/kaki GARIS TINTA tipis tunggal (#2B2622) dengan sendi
// - proporsi drawB2Stickman: kepala r29, pinggul -82, bahu -156, kepala -198
//   (total 227) -> diskala ke tinggi ~2.85 unit dunia proyek ini
// - kertas hangat #F4EFE4, warna muted sage/terracotta/slate, aksen pakaian
//   satu warna penanda per tokoh (hero teal + tali kuning, penanda orisinal)
// API kompatibel v2/v3/v4: createKarakterV2/V3/V4 alias, setPose/setPoseBlend/
// setExpression/setTalking/update(t,{distance}). Proyek menyediakan import map
// "three". Deterministik: visual fungsi murni t + jarak tempuh.
// Batas jujur: garis 3D di scene three.js, bukan goresan cat air tangan;
// tekstur kertas/serat hanya pendekatan (lihat laporan QC v5).
import * as THREE from "three";

export const B2 = {
  ink: 0x2b2622, paper: 0xf4efe4, paperDeep: 0xefe9dc, white: 0xfaf8f2,
  sage: 0x9db38a, terracotta: 0xc97b5a, slate: 0x7d97a8, wood: 0xb08968,
};
const INK_MAT = new THREE.MeshBasicMaterial({ color: B2.ink });
const flat = (color) => new THREE.MeshBasicMaterial({ color });

export function roundedBox(w, h, d, r, seg = 7) {
  const geo = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const pos = geo.attributes.position;
  const inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(THREE.MathUtils.clamp(v.x, -inner.x, inner.x),
          THREE.MathUtils.clamp(v.y, -inner.y, inner.y),
          THREE.MathUtils.clamp(v.z, -inner.z, inner.z));
    const dir = v.clone().sub(c);
    if (dir.lengthSq() > 0) v.copy(c).add(dir.normalize().multiplyScalar(r));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
// Garis tinta: kapsul tipis dari (0,0,0) turun ke (0,-len,0) — anggota badan stickman.
function limb(len, r, mat = INK_MAT) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10), mat);
  m.position.y = -len / 2;
  m.castShadow = false;
  return m;
}
function ball(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  return m;
}
// Busur garis (mulut/alís/rambut): torus tipis sebagian.
function arc(r, tube, arcLen, mat = INK_MAT) {
  return new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 28, arcLen), mat);
}
function contactShadow(r = 0.5) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, "rgba(43,38,34,0.30)"); gr.addColorStop(1, "rgba(43,38,34,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.renderOrder = 2;
  return m;
}

export function createStickmanB2(opts = {}) {
  const o = {
    hair: 0x3a2a20, hairStyle: "none", outfit: "hoodie",
    shirt: ["#2e7d74", "#fdf3d8", "#e8b64c"], shorts: ["#4a5a7a", "#e8e2d4"],
    shoe: 0xc0533f, glasses: false, skirt: false, patch: false, blinkOffset: 0,
    ...opts,
  };
  const accent = new THREE.Color(o.shirt[0]).getHex();
  const accent2 = new THREE.Color(o.shirt[2] || "#e8b64c").getHex();
  const pants = new THREE.Color(o.shorts[0]).getHex();

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const blob = contactShadow(0.52); root.add(blob);

  // Proporsi drawB2Stickman diskala: 227 unit -> 2.85 (k=0.01255)
  const HIP = 1.03, SHOULDER = 1.96, NECK = 2.11, HEAD_Y = 2.49, HEAD_R = 0.365;

  // --- kaki: garis tinta, celana = segmen atas berwarna muted, sepatu titik warna
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.13, HIP, 0); body.add(hip);
    hip.add(limb(0.52, 0.052, flat(pants)));            // paha ber-celana (aksen)
    const knee = new THREE.Group(); knee.position.y = -0.52; hip.add(knee);
    knee.add(ball(0.038, INK_MAT));                      // sendi lutut
    knee.add(limb(0.48, 0.032));                         // betis garis tinta
    const shoeG = new THREE.Group(); shoeG.position.y = -0.50; knee.add(shoeG);
    const shoe = ball(0.085, flat(o.shoe), 0, -0.015, 0.075, 0.95, 0.55, 1.7); shoeG.add(shoe);
    return { hip, knee, shoeG, side };
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  // --- rok Ibu: segitiga garis + isian muted tembus pandang ringan
  if (o.skirt) {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.62, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    skirt.position.y = HIP - 0.18; body.add(skirt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 8, 36), INK_MAT);
    hem.rotation.x = Math.PI / 2; hem.position.y = HIP - 0.49; body.add(hem);
  }

  // --- badan: garis tinta + torso aksen pakaian (garis tebal berwarna muted)
  const torsoInk = limb(NECK - HIP + 0.1, 0.034); torsoInk.position.y = (NECK + HIP) / 2; body.add(torsoInk);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, SHOULDER - HIP - 0.12, 6, 14), flat(accent));
  torso.position.y = (SHOULDER + HIP) / 2 + 0.02; torso.scale.z = 0.72; body.add(torso);
  // garis tepi torso (outline tinta tipis kiri-kanan, rasa gambar tangan)
  for (const s of [-1, 1]) {
    const edge = limb(SHOULDER - HIP - 0.05, 0.016);
    edge.position.set(s * 0.115, (SHOULDER + HIP) / 2 + 0.02, 0.02); body.add(edge);
  }
  // kerah V + detail per outfit
  const collar = arc(0.085, 0.018, Math.PI); collar.position.set(0, SHOULDER + 0.03, 0.085);
  collar.rotation.z = Math.PI; body.add(collar);
  if (o.outfit === "hoodie") { // tali hoodie kuning = penanda hero
    for (const s of [-1, 1]) {
      const str = limb(0.30, 0.020, flat(accent2));
      str.position.set(s * 0.055, SHOULDER - 0.16, 0.095); str.rotation.z = s * 0.10; body.add(str);
      body.add(ball(0.030, flat(accent2), s * 0.07, SHOULDER - 0.32, 0.095));
    }
    const hood = arc(0.20, 0.045, Math.PI, flat(accent));
    hood.position.set(0, NECK - 0.02, -0.05); hood.rotation.x = 0.5; body.add(hood);
  }
  if (o.patch) { // patch alarm kecil di dada
    const p = ball(0.058, flat(0xfaf8f2), -0.055, SHOULDER - 0.42, 0.095, 1, 1, 0.35); body.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 24), flat(0xc0533f));
    ring.position.copy(p.position); body.add(ring);
    body.add(ball(0.016, INK_MAT, -0.055, SHOULDER - 0.42, 0.125));
  }
  if (o.outfit === "cardigan" || o.outfit === "blazer") { // kancing garis tengah
    for (let i = 0; i < 3; i++) body.add(ball(0.022, flat(accent2), 0, SHOULDER - 0.28 - i * 0.24, 0.09));
  }
  if (o.outfit === "tee") { // garis dada aksen
    const stripe = limb(0.02, 0.035, flat(accent2));
    stripe.rotation.z = Math.PI / 2; stripe.position.set(0, SHOULDER - 0.30, 0.085);
    stripe.scale.y = 6; body.add(stripe);
  }

  // --- lengan: garis tinta bersendi siku, tangan lingkaran kecil putih beroutline
  function makeArm(side) {
    const sh = new THREE.Group(); sh.position.set(side * 0.10, SHOULDER, 0); body.add(sh);
    sh.add(limb(0.30, 0.055, flat(accent)));             // lengan baju aksen
    const upper = limb(0.58, 0.032); sh.add(upper);      // lengan atas garis
    const fore = new THREE.Group(); fore.position.y = -0.58; sh.add(fore);
    fore.add(ball(0.036, INK_MAT));                      // sendi siku
    fore.add(limb(0.44, 0.030));                         // lengan bawah garis
    const hand = new THREE.Group(); hand.position.y = -0.47; fore.add(hand);
    hand.add(ball(0.062, flat(B2.white), 0, 0, 0, 1, 1, 0.55));
    const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 22), INK_MAT);
    hand.add(hRing);
    return { sh, fore, hand, side };
  }
  const armL = makeArm(-1), armR = makeArm(1);

  // --- kepala putih bulat beroutline tinta tipis (inti B2)
  const headG = new THREE.Group(); headG.position.y = HEAD_Y; body.add(headG);
  const headOutline = ball(HEAD_R * 1.045, new THREE.MeshBasicMaterial({ color: B2.ink, side: THREE.BackSide })); headOutline.scale.z = 0.94; headG.add(headOutline);
  const head = ball(HEAD_R, flat(B2.white)); head.scale.z = 0.94; headG.add(head);
  const face = new THREE.Group(); face.position.z = HEAD_R * 0.92; headG.add(face);

  // rambut/aksesori garis per tokoh
  const hairM = flat(o.hair);
  const cowlick = new THREE.Group(); cowlick.position.y = HEAD_R * 0.92; headG.add(cowlick);
  if (o.hairStyle === "none") { // hero: tiga coretan rambut tinta
    for (let i = -1; i <= 1; i++) {
      const s = limb(0.16, 0.018); s.position.set(i * 0.09, 0.05, 0.02);
      s.rotation.z = Math.PI + i * 0.45; cowlick.add(s);
    }
  } else if (o.hairStyle === "bun") { // Ibu: sanggul + lengkung rambut
    const a = arc(HEAD_R * 1.0, 0.035, Math.PI * 0.95, hairM);
    a.position.z = 0.03; a.rotation.z = Math.PI * 0.03; headG.add(a);
    headG.add(ball(0.13, hairM, 0, HEAD_R * 1.02, -0.05));
    const bunRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 24), INK_MAT);
    bunRing.position.set(0, HEAD_R * 1.02, 0.06); headG.add(bunRing);
  } else if (o.hairStyle === "bob") {
    const a = arc(HEAD_R * 1.02, 0.05, Math.PI * 1.25, hairM);
    a.position.z = 0.02; a.rotation.z = -Math.PI * 0.125; headG.add(a);
  } else if (o.hairStyle === "short") { // Teman: topi aksen oranye
    const cap = ball(HEAD_R * 1.02, flat(accent), 0, HEAD_R * 0.42, -0.02, 1, 0.62, 0.96); headG.add(cap);
    const brim = ball(0.20, flat(accent), 0, HEAD_R * 0.52, HEAD_R * 0.95, 1.25, 0.22, 1); headG.add(brim);
  } else if (o.hairStyle === "flat") { // Guru: rambut abu rata
    const a = arc(HEAD_R * 1.0, 0.045, Math.PI * 0.8, hairM);
    a.position.z = 0.03; a.rotation.z = Math.PI * 0.1; headG.add(a);
  }
  if (o.glasses) {
    for (const s of [-1, 1]) {
      const g = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 26), INK_MAT);
      g.position.set(s * 0.125, 0.02, 0.03); face.add(g);
    }
    const bridge = limb(0.02, 0.014); bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.05, 0.03); bridge.scale.y = 4; face.add(bridge);
  }

  // wajah B2: mata titik, alis garis pendek, mulut garis/arc kecil
  const eyes = {}, brows = {};
  for (const s of [-1, 1]) {
    const dot = ball(0.030, INK_MAT, s * 0.125, 0.02, 0.02, 0.8, 1.25, 0.5); face.add(dot);
    const happy = arc(0.055, 0.016, Math.PI); happy.position.set(s * 0.125, -0.01, 0.02); face.add(happy);
    const sad = arc(0.055, 0.016, Math.PI); sad.position.set(s * 0.125, 0.075, 0.02);
    sad.rotation.z = Math.PI; face.add(sad);
    eyes[s] = { dot, happy, sad };
    const brow = limb(0.11, 0.016); brow.rotation.z = Math.PI / 2;
    brow.position.set(s * 0.125, 0.155, 0.02); face.add(brow); brows[s] = brow;
  }
  function mouthArc(r, tube, mat = INK_MAT) { return arc(r, tube, Math.PI, mat); }
  const mouths = {};
  mouths.netral = limb(0.11, 0.017); mouths.netral.rotation.z = Math.PI / 2;
  mouths.netral.position.set(0, -0.145, 0.02); face.add(mouths.netral);
  mouths.senang = mouthArc(0.075, 0.018); mouths.senang.rotation.z = Math.PI;
  mouths.senang.position.set(0, -0.105, 0.02); face.add(mouths.senang);
  mouths.sedih = mouthArc(0.065, 0.018); mouths.sedih.position.set(0, -0.20, 0.02); face.add(mouths.sedih);
  mouths.kaget = ball(0.052, INK_MAT, 0, -0.16, 0.02, 0.85, 1.15, 0.4); face.add(mouths.kaget);
  mouths.tertawa = ball(0.085, flat(0x8a4a3a), 0, -0.15, 0.015, 1.15, 0.95, 0.35); face.add(mouths.tertawa);
  const talkMouth = ball(0.055, flat(0x8a4a3a), 0, -0.155, 0.02, 0.9, 1, 0.4); face.add(talkMouth);

  let poseA = "diam", poseB = "diam", blend = 0, expr = "netral", talking = false;
  const POSES = ["diam", "jalan", "lari", "duduk", "menunjuk", "pegang", "melambai"];
  const EXPRESSIONS = ["netral", "senang", "kaget", "sedih", "tertawa"];
  function setPose(name) {
    if (!POSES.includes(name)) throw new Error(`Pose tidak dikenal: ${name}`);
    poseA = poseB = name; blend = 0;
  }
  function setPoseBlend(a, b, k) { poseA = a; poseB = b; blend = THREE.MathUtils.clamp(k, 0, 1); }
  function setExpression(name) {
    if (!EXPRESSIONS.includes(name)) throw new Error(`Ekspresi tidak dikenal: ${name}`);
    expr = name;
  }
  function setTalking(v) { talking = !!v; }

  // Nilai sendi per pose — sama dengan rig v4 agar staging/timing tidak berubah.
  function poseValues(name, t, ph) {
    const v = { bodyY: 0, lean: 0, sway: 0, headX: 0, headY: 0, headZ: 0,
      shLx: 0, shLz: -0.16, shRx: 0, shRz: 0.16, foLx: -0.12, foRx: -0.12, foLz: 0, foRz: 0,
      hipLx: 0, hipRx: 0, kneeL: 0.04, kneeR: 0.04, ankL: 0, ankR: 0, squash: 1 };
    const breathe = Math.sin(t * 2.2) * 0.012;
    if (name === "diam") {
      v.bodyY = breathe; v.sway = Math.sin(t * 0.9) * 0.02;
      v.headZ = Math.sin(t * 1.3) * 0.025; v.headY = Math.sin(t * 0.55) * 0.10;
      v.shLx = Math.sin(t * 2.2) * 0.05; v.shRx = -Math.sin(t * 2.2) * 0.05;
      v.foLx = v.foRx = -0.18 + Math.sin(t * 2.2) * 0.04;
    } else if (name === "jalan" || name === "lari") {
      const run = name === "lari", s = Math.sin(ph), c = Math.cos(ph);
      const swing = run ? 0.95 : 0.62;
      v.hipLx = s * swing; v.hipRx = -s * swing;
      v.kneeL = 0.08 + Math.max(0, Math.sin(ph - 2.2)) * (run ? 1.5 : 0.85);
      v.kneeR = 0.08 + Math.max(0, Math.sin(ph + Math.PI - 2.2)) * (run ? 1.5 : 0.85);
      v.ankL = -v.hipLx * 0.45 + v.kneeL * 0.35; v.ankR = -v.hipRx * 0.45 + v.kneeR * 0.35;
      v.shLx = -s * (run ? 0.95 : 0.55); v.shRx = s * (run ? 0.95 : 0.55);
      v.foLx = run ? -1.25 : -0.35 - Math.max(0, -s) * 0.35;
      v.foRx = run ? -1.25 : -0.35 - Math.max(0, s) * 0.35;
      v.bodyY = run ? Math.abs(Math.sin(ph)) * 0.14 - 0.02 : Math.abs(c) * 0.055;
      v.lean = run ? 0.30 : 0.07; v.sway = s * (run ? 0.07 : 0.045);
      v.headY = s * 0.06; v.headX = run ? -0.12 : 0;
      v.squash = 1 + Math.sin(ph * 2) * (run ? 0.035 : 0.018);
    } else if (name === "duduk") {
      v.bodyY = -0.34 + breathe; v.hipLx = v.hipRx = -1.45; v.kneeL = v.kneeR = 1.42;
      v.ankL = v.ankR = 0.05; v.shLx = v.shRx = -0.42; v.foLx = v.foRx = -0.55;
      v.shLz = -0.30; v.shRz = 0.30; v.lean = 0.06; v.headY = Math.sin(t * 0.6) * 0.12;
    } else if (name === "menunjuk") {
      v.bodyY = breathe; v.shRx = -0.55; v.shRz = 1.70; v.foRx = -0.05; v.foRz = 0.12;
      v.shLx = 0.25; v.foLx = -0.5; v.headY = 0.42; v.headX = -0.12;
      v.sway = -0.04; v.lean = 0.05; v.hipLx = -0.12; v.hipRx = 0.16; v.kneeL = 0.10; v.kneeR = 0.06;
    } else if (name === "pegang") {
      v.bodyY = breathe - 0.02; v.shLx = v.shRx = -0.78; v.shLz = -0.34; v.shRz = 0.34;
      v.foLx = v.foRx = -0.72; v.lean = 0.10; v.headX = 0.16;
    } else if (name === "melambai") {
      v.shRz = 2.38; v.shRx = -0.62; v.foRz = Math.sin(t * 7) * 0.5; v.foRx = -0.15;
      v.shLx = Math.sin(t * 3.5) * 0.08; v.headZ = -0.07 + Math.sin(t * 3.5) * 0.03;
      v.bodyY = Math.abs(Math.sin(t * 3.5)) * 0.035;
    }
    return v;
  }

  function update(t = 0, opts = {}) {
    const strideLen = poseB === "lari" || poseA === "lari" ? 2.6 : 1.55;
    const ph = opts.distance != null ? (opts.distance / strideLen) * Math.PI * 2 : t * 6.5;
    const a = poseValues(poseA, t, ph), b = blend > 0 ? poseValues(poseB, t, ph) : a;
    const v = {}; for (const k in a) v[k] = a[k] + (b[k] - a[k]) * blend;
    body.position.y = v.bodyY;
    body.rotation.set(v.lean, 0, v.sway);
    body.scale.set(1 / Math.sqrt(v.squash), v.squash, 1);
    headG.rotation.set(v.headX, v.headY, v.headZ);
    cowlick.rotation.z = Math.sin(t * 5.2 - 0.7) * 0.08 + v.sway * -1.6;
    armL.sh.rotation.set(v.shLx, 0, v.shLz); armR.sh.rotation.set(v.shRx, 0, v.shRz);
    armL.fore.rotation.set(v.foLx, 0, v.foLz); armR.fore.rotation.set(v.foRx, 0, v.foRz);
    legL.hip.rotation.x = v.hipLx; legR.hip.rotation.x = v.hipRx;
    legL.knee.rotation.x = v.kneeL; legR.knee.rotation.x = v.kneeR;
    legL.shoeG.rotation.x = v.ankL; legR.shoeG.rotation.x = v.ankR;
    blob.scale.setScalar(1 - Math.max(0, v.bodyY) * 0.55);
    blob.material.opacity = 1 - Math.max(0, v.bodyY) * 1.1;

    const blinkCycle = (t + o.blinkOffset) % 3.4;
    const blink = blinkCycle < 0.13 ? Math.sin((blinkCycle / 0.13) * Math.PI) : 0;
    const happyEyes = expr === "senang" || expr === "tertawa";
    for (const s of [-1, 1]) {
      eyes[s].happy.visible = happyEyes && blink < 0.5;
      eyes[s].sad.visible = expr === "sedih";
      eyes[s].dot.visible = !happyEyes && expr !== "sedih";
      const base = expr === "kaget" ? 1.8 : 1;
      eyes[s].dot.scale.set(0.8 * base, 1.25 * base * (1 - blink * 0.9), 0.5);
      if (happyEyes && blink >= 0.5) { eyes[s].dot.visible = true; eyes[s].dot.scale.set(0.8, 0.15, 0.5); }
      brows[s].position.y = expr === "kaget" ? 0.20 : expr === "sedih" ? 0.16 : 0.155;
      brows[s].rotation.z = Math.PI / 2 + s * (expr === "kaget" ? -0.30 : expr === "sedih" ? 0.38 : -0.08);
    }
    talkMouth.visible = talking;
    if (talking) talkMouth.scale.set(0.9, 0.4 + Math.abs(Math.sin(t * 11)) * 0.9, 0.4);
    for (const k in mouths) mouths[k].visible = !talking && expr === k;
  }
  setPose("diam"); update(0);
  return { group: root, body, head: headG, armL, armR, legL, legR,
    handR: armR.hand, handL: armL.hand,
    setPose, setPoseBlend, setExpression, setTalking, update,
    get pose() { return poseB; }, get expression() { return expr; } };
}
// Alias kompatibel API lama (proyek cukup ganti path import).
export { createStickmanB2 as createKarakterV2 };
export { createStickmanB2 as createKarakterV3 };
export { createStickmanB2 as createKarakterV4 };
