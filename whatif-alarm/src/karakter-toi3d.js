// karakter-toi3d.js — modul karakter dari aturan bedah TOI (laporan-bedah-toi.md §4).
// Kepala bola putih ±36% tinggi badan (total ±2,8 satuan kepala), tanpa hidung/telinga,
// mata almond ungu besar setengah terpejam (iris+pupil+highlight+kelopak), alis balok tebal,
// mulut garis/bidang ungu, outline indigo #1F0A69 (inverted hull),
// shading toon gradien lembut 6 tingkat + bayangan lavender #E9DAFB ringan,
// torso berbentuk (bahu-dada-pinggang-hem, BUKAN kapsul gemuk),
// lengan dua segmen bahu->siku->pergelangan, tangan besar berjari di ujung lengan.
import * as THREE from "three";

export const OUTLINE = 0x1f0a69;
export const INK_FACE = 0x2a1458;

// gradient toon 6 tingkat, filter linear = gradien lembut (bukan step abu keras)
const gradData = new Uint8Array([168, 192, 214, 233, 247, 255]);
const gradTex = new THREE.DataTexture(gradData, 6, 1, THREE.RedFormat);
gradTex.minFilter = THREE.LinearFilter; gradTex.magFilter = THREE.LinearFilter;
gradTex.needsUpdate = true;

export function toon(color, emissive = 0x000000) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradTex, emissive });
}
export function std(color, rough = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
}
const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });

// outline inverted-hull: klon mesh, skala membesar dari pusat mesh.
export function outlined(mesh, thick = 0.045) {
  const g = new THREE.Group();
  g.position.copy(mesh.position); g.rotation.copy(mesh.rotation);
  mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0);
  const hull = new THREE.Mesh(mesh.geometry, outlineMat);
  const bb = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const size = new THREE.Vector3(); bb.getSize(size);
  const s = mesh.scale;
  hull.scale.set(
    s.x * (1 + (thick * 2) / Math.max(size.x, 0.001)),
    s.y * (1 + (thick * 2) / Math.max(size.y, 0.001)),
    s.z * (1 + (thick * 2) / Math.max(size.z, 0.001)));
  g.add(hull); g.add(mesh);
  g.userData.mesh = mesh; g.userData.hull = hull;
  return g;
}

export function roundedBox(w, h, d, r, seg = 4) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(d - r * 2, 0.01), bevelEnabled: true, bevelThickness: r,
    bevelSize: r * 0.9, bevelSegments: seg, curveSegments: 8 });
  geo.translate(0, 0, -(d - r * 2) / 2);
  geo.computeVertexNormals();
  return geo;
}

function mesh(geo, mat, x = 0, y = 0, z = 0, thick = 0.04) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return thick > 0 ? outlined(m, thick) : m;
}
function ball(r, mat, x, y, z, sx = 1, sy = 1, sz = 1, thick = 0.04) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  return thick > 0 ? outlined(m, thick) : m;
}
function capsule(r, len, mat, x, y, z, thick = 0.035) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 18), mat);
  m.position.set(x, y, z); m.castShadow = true;
  return thick > 0 ? outlined(m, thick) : m;
}
function cyl(rt, rb, h, mat, x, y, z, thick = 0.03) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 28), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return thick > 0 ? outlined(m, thick) : m;
}
const darker = (hex, k = 0.7) => new THREE.Color(hex).multiplyScalar(k).getHex();

// Tangan besar berjari lengkap (insert memenuhi frame — bedah §4/§6).
// thumbSide: -1 ibu jari di sisi -x (default), +1 di sisi +x.
export function makeHand(skinMat, scale = 1, thumbSide = -1) {
  const hand = new THREE.Group();
  const palm = ball(0.17, skinMat, 0, 0, 0, 0.98, 1.28, 0.46, 0.03);
  hand.add(palm);
  const fingers = [];
  const fx = [-0.125, -0.045, 0.04, 0.12], fl = [0.20, 0.26, 0.24, 0.17];
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group(); pivot.position.set(fx[i], 0.16, 0.01);
    const f = capsule(0.042, fl[i], skinMat, 0, fl[i] / 2 + 0.03, 0, 0.022);
    pivot.add(f); hand.add(pivot); fingers.push(pivot);
  }
  const thumbPivot = new THREE.Group(); thumbPivot.position.set(0.16 * thumbSide, -0.02, 0.03);
  thumbPivot.rotation.z = -0.85 * thumbSide;
  thumbPivot.add(capsule(0.045, 0.15, skinMat, 0, 0.10, 0, 0.022));
  hand.add(thumbPivot); fingers.push(thumbPivot);
  hand.scale.setScalar(scale);
  hand.userData.fingers = fingers;
  hand.userData.curl = (k) => { // k 0 terbuka, 1 mengepal/menekan
    fingers.forEach((p, i) => { p.rotation.x = -k * (i === 4 ? 0.5 : 1.15); });
  };
  return hand;
}

