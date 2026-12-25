// เกลือหนึ่งเม็ด (ep02-salt-grain) - iso-scale-zoom explainer
// Scenes: desk + pointing hand + tiny salt grain -> ONE continuous scale-zoom into NaCl FCC lattice (dots -> ions -> gold unit cell)
// -> danger (explosive Na in water + toxic Cl2 gas) -> bond (e- transfer -> NaCl lock -> edible crystals)
// -> furnace (801 °C melting point) -> water (polar H2O molecules pulling ions apart) -> nerve (Na+ signal highway)
// -> tower (ocean salt = 40-story building) -> phone (live lattice + 1 tsp daily limit) -> reverse zoom back to frame 0 (loop).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { L, END, SS, capT, cue, CUT, ST, V, cl, lin, lerp, eo, eio, rng } from '/core.js';
import { mk, at, rbox, cyl, capsule, toon, olMat, toonScene } from '/toon.js';
import { camSet, newCam, push, makeScaleZoom } from '/camera.js';
import { label } from '/labels.js';
import { card, tag } from '/counters.js';
import { makeHand } from '/props/hand.js';
import { deskProps, DESK } from '/props/desk.js';
import { makeCrateKit } from '/props/crate.js';
import { glass, glassTube } from '/props/capillary.js';
import { makePhone } from '/props/phone.js';

// ---------- palette ----------
const NA_COL = '#6E63D9';   // sodium Na+ (cool violet)
const CL_COL = '#54C97A';   // chlorine Cl- (fresh green)
const SALT_COL = '#F6F9FC'; // white crystal
const GOLD_COL = '#F5C431'; // unit cell / electron / highlight

// ---------- beat times (all tied to VO words) ----------
const tDive = L[2] + 0.05; // "ลองซูมเข้าไปดู"
const tOut = CUT(L[11]);   // last line: reverse zoom back to fingertip
const T = {
  danger: CUT(L[4]),
  bond: CUT(L[5]),
  furnace: CUT(L[6]),
  water: CUT(L[7]),
  nerve: CUT(L[8]),
  tower: CUT(L[9]),
  phone: CUT(L[10]),
};

// ---------- ONE continuous powers-of-ten scale zoom ----------
const Z = makeScaleZoom({
  D0: 30,
  pushK: 0.016,
  DX: 0.52,
  MD0: 2400,
  MD1: 305,
  tDive,
  tZ1: T.danger,
  tOut,
  tBack: capT('บนปลายนิ้วเรา') - 0.05,
  END,
  veil: [0.28, 0.12, 0.12, 0.82],
  veilMax: 0.78,
});
const tAtoms = Z.tAtZ(Z.Z_X + Math.log(Z.MD0 / 1000), tDive, T.danger);
const tUnit0 = Math.max(tAtoms, capT('ตารางลูกบาศก์') - 0.1);
const tUnit1 = tUnit0 + 0.55;

const eCrate = makeCrateKit({ main: 'e', sub: '-', col: '#F5C431', edge: '#C78F08', light: '#FFE074', dark: '#D69E14' });

// ---------- helper: small beveled salt cube ----------
function saltCube(size, col = SALT_COL, ol = 2.5) {
  return mk(new RoundedBoxGeometry(size, size, size, 3, size * 0.14), col, { ol });
}

// ---------- helper: lab pedestal ----------
function pedestal(parent, x, z, r = 5.4, h = 1.1, col = '#D9D3C7') {
  return at(cyl(r, r * 1.06, h, col, 28, { ol: 2.2 }), x, h / 2, z, parent);
}

// ---------------- 1. DESK + HAND + TINY SALT GRAIN ----------------
const hand = makeHand({ pos: V(0.6, 16.4, 1.0), ry: 0.18, scale: 0.62 });
const SALT_S = 0.38 * hand.scale;
const SALT_POS = hand.pad.clone().add(hand.padN.clone().multiplyScalar(SALT_S * 0.48));
const desk = (() => {
  const s = toonScene(DESK, V(0, 8, 0), 40);
  deskProps(s);
  s.add(hand.group);

  // Small salt shaker on back-left of desk (reads as salt immediately)
  const sh = new THREE.Group();
  at(cyl(1.8, 2.0, 4.4, '#EAF2F7', 20, { ol: 2.2 }), 0, 2.2, 0, sh);
  at(cyl(1.65, 1.75, 2.9, '#FFFFFF', 18, { ol: 0 }), 0, 1.65, 0, sh);
  at(cyl(1.5, 1.75, 1.0, '#C5CCD4', 20, { ol: 2.2 }), 0, 4.85, 0, sh);
  at(cyl(0.6, 0.6, 0.2, '#555A60', 12, { ol: 0 }), 0, 5.4, 0, sh);
  sh.position.set(-10.5, 0, -6.5);
  s.add(sh);

  // Tiny cubic salt crystal perched on the fingertip pad
  const grain = saltCube(SALT_S, '#FFFFFF', 2.0);
  grain.position.copy(SALT_POS);
  grain.quaternion.setFromUnitVectors(V(0, 1, 0), hand.padN);
  grain.rotateY(0.55);
  s.add(grain);

  const cam = newCam();
  const TG = V(0.9, 22.8, 1.6);
  const update = t => {
    const z = Z.zoomZ(t);
    const tg = TG.clone().lerp(SALT_POS, eio(lin(z, Z.zD, Z.zD + 1.9)));
    camSet(cam, tg, 0.62, 0.74, Z.D0 * Math.exp(-z));
  };
  return { s, cam, update, zone: 0.25 };
})();
label(desk, 0.65, tDive, 'เกลือ 1 เม็ด', () => SALT_POS.clone().add(V(0, SALT_S * 1.4, 0)), { len: 140 });
card({ t0: capT('อัดแน่นกว่า') - 0.1, t1: tDive + 0.45, from: 0, to: 1000000, dur: 1.35, sub: 'ล้านล้านอะตอม' });

