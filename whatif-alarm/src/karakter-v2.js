// Karakter chibi v2 — perbaikan fondasi animasi (31 Des 2026).
// Rig bersendi: bahu-siku-pergelangan+jari, pinggul-lutut-pergelangan.
// Pose: diam, jalan, lari, duduk, menunjuk, pegang, melambai (bisa di-blend).
// Fase langkah dari JARAK TEMPUH (opts.distance) agar kaki tidak meluncur.
// Ekspresi: netral, senang, kaget, sedih, tertawa + kedip + mulut bicara.
// Orisinal, three.js murni.
// Proyek wajib menyediakan import map / bundler untuk bare specifier "three"
// (mis. "three": "./assets/three.module.js"). Jangan mengubahnya menjadi
// "assets/three.module.js" tanpa "./" — scene bisa mati diam-diam saat render.
// Batas jujur: ini rig chibi kapsul bersendi untuk explainer/fondasi, BUKAN
// pengganti karakter manusia halus/GLB dan bukan karakter POV utama.
import * as THREE from "three";

const OUTLINE = 0x4a2c1a;
function gradientMap() {
  const data = new Uint8Array([70, 120, 170, 215, 255]); // 5 tingkat, lebih lembut
  const tex = new THREE.DataTexture(data, 5, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const GRAD = gradientMap();
const toon = (color, opts = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...opts });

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
function mesh(geo, mat, x = 0, y = 0, z = 0, outline = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  if (outline > 0) {
    const o = new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide }));
    o.scale.setScalar(1 + outline);
    o.castShadow = false;
    m.add(o);
  }
  return m;
}
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, outline = 0) => {
  const m = mesh(new THREE.SphereGeometry(r, 40, 28), mat, x, y, z, outline);
  m.scale.set(sx, sy, sz);
  return m;
};
function shirtTexture(base = "#1f9e8f", stripe = "#fdf3d8", motif = "#f6c453") {
  const cv = document.createElement("canvas"); cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.fillStyle = stripe;
  for (let y = 40; y < 512; y += 128) g.fillRect(0, y, 512, 34);
  g.fillStyle = motif;
  for (let y = 96; y < 512; y += 128)
    for (let x = 32; x < 512; x += 64) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
      g.fillRect(-11, -11, 22, 22); g.restore();
      g.beginPath(); g.arc(x + 32, y, 5, 0, 7); g.fill();
    }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function plaidTexture(base = "#2e4370", line = "#dfe8f5") {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line; g.globalAlpha = 0.55; g.lineWidth = 5;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// Bayangan kontak lembut (blob) — tokoh tidak terasa melayang.
function contactShadow(r = 0.62) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, "rgba(20,40,20,0.42)");
  gr.addColorStop(0.65, "rgba(20,40,20,0.22)");
  gr.addColorStop(1, "rgba(20,40,20,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.renderOrder = 2;
  return m;
}