const SKIN = 0xffffff;
const KINDS = {
  hero:  { top: 0x005cfd, bottom: 0x1b2c5a, shoes: 0xdd3d27, hair: null, hoodie: true, strings: 0xfdc21c },
  ibu:   { top: 0x8e2a4e, bottom: 0x5a2a6e, shoes: 0x333a5e, hair: "sanggul", hairColor: 0x6b5a7a, skirt: true, glasses: true },
  teman: { top: 0xdd3d27, bottom: 0x2a3a6e, shoes: 0xffffff, hair: "spiky", hairColor: 0x1c1c2e, stripe: true },
  guru:  { top: 0x1e9e4a, bottom: 0x14663a, shoes: 0xffffff, hair: "flat", hairColor: 0x3a3a4e, stripe: true },
  lift1: { top: 0xfdc21c, bottom: 0x6e3a1b, shoes: 0x333a5e, hair: "bob", hairColor: 0x7a3a1b },
  lift2: { top: 0x7a3aff, bottom: 0x1b2c5a, shoes: 0xdd3d27, hair: "curly", hairColor: 0x1c1c2e },
  lift3: { top: 0x12b5a5, bottom: 0x333a5e, shoes: 0xffffff, hair: "flat", hairColor: 0x9a9ab0 },
  lift4: { top: 0xff7ab0, bottom: 0x8e2a4e, shoes: 0xfdc21c, hair: "bob", hairColor: 0x2a1458 },
  anak1: { top: 0xff8a1e, bottom: 0x1b2c5a, shoes: 0xffffff, hair: "spiky", hairColor: 0x1c1c2e },
  anak2: { top: 0x12b5a5, bottom: 0xdd3d27, shoes: 0xffffff, hair: "bob", hairColor: 0x7a3a1b },
};