// ---------------- 2. MICRO FIELD (NaCl FCC CUBIC LATTICE) ----------------
const micro = (() => {
  const s = toonScene('#DCE9F2', V(0, 0, 0), 180, [-0.5, 1, 0.6], 1.2, 1.7);
  const STEP = 18;
  const BASE_Y = 5.0;
  const olm = olMat(2.2, true); // shared outline width animates smoothly with distance

  // Wide instanced ground crystal field covering [-792..792] so no edges show at MD0 = 2400
  const GRID = 44;
  const naPts = [], clPts = [];
  for (let ix = -GRID; ix <= GRID; ix++) {
    for (let iz = -GRID; iz <= GRID; iz++) {
      // Leave central 3x3 slot for hero 3D unit cube
      if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) continue;
      if (((ix + iz) & 1) === 0) naPts.push([ix * STEP, BASE_Y, iz * STEP]);
      else clPts.push([ix * STEP, BASE_Y, iz * STEP]);
    }
  }

  function makeInstancedIons(pts, radius, col) {
    const geo = new THREE.SphereGeometry(radius, 12, 8);
    const mesh = new THREE.InstancedMesh(geo, toon(col), pts.length);
    const olMesh = new THREE.InstancedMesh(geo, olm, pts.length);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    olMesh.castShadow = olMesh.receiveShadow = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pts.length; i++) {
      dummy.position.set(pts[i][0], pts[i][1], pts[i][2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      olMesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    olMesh.instanceMatrix.needsUpdate = true;
    s.add(mesh, olMesh);
    return { mesh, olMesh };
  }
  makeInstancedIons(naPts, 3.6, NA_COL);
  makeInstancedIons(clPts, 5.0, CL_COL);

  // Subtle translucent grid lines connecting nearby base ions in mid-field
  const rodGeo = new THREE.CylinderGeometry(0.45, 0.45, STEP, 6);
  const rodMat = toon('#B7C8D8');
  const midR = 6;
  const bondMats = [];
  const dObj = new THREE.Object3D();
  for (let ix = -midR; ix <= midR; ix++) {
    for (let iz = -midR; iz <= midR; iz++) {
      if (ix < midR) {
        dObj.position.set((ix + 0.5) * STEP, BASE_Y, iz * STEP);
        dObj.rotation.set(0, 0, Math.PI / 2);
        dObj.updateMatrix();
        bondMats.push(dObj.matrix.clone());
      }
      if (iz < midR) {
        dObj.position.set(ix * STEP, BASE_Y, (iz + 0.5) * STEP);
        dObj.rotation.set(Math.PI / 2, 0, 0);
        dObj.updateMatrix();
        bondMats.push(dObj.matrix.clone());
      }
    }
  }
  const bInst = new THREE.InstancedMesh(rodGeo, rodMat, bondMats.length);
  bondMats.forEach((m, i) => bInst.setMatrixAt(i, m));
  bInst.instanceMatrix.needsUpdate = true;
  bInst.receiveShadow = true;
  s.add(bInst);

  // Hero 3x3x3 cubic NaCl block centered at origin
  const cubeG = new THREE.Group();
  let labelNaPos = V(-STEP, BASE_Y + 2 * STEP, STEP);
  let labelClPos = V(0, BASE_Y + 2 * STEP, STEP);
  const heroIons = [];
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = 0; iy <= 2; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const isNa = ((ix + iy + iz + 100) & 1) === 0;
        const p = V(ix * STEP, BASE_Y + iy * STEP, iz * STEP);
        const m = mk(new THREE.SphereGeometry(isNa ? 4.0 : 5.3, 22, 16), isNa ? NA_COL : CL_COL, { olm });
        m.position.copy(p);
        cubeG.add(m);
        heroIons.push({ m, base: p.clone(), phase: (ix * 3 + iy * 5 + iz * 7) * 0.4 });
        if (ix === -1 && iy === 2 && iz === 1 && isNa) labelNaPos = p.clone();
        if (ix === 0 && iy === 2 && iz === 1 && !isNa) labelClPos = p.clone();
      }
    }
  }
  // Vertical & horizontal rods inside the 3x3x3 cube
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = 0; iy <= 2; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const a = [ix * STEP, BASE_Y + iy * STEP, iz * STEP];
        if (ix < 1) cubeG.add(capsule(a, [(ix + 1) * STEP, a[1], a[2]], 0.72, '#9FB4C9', { ol: 0 }));
        if (iy < 2) cubeG.add(capsule(a, [a[0], BASE_Y + (iy + 1) * STEP, a[2]], 0.72, '#9FB4C9', { ol: 0 }));
        if (iz < 1) cubeG.add(capsule(a, [a[0], a[1], (iz + 1) * STEP], 0.72, '#9FB4C9', { ol: 0 }));
      }
    }
  }
  s.add(cubeG);

  // Gold cubic unit-cell cage that drops neatly over the central 3x3x3 block
  const cageG = new THREE.Group();
  const C = STEP * 1.15;
  const Y0 = BASE_Y - 2.6, Y1 = BASE_Y + 2 * STEP + 5.6;
  const corners = [
    [-C, Y0, -C], [C, Y0, -C], [C, Y0, C], [-C, Y0, C],
    [-C, Y1, -C], [C, Y1, -C], [C, Y1, C], [-C, Y1, C],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  edges.forEach(([i, j]) => cageG.add(capsule(corners[i], corners[j], 0.92, GOLD_COL, { ol: 2.0 })));
  s.add(cageG);

  const cam = newCam();
  const TG = V(0, 18, 0);
  const update = (t, c = cam, phone = false) => {
    let d, el = 0.86, az = 0.58 + t * 0.04;
    const uk = phone || t >= tOut ? 1 : eo(lin(t, tUnit0, tUnit1));
    cageG.visible = uk > 0.001;
    cageG.position.y = 130 * (1 - uk);
    cubeG.position.y = 0;

    // Gentle thermal vibration on hero ions so the crystal feels alive
    const amp = 0.24;
    for (const h of heroIons) {
      h.m.position.y = h.base.y + Math.sin(t * 2.8 + h.phase) * amp;
    }

    if (phone) {
      d = 175 - 2 * (t % 8);
      el = 0.78;
      az = 0.58 + t * 0.25;
      camSet(c, V(0, 22, 0), az, el, d);
    } else {
      const z = Z.zoomZ(t);
      d = Z.microD(t);
      el = lerp(1.42, 0.84, eio(lin(z, Z.Z_X - 0.3, Z.Z_E)));
      const tg = V(0, lerp(5, 31, eio(lin(z, Z.Z_X, Z.Z_E))), 0);
      camSet(c, tg, az, el, d);
    }
    olm.uniforms.px.value = SS * cl(2.2 * 260 / d, 0.0, 2.2) * (phone ? 1 : 1 - lin(d, 680, 1320));
  };
  return { s, cam, update, zone: 0.25, labelNaPos, labelClPos };
})();
cue('clunk', tUnit1, { g: 0.75 });
label(micro, tUnit1 - 0.05, T.danger, 'โซเดียม (Na⁺)', () => micro.labelNaPos.clone().add(V(0, 3.8, 0)), { len: 68 });
label(micro, capT('เป๊ะทุกด้าน') - 0.1, T.danger, 'คลอรีน (Cl⁻)', () => micro.labelClPos.clone().add(V(0, 4.8, 0)), { len: 65 });