export function createKarakterV2(opts = {}) {
  const o = {
    skin: 0xf2b183, hair: 0x2b1c12,
    shirt: ["#1f9e8f", "#fdf3d8", "#f6c453"],
    shorts: ["#2e4370", "#dfe8f5"],
    shoe: 0x6b3f22, blinkOffset: 0, blush: false, ...opts,
  };
  const skin = toon(o.skin), hairM = toon(o.hair);
  const shirtM = toon(0xffffff, { map: shirtTexture(...o.shirt) });
  const shortsM = toon(0xffffff, { map: plaidTexture(...o.shorts) });
  const dark = new THREE.MeshBasicMaterial({ color: 0x2b1c12 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushM = new THREE.MeshBasicMaterial({ color: 0xf49a7a, transparent: true, opacity: 0.6 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const blob = contactShadow();
  root.add(blob);

  // ---- KEPALA ----
  const headG = new THREE.Group();
  headG.position.y = 1.70; headG.scale.setScalar(1.07);
  body.add(headG);
  const headGeo = roundedBox(1.58, 1.42, 1.22, 0.50, 9);
  {
    const p = headGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = THREE.MathUtils.clamp((0.1 - y) / 0.8, 0, 1);
      x *= 1 - 0.13 * t * t;
      if (z > 0.45) z = 0.45 + (z - 0.45) * 0.72;
      p.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
  }
  headG.add(mesh(headGeo, skin, 0, 0, 0, 0.02));
  for (const s of [-1, 1]) {
    headG.add(ball(0.17, skin, s * 0.82, -0.08, 0, 0.55, 1, 0.8, 0.05));
    headG.add(ball(0.09, new THREE.MeshBasicMaterial({ color: 0xe8a173 }), s * 0.88, -0.08, 0.03, 0.4, 1, 0.7));
  }
  // rambut lebih tebal: mangkuk + sisi + belakang + poni + jambul (secondary)
  const hairCap = mesh(
    new THREE.SphereGeometry(0.88, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairM, 0, 0.22, -0.13, 0.018);
  hairCap.scale.set(0.99, 0.84, 0.80);
  headG.add(hairCap);
  for (const s of [-1, 1]) // sisi rambut turun menutup telinga atas
    headG.add(ball(0.34, hairM, s * 0.72, 0.28, -0.10, 0.55, 1.15, 0.95));
  headG.add(ball(0.62, hairM, 0, 0.18, -0.42, 1.15, 0.95, 0.62)); // belakang
  for (const [x, y, r] of [[-0.55, 0.58, 0.27], [-0.20, 0.67, 0.30], [0.20, 0.67, 0.30], [0.55, 0.58, 0.27]])
    headG.add(ball(r, hairM, x, y, 0.37, 1.1, 0.62, 0.55));
  const cowlick = new THREE.Group(); cowlick.position.set(0.08, 0.88, 0.05);
  const cl1 = mesh(new THREE.ConeGeometry(0.11, 0.44, 20), hairM, 0.06, 0.16, 0);
  cl1.rotation.z = -0.55; cl1.scale.z = 0.6;
  const cl2 = mesh(new THREE.ConeGeometry(0.09, 0.36, 20), hairM, -0.10, 0.14, 0);
  cl2.rotation.z = 0.38; cl2.scale.z = 0.6;
  cowlick.add(cl1, cl2); headG.add(cowlick);

  // ---- WAJAH ----
  const face = new THREE.Group(); face.position.z = 0.605; headG.add(face);
  const arc = (r, tube, mat) =>
    new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 32, Math.PI), mat);
  const browGeo = new THREE.CapsuleGeometry(0.035, 0.20, 6, 12);
  const brows = {}, eyes = {}, mouths = {};
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(browGeo, dark);
    brow.position.set(s * 0.34, 0.30, 0.01);
    brow.rotation.z = Math.PI / 2 - s * 0.10;
    face.add(brow); brows[s] = brow;
    const happy = arc(0.105, 0.032, dark);
    happy.position.set(s * 0.34, 0.02, 0.01); face.add(happy);
    const oval = new THREE.Group();
    const eb = ball(0.085, dark, 0, 0, 0, 0.82, 1.25, 0.35); eb.castShadow = false;
    const hl = ball(0.028, white, 0.03, 0.045, 0.025, 1, 1, 0.4); hl.castShadow = false;
    const hl2 = ball(0.014, white, -0.025, -0.04, 0.025, 1, 1, 0.4); hl2.castShadow = false;
    oval.add(eb, hl, hl2); oval.position.set(s * 0.34, 0.06, 0.01); face.add(oval);
    // mata sedih: lengkung terbalik (∩ dibalik jadi ∪ tipis miring)
    const sad = arc(0.10, 0.030, dark);
    sad.rotation.z = Math.PI; sad.position.set(s * 0.34, 0.10, 0.01); face.add(sad);
    eyes[s] = { happy, oval, sad };
    if (o.blush) { // default mati: Juragan menolak tempelan pipi tanpa alasan gaya
      const blush = ball(0.13, blushM, s * 0.55, -0.20, 0, 1.25, 0.72, 0.18);
      blush.castShadow = false; face.add(blush);
    }
  }
  const nose = arc(0.045, 0.020, new THREE.MeshBasicMaterial({ color: 0xc97a4e }));
  nose.position.set(0, -0.10, 0.01); nose.rotation.z = Math.PI; face.add(nose);
  // senyum lebar (sudut dibulatkan, tidak segitiga)
  const smileShape = new THREE.Shape();
  smileShape.moveTo(-0.24, 0.02);
  smileShape.bezierCurveTo(-0.22, -0.20, -0.10, -0.30, 0, -0.30);
  smileShape.bezierCurveTo(0.10, -0.30, 0.22, -0.20, 0.24, 0.02);
  smileShape.bezierCurveTo(0.10, -0.06, -0.10, -0.06, -0.24, 0.02);
  const smileOut = new THREE.Mesh(new THREE.ShapeGeometry(smileShape, 24),
    new THREE.MeshBasicMaterial({ color: OUTLINE }));
  smileOut.scale.setScalar(1.16); smileOut.position.set(0, -0.20, 0.005);
  const smileIn = new THREE.Mesh(new THREE.ShapeGeometry(smileShape, 24), white);
  smileIn.position.set(0, -0.20, 0.015);
  const tongue = ball(0.10, new THREE.MeshBasicMaterial({ color: 0xe97b7b }),
    0, -0.345, 0.012, 1.15, 0.5, 0.2); tongue.castShadow = false;
  mouths.senang = new THREE.Group();
  mouths.senang.add(smileOut, smileIn, tongue); face.add(mouths.senang);
  const closed = arc(0.11, 0.026, dark);
  closed.rotation.z = Math.PI; closed.position.set(0, -0.16, 0.01);
  mouths.netral = closed; face.add(closed);
  const frown = arc(0.10, 0.026, dark); // sedih: ∩
  frown.position.set(0, -0.34, 0.01);
  mouths.sedih = frown; face.add(frown);
  const oMouth = new THREE.Group();
  const oOut = ball(0.095, new THREE.MeshBasicMaterial({ color: OUTLINE }), 0, 0, 0.005, 0.85, 1.1, 0.2);
  const oIn = ball(0.068, new THREE.MeshBasicMaterial({ color: 0x7a3324 }), 0, 0, 0.015, 0.85, 1.1, 0.2);
  oOut.castShadow = oIn.castShadow = false;
  oMouth.add(oOut, oIn); oMouth.position.set(0, -0.28, 0);
  mouths.kaget = oMouth; face.add(oMouth);
  // mulut bicara: oval membuka-menutup
  const talkMouth = new THREE.Group();
  const tOut = ball(0.10, new THREE.MeshBasicMaterial({ color: OUTLINE }), 0, 0, 0.005, 1.05, 0.8, 0.2);
  const tIn = ball(0.075, new THREE.MeshBasicMaterial({ color: 0x7a3324 }), 0, -0.01, 0.015, 1.0, 0.75, 0.2);
  const tTongue = ball(0.055, new THREE.MeshBasicMaterial({ color: 0xe97b7b }), 0, -0.045, 0.02, 1.1, 0.5, 0.2);
  tOut.castShadow = tIn.castShadow = tTongue.castShadow = false;
  talkMouth.add(tOut, tIn, tTongue); talkMouth.position.set(0, -0.27, 0);
  face.add(talkMouth);

  // ---- BADAN ----
  const torsoGeo = roundedBox(0.92, 0.78, 0.66, 0.26, 8);
  {
    const p = torsoGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = THREE.MathUtils.clamp((0.39 - y) / 0.78, 0, 1);
      p.setX(i, p.getX(i) * (0.88 + 0.20 * t));
      if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) * (1 + 0.16 * t));
    }
    torsoGeo.computeVertexNormals();
  }
  const torso = mesh(torsoGeo, shirtM, 0, 0.82, 0, 0.026);
  body.add(torso);
  const collar = mesh(new THREE.TorusGeometry(0.20, 0.055, 14, 32), toon(0xfdf3d8), 0, 1.19, 0.02);
  collar.rotation.x = Math.PI / 2 - 0.25; collar.scale.set(1, 0.8, 1);
  body.add(collar);

  // lengan bersendi + jari terbaca
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * 0.50, 1.06, 0);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.16, 0.15, 8, 20), shirtM, side * 0.06, -0.13, 0, 0.04);
    sleeve.rotation.z = side * 0.30;
    const upper = mesh(new THREE.CapsuleGeometry(0.105, 0.13, 8, 20), skin, side * 0.11, -0.24, 0, 0.04);
    upper.rotation.z = side * 0.18;
    const fore = new THREE.Group(); fore.position.set(side * 0.15, -0.34, 0);
    const foreMesh = mesh(new THREE.CapsuleGeometry(0.095, 0.15, 8, 20), skin, 0, -0.11, 0, 0.04);
    const hand = new THREE.Group(); hand.position.set(0, -0.27, 0.01);
    const palm = ball(0.125, skin, 0, -0.03, 0, 0.95, 1.05, 0.72, 0.04);
    hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 3; i++) {
      const fg = new THREE.Group();
      fg.position.set((i - 1) * 0.075, -0.13, 0.015);
      const fm = mesh(new THREE.CapsuleGeometry(0.034, 0.075, 6, 12), skin, 0, -0.055, 0, 0.06);
      fg.add(fm); hand.add(fg); fingers.push(fg);
    }
    const thumbG = new THREE.Group();
    thumbG.position.set(-side * 0.11, -0.06, 0.04);
    const thumb = mesh(new THREE.CapsuleGeometry(0.04, 0.07, 6, 12), skin, -side * 0.03, -0.04, 0, 0.06);
    thumb.rotation.z = side * 0.7;
    thumbG.add(thumb); hand.add(thumbG);
    fore.add(foreMesh, hand);
    sh.add(sleeve, upper, fore);
    body.add(sh);
    return { sh, fore, hand, fingers, thumbG, side };
  }
  const armL = arm(-1), armR = arm(1);

  // kaki bersendi: paha(celana) -> lutut -> betis -> sepatu
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.23, 0.54, 0);
    const thigh = mesh(roundedBox(0.40, 0.36, 0.46, 0.13, 6), shortsM, 0, -0.12, 0, 0.033);
    const knee = new THREE.Group(); knee.position.set(0, -0.28, 0);
    const shin = mesh(new THREE.CapsuleGeometry(0.11, 0.12, 8, 20), skin, 0, -0.10, 0, 0.04);
    const shoeG = new THREE.Group(); shoeG.position.set(0, -0.24, 0);
    const shoe = mesh(roundedBox(0.30, 0.17, 0.46, 0.075, 6), toon(o.shoe), 0, -0.02, 0.07, 0.04);
    const sole = mesh(roundedBox(0.32, 0.07, 0.48, 0.03, 4), toon(0xfdf6e9), 0, -0.10, 0.07);
    shoeG.add(shoe, sole);
    knee.add(shin, shoeG);
    hip.add(thigh, knee);
    body.add(hip);
    return { hip, knee, shoeG, side };
  }
  const legL = leg(-1), legR = leg(1);

  let poseA = "diam", poseB = "diam", blend = 0, expr = "netral", talking = false;
  const POSES = ["diam", "jalan", "lari", "duduk", "menunjuk", "pegang", "melambai"];
  const EXPRESSIONS = ["netral", "senang", "kaget", "sedih", "tertawa"];
  function assertPose(name) {
    if (!POSES.includes(name)) throw new Error(`Pose tidak dikenal: ${name}. Pilihan: ${POSES.join(", ")}`);
  }
  function setPose(name) { assertPose(name); poseA = poseB = name; blend = 0; }
  function setPoseBlend(a, b, k) {
    assertPose(a); assertPose(b);
    poseA = a; poseB = b; blend = THREE.MathUtils.clamp(k, 0, 1);
  }
  function setExpression(name) {
    if (!EXPRESSIONS.includes(name)) throw new Error(`Ekspresi tidak dikenal: ${name}. Pilihan: ${EXPRESSIONS.join(", ")}`);
    expr = name;
  }
  function setTalking(v) { talking = !!v; }

  // Nilai sendi per pose. ph = fase langkah (dari jarak), t = waktu.
  function poseValues(name, t, ph) {
    const v = {
      bodyY: 0, bodyX: 0, bodyZ: 0, lean: 0, sway: 0,
      headX: 0, headY: 0, headZ: 0,
      shLx: 0, shLz: -0.16, shRx: 0, shRz: 0.16,
      foLx: -0.12, foRx: -0.12, foLz: 0, foRz: 0,
      hipLx: 0, hipRx: 0, kneeL: 0.04, kneeR: 0.04, ankL: 0, ankR: 0,
      fingerCurl: 0.55, point: 0, squash: 1,
    };
    const breathe = Math.sin(t * 2.2) * 0.012;
    if (name === "diam") {
      v.bodyY = breathe;
      v.sway = Math.sin(t * 0.9) * 0.02;
      v.headZ = Math.sin(t * 1.3) * 0.025;
      v.headY = Math.sin(t * 0.55) * 0.10;
      v.shLx = Math.sin(t * 2.2) * 0.05; v.shRx = -Math.sin(t * 2.2) * 0.05;
      v.foLx = v.foRx = -0.18 + Math.sin(t * 2.2) * 0.04;
    } else if (name === "jalan" || name === "lari") {
      const run = name === "lari";
      const s = Math.sin(ph), c = Math.cos(ph);
      const swing = run ? 0.95 : 0.62;
      v.hipLx = s * swing; v.hipRx = -s * swing;
      // lutut menekuk saat kaki mengayun ke depan (fase swing), lurus saat menapak
      v.kneeL = 0.08 + Math.max(0, Math.sin(ph - 2.2)) * (run ? 1.5 : 0.85);
      v.kneeR = 0.08 + Math.max(0, Math.sin(ph + Math.PI - 2.2)) * (run ? 1.5 : 0.85);
      v.ankL = -v.hipLx * 0.45 + v.kneeL * 0.35;
      v.ankR = -v.hipRx * 0.45 + v.kneeR * 0.35;
      v.shLx = -s * (run ? 0.95 : 0.55); v.shRx = s * (run ? 0.95 : 0.55);
      v.foLx = run ? -1.25 : -0.35 - Math.max(0, -s) * 0.35;
      v.foRx = run ? -1.25 : -0.35 - Math.max(0, s) * 0.35;
      v.bodyY = (run ? Math.abs(Math.sin(ph)) * 0.14 - 0.02
                     : Math.abs(c) * 0.055);
      v.lean = run ? 0.30 : 0.07;
      v.sway = s * (run ? 0.07 : 0.045);
      v.headY = s * 0.06; v.headX = run ? -0.12 : 0;
      v.squash = 1 + Math.sin(ph * 2) * (run ? 0.035 : 0.018);
      v.fingerCurl = run ? 0.9 : 0.55;
    } else if (name === "duduk") {
      v.bodyY = -0.34;
      v.hipLx = v.hipRx = -1.45;          // paha ke depan
      v.kneeL = v.kneeR = 1.42;           // betis turun
      v.ankL = v.ankR = 0.05;
      v.shLx = v.shRx = -0.42;            // tangan di pangkuan/lutut
      v.foLx = v.foRx = -0.55;
      v.shLz = -0.30; v.shRz = 0.30;
      v.lean = 0.06;
      v.headY = Math.sin(t * 0.6) * 0.12;
      v.bodyY += breathe;
      v.fingerCurl = 0.35;
    } else if (name === "menunjuk") {
      v.bodyY = breathe;
      v.shRx = -0.55; v.shRz = 1.70;      // lengan kanan menunjuk ke samping-atas
      v.foRx = -0.05; v.foRz = 0.12;
      v.shLx = 0.25; v.foLx = -0.5;       // kiri menyeimbang ke belakang
      v.headY = 0.42; v.headX = -0.12;    // menatap arah tunjuk
      v.sway = -0.04; v.lean = 0.05;
      v.point = 1; v.fingerCurl = 1.15;   // jari telunjuk lurus, lain menekuk
      v.hipLx = -0.12; v.hipRx = 0.16; v.kneeL = 0.10; v.kneeR = 0.06;
    } else if (name === "pegang") {
      v.bodyY = breathe - 0.02;
      v.shLx = v.shRx = -0.78;            // dua tangan ke depan memegang
      v.shLz = -0.34; v.shRz = 0.34;
      v.foLx = v.foRx = -0.72;
      v.lean = 0.10; v.headX = 0.16;      // menunduk lihat benda
      v.fingerCurl = 1.25;                // menggenggam
    } else if (name === "melambai") {
      v.shRz = 2.38; v.shRx = -0.62;      // tangan kanan ke atas
      v.foRz = Math.sin(t * 7) * 0.5;     // lambaian dari siku
      v.foRx = -0.15;
      v.shLx = Math.sin(t * 3.5) * 0.08;
      v.headZ = -0.07 + Math.sin(t * 3.5) * 0.03;
      v.bodyY = Math.abs(Math.sin(t * 3.5)) * 0.035;
      v.fingerCurl = 0.08;                // jari terbuka
    }
    return v;
  }

  function update(t = 0, opts = {}) {
    // fase langkah dari jarak: 1 langkah penuh (2 tapak) = strideLen unit
    const strideLen = poseB === "lari" || poseA === "lari" ? 2.6 : 1.55;
    const ph = opts.distance != null
      ? (opts.distance / strideLen) * Math.PI * 2
      : t * 6.5;
    const a = poseValues(poseA, t, ph);
    const b = blend > 0 ? poseValues(poseB, t, ph) : a;
    const v = {};
    for (const k in a) v[k] = a[k] + (b[k] - a[k]) * blend;
    const ease = blend; // blend sudah di-ease pemanggil bila perlu
    void ease;

    body.position.y = v.bodyY;
    body.rotation.set(v.lean, 0, v.sway);
    body.scale.set(2 - v.squash > 1 ? 1 / Math.sqrt(v.squash) : 1, v.squash, 1);
    body.scale.x = 1 / Math.sqrt(v.squash);
    headG.rotation.set(v.headX, v.headY, v.headZ);
    cowlick.rotation.z = Math.sin(t * 5.2 - 0.7) * 0.08 + v.sway * -1.6;
    cowlick.rotation.x = Math.sin(t * 4.1 - 0.5) * 0.06 - v.lean * 0.5;
    armL.sh.rotation.set(v.shLx, 0, v.shLz);
    armR.sh.rotation.set(v.shRx, 0, v.shRz);
    armL.fore.rotation.set(v.foLx, 0, v.foLz);
    armR.fore.rotation.set(v.foRx, 0, v.foRz);
    legL.hip.rotation.x = v.hipLx; legR.hip.rotation.x = v.hipRx;
    legL.knee.rotation.x = v.kneeL; legR.knee.rotation.x = v.kneeR;
    legL.shoeG.rotation.x = v.ankL; legR.shoeG.rotation.x = v.ankR;
    // jari: menekuk; telunjuk lurus saat menunjuk (tangan kanan jari tengah=indeks visual)
    for (const arm of [armL, armR]) {
      arm.fingers.forEach((fg, i) => {
        const isPoint = arm === armR && i === 1 && v.point > 0.5;
        fg.rotation.x = isPoint ? -0.05 : v.fingerCurl;
        fg.rotation.z = (i - 1) * (v.fingerCurl < 0.2 ? 0.28 : 0.10);
      });
      arm.thumbG.rotation.x = v.fingerCurl * 0.5;
    }
    blob.scale.setScalar(1 - Math.max(0, v.bodyY) * 0.55);
    blob.material.opacity = 1 - Math.max(0, v.bodyY) * 1.1;

    // ---- wajah: ekspresi + kedip + bicara ----
    const blinkCycle = (t + o.blinkOffset) % 3.4;
    const blink = blinkCycle < 0.13 ? Math.sin((blinkCycle / 0.13) * Math.PI) : 0;
    const happyEyes = expr === "senang" || expr === "tertawa";
    for (const s of [-1, 1]) {
      eyes[s].happy.visible = happyEyes && blink < 0.5;
      eyes[s].sad.visible = expr === "sedih";
      eyes[s].oval.visible = !happyEyes && expr !== "sedih";
      const base = expr === "kaget" ? 1.45 : 1;
      eyes[s].oval.scale.set(base, base * (1 - blink * 0.88), base);
      if (happyEyes && blink >= 0.5) { // kedip saat mata lengkung: tampilkan oval gepeng
        eyes[s].oval.visible = true;
        eyes[s].oval.scale.set(1, 0.12, 1);
      }
      const browY = expr === "kaget" ? 0.43 : expr === "senang" || expr === "tertawa" ? 0.35
        : expr === "sedih" ? 0.34 : 0.30;
      brows[s].position.y = browY + Math.sin(t * 2.2) * 0.006;
      brows[s].rotation.z = Math.PI / 2 + s * (expr === "kaget" ? -0.30
        : expr === "sedih" ? 0.38 : expr === "tertawa" ? -0.18 : -0.10);
    }
    talkMouth.visible = talking;
    if (talking) {
      const open = 0.35 + Math.abs(Math.sin(t * 11) * 0.65 + Math.sin(t * 23) * 0.2);
      talkMouth.scale.set(1, Math.min(1.25, open), 1);
      headG.rotation.x += Math.sin(t * 11) * 0.012;
    }
    mouths.senang.visible = !talking && (expr === "senang" || expr === "tertawa");
    mouths.senang.scale.setScalar(expr === "tertawa" ? 1.22 : 1);
    mouths.netral.visible = !talking && expr === "netral";
    mouths.sedih.visible = !talking && expr === "sedih";
    mouths.kaget.visible = !talking && expr === "kaget";
  }
  setPose("diam"); update(0);
  return {
    group: root, body, head: headG, armL, armR, legL, legR,
    handR: armR.hand, handL: armL.hand,
    setPose, setPoseBlend, setExpression, setTalking, update,
    get pose() { return poseB; }, get expression() { return expr; },
  };
}
