// Karakter chibi v3 — perbaikan poin pertama what-if (2 Jan 2027).
// Naik dari v2: outline tebal gelap-keunguan (inverted hull geser-normal,
// bukan scale), kepala oval menyatu (bukan roundedBox), leher menyatu,
// torso lathe, lengan/kaki meruncing dengan bola sendi penutup sambungan,
// rambut satu sapuan rapi (bukan gumpalan), material halus (bukan banding toon).
// API kompatibel penuh dengan v2: createKarakterV2 (alias) / createKarakterV3,
// setPose/setPoseBlend/setExpression/setTalking/update(t,{distance}).
// Rig bersendi: bahu-siku-pergelangan+jari, pinggul-lutut-pergelangan.
// Pose: diam, jalan, lari, duduk, menunjuk, pegang, melambai (bisa di-blend).
// Fase langkah dari JARAK TEMPUH (opts.distance) agar kaki tidak meluncur.
// Ekspresi: netral, senang, kaget, sedih, tertawa + kedip + mulut bicara.
// Orisinal, three.js murni.
// Proyek wajib menyediakan import map / bundler untuk bare specifier "three"
// (mis. "three": "./assets/three.module.js"). Jangan mengubahnya menjadi
// "assets/three.module.js" tanpa "./" — scene bisa mati diam-diam saat render.
// Batas jujur: ini tetap rig chibi bersendi untuk explainer/what-if, BUKAN
// skinned mesh film, bukan pengganti karakter manusia halus/GLB, bukan POV utama.
import * as THREE from "three";

const OUTLINE = 0x2e1b47; // gelap keunguan khas toon (bukan cokelat tipis v2)
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });
// Material halus: shading kontinu, outline yang memberi rasa toon.
// (MeshToonMaterial v2 membuat pita banding/faset di rambut & kepala.)
const toon = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.88, metalness: 0,
  emissive: opts.map ? 0x000000 : color, emissiveIntensity: opts.map ? 0 : 0.32,
  ...opts });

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
function outlineGeo(geo, thick) {
  // Inverted hull: salin geometri, geser tiap vertex sepanjang normalnya.
  // Ketebalan seragam di semua sisi (scale v2 membuat outline timpang/hilang
  // pada geometri yang pusatnya tidak di tengah).
  const g = geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i,
      pos.getX(i) + nor.getX(i) * thick,
      pos.getY(i) + nor.getY(i) * thick,
      pos.getZ(i) + nor.getZ(i) * thick);
  }
  return g;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, outline = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  if (outline > 0) {
    const o = new THREE.Mesh(outlineGeo(geo, outline), OUTLINE_MAT);
    o.castShadow = false; o.receiveShadow = false;
    m.add(o);
  }
  return m;
}
// Tabung meruncing: kapsul yang ujung bawahnya menyempit (lengan/kaki tidak
// lagi sosis seragam). rTop di +Y, rBot di -Y, panjang total ~len+2r.
function tapered(rTop, rBot, totalLen, mat, x, y, z, outline = 0) {
  const geo = new THREE.CapsuleGeometry(1, 1, 10, 24); // y di [-1.5, 1.5]
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) + 1.5) / 3, 0, 1);
    const r = rBot + (rTop - rBot) * Math.pow(t, 0.8);
    pos.setXYZ(i, pos.getX(i) * r, pos.getY(i) * (totalLen / 3), pos.getZ(i) * r);
  }
  geo.computeVertexNormals();
  return mesh(geo, mat, x, y, z, outline);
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