// ---------------- 3. DANGER: EXPLOSIVE Na + TOXIC Cl2 ----------------
const tNaDrop = capT('โซเดียมโดนน้ำ') - 0.1;
const tClGas = capT('ส่วนคลอรีน') - 0.2;
const danger = (() => {
  const s = toonScene('#EDE2D3', V(0, 0, 0), 75);

  // Subtle floor stripes separating the two hazard zones
  const padL = pedestal(s, -11.5, 0, 7.6, 1.0, '#E3C9B5');
  const padR = pedestal(s, 11.5, 0, 7.6, 1.0, '#CFE2C5');

  // --- LEFT: Beaker of water + metallic sodium explosion ---
  const bG = new THREE.Group();
  bG.position.set(-11.5, 1.0, 0);
  s.add(bG);
  at(cyl(4.8, 4.8, 4.6, '#6AC4F0', 28, { ol: 0 }), 0, 2.4, 0, bG); // water inside
  bG.add(at(glass(new THREE.CylinderGeometry(5.2, 5.2, 9.2, 32, 1, true), '#D8EEF8', '#244557'), 0, 4.6, 0));
  at(cyl(5.25, 5.25, 0.35, '#244557', 32, { ol: 0 }), 0, 0.18, 0, bG); // base glass rim
  const bLip = mk(new THREE.TorusGeometry(5.2, 0.24, 8, 32), '#D8EEF8', { ol: 1.5 });
  bLip.rotation.x = Math.PI / 2;
  bLip.position.y = 9.2;
  bG.add(bLip);

  const naCube = saltCube(3.2, '#C0CAD4', 2.6);
  bG.add(naCube);

  const splashRing = mk(new THREE.TorusGeometry(3.2, 0.35, 8, 28), '#A8E2FF', { ol: 1.5 });
  splashRing.rotation.x = Math.PI / 2;
  splashRing.position.y = 4.9;
  bG.add(splashRing);

  // Toon explosion puffs (orange / gold / white)
  const puffs = [];
  const pCols = ['#FF6B35', '#FFA62B', '#F5C431', '#FFF3C4', '#FF512F'];
  const r = rng(21);
  for (let i = 0; i < 16; i++) {
    const m = mk(new THREE.IcosahedronGeometry(1.1 + r() * 1.1, 1), pCols[i % pCols.length], { ol: 2.0, flat: true });
    m.userData = {
      ang: (i / 16) * Math.PI * 2 + r() * 0.4,
      spd: 2.4 + r() * 4.5,
      vy: 4.5 + r() * 6.5,
      delay: r() * 0.22,
    };
    bG.add(m);
    puffs.push(m);
  }

  // --- RIGHT: Erlenmeyer flask + swirling toxic green Cl2 gas ---
  const fG = new THREE.Group();
  fG.position.set(11.5, 1.0, 0);
  s.add(fG);
  at(cyl(2.2, 4.9, 3.6, '#7BD143', 28, { ol: 0 }), 0, 1.9, 0, fG); // green liquid
  fG.add(at(glass(new THREE.CylinderGeometry(2.0, 5.4, 7.6, 32, 1, true), '#DCF5DC', '#264F31'), 0, 3.8, 0));
  fG.add(at(glass(new THREE.CylinderGeometry(2.0, 2.0, 3.4, 24, 1, true), '#DCF5DC', '#264F31'), 0, 9.3, 0));
  const fLip = mk(new THREE.TorusGeometry(2.1, 0.24, 8, 28), '#DCF5DC', { ol: 1.5 });
  fLip.rotation.x = Math.PI / 2;
  fLip.position.y = 11.0;
  fG.add(fLip);

  const clouds = [];
  const cCols = ['#8AD63E', '#A8E55C', '#6FBE32', '#C4F082'];
  for (let i = 0; i < 18; i++) {
    const m = mk(new THREE.SphereGeometry(1.0 + r() * 0.9, 14, 10), cCols[i % cCols.length], { ol: 1.8 });
    m.userData = { i, off: r() * 6.28, rad: 0.7 + r() * 3.0 };
    fG.add(m);
    clouds.push(m);
  }

  const cam = newCam();
  const update = t => {
    // Sodium drop + boom
    const fall = lin(t, tNaDrop, tNaDrop + 0.36);
    const boomT = t - (tNaDrop + 0.36);
    if (boomT < 0) {
      naCube.visible = true;
      naCube.position.set(0, lerp(16, 4.8, fall * fall), 0);
      naCube.rotation.set(t * 2.1, t * 1.4, 0.4);
      splashRing.visible = false;
    } else {
      naCube.visible = false;
      splashRing.visible = boomT < 1.3;
      const sk = lin(boomT, 0, 0.9);
      splashRing.scale.setScalar(0.5 + sk * 2.6);
      splashRing.position.y = 4.9 + Math.sin(sk * Math.PI) * 1.0;
    }
    puffs.forEach(m => {
      const u = (boomT - m.userData.delay) % 1.35;
      if (boomT <= m.userData.delay || u < 0) { m.visible = false; return; }
      m.visible = true;
      const k = u / 1.35;
      const rad = m.userData.spd * k * 1.15;
      m.position.set(
        Math.cos(m.userData.ang) * rad,
        5.0 + m.userData.vy * k - 2.2 * k * k,
        Math.sin(m.userData.ang) * rad
      );
      m.scale.setScalar(Math.sin(k * Math.PI) * 1.35 + 0.05);
      m.rotation.set(t * 1.5, t * 2.0, m.userData.ang);
    });

    // Chlorine toxic gas plume rising continuously (intensifies at tClGas)
    const gasBoost = 0.65 + 0.55 * eo(lin(t, tClGas, tClGas + 0.6));
    clouds.forEach((m, i) => {
      const u = ((t * 0.42 + i / clouds.length) % 1);
      m.position.set(
        Math.cos(u * 5 + m.userData.off) * m.userData.rad * (0.25 + u * 1.45),
        11.2 + u * 9.5,
        Math.sin(u * 4 + m.userData.off) * m.userData.rad * (0.25 + u * 1.15)
      );
      const sc = Math.sin(u * Math.PI) * 1.35 * gasBoost;
      m.scale.setScalar(Math.max(0.01, sc));
      m.visible = sc > 0.05;
    });

    camSet(cam, V(0, 11.5, 0), 0.14 + (t - T.danger) * 0.03, 0.68, push(192, t, T.danger, 0.018));
  };
  return { s, cam, update, zone: 0.25 };
})();
cue('gulp', tNaDrop + 0.36, { g: 0.85 });
cue('clunk', tNaDrop + 0.4, { g: 0.9 });
cue('pop', tNaDrop + 0.62, { g: 0.8 });
cue('squish', tClGas + 0.15, { g: 0.8 });
label(danger, T.danger + 0.3, T.bond, 'โซเดียม (ระเบิด!)', () => V(-11.5, 11.2, 0), { len: 70 });
label(danger, T.danger + 0.45, T.bond, 'คลอรีน (แก๊สพิษ)', () => V(11.5, 13.8, 0), { len: 70 });