// Tinggi total 2,80 unit; kepala Ø1,00 (36%); bahu ~1,00 (selebar kepala).
export function createCharacter(kind = "hero") {
  const cfg = KINDS[kind] || KINDS.hero;
  const g = new THREE.Group();
  // kulit: emissive lavender pucat mengangkat sisi bayangan (bukan abu)
  const skinMat = toon(SKIN, 0x17122b), topMat = toon(cfg.top), botMat = toon(cfg.bottom);
  const topDark = toon(darker(cfg.top, 0.68)), botDark = toon(darker(cfg.bottom, 0.7));
  const body = new THREE.Group(); g.add(body);

  // ---- kaki: celana tapered jelas + cuff + sepatu bersol ----
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.21, 0.86, 0); legR.position.set(0.21, 0.86, 0);
  for (const leg of [legL, legR]) {
    leg.add(cyl(0.165, 0.13, 0.68, botMat, 0, -0.33, 0, 0.032));
    const cuff = cyl(0.145, 0.145, 0.13, botDark, 0, -0.63, 0, 0.026);
    leg.add(cuff);
    const shoe = new THREE.Group(); shoe.position.set(0, -0.78, 0.02); leg.add(shoe);
    shoe.add(mesh(roundedBox(0.34, 0.09, 0.57, 0.04), toon(0xffffff), 0, -0.035, 0.07, 0.024)); // sol
    shoe.add(mesh(roundedBox(0.32, 0.16, 0.52, 0.07), toon(cfg.shoes), 0, 0.055, 0.05, 0.028)); // upper
    body.add(leg);
  }
  if (cfg.skirt) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.62, 0.70, 28), botMat);
    skirt.position.set(0, 0.94, 0); skirt.scale.z = 0.82; skirt.castShadow = true;
    body.add(outlined(skirt, 0.04));
  }

  // ---- torso berbentuk via lathe: hem -> pinggang ramping -> dada -> bahu -> leher ----
  const profile = [
    [0.02, 0.80], [0.34, 0.80], [0.42, 0.86], [0.425, 1.02], [0.41, 1.18],
    [0.435, 1.38], [0.47, 1.55], [0.485, 1.68], [0.43, 1.80], [0.29, 1.90], [0.02, 1.94],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), topMat);
  torsoMesh.scale.z = 0.80; torsoMesh.castShadow = true; torsoMesh.receiveShadow = true;
  body.add(outlined(torsoMesh, 0.04));
  // bahu: bola bahu di titik sambung lengan
  for (const side of [-1, 1]) body.add(ball(0.205, topMat, 0.43 * side, 1.68, 0, 1, 0.95, 0.95, 0.036));
  // hem bawah + kerah leher
  const hem = cyl(0.435, 0.44, 0.17, topDark, 0, 0.90, 0, 0.028); hem.scale.z = 0.80; body.add(hem);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.095, 14, 32), topDark);
  collar.position.set(0, 1.88, 0); collar.rotation.x = Math.PI / 2; collar.scale.set(1, 0.82, 1);
  collar.castShadow = true; body.add(outlined(collar, 0.03));

  if (cfg.hoodie) {
    // kantong kanguru mengikuti permukaan perut + tudung belakang + tali kuning
    const pocket = mesh(roundedBox(0.54, 0.31, 0.10, 0.05), topDark, 0, 1.06, 0.35, 0.024);
    pocket.rotation.x = -0.10; body.add(pocket);
    body.add(ball(0.33, topDark, 0, 1.88, -0.30, 1.05, 0.72, 0.8, 0.034));
    for (const sx of [-0.13, 0.13]) {
      const str = capsule(0.034, 0.27, toon(cfg.strings), sx, 1.58, 0.40, 0.017);
      str.rotation.x = 0.10; body.add(str);
      body.add(ball(0.055, toon(cfg.strings), sx, 1.40, 0.43, 1, 1, 1, 0.015));
    }
  }
  if (cfg.stripe) { // garis dada melingkar torso (jersey)
    const band = cyl(0.478, 0.468, 0.15, toon(0xffffff), 0, 1.44, 0, 0.014);
    band.scale.z = 0.80; body.add(band);
  }
  if (kind === "ibu") { // panel cardigan + bros kuning
    const panel = mesh(roundedBox(0.33, 0.68, 0.07, 0.03), toon(0xffe9f2), 0, 1.52, 0.405, 0.02);
    panel.rotation.x = -0.06; body.add(panel);
    body.add(ball(0.07, toon(0xfdc21c), 0.25, 1.64, 0.42, 1, 1, 0.6, 0.015));
  }

  // ---- lengan DUA SEGMEN: pivot bahu -> lengan atas -> siku -> lengan bawah -> tangan ----
  // Geometri lurus ke bawah (-Y) dari pivot; pose memutar pivot/siku.
  // Konvensi: rotation.z = side * sudutKeluar (side +1 = lengan kanan layar).
  function makeArm(side) {
    const pivot = new THREE.Group(); pivot.position.set(0.48 * side, 1.66, 0);
    pivot.add(capsule(0.145, 0.26, topMat, 0, -0.20, 0, 0.032)); // lengan atas (lengan baju)
    const elbow = new THREE.Group(); elbow.position.set(0, -0.42, 0); pivot.add(elbow);
    elbow.add(ball(0.125, topMat, 0, 0, 0, 1, 1, 1, 0.028)); // sendi siku
    elbow.add(capsule(0.115, 0.22, topMat, 0, -0.16, 0, 0.03)); // lengan bawah
    elbow.add(cyl(0.132, 0.132, 0.13, topDark, 0, -0.345, 0, 0.024)); // manset
    const hand = makeHand(skinMat, 0.95, side); // ibu jari ke arah badan saat jari ke bawah
    hand.position.set(0, -0.50, 0.01);
    hand.rotation.z = Math.PI; // jari melanjutkan arah lengan (ke bawah), telapak ke kamera
    elbow.add(hand);
    pivot.userData = { hand, elbow, side };
    body.add(pivot);
    return pivot;
  }
  const armL = makeArm(-1), armR = makeArm(1);

  // ---- kepala bola putih + bayangan lavender ringan di sisi ----
  const headG = new THREE.Group(); headG.position.set(0, 2.30, 0); body.add(headG);
  headG.add(ball(0.50, skinMat, 0, 0, 0, 1.0, 0.96, 0.94, 0.05));
  const lav = new THREE.Mesh(new THREE.SphereGeometry(0.505, 36, 26, Math.PI * 0.66, Math.PI * 0.42, 0.55, 2.0),
    new THREE.MeshToonMaterial({ color: 0xe9dafb, gradientMap: gradTex, transparent: true, opacity: 0.42 }));
  lav.scale.set(1.0, 0.96, 0.94); headG.add(lav);

  // rambut = siluet penanda; bola wajah TIDAK menonjol menelan mata (z kecil)
  if (cfg.hair) {
    const hm = toon(cfg.hairColor);
    if (cfg.hair === "sanggul") {
      headG.add(ball(0.52, hm, 0, 0.10, -0.12, 1.0, 0.92, 0.96, 0.04));
      headG.add(ball(0.24, hm, 0, 0.55, -0.24, 1, 1, 1, 0.035));
      headG.add(ball(0.485, skinMat, 0, -0.04, 0.05, 0.94, 0.92, 0.90, 0));
    } else if (cfg.hair === "spiky") {
      headG.add(ball(0.52, hm, 0, 0.16, -0.10, 1.0, 0.82, 0.96, 0.04));
      headG.add(ball(0.485, skinMat, 0, -0.07, 0.04, 0.94, 0.90, 0.90, 0));
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 12), hm);
        spike.position.set(i * 0.19, 0.52, -0.06); spike.rotation.z = -i * 0.16;
        spike.castShadow = true; headG.add(outlined(spike, 0.03));
      }
    } else if (cfg.hair === "bob") {
      headG.add(ball(0.54, hm, 0, 0.02, -0.12, 1.02, 1.02, 0.98, 0.04));
      headG.add(ball(0.485, skinMat, 0, -0.05, 0.06, 0.92, 0.92, 0.88, 0));
    } else if (cfg.hair === "curly") {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 1.5 - Math.PI * 0.25;
        headG.add(ball(0.19, hm, Math.sin(a) * 0.40, 0.34 + Math.cos(i * 2.3) * 0.10, -Math.cos(a) * 0.18 - 0.05, 1, 1, 1, 0.03));
      }
      headG.add(ball(0.24, hm, 0, 0.52, -0.05, 1.2, 0.8, 1, 0.03));
    } else if (cfg.hair === "flat") {
      headG.add(ball(0.52, hm, 0, 0.20, -0.10, 1.0, 0.78, 0.96, 0.04));
      headG.add(ball(0.485, skinMat, 0, -0.08, 0.04, 0.94, 0.90, 0.90, 0));
    }
  }

  // ---- wajah: mata almond BESAR ungu (iris+pupil+highlight), kelopak atas, alis balok ----
  const faceMat = new THREE.MeshBasicMaterial({ color: INK_FACE });
  function makeEye(side) {
    const e = new THREE.Group();
    e.position.set(0.20 * side, 0.02, 0.445);
    e.rotation.y = 0.22 * side; // mengikuti lengkung wajah
    const almond = new THREE.Mesh(new THREE.SphereGeometry(0.135, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x3a1a7a }));
    almond.scale.set(1.18, 0.92, 0.34); e.add(almond);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.096, 22, 16),
      new THREE.MeshBasicMaterial({ color: 0x6d28d9 }));
    iris.position.set(0, -0.004, 0.028); iris.scale.set(0.92, 1.02, 0.34); e.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x180538 }));
    pupil.position.set(0, -0.004, 0.052); pupil.scale.set(0.9, 1.05, 0.4); e.add(pupil);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(-0.032, 0.038, 0.068); e.add(hl);
    // kelopak atas: tutup ±35% atas almond + garis kelopak tebal
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 16), skinMat);
    lid.position.set(0, 0.104, 0.014); lid.scale.set(1.20, 0.46, 0.36); e.add(lid);
    const lidLine = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.027, 10, 28, Math.PI * 0.98), faceMat);
    lidLine.position.set(0, 0.012, 0.040); lidLine.scale.set(1.06, 0.80, 1);
    lidLine.rotation.z = Math.PI * 0.01; e.add(lidLine);
    const lowLine = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.016, 8, 28, Math.PI * 0.9), faceMat);
    lowLine.position.set(0, -0.006, 0.036); lowLine.scale.set(1.06, 0.78, 1);
    lowLine.rotation.z = Math.PI * 1.05; e.add(lowLine);
    headG.add(e); return e;
  }
  const eyeL = makeEye(-1), eyeR = makeEye(1);
  function brow(side) {
    const b = new THREE.Mesh(roundedBox(0.27, 0.08, 0.055, 0.03), faceMat);
    b.position.set(0.20 * side, 0.27, 0.45); b.rotation.x = -0.32;
    headG.add(b); return b;
  }
  const browL = brow(-1), browR = brow(1);
  const mouthLine = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.030, 10, 24, Math.PI * 0.85), faceMat);
  mouthLine.position.set(0.02, -0.22, 0.455); mouthLine.rotation.z = Math.PI * 1.08;
  headG.add(mouthLine);
  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0x3a1a7a }));
  mouthOpen.position.set(0, -0.25, 0.44); mouthOpen.scale.set(0.92, 1.22, 0.35);
  mouthOpen.visible = false; headG.add(mouthOpen);
  const sweat = new THREE.Group();
  const drop = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.20, 14), toon(0x54c8ff));
  drop.rotation.x = Math.PI; sweat.add(outlined(drop, 0.02));
  sweat.position.set(0.52, 0.28, 0.30); sweat.visible = false; headG.add(sweat);

  if (cfg.glasses) {
    const gm = new THREE.MeshBasicMaterial({ color: OUTLINE });
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.030, 10, 36), gm);
      ring.position.set(0.20 * side, 0.03, 0.50); headG.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.045), gm);
    bridge.position.set(0, 0.09, 0.50); headG.add(bridge);
  }

  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28),
    new THREE.MeshBasicMaterial({ color: 0x1f0a69, transparent: true, opacity: 0.20, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015; g.add(blob);

  const EXPR = {
    // [eyeScaleY, eyeTilt, browY, browRot, mouth, mouthRotZ, sweat]
    sombong: [0.68, 1, 0.26, 1, "line", 1.08, false],
    santai:  [0.88, 1, 0.29, 0.6, "line", 1.08, false],
    senang:  [0.52, -1, 0.34, -0.5, "open", 1.08, false],
    kaget:   [1.22, 0, 0.38, -0.8, "open", 1.08, true],
    panik:   [1.12, 0, 0.35, 1.6, "open", 1.08, true],
    sedih:   [0.55, -1, 0.32, -1.4, "line", 0.08, false],
    ngantuk: [0.30, 1, 0.23, 0.8, "line", 1.08, false],
    marah:   [0.62, 1, 0.21, 2.0, "line", 0.08, false],
    teriak:  [1.05, 0, 0.36, -0.6, "open", 1.08, false],
  };
  function setExpression(name) {
    const e = EXPR[name] || EXPR.santai;
    for (const [eyeG, side] of [[eyeL, -1], [eyeR, 1]]) {
      eyeG.scale.set(1, e[0], 1);
      eyeG.rotation.z = -0.13 * side * e[1];
    }
    browL.position.y = browR.position.y = e[2];
    browL.rotation.z = -0.28 * e[3]; browR.rotation.z = 0.28 * e[3];
    mouthLine.visible = e[4] === "line"; mouthOpen.visible = e[4] === "open";
    mouthLine.rotation.z = Math.PI * e[5];
    mouthOpen.scale.set(0.92, name === "teriak" ? 1.55 : 1.22, 0.35);
    sweat.visible = e[6];
  }

  // pose kunci terbaca <2dtk; ph = fase gerak 0..1 dalam shot (deterministik)
  function setPose(name, ph = 0) {
    const s = Math.sin(ph * Math.PI * 2), s2 = Math.sin(ph * Math.PI * 4);
    body.position.y = 0; body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    legL.rotation.set(0, 0, 0.03); legR.rotation.set(0, 0, -0.03);
    headG.rotation.set(0, 0, 0);
    // default: lengan menggantung sedikit keluar, siku menekuk ringan ke depan
    for (const arm of [armL, armR]) {
      const side = arm.userData.side;
      arm.rotation.set(0, 0, side * 0.16);
      arm.userData.elbow.rotation.set(-0.32, 0, -side * 0.06);
      arm.userData.hand.userData.curl(0.15);
    }
    const out = (arm, a) => { arm.rotation.z = arm.userData.side * a; };
    const elb = (arm, x, zIn = 0) => { arm.userData.elbow.rotation.set(x, 0, -arm.userData.side * zIn); };

    if (name === "idle") { body.position.y = Math.abs(s) * 0.03; armL.rotation.x = s * 0.08; armR.rotation.x = -s * 0.08; }
    else if (name === "sombong") { // berkacak pinggang: siku keluar, tangan di pinggang
      out(armL, 0.88); out(armR, 0.88); elb(armL, -0.18, 1.25); elb(armR, -0.18, 1.25);
      headG.rotation.z = 0.07;
    }
    else if (name === "lambai") {
      out(armR, 2.72 + s2 * 0.32); elb(armR, -0.15 + s2 * 0.18);
      out(armL, 0.22); body.position.y = Math.abs(s2) * 0.05;
    }
    else if (name === "lari") {
      legL.rotation.x = s2 * 0.85; legR.rotation.x = -s2 * 0.85;
      armL.rotation.x = -s2 * 0.9; armR.rotation.x = s2 * 0.9;
      out(armL, 0.28); out(armR, 0.28); elb(armL, -1.05); elb(armR, -1.05);
      body.rotation.x = 0.14; body.position.y = Math.abs(Math.cos(ph * Math.PI * 4)) * 0.09;
    } else if (name === "naikTangga") {
      legL.rotation.x = -0.7 + s2 * 0.45; legR.rotation.x = -0.2 - s2 * 0.45;
      armL.rotation.x = s2 * 0.5; armR.rotation.x = -0.9;
      elb(armL, -0.7); elb(armR, -0.45);
      body.rotation.x = 0.18; body.position.y = Math.abs(s2) * 0.05;
    } else if (name === "tekan") { // tangan kanan maju menekan ke depan-bawah
      armR.rotation.x = -1.12; out(armR, 0.10); elb(armR, -0.28);
      out(armL, 0.38); elb(armL, -0.45, 0.35);
      armR.userData.hand.userData.curl(0.55); body.rotation.x = 0.10;
    } else if (name === "pegangHP") {
      armR.rotation.x = -1.05; out(armR, -0.38); elb(armR, -0.55);
      armL.rotation.x = -0.92; out(armL, -0.42); elb(armL, -0.62);
      headG.rotation.x = 0.22;
    } else if (name === "terjepit") {
      out(armL, 0.42); out(armR, 0.42); elb(armL, -0.95, 0.25); elb(armR, -0.95, 0.25);
      body.scale.set(0.92, 1, 0.92); headG.rotation.z = s * 0.05;
    } else if (name === "lompat") {
      const j = Math.sin(ph * Math.PI);
      body.position.y = j * 0.55; out(armL, 2.65); out(armR, 2.65);
      elb(armL, -0.12); elb(armR, -0.12);
      legL.rotation.x = -0.5; legR.rotation.x = 0.4;
    } else if (name === "berdiriTegak") {
      out(armL, 0.10); out(armR, 0.10); elb(armL, -0.20); elb(armR, -0.20);
      body.position.y = Math.abs(s) * 0.015; headG.rotation.x = -0.06;
    } else if (name === "goyang") {
      body.rotation.z = s2 * 0.06;
      out(armL, 0.62 + s2 * 0.14); out(armR, 0.62 - s2 * 0.14);
      elb(armL, -0.72); elb(armR, -0.72);
    } else if (name === "tidur") {
      armL.rotation.x = -0.5; armR.rotation.x = -0.9;
      elb(armL, -0.4); elb(armR, -0.35);
      legL.rotation.x = 0.08; legR.rotation.x = -0.05;
    } else if (name === "tunjuk") {
      armR.rotation.x = -1.42; out(armR, 0.14); elb(armR, -0.08);
      out(armL, 0.82); elb(armL, -0.18, 1.15);
    } else if (name === "bawa") {
      armL.rotation.x = -0.82; armR.rotation.x = -0.82;
      out(armL, -0.30); out(armR, -0.30); elb(armL, -0.38); elb(armR, -0.38);
    } else if (name === "teriak") {
      out(armL, 2.5); out(armR, 2.5); elb(armL, -0.15); elb(armR, -0.15);
      body.position.y = Math.abs(s2) * 0.07;
    }
  }
  setExpression("santai"); setPose("idle", 0);
  return { group: g, body, headG, armL, armR, legL, legR, setExpression, setPose, kind };
}