export function createKarakterV3(opts = {}) {
  const o = {
    skin: 0xf2b183, hair: 0x2b1c12, hairStyle: "sweep",
    shirt: ["#1f9e8f", "#fdf3d8", "#f6c453"],
    shorts: ["#2e4370", "#dfe8f5"],
    shoe: 0x6b3f22, blinkOffset: 0, blush: false, ...opts,
  };
  const skin = toon(o.skin), hairM = toon(o.hair);
  const shirtTex = shirtTexture(...o.shirt); shirtTex.repeat.set(1.6, 1.25);
  const shirtM = toon(0xffffff, { map: shirtTex });
  const shortsM = toon(0xffffff, { map: plaidTexture(...o.shorts) });
  const dark = new THREE.MeshBasicMaterial({ color: 0x241631 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushM = new THREE.MeshBasicMaterial({ color: 0xf49a7a, transparent: true, opacity: 0.6 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const blob = contactShadow();
  root.add(blob);

  // ---- BADAN: torso lathe menyatu + leher + kerah penutup sambungan ----
  const profile = [[0.26,0.50],[0.42,0.54],[0.49,0.64],[0.51,0.80],[0.48,0.96],[0.43,1.08],[0.32,1.18],[0.20,1.23]]
    .map(([x,y]) => new THREE.Vector2(x,y));
  const torsoPts = new THREE.SplineCurve(profile).getPoints(30)
    .map(p => new THREE.Vector2(Math.max(0.05,p.x), p.y));
  const torso = mesh(new THREE.LatheGeometry(torsoPts, 40), shirtM, 0, 0, 0, 0.028);
  torso.scale.set(1, 1, 0.80);
  body.add(torso);
  // celana pendek: menutup sambungan pinggul-paha
  const pelvis = mesh(roundedBox(0.84, 0.38, 0.62, 0.18, 7), shortsM, 0, 0.54, 0, 0.022);
  body.add(pelvis);
  // leher menyatu: tabung kulit dari kerah masuk ke bawah rahang
  body.add(tapered(0.165, 0.20, 0.36, skin, 0, 1.26, 0));
  const collar = mesh(new THREE.TorusGeometry(0.225, 0.072, 16, 36), toon(0xfdf3d8), 0, 1.20, 0.01, 0.013);
  collar.rotation.x = Math.PI / 2 - 0.22; collar.scale.set(1, 0.82, 1);
  body.add(collar);

  // ---- KEPALA: oval halus menyatu (bukan roundedBox/kotak) ----
  const headG = new THREE.Group();
  headG.position.y = 1.78;
  body.add(headG);
  const headGeo = new THREE.SphereGeometry(1, 56, 40);
  {
    const p = headGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) * 0.76, y = p.getY(i) * 0.70, z = p.getZ(i) * 0.66;
      const chin = THREE.MathUtils.clamp((-y - 0.04) / 0.62, 0, 1);
      x *= 1 - 0.20 * chin * chin;              // rahang meruncing halus
      if (z > 0) z *= 1 - 0.08 * chin;
      const brow = THREE.MathUtils.clamp((y - 0.34) / 0.36, 0, 1);
      x *= 1 - 0.05 * brow;                     // dahi sedikit lebih sempit
      if (z > 0.45) z = 0.45 + (z - 0.45) * 0.75; // wajah rata lembut
      p.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
  }
  headG.add(mesh(headGeo, skin, 0, 0, 0, 0.032));
  for (const s of [-1, 1]) {
    headG.add(ball(0.165, skin, s * 0.75, -0.06, 0.01, 0.45, 0.95, 0.75, 0.018));
    const inner = ball(0.085, new THREE.MeshBasicMaterial({ color: 0xe8a173 }),
      s * 0.80, -0.06, 0.04, 0.35, 0.9, 0.65);
    inner.castShadow = false; headG.add(inner);
  }
  // rambut: satu cangkang menyatu + satu sapuan poni + kunci sisi meruncing
  const hairCap = ball(1, hairM, 0, 0.17, -0.11, 0.805, 0.725, 0.705, 0.026);
  headG.add(hairCap);
  // sapuan poni miring kecil di satu sisi (bukan lempeng menutup dahi/alis)
  const fringe = ball(0.34, hairM, -0.34, 0.56, 0.42, 1.25, 0.52, 0.55, 0.018);
  fringe.rotation.z = 0.28; fringe.rotation.x = 0.35;
  headG.add(fringe);
  for (const s of [-1, 1]) {
    const lock = tapered(0.155, 0.095, 0.58, hairM, s * 0.71, 0.16, -0.03, 0.020);
    lock.rotation.z = -s * 0.07;
    headG.add(lock);
  }
  if (o.hairStyle === "bun") {
    headG.add(ball(0.33, hairM, 0, 0.82, -0.30, 1, 0.94, 1, 0.026));
    const band = mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 28), toon(0xffc107), 0, 0.68, -0.26, 0.010);
    band.rotation.x = 0.7; headG.add(band);
  }
  const cowlick = new THREE.Group(); cowlick.position.set(0.07, 0.86, 0.02);
  const cl1 = tapered(0.018, 0.085, 0.38, hairM, 0.07, 0.15, 0, 0.014);
  cl1.rotation.z = -0.52; cl1.scale.z = 0.62;
  const cl2 = tapered(0.015, 0.072, 0.32, hairM, -0.09, 0.13, 0, 0.014);
  cl2.rotation.z = 0.40; cl2.scale.z = 0.62;
  cowlick.add(cl1, cl2); if (o.hairStyle === "sweep") headG.add(cowlick);

  // ---- WAJAH: sederhana, terbaca, mulut tertutup default ----
  const face = new THREE.Group(); face.position.z = 0.555; headG.add(face);
  const arc = (r, tube, mat) =>
    new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 36, Math.PI), mat);
  const browGeo = new THREE.CapsuleGeometry(0.042, 0.20, 6, 14);
  const brows = {}, eyes = {}, mouths = {};
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(browGeo, dark);
    brow.position.set(s * 0.315, 0.27, -0.035);
    brow.rotation.z = Math.PI / 2 - s * 0.10;
    face.add(brow); brows[s] = brow;
    const happy = arc(0.115, 0.038, dark);
    happy.position.set(s * 0.315, 0.0, 0.01); face.add(happy);
    const oval = new THREE.Group();
    const eb = ball(0.088, dark, 0, 0, 0, 0.85, 1.24, 0.35); eb.castShadow = false;
    const hl = ball(0.032, white, 0.033, 0.052, 0.028, 1, 1, 0.4); hl.castShadow = false;
    const hl2 = ball(0.016, white, -0.028, -0.045, 0.028, 1, 1, 0.4); hl2.castShadow = false;
    oval.add(eb, hl, hl2); oval.position.set(s * 0.315, 0.03, 0.01); face.add(oval);
    const sad = arc(0.11, 0.034, dark);
    sad.rotation.z = Math.PI; sad.position.set(s * 0.315, 0.09, 0.01); face.add(sad);
    eyes[s] = { happy, oval, sad };
    if (o.blush) {
      const blush = ball(0.13, blushM, s * 0.52, -0.20, -0.02, 1.25, 0.72, 0.18);
      blush.castShadow = false; face.add(blush);
    }
  }
  const nose = arc(0.045, 0.022, new THREE.MeshBasicMaterial({ color: 0xc97a4e }));
  nose.position.set(0, -0.10, 0.01); nose.rotation.z = Math.PI; face.add(nose);
  const smileShape = new THREE.Shape();
  smileShape.moveTo(-0.25, 0.02);
  smileShape.bezierCurveTo(-0.23, -0.21, -0.10, -0.31, 0, -0.31);
  smileShape.bezierCurveTo(0.10, -0.31, 0.23, -0.21, 0.25, 0.02);
  smileShape.bezierCurveTo(0.10, -0.06, -0.10, -0.06, -0.25, 0.02);
  const smileOut = new THREE.Mesh(new THREE.ShapeGeometry(smileShape, 24),
    new THREE.MeshBasicMaterial({ color: OUTLINE }));
  smileOut.scale.setScalar(1.18); smileOut.position.set(0, -0.19, 0.005);
  const smileIn = new THREE.Mesh(new THREE.ShapeGeometry(smileShape, 24), white);
  smileIn.position.set(0, -0.19, 0.015);
  const tongue = ball(0.10, new THREE.MeshBasicMaterial({ color: 0xe97b7b }),
    0, -0.345, 0.012, 1.15, 0.5, 0.2); tongue.castShadow = false;
  mouths.senang = new THREE.Group();
  mouths.senang.add(smileOut, smileIn, tongue); face.add(mouths.senang);
  const closed = arc(0.115, 0.032, dark);
  closed.rotation.z = Math.PI; closed.position.set(0, -0.17, 0.01);
  mouths.netral = closed; face.add(closed);
  const frown = arc(0.105, 0.032, dark);
  frown.position.set(0, -0.35, 0.01);
  mouths.sedih = frown; face.add(frown);
  const oMouth = new THREE.Group();
  const oOut = ball(0.10, new THREE.MeshBasicMaterial({ color: OUTLINE }), 0, 0, 0.005, 0.85, 1.12, 0.2);
  const oIn = ball(0.072, new THREE.MeshBasicMaterial({ color: 0x7a3324 }), 0, 0, 0.015, 0.85, 1.12, 0.2);
  oOut.castShadow = oIn.castShadow = false;
  oMouth.add(oOut, oIn); oMouth.position.set(0, -0.27, 0);
  mouths.kaget = oMouth; face.add(oMouth);
  const talkMouth = new THREE.Group();
  const tOut = ball(0.105, new THREE.MeshBasicMaterial({ color: OUTLINE }), 0, 0, 0.005, 1.05, 0.82, 0.2);
  const tIn = ball(0.08, new THREE.MeshBasicMaterial({ color: 0x7a3324 }), 0, -0.01, 0.015, 1.0, 0.76, 0.2);
  const tTongue = ball(0.058, new THREE.MeshBasicMaterial({ color: 0xe97b7b }), 0, -0.048, 0.02, 1.1, 0.5, 0.2);
  tOut.castShadow = tIn.castShadow = tTongue.castShadow = false;
  talkMouth.add(tOut, tIn, tTongue); talkMouth.position.set(0, -0.26, 0);
  face.add(talkMouth);

  // lengan meruncing: bahu (bola baju) -> lengan atas -> siku (bola) -> lengan bawah -> tangan
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * 0.47, 1.07, 0);
    sh.add(ball(0.195, shirtM, side * 0.03, -0.02, 0, 1, 1.06, 1, 0.016));
    const sleeve = tapered(0.175, 0.14, 0.32, shirtM, side * 0.07, -0.15, 0, 0.016);
    sleeve.rotation.z = side * 0.20;
    const upper = tapered(0.118, 0.098, 0.38, skin, side * 0.10, -0.24, 0, 0.014);
    upper.rotation.z = side * 0.16;
    const fore = new THREE.Group(); fore.position.set(side * 0.13, -0.40, 0);
    fore.add(ball(0.108, skin, 0, 0, 0)); // siku menutup sambungan (tanpa cincin outline)
    fore.add(tapered(0.102, 0.080, 0.36, skin, 0, -0.15, 0, 0.015));
    const hand = new THREE.Group(); hand.position.set(0, -0.34, 0.01);
    hand.add(ball(0.138, skin, 0, -0.04, 0, 0.95, 1.08, 0.72, 0.016));
    const fingers = [];
    for (let i = 0; i < 3; i++) {
      const fg = new THREE.Group();
      fg.position.set((i - 1) * 0.082, -0.145, 0.015);
      fg.add(tapered(0.037, 0.029, 0.175, skin, 0, -0.065, 0, 0.008));
      hand.add(fg); fingers.push(fg);
    }
    const thumbG = new THREE.Group();
    thumbG.position.set(-side * 0.115, -0.07, 0.045);
    const thumb = tapered(0.042, 0.033, 0.16, skin, -side * 0.035, -0.05, 0, 0.008);
    thumb.rotation.z = side * 0.7;
    thumbG.add(thumb); hand.add(thumbG);
    fore.add(hand);
    sh.add(sleeve, upper, fore);
    body.add(sh);
    return { sh, fore, hand, fingers, thumbG, side };
  }
  const armL = arm(-1), armR = arm(1);

  // kaki meruncing: paha celana -> lutut (bola) -> betis -> sepatu (sol menapak y=0)
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.22, 0.60, 0);
    hip.add(tapered(0.205, 0.185, 0.18, shortsM, 0, -0.05, 0, 0.018)); // manset celana
    hip.add(tapered(0.172, 0.132, 0.34, skin, 0, -0.13, 0, 0.015));    // paha
    const knee = new THREE.Group(); knee.position.set(0, -0.27, 0);
    knee.add(ball(0.118, skin, 0, 0, 0)); // lutut menutup sambungan (tanpa cincin outline)
    knee.add(tapered(0.118, 0.088, 0.32, skin, 0, -0.12, 0, 0.015));
    const shoeG = new THREE.Group(); shoeG.position.set(0, -0.185, 0);
    const shoe = mesh(roundedBox(0.33, 0.21, 0.52, 0.09, 6), toon(o.shoe), 0, -0.035, 0.08, 0.020);
    const sole = mesh(roundedBox(0.34, 0.075, 0.52, 0.03, 4), toon(0xfdf6e9), 0, -0.115, 0.08, 0.014);
    shoeG.add(shoe, sole);
    knee.add(shoeG);
    hip.add(knee);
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
      const browY = expr === "kaget" ? 0.38 : expr === "senang" || expr === "tertawa" ? 0.31
        : expr === "sedih" ? 0.30 : 0.27;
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

// Alias kompatibel API v2 (proyek lama tidak perlu berubah selain path import).
export { createKarakterV3 as createKarakterV2 };