// ---------------- 4. BOND: ELECTRON TRANSFER -> NaCl CRYSTAL LOCK ----------------
const tEl0 = capT('แลกอิเล็กตรอน') - 0.12;
const tEl1 = tEl0 + 0.72;
const tLock = capT('แรงดึงดูดก็ล็อก') - 0.05;
const tCrys = capT('กลายเป็นเกลือกินได้') - 0.1;
const bond = (() => {
  const s = toonScene('#F0E6D4', V(0, 0, 0), 65);
  pedestal(s, -10.5, 0, 5.2, 1.2, '#D7CCF0');
  pedestal(s, 10.5, 0, 5.2, 1.2, '#C8E8CE');

  const na = mk(new THREE.SphereGeometry(4.4, 28, 20), NA_COL, { ol: 3.2 });
  const clS = mk(new THREE.SphereGeometry(5.6, 28, 20), CL_COL, { ol: 3.2 });
  s.add(na, clS);

  // Electron crate that arcs from Na -> Cl
  const elBox = eCrate(3.1);
  s.add(elBox);

  // Dashed guide arc between atoms
  const arcPts = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    arcPts.push(V(lerp(-10.5, 10.5, u), 6.8 + Math.sin(u * Math.PI) * 9.5, 0));
  }
  const arcTube = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 32, 0.25, 8, false), GOLD_COL, { ol: 0 });
  s.add(arcTube);

  // White salt crystal pile that pops up once locked
  const crystals = new THREE.Group();
  const cCoords = [
    [-2.4, 1.4, -1.6, 2.8, 0.2], [1.9, 1.6, -1.2, 3.2, -0.35],
    [0.0, 1.5, 1.9, 3.0, 0.5], [-0.2, 4.1, -0.2, 2.6, 0.15],
    [3.8, 1.1, 1.4, 2.2, -0.2], [-3.9, 1.1, 1.3, 2.2, 0.4],
  ];
  cCoords.forEach(([x, y, z, sz, ry]) => {
    const cb = saltCube(sz, '#FFFFFF', 2.4);
    cb.position.set(x, y, z);
    cb.rotation.set(0.08, ry, 0.06);
    crystals.add(cb);
  });
  s.add(crystals);

  const cam = newCam();
  const update = t => {
    const ek = eio(lin(t, tEl0, tEl1));
    const lk = eio(lin(t, tLock, tLock + 0.45));
    const ck = eo(lin(t, tCrys, tCrys + 0.55));

    const sep = lerp(10.5, 4.5, lk);
    na.position.set(-sep, 6.2 + Math.sin(t * 2.2) * 0.25, 0);
    clS.position.set(sep, 7.0 + Math.sin(t * 2.2 + 1.2) * 0.25, 0);

    // Electron arcs before lock
    elBox.visible = t < tLock + 0.25;
    arcTube.visible = t > tEl0 - 0.15 && t < tLock + 0.1;
    elBox.position.set(lerp(-10.5, 10.5, ek), 6.8 + Math.sin(ek * Math.PI) * 9.5, 0);
    elBox.rotation.set(t * 1.4, t * 1.8, 0.2);

    // Crystals rise on a tidy center stack while paired ions shrink gracefully to make room
    const shrink = 1 - 0.35 * ck;
    na.scale.setScalar(shrink);
    clS.scale.setScalar(shrink);
    na.position.y += ck * 5.2;
    clS.position.y += ck * 5.2;

    crystals.visible = ck > 0.01;
    crystals.scale.setScalar(Math.max(0.01, ck));
    crystals.position.y = -4 * (1 - ck);

    camSet(cam, V(0, 10.2, 0), 0.36 + (t - T.bond) * 0.04, 0.68, push(168, t, T.bond, 0.02));
  };
  return { s, cam, update, zone: 0.25, elBox, na };
})();
cue('whoosh', tEl0, { dur: 0.65, g: 0.7 });
cue('tok', tEl1, { g: 0.9 });
cue('clunk', tLock + 0.32, { g: 0.95 });
cue('ding', tLock + 0.42, { g: 0.85 });
cue('tok', tCrys + 0.15, { g: 0.8 });
label(bond, tEl0 + 0.05, tLock, 'อิเล็กตรอน (e⁻)', () => bond.elBox.position.clone().add(V(0, 2.2, 0)), { len: 75 });
label(bond, tCrys + 0.1, T.furnace, 'เกลือ (NaCl)', () => V(0, 5.8, 0), { len: 95 });

// ---------------- 5. FURNACE: 801 °C MELTING POINT ----------------
const tMelt0 = capT('เกลือถึงจะยอมละลาย') - 0.15;
const furnace = (() => {
  const s = toonScene('#E6D0C2', V(0, 0, 0), 60);
  pedestal(s, 0, 0, 10.5, 0.9, '#C7B8AC');

  // Tripod stand + glowing charcoal crucible
  const legs = [[-5.2, 0, -3.2], [5.2, 0, -3.2], [0, 0, 6.0]];
  legs.forEach(([x, y, z]) => s.add(capsule([x, 0.9, z], [x * 0.65, 6.2, z * 0.65], 0.55, '#4A464B', { ol: 2.0 })));
  const ring = mk(new THREE.TorusGeometry(4.4, 0.5, 10, 28), '#4A464B', { ol: 2.2 });
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.2;
  s.add(ring);

  // Crucible outer dish & glowing rim
  at(cyl(5.2, 3.6, 4.2, '#4A4448', 28, { ol: 2.8 }), 0, 8.2, 0, s);
  const glow = at(cyl(4.5, 4.5, 0.5, '#D95B38', 24, { ol: 0 }), 0, 10.2, 0, s);

  // Animated toon flames beneath crucible
  const flames = [];
  const fCols = ['#E84A27', '#FF8C2A', '#F5C431'];
  for (let i = 0; i < 9; i++) {
    const c = mk(new THREE.ConeGeometry(1.1 + (i % 3) * 0.35, 3.8 + (i % 2) * 1.4, 8), fCols[i % 3], { ol: 1.6, flat: true });
    const a = (i / 9) * Math.PI * 2;
    c.position.set(Math.cos(a) * 1.8, 2.8, Math.sin(a) * 1.8);
    c.userData.phase = i * 0.9;
    s.add(c);
    flames.push(c);
  }

  // Hero white salt cube inside crucible that melts down into a bright puddle
  const cube = saltCube(6.8, '#FFFFFF', 2.8);
  cube.position.set(0, 13.4, 0);
  s.add(cube);
  const puddle = at(cyl(4.3, 4.3, 0.65, '#FFF5D6', 28, { ol: 1.6 }), 0, 10.45, 0, s);

  const cam = newCam();
  const update = t => {
    const heat = lin(t, T.furnace, tMelt0);
    const melt = eio(lin(t, tMelt0, tMelt0 + 1.0));
    glow.material.color.set('#D95B38').lerp(new THREE.Color('#FF9F2E'), heat);

    flames.forEach(f => {
      const flick = 0.8 + 0.35 * Math.sin(t * 14 + f.userData.phase);
      f.scale.set(0.85 + heat * 0.35, flick * (0.65 + heat * 0.65), 0.85 + heat * 0.35);
      f.position.y = 2.6 + (f.scale.y - 1) * 1.2;
    });

    cube.scale.set(1 + melt * 0.38, Math.max(0.14, 1 - melt * 0.86), 1 + melt * 0.38);
    cube.position.y = 10.4 + 3.0 * (1 - melt);
    cube.material.color.set('#FFFFFF').lerp(new THREE.Color('#FFE9B3'), melt * 0.8);

    puddle.visible = melt > 0.08;
    puddle.scale.set(lerp(0.35, 1.0, melt), 1, lerp(0.35, 1.0, melt));

    camSet(cam, V(0, 12.2, 0), 0.55 + (t - T.furnace) * 0.04, 0.7, push(114, t, T.furnace, 0.022));
  };
  return { s, cam, update, zone: 0.25, cube };
})();
cue('rumble', T.furnace, { dur: T.water - T.furnace, g: 0.75 });
cue('squish', tMelt0 + 0.25, { g: 0.85 });
card({ t0: capT('แปดร้อยเอ็ด') - 0.2, t1: T.water, from: 25, to: 801, dur: 1.3, suffix: ' °C', sub: 'จุดหลอมเหลวเกลือ' });
label(furnace, T.furnace + 0.35, tMelt0 + 0.2, 'เกลือบริสุทธิ์', () => V(0, 15.2, 0), { len: 65 });

// ---------------- 6. WATER: POLAR H2O PULLING IONS APART ----------------
const tH2O = capT('โมเลกุลน้ำ') - 0.15;
const tSplit = capT('แยกออกได้ทันที') - 0.15;
const water = (() => {
  const s = toonScene('#BCE2F2', V(0, 0, 0), 70);

  // Concentric ripple rings on the water plane
  const ripples = [];
  for (let i = 0; i < 4; i++) {
    const m = mk(new THREE.TorusGeometry(10 + i * 7, 0.22, 6, 48), '#FFFFFF', { ol: 0, cast: false });
    m.rotation.x = Math.PI / 2;
    m.position.y = 0.08;
    s.add(m);
    ripples.push(m);
  }

  // Cute polar H2O molecule helper (red oxygen + two white hydrogens)
  function makeH2O() {
    const g = new THREE.Group();
    g.add(mk(new THREE.SphereGeometry(1.55, 16, 12), '#E05252', { ol: 2.0 }));
    const h1 = mk(new THREE.SphereGeometry(0.92, 14, 10), '#F8FAFC', { ol: 1.8 });
    const h2 = mk(new THREE.SphereGeometry(0.92, 14, 10), '#F8FAFC', { ol: 1.8 });
    h1.position.set(1.45, 0.35, 1.05);
    h2.position.set(-1.45, 0.35, 1.05);
    g.add(h1, h2);
    return g;
  }

  // Central 3x3x3 Na+/Cl- cluster that gets peeled apart radially
  const STEP_W = 4.4;
  const ions = [];
  const pairs = [];
  const r = rng(44);
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = 0; iy <= 2; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const isNa = ((ix + iy + iz + 100) & 1) === 0;
        const m = mk(new THREE.SphereGeometry(isNa ? 1.85 : 2.3, 18, 14), isNa ? NA_COL : CL_COL, { ol: 2.2 });
        const home = V(ix * STEP_W, 4.2 + iy * STEP_W, iz * STEP_W);
        m.position.copy(home);
        s.add(m);
        const dir = home.clone().sub(V(0, 8.6, 0));
        if (dir.lengthSq() < 0.01) dir.set(0, 1, 0);
        dir.normalize();
        const isOuter = Math.abs(ix) === 1 || Math.abs(iz) === 1 || iy === 2;
        ions.push({ m, home, dir, delay: r() * 0.65, peel: isOuter ? 1 : 0.35 });
      }
    }
  }

  // 12 H2O tugboats approaching and pulling outer ions away
  let heroMol = null;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const h = makeH2O();
    const yH = 5.5 + (i % 3) * 3.8;
    const dir = V(Math.cos(ang), 0, Math.sin(ang));
    h.lookAt(dir.clone().multiplyScalar(-1));
    s.add(h);
    pairs.push({ h, dir, yH, delay: i * 0.05 });
    if (i === 2) heroMol = h;
  }

  const cam = newCam();
  const update = t => {
    const come = eio(lin(t, tH2O, tH2O + 0.7));
    const pull = eio(lin(t, tSplit, tSplit + 1.25));

    ripples.forEach((rp, i) => {
      const k = ((t * 0.35 + i * 0.25) % 1);
      rp.scale.setScalar(0.65 + k * 1.15);
    });

    pairs.forEach(p => {
      const dist = lerp(28, 10.5, come) + pull * 13.5;
      p.h.position.set(p.dir.x * dist, p.yH + Math.sin(t * 3 + p.delay * 20) * 0.55, p.dir.z * dist);
      p.h.lookAt(0, p.yH, 0);
    });

    ions.forEach(io => {
      const k = eio(lin(t, tSplit - 0.1 + io.delay * 0.6, tSplit + 1.15 + io.delay * 0.4)) * io.peel;
      io.m.position.copy(io.home).add(io.dir.clone().multiplyScalar(k * 9.5));
      io.m.position.y += Math.sin(t * 2.5 + io.delay * 15) * 0.2 * (0.3 + k);
    });

    camSet(cam, V(0, 11.2, 0), 0.5 + (t - T.water) * 0.045, 0.76, push(132, t, T.water, 0.018));
  };
  return { s, cam, update, zone: 0.25, heroMol };
})();
cue('putt', tH2O, { dur: 1.0, g: 0.55 });
cue('pop', tSplit + 0.1, { g: 0.8 });
cue('squish', tSplit + 0.35, { g: 0.75 });
cue('pop', tSplit + 0.6, { g: 0.75 });
label(water, tH2O + 0.25, T.nerve, 'โมเลกุลน้ำ (H₂O)', () => water.heroMol.position.clone().add(V(0, 2.2, 0)), { len: 70 });
label(water, T.water + 0.35, tSplit + 0.7, 'ผลึกเกลือ', () => V(0, 12.2, 0), { len: 55 });

// ---------------- 7. NERVE: SODIUM IMPULSE HIGHWAY ----------------
const tSig = capT('สัญญาณประสาท') - 0.2;
const nerve = (() => {
  const s = toonScene('#C2E2DA', V(0, 0, 0), 75);

  const curve = new THREE.CatmullRomCurve3([
    V(-24, 5.5, -10),
    V(-12, 5.5, -2),
    V(0, 5.5, 4),
    V(12, 5.5, -2),
    V(24, 5.5, 8),
  ], false, 'centripetal');

  // Stylized coral-pink toon brain at left start
  const brainG = new THREE.Group();
  brainG.position.set(-25.5, 6.2, -10.5);
  const bParts = [
    [-1.8, 0.6, -1.6, 3.3], [1.8, 0.6, -1.4, 3.2],
    [-1.6, 1.0, 1.4, 3.2], [1.6, 0.8, 1.5, 3.3],
    [0, 1.8, 0, 3.1], [-0.4, 0.2, 2.6, 2.5],
  ];
  bParts.forEach(([x, y, z, rad]) => at(mk(new THREE.SphereGeometry(rad, 18, 14), '#F08C9C', { ol: 2.5 }), x, y, z, brainG));
  pedestal(s, -25.5, -10.5, 6.2, 1.2, '#D8EAE5');
  s.add(brainG);

  // Target muscle / spark node at right end
  const muscleG = new THREE.Group();
  muscleG.position.set(25, 5.5, 8.5);
  const mCore = mk(new THREE.SphereGeometry(4.2, 22, 16), '#E35A5A', { ol: 2.8 });
  mCore.scale.set(1.25, 0.85, 0.95);
  muscleG.add(mCore);
  pedestal(s, 25, 8.5, 5.6, 1.2, '#D8EAE5');
  s.add(muscleG);

  // Translucent axon tube + cream myelin sheaths leaving Nodes of Ranvier gaps
  s.add(glassTube(curve, 1.75, 160, { c: '#8CD4C6', e: '#1F574D' }));
  for (const u of [0.16, 0.38, 0.62, 0.84]) {
    const p = curve.getPointAt(u);
    const tg = curve.getTangentAt(u);
    const sh = mk(new THREE.CylinderGeometry(2.55, 2.55, 6.2, 18), '#F7F1DE', { ol: 2.2 });
    sh.position.copy(p);
    sh.quaternion.setFromUnitVectors(V(0, 1, 0), tg);
    s.add(sh);
  }

  // Violet Na+ beads hopping around the gaps
  const naBeads = [];
  for (const u of [0.27, 0.50, 0.73]) {
    const p = curve.getPointAt(u);
    for (let j = 0; j < 4; j++) {
      const b = mk(new THREE.SphereGeometry(0.95, 12, 10), NA_COL, { ol: 1.6 });
      b.userData = { p: p.clone(), ang: j * 1.57, phase: u * 10 + j };
      s.add(b);
      naBeads.push(b);
    }
  }

  // Golden glowing action-potential pulses zipping along the axon
  const pulses = [];
  for (let i = 0; i < 3; i++) {
    const m = mk(new THREE.SphereGeometry(2.2, 18, 12), GOLD_COL, { ol: 2.0 });
    s.add(m);
    pulses.push(m);
  }

  const cam = newCam();
  const update = t => {
    brainG.scale.setScalar(1 + 0.04 * Math.sin(t * 4.5));
    const u0 = ((t - T.nerve) * 0.58) % 1;
    pulses.forEach((m, i) => {
      const u = (u0 + i * 0.33) % 1;
      m.position.copy(curve.getPointAt(u));
      m.scale.setScalar(0.8 + 0.3 * Math.sin(t * 10 + i));
    });
    const pulseAtEnd = u0 > 0.85 ? Math.sin(((u0 - 0.85) / 0.15) * Math.PI) : 0;
    muscleG.scale.setScalar(1 + pulseAtEnd * 0.22);

    naBeads.forEach(b => {
      const rad = 2.6 + 1.2 * Math.abs(Math.sin(t * 3.8 + b.userData.phase));
      b.position.set(
        b.userData.p.x + Math.cos(b.userData.ang + t) * rad * 0.45,
        b.userData.p.y + Math.sin(b.userData.ang + t * 2) * rad * 0.75 + 2.2,
        b.userData.p.z + Math.sin(b.userData.ang + t) * rad * 0.75
      );
    });

    camSet(cam, V(0, 9.8, 0), 0.10 + (t - T.nerve) * 0.025, 0.85, push(258, t, T.nerve, 0.016));
  };
  return { s, cam, update, zone: 0.25, leadPulse: pulses[0] };
})();
cue('zip', T.nerve + 0.2, { dur: T.tower - T.nerve - 0.3, g: 0.8 });
cue('blip', tSig + 0.1, { g: 0.75 });
tag({ t0: capT('สายไฟ') - 0.1, t1: T.tower, text: () => '≈ 120 ม./วิ', minText: '≈ 120 ม./วิ' });
label(nerve, T.nerve + 0.3, T.tower, 'สัญญาณประสาท', () => nerve.leadPulse.position.clone().add(V(0, 3.0, 0)), { len: 80 });

// ---------------- 8. TOWER: OCEAN SALT = 40-STORY BUILDING ----------------
const tRise0 = capT('มาปูบนบก') - 0.1;
const tRise1 = capT('ทั่วทั้งโลก') + 0.1;
const tower = (() => {
  const s = toonScene('#DBE4D3', V(0, 0, 0), 110);

  // Subtle grass patch under the building
  at(rbox(56, 0.5, 40, 0.25, '#B7D49A', { ol: 0, cast: false }), 0, 0.25, 0, s);

  // 40-story toon office skyscraper on left-center (height 40)
  const bldg = new THREE.Group();
  bldg.position.set(-10, 0.5, 0);
  at(rbox(10, 40, 10, 0.4, '#EEF2F7', { ol: 2.8 }), 0, 20, 0, bldg);
  // Banded windows across 4 faces
  for (let fl = 2; fl <= 38; fl += 3.2) {
    for (const [ox, oz, ry] of [[0, 5.06, 0], [0, -5.06, 0], [5.06, 0, Math.PI / 2], [-5.06, 0, Math.PI / 2]]) {
      const wn = mk(new THREE.BoxGeometry(7.6, 1.5, 0.2), '#4D94C9', { ol: 0, cast: false });
      wn.position.set(ox, fl, oz);
      wn.rotation.y = ry;
      bldg.add(wn);
    }
  }
  // Rooftop mechanical room + antenna
  at(rbox(5.6, 2.6, 5.6, 0.25, '#CBD5E1', { ol: 2.2 }), 0, 41.3, 0, bldg);
  at(cyl(0.22, 0.28, 5.2, '#64748B', 10, { ol: 1.5 }), 0, 45.2, 0, bldg);
  s.add(bldg);

  // Miniature trees and tiny 2-story houses for scale
  for (const [tx, tz] of [[-21, 5], [-19, -8], [2, 10], [-2, -10], [23, 8]]) {
    const tr = new THREE.Group();
    at(cyl(0.35, 0.45, 2.2, '#8A5A3B', 8, { ol: 1.5 }), 0, 1.1, 0, tr);
    at(mk(new THREE.IcosahedronGeometry(2.1, 0), '#6DBB5A', { ol: 1.8, flat: true }), 0, 3.4, 0, tr);
    tr.position.set(tx, 0.5, tz);
    s.add(tr);
  }
  for (const [hx, hz, col] of [[-20, -1.5, '#F4C7A1'], [-16, 10, '#F6D98B']]) {
    const hs = new THREE.Group();
    at(rbox(4.2, 3.0, 3.6, 0.2, col, { ol: 2.0 }), 0, 1.5, 0, hs);
    at(rbox(4.6, 0.8, 4.0, 0.15, '#C9675A', { ol: 1.8 }), 0, 3.2, 0, hs);
    hs.position.set(hx, 0.5, hz);
    s.add(hs);
  }

  // Massive rising white salt plateau matching the 40-story skyscraper height
  const slabG = new THREE.Group();
  slabG.position.set(11.5, 0.5, 0);
  const slabBody = mk(new RoundedBoxGeometry(16, 40, 16, 3, 0.65), '#F7FAFD', { ol: 2.8 });
  slabBody.position.y = 20;
  slabG.add(slabBody);
  // Subtle crystal strata bands on side of slab
  for (const hy of [10, 20, 30]) {
    const band = mk(new THREE.BoxGeometry(16.15, 0.65, 16.15), '#DCEAF5', { ol: 0, cast: false });
    band.position.y = hy;
    slabG.add(band);
  }
  // Sparkling top crystals
  const r = rng(77);
  for (let i = 0; i < 8; i++) {
    const cb = saltCube(2.0 + r() * 2.2, '#FFFFFF', 2.0);
    cb.position.set((r() - 0.5) * 11, 41.0, (r() - 0.5) * 11);
    cb.rotation.set(r() * 0.2, r() * 2, r() * 0.2);
    slabG.add(cb);
  }
  s.add(slabG);

  const cam = newCam();
  let curH = 1;
  const update = t => {
    const k = eio(lin(t, tRise0, tRise1));
    const sy = lerp(0.05, 1.0, k);
    slabG.scale.set(1, sy, 1);
    curH = 0.5 + 40 * sy;
    camSet(cam, V(1, 33.5, 0), 0.42 + (t - T.tower) * 0.03, 0.62, push(275, t, T.tower, 0.016));
  };
  return { s, cam, update, zone: 0.25, getTopY: () => curH };
})();
cue('swish', tRise0, { dur: Math.max(0.6, tRise1 - tRise0), g: 0.75 });
cue('rumble', tRise0, { dur: Math.max(0.8, tRise1 - tRise0), g: 0.6 });
card({ t0: capT('ตึกสี่สิบชั้น') - 0.15, t1: T.phone, from: 0, to: 40, dur: 1.25, suffix: ' ชั้น', sub: 'เกลือทะเลทั้งโลก' });
label(tower, T.tower + 0.35, T.phone, 'ตึก 40 ชั้น', () => V(-10, 45.2, 0), { len: 42 });
label(tower, tRise0 + 0.5, T.phone, 'ชั้นเกลือ 166 ม.', () => V(11.5, tower.getTopY() + 1.5, 0), { len: 65 });

// ---------------- 9. PHONE PLAYING THIS CLIP + 1 TEASPOON SALT ----------------
const phone = (() => {
  const s = toonScene(DESK, V(0, 6, 0), 40);
  deskProps(s);
  const P = makePhone(s, { ry: -0.38 });
  P.pg.position.set(-4.5, 0, -1.0);

  // Silver teaspoon holding a neat conical white salt mound
  const spG = new THREE.Group();
  spG.position.set(7.8, 0.6, 3.2);
  spG.rotation.y = -0.35;
  // Bowl (flattened sphere + rim)
  const bowl = mk(new THREE.SphereGeometry(2.6, 22, 14), '#C8D0D8', { ol: 2.2 });
  bowl.scale.set(1.0, 0.32, 1.35);
  bowl.position.set(0, 0.7, 0);
  spG.add(bowl);
  // Handle
  const handle = capsule([0, 0.65, 2.8], [0, 1.15, 9.8], 0.48, '#C8D0D8', { ol: 2.0 });
  handle.scale.set(1.3, 0.45, 1.0);
  spG.add(handle);
  // Neat conical white mound of salt (1 tsp)
  const mound = mk(new THREE.ConeGeometry(2.2, 2.4, 18), '#FFFFFF', { ol: 1.8, flat: false });
  mound.position.set(0, 2.0, -0.1);
  spG.add(mound);
  // Gentle falling salt sparkles onto mound
  const specks = [];
  for (let i = 0; i < 10; i++) {
    const sp = mk(new THREE.BoxGeometry(0.32, 0.32, 0.32), '#FFFFFF', { ol: 0 });
    sp.userData.off = i * 0.1;
    sp.userData.x = (Math.sin(i * 5) * 0.7);
    sp.userData.z = (Math.cos(i * 3) * 0.7);
    spG.add(sp);
    specks.push(sp);
  }
  s.add(spG);

  const cam = newCam();
  const update = t => {
    micro.update(10 + (t - T.phone) * 0.8, P.rtCam, true);
    P.show(micro.s, P.rtCam);
    P.setProgress(lin(t, 0, END) * 0.92 + 0.05 * lin(t, T.phone, L[11]));
    specks.forEach(sp => {
      const u = ((t * 0.85 + sp.userData.off) % 1);
      sp.position.set(sp.userData.x * (1 - u * 0.4), lerp(8.5, 2.4, u * u), sp.userData.z * (1 - u * 0.4));
    });
    camSet(cam, V(1.5, 10.6, 1.2), -0.35, 0.66, push(126, t, T.phone, 0.018));
  };
  return { s, cam, update, zone: 0.25 };
})();
card({ t0: capT('สองพันมิลลิกรัม') - 0.25, t1: tOut, from: 0, to: 2000, dur: 1.05, suffix: ' มก.', sub: 'โซเดียมสูงสุด / วัน' });
label(phone, capT('หนึ่งช้อนชา') - 0.1, tOut, 'เกลือ 1 ช้อนชา', () => V(7.8, 3.8, 3.2), { len: 105 });
cue('blip', T.phone + 0.05);
cue('blip', T.phone + 0.22, { g: 0.7 });
cue('whoosh', tDive + 0.1, { dur: Z.tCross - tDive + 0.7 });
cue('whoosh', Z.tCrossOut - 1.3, { dur: 1.9, rev: 1 });

// ---------------- LAYERS ----------------
export function layers(t) {
  const zx = Z.inZoom(t) ? Z.xfade(t) : 1;
  if (t < tDive + 0.01 || (t < T.danger && zx <= 0)) return [[desk, 1]];
  if (t < T.danger && zx < 1) return [[desk, 1], [micro, zx]];
  if (t < T.danger) return [[micro, 1]];
  if (t < T.bond) return [[danger, 1]];
  if (t < T.furnace) return [[bond, 1]];
  if (t < T.water) return [[furnace, 1]];
  if (t < T.nerve) return [[water, 1]];
  if (t < T.tower) return [[nerve, 1]];
  if (t < T.phone) return [[tower, 1]];
  if (t < tOut) return [[phone, 1]];
  if (zx >= 1) return [[micro, 1]];
  return zx > 0 ? [[desk, 1], [micro, zx]] : [[desk, 1]];
}

// Crystal-ice translucent veil inside the scale-zoom transition
export function overlay(t, ls, g) {
  const m = ls.find(x => x[0] === micro);
  if (!Z.inZoom(t) || !m) return;
  const ta = Z.tint(t) * m[1];
  if (ta > 0.002) {
    g.globalAlpha = ta;
    g.fillStyle = '#E6F2FA';
    g.fillRect(0, 0, 1080, 1920);
  }
}

export function cover(v) {
  if (v === 0) {
    desk.update(0);
    camSet(desk.cam, V(0.9, 23.2, 1.6), 0.62, 0.74, 33);
    return [desk.s, desk.cam];
  }
  micro.update(tUnit1 + 0.4);
  camSet(micro.cam, V(0, 20, 0), 0.62, 0.84, 215);
  return [micro.s, micro.cam];
}
