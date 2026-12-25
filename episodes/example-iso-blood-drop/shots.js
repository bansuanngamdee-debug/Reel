// เลือดหนึ่งหยด v2 - the worked example. Every time is tied to the VO (L[i] = line starts, capT('word') = caption starts).
// Scenes: desk + pointing hand + tiny drop -> ONE continuous scale-zoom into the drop (cells start as dots) -> hair -> one disc +
// O2 crates -> METAPHOR delivery-van street -> capillary single file -> globe wrap -> body map loop -> ageing cell + spleen ->
// bone-marrow factory -> phone playing this clip -> the same zoom reversed back to the fingertip (= first frame, loops).
import * as THREE from 'three';
import { L, END, SS, capT, cue, CUT, ST, V, cl, lin, lerp, eo, eio, rng } from '/core.js';
import { mk, at, rbox, cyl, capsule, toon, ground, lights, toonScene, smoothGeo } from '/toon.js';
import { camSet, newCam, push, makeScaleZoom } from '/camera.js';
import { label } from '/labels.js';
import { card, tag } from '/counters.js';
import { makeHand } from '/props/hand.js';
import { makeDrop } from '/props/drop.js';
import { deskProps, DESK } from '/props/desk.js';
import { DISC, DISC_LO, discGeo, cellField, hairStrand, whiteCell, platelets, RED, RED2, RED_ALT } from '/props/cells.js';
import { makeCrateKit } from '/props/crate.js';
import { van, driveVan, street } from '/props/vans.js';
import { glass, glassTube } from '/props/capillary.js';
import { makeGlobe } from '/props/globe.js';
import { makeBodyMap } from '/props/bodymap.js';
import { makeBoneFactory } from '/props/bone.js';
import { makePhone } from '/props/phone.js';

// ---------- beat times ----------
const tDive = L[2] + 0.05;                        // "ลองซูมเข้าไปดู"
const tOut = CUT(L[11]);                          // last line: reverse zoom
const T = { disc: CUT(L[4]), road: CUT(capT('แต่ละเม็ดคือ')), cap: CUT(L[5]), globe: CUT(L[6]), body: CUT(L[7]), spleen: CUT(L[8]), bone: CUT(L[9]), phone: CUT(L[10]) };
const crate = makeCrateKit({ main: 'O', sub: '2' });

// ---------- ONE continuous scale-zoom (desk -> inside the drop -> desk) ----------
const Z = makeScaleZoom({ D0: 30, pushK: 0.016, DX: 0.6, MD0: 2400, MD1: 250, tDive, tZ1: T.disc, tOut, tBack: capT('บนปลายนิ้วเรา') - 0.05, END });
const tCells = Z.tAtZ(Z.Z_X + Math.log(Z.MD0 / 1050), tDive, T.disc);   // cells clearly read as cells (micro d ~1050)
const tH0 = Math.max(tCells, capT('เส้นผม') + 0.15), tH1 = tH0 + 0.6;   // the hair drops in only after that

// ---------------- DESK + HAND (pointing up) + SMALL DROP ----------------
const hand = makeHand({ pos: V(0.6, 16.4, 1.0), ry: 0.18, scale: 0.62 });
const DROP = hand.pad, DROP_R = 0.27 * hand.scale;   // drop ~1/3 of the fingertip width (real proportion)
const desk = (() => {
  const s = toonScene(DESK, V(0, 8, 0), 40); deskProps(s); s.add(hand.group);
  makeDrop(s, DROP, hand.padN, DROP_R, RED);
  const cam = newCam(), TG = V(0.9, 21.6, 1.6);
  const update = t => { const z = Z.zoomZ(t), tg = TG.clone().lerp(DROP, eio(lin(z, Z.zD, Z.zD + 1.9))); camSet(cam, tg, 0.62, 0.74, Z.D0 * Math.exp(-z)); };
  return { s, cam, update, zone: .25 };
})();
label(desk, 0.7, tDive, 'เลือด 1 หยด', () => DROP.clone().add(V(0, DROP_R * 1.6, 0)), { len: 150 });
card({ t0: capT('ราวสองร้อย') - 0.1, t1: tDive + 0.5, from: 0, to: 250000000, dur: 1.4, sub: 'เม็ดเลือดแดง' });

// ---------------- MICRO FIELD (inside the drop) ----------------
const HAIR_DIR = V(Math.cos(0.42), 0, -Math.sin(0.42)), HAIR_C = V(-6, 9.2, -14);
const distHair = p => { const v = p.clone().sub(HAIR_C); v.y = 0; return v.clone().sub(HAIR_DIR.clone().multiplyScalar(v.dot(HAIR_DIR))).length(); };
const micro = (() => {
  const s = toonScene('#F4E3A8', V(0, 0, 0), 160, [-0.5, 1, 0.6], 1.2, 1.7);
  const SPECIAL = V(3, 0, 7);
  const { olm, r } = cellField(s, { seed: 7, strip: distHair, stripIn: 9.4, stripFill: 11, special: SPECIAL, colors: [RED, RED_ALT] });
  const sp = mk(DISC, RED, { ol: 2.5 }); sp.position.set(SPECIAL.x, 0.75, SPECIAL.z); sp.rotation.set(0.35, 0, 0.2); s.add(sp);
  const hg = new THREE.Group(); hg.add(hairStrand(420, 9.2)); hg.position.copy(HAIR_C); hg.rotation.y = 0.42; s.add(hg);
  whiteCell(s, V(-26, 3.2, 20));
  platelets(s, r, 26, 120, p => distHair(p) >= 10);
  const cam = newCam(), TG = V(-13, 0, -31);
  const update = (t, c = cam, phone = false) => {
    let d, el = 0.9, az = 0.55 + t * 0.006, tg = TG.clone();
    const hk = phone || t >= tOut ? 1 : eo(lin(t, tH0, tH1)); hg.position.y = HAIR_C.y + 190 * (1 - hk); hg.visible = hk > 0;   // hair drops in (eased, no bounce)
    if (phone) { d = 150 - 3 * (t % 8); }
    else { const z = Z.zoomZ(t); d = Z.microD(t); el = lerp(1.42, 0.9, eio(lin(z, Z.Z_X - 0.3, Z.Z_E))); }
    camSet(c, tg, az, el, d);
    olm.uniforms.px.value = SS * cl(2.2 * 260 / d, 0.0, 2.2) * (phone ? 1 : 1 - lin(d, 650, 1300));   // outlines fade in as cells grow (dots have none)
  };
  return { s, cam, update, zone: .25, SPECIAL: sp.position };
})();
label(micro, tH1 - 0.05, CUT(L[4]), 'เส้นผม', () => HAIR_C.clone().add(HAIR_DIR.clone().multiplyScalar(-4)).add(V(0, 9.4, 0)), { len: 130 });
label(micro, capT('ใหญ่กว่า') + 0.45, CUT(L[4]), 'เม็ดเลือดแดง', () => micro.SPECIAL.clone().add(V(0, 0.4, 0)), { len: 110 });

// ---------------- ONE DISC + O2 CRATES ----------------
const tCr = capT('เหมือนโดนัท') - 0.15;
const discClose = (() => {
  const s = toonScene('#F4E3A8', V(0, 0, 0), 40, [-1, 0.7, 0.3], 1.0, 2.1);
  const d = mk(DISC, RED, { ol: 3.5 }); d.scale.setScalar(6); d.position.set(0, 0.6 * 6 * 0.42, 0); s.add(d);
  const r = rng(3); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + r(), rr = 15 + r() * 14; const m = mk(DISC, i % 2 ? RED : RED_ALT, { ol: 3 }); m.scale.setScalar(6); m.position.set(Math.cos(a) * rr, 2, Math.sin(a) * rr); m.rotation.set(r() * .6, r() * 3, r() * .6); s.add(m); }
  const cr = [], slots = [[-0.75, 0, -0.75], [0.75, 0, -0.75], [-0.75, 0, 0.75], [0.75, 0, 0.75], [0, 1.3, -0.4], [0, 1.3, 0.75], [0, 2.6, 0.15]];
  slots.forEach((sl, i) => { const c = crate(1.6); c.userData.sl = V(sl[0] * 1.6, 2.2 + sl[1] * 1.28, sl[2] * 1.6); c.userData.t = tCr + i * 0.12; c.rotation.y = 0.15 * (i % 3 - 1); s.add(c); cr.push(c); cue('tok', c.userData.t + 0.28, { g: 0.9 - i * 0.03 }); });
  const cam = newCam();
  const update = t => {
    cr.forEach(c => { const k = lin(t, c.userData.t, c.userData.t + 0.28); c.visible = t >= c.userData.t; c.position.copy(c.userData.sl).add(V(0, 9 * (1 - eo(k)) - (k >= 1 ? 0.12 * Math.sin(Math.min(1, (t - c.userData.t - .28) / .15) * Math.PI) : 0), 0)); });
    d.rotation.y = t * 0.15; camSet(cam, V(0, 1.5, 0), 0.5, 0.95, push(120, t, T.disc, 0.035));
  };
  return { s, cam, update, zone: .25 };
})();
label(discClose, T.disc + 0.35, T.road, 'เม็ดเลือดแดง', () => V(-3.6, 2.6, 3.4), { len: 120 });

// ---------------- METAPHOR: delivery street ----------------
const road = (() => {
  const s = toonScene('#A9CF8F', V(0, 0, 0), 90); street(s, { seed: 11 });
  const vans = []; const vc = ['#D63A3A', '#C8323C', '#E04848'];
  for (let i = 0; i < 9; i++) { const v = van(vc[i % 3], crate); v.userData.x0 = -60 + i * 15 + (i % 2) * 5; v.userData.z = i % 2 ? -3.1 : 3.1; s.add(v); vans.push(v); }
  const cam = newCam();
  const update = t => { vans.forEach((v, i) => driveVan(v, v.userData.x0 + 7.5 * (t - T.road), v.userData.z, t, i));
    camSet(cam, V(-2 + 6.9 * (t - T.road), 0, -5), 0.7, 0.78, push(105, t, T.road, 0.02)); };
  return { s, cam, update, zone: .25, vans };
})();
label(road, T.road + 0.35, T.cap, 'เม็ดเลือดแดง', () => road.vans[3].position.clone().add(V(4, 3.4, 0)), { len: 120 });
label(road, capT('ที่ขนออกซิเจน') + 0.15, T.cap, 'ออกซิเจน', () => road.vans[4].position.clone().add(V(-1, 6.2, 0)), { len: 120 });
cue('putt', T.road, { dur: T.cap - T.road });

// ---------------- CAPILLARY (single file) ----------------
const capS = (() => {
  const s = toonScene('#F3CBB9', V(0, 0, 0), 70);
  const r = rng(5); for (let i = 0; i < 140; i++) { const m = mk(new THREE.SphereGeometry(1, 16, 10), r() < .5 ? '#EEB6A6' : '#F0BFAE', { ol: 1.5 }); const sc = 3 + r() * 3; m.scale.set(sc, sc * .28, sc * (0.8 + r() * .4)); m.position.set((r() - .5) * 220, 0, (r() - .5) * 160); if (Math.abs(m.position.z - 4) < 7 || Math.abs(m.position.z - 16) < 5 || Math.abs(m.position.z + 7) < 5) continue; s.add(m); }
  const Y = 3.4;
  s.add(glass(new THREE.TubeGeometry(new THREE.LineCurve3(V(-140, Y, 6), V(-30, Y, 6)), 40, 3.3, 32, false)));
  const fun = glass(new THREE.CylinderGeometry(3.3, 1.25, 6, 32, 1, true)); fun.rotation.z = Math.PI / 2; fun.position.set(-27, Y, 6); s.add(fun);
  const curves = [new THREE.CatmullRomCurve3([V(-24, Y, 6), V(-12, Y, 4.5), V(0, Y, 1), V(12, Y, 4), V(24, Y, 8), V(38, Y, 4), V(60, Y, 0), V(100, Y, 3)], false, 'centripetal'),
    new THREE.CatmullRomCurve3([V(-70, 2.6, 19), V(-40, 2.6, 15), V(-15, 2.6, 18), V(8, 2.6, 14), V(30, 2.6, 19), V(70, 2.6, 16)], false, 'centripetal'),
    new THREE.CatmullRomCurve3([V(-70, 2.6, -9), V(-38, 2.6, -6), V(-10, 2.6, -9), V(16, 2.6, -5), V(44, 2.6, -9), V(80, 2.6, -6)], false, 'centripetal')];
  curves.forEach(c => s.add(glassTube(c, 1.25)));
  const discs = [], v = 6.5, SP = 3.0, q0 = 10, sJ = 0;
  curves.forEach((c, ci) => { for (let i = 0; i < 34; i++) { const m = mk(DISC, i % 3 ? RED : RED_ALT, { ol: 2.5 }); s.add(m); discs.push(m); m.userData = { ...m.userData, ci, i, off: V(0, (r() - .5) * 3.2, (r() - .5) * 3.2), rot: r() * 6, len: c.getLength(), ph: r() * SP }; } });
  for (let i = 0; i < 34; i++) { const tt = T.cap + (i * SP - q0) / v; if (tt > T.cap + 0.2 && tt < T.globe - 0.1) cue('squish', tt, { g: 0.6 + 0.3 * ((i * 7) % 3) / 2 }); }
  const cam = newCam(), up = V(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();
  const update = t => {
    discs.forEach(m => { const { ci, i, off, rot, len } = m.userData; const c = curves[ci];
      const q = ci ? (m.userData.ph + 110 + v * 0.9 * (t - T.cap) - i * SP * 1.4) : (q0 + v * (t - T.cap) - i * SP);
      if (!ci && q < sJ) { const k = cl((sJ - q) / 8); const x = -30 + q * 0.4; const o = off.clone().multiplyScalar(k); m.position.set(x, Y + o.y * 0.6, 6 + o.z);
        m.scale.setScalar(1.35); m.quaternion.setFromEuler(new THREE.Euler(rot + t * 1.5, rot, 0.6)); m.visible = true; return; }
      if (ci && (q < 0 || q > len)) { m.visible = false; return; } m.visible = true;
      const u = cl(q / len, 0, 1); const p = c.getPointAt(u), tg = c.getTangentAt(u); m.position.copy(p); Q.setFromUnitVectors(up, tg); Q2.setFromAxisAngle(V(1, 0, 0), 0.55); Q3.setFromAxisAngle(up, t * 1.5 + i);
      m.quaternion.copy(Q).multiply(Q2).multiply(Q3); const sq = ci ? 1 : cl(q / 3); m.scale.set(lerp(1.35, 0.95, sq), lerp(1.35, 1.4, sq), lerp(1.35, 0.95, sq)); });
    camSet(cam, V(-12 + 2.6 * (t - T.cap), 3.4, 7), 0.42, 0.85, push(80, t, T.cap, 0.025));
  };
  return { s, cam, update, zone: .25, capC: curves[0] };
})();
label(capS, T.cap + 0.4, T.globe, 'เส้นเลือดฝอย', () => capS.capC.getPointAt(cl(0.1 + 0.03 * (ST.now - T.cap), 0, 1)).add(V(0, 1.3, 0)), { len: 130 });

// ---------------- GLOBE (2.5 wraps) ----------------
const tWrap0 = capT('พันรอบโลก') - 0.6, tWrap1 = T.body - 0.5;
const globe = (() => {
  const s = toonScene('#DCD3C4', V(0, 10, 0), 40); const G = makeGlobe(s, { turns: 2.5, line: RED, head: RED2 });
  const cam = newCam();
  const update = t => { G.spin.rotation.y = 0.45 * (t - T.globe); G.setWrap(eio(lin(t, tWrap0, tWrap1)), t > tWrap0); camSet(cam, V(0, 16.5, 0), 0.5, 0.62, push(108, t, T.globe, 0.022)); };
  return { s, cam, update, zone: .25, tip: G.tip };
})();
card({ t0: capT('จะยาวราว') - 0.05, t1: T.body, from: 0, to: 100000, dur: 1.3, suffix: ' กม.', sub: 'เส้นเลือดทั้งตัว' });
label(globe, tWrap1 - 0.05, T.body, '2.5 รอบ', () => globe.tip(), { len: 110 });
cue('swish', tWrap0, { dur: tWrap1 - tWrap0 });

// ---------------- BODY MAP (one lap ~1 min) ----------------
const tRun0 = capT('วิ่งครบรอบ') - 0.1, tRun1 = T.spleen - 0.35;
const body = (() => {
  const s = toonScene('#BFE0D8', V(0, 0, 8), 50); const B = makeBodyMap(s);
  const cam = newCam();
  const update = t => {
    B.setDraw(eo(lin(t, T.body, T.body + 0.7))); B.beat(t - T.body);
    const u = lin(t, tRun0, tRun1), on = t > tRun0 - 0.05 && t < tRun1 + 0.6; B.setRunner(eio(u) % 1, on, on && u > 0 && u < 1);
    camSet(cam, V(0, 0, -8), 0.22, 1.05, push(150, t, T.body, 0.022));
  };
  return { s, cam, update, zone: .25, heart: B.heart };
})();
label(body, T.body + 0.3, T.spleen, 'หัวใจ', () => body.heart.position.clone().add(V(0, 1, 0)), { len: 120 });
tag({ t0: capT('ในเวลา') - 0.1, t1: T.spleen, text: t => { const k = lin(t, tRun0, tRun1); return k < 1 ? `0:${String(Math.floor(k * 60)).padStart(2, '0')}` : '≈ 1 นาที'; } });
cue('zip', tRun0, { dur: tRun1 - tRun0 }); cue('ticks', capT('ในเวลา'), { dur: tRun1 - capT('ในเวลา'), rate: 6 }); cue('ding', tRun1 + 0.05);
for (let tb = T.body + 0.15; tb < T.spleen; tb += 0.8) cue('thump', tb, { g: 0.6 });

// ---------------- AGEING CELL + SPLEEN (episode-specific organ) ----------------
const tAge0 = T.spleen + 0.2, tAge1 = capT('จนสึก') + 0.35, tRoll2 = capT('แล้วถูกเก็บ') - 0.1;
const spleen = (() => {
  const s = toonScene('#F3D2C2', V(0, 0, 0), 50);
  const AZ = -0.35, fwd = V(-Math.sin(AZ), 0, -Math.cos(AZ)), dirR = fwd.clone().applyAxisAngle(V(0, 1, 0), -0.75), P0 = V(-6, 0, 10), DIST = 15;
  const SPC = P0.clone().add(dirR.clone().multiplyScalar(DIST + 6.5));
  const sg = new THREE.SphereGeometry(1, 48, 32), pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) { let x = pa.getX(i) * 8.5, y = pa.getY(i) * 4.4, z = pa.getZ(i) * 5.2; z -= 0.055 * x * x - 2; pa.setXYZ(i, x, y, z); } sg.computeVertexNormals();
  const sp = mk(sg, '#8B5FBF', { ol: 3.5 }); const spg = new THREE.Group(); spg.add(sp); spg.position.copy(SPC).setY(3.6); spg.rotation.y = Math.atan2(dirR.x, dirR.z) + Math.PI; s.add(spg);
  const fx = (a, b) => SPC.clone().add(dirR.clone().multiplyScalar(a)).add(V(-dirR.z, 0, dirR.x).multiplyScalar(b));
  const vin = new THREE.CatmullRomCurve3([fx(80, -20).setY(2), fx(40, -10).setY(2.5), fx(14, -4).setY(3), fx(1, -0.6).setY(3.6)]); s.add(mk(new THREE.TubeGeometry(vin, 40, 1.3, 14), '#B23240', { ol: 2.5 }));
  const vout = new THREE.CatmullRomCurve3([fx(80, 18).setY(2), fx(40, 9).setY(2.5), fx(14, 4).setY(3), fx(1, 0.9).setY(3.6)]); s.add(mk(new THREE.TubeGeometry(vout, 40, 1.2, 14), '#5C7FC4', { ol: 2.5 }));
  const r = rng(9); for (let i = 0; i < 12; i++) { const m = mk(DISC, RED, { ol: 2.5 }); m.scale.setScalar(2.2); const a = r() * DIST, b = (r() > .5 ? 1 : -1) * (6 + r() * 9); m.position.copy(P0).add(dirR.clone().multiplyScalar(a - 6)).add(V(-dirR.z, 0, dirR.x).multiplyScalar(b)).setY(0.75); m.rotation.set(r() * .4, r() * 3, r() * .4); s.add(m); }
  const yawG = new THREE.Group(); yawG.position.copy(P0); yawG.rotation.y = Math.atan2(-dirR.z, dirR.x); s.add(yawG);
  const roll = new THREE.Group(); yawG.add(roll); const dm = mk(DISC, RED, { ol: 3 }); const inner = new THREE.Group(); inner.rotation.x = Math.PI / 2; inner.add(dm); roll.add(inner);
  const cache = {}, colA = new THREE.Color(RED), colB = new THREE.Color('#E8B0A8');
  const RR = 2.6, xAt = t => { let x = 1.5 * (t - T.spleen); if (t > tRoll2) x += 7 * Math.pow(t - tRoll2, 1.35); return x; };
  const tSw = (() => { for (let t = tRoll2; t < T.bone; t += 0.01) if (xAt(t) > DIST) return t; return T.bone; })();
  cue('gulp', tSw + 0.1); cue('ticks', tAge0, { dur: capT('นานราว') + 1.0 - tAge0, rate: 14 }); cue('rumble', T.spleen, { dur: tSw - T.spleen });
  const cam = newCam();
  const update = t => {
    const a = eio(lin(t, tAge0, tAge1)); const key = Math.round(a * 20);
    if (!cache[key]) cache[key] = key ? discGeo(14, 40, key / 20, 2) : DISC;          // ageing: paler + wrinkled
    if (dm.geometry !== cache[key]) { dm.geometry = cache[key]; dm.userData.ol.geometry = smoothGeo(cache[key]); }
    dm.material.color.copy(colA).lerp(colB, a);
    const x = xAt(t), sw = 1 - eo(lin(x, DIST - 1, DIST + 2)); const sc = RR * (1 - 0.12 * a) * sw; roll.visible = sw > 0.01;
    roll.position.set(x, sc * 0.98, 0); roll.rotation.z = -x / RR; inner.scale.setScalar(sc);
    const gp = lin(t, tSw, tSw + 0.45); spg.scale.setScalar(1 + 0.09 * Math.sin(gp * Math.PI) * (gp < 1 ? 1 : 0));
    const tg = P0.clone().add(dirR.clone().multiplyScalar(lerp(17, 20.5, lin(t, T.spleen, T.bone)))).setY(2);
    camSet(cam, tg, AZ, 0.8, push(125, t, T.spleen, 0.02));
  };
  return { s, cam, update, zone: .25, spg };
})();
tag({ t0: T.spleen + 0.1, t1: T.bone, text: t => `วันที่ ${Math.round(lerp(1, 120, eio(lin(t, tAge0, capT('นานราว') + 1.0))))}`, minText: 'วันที่ 120' });
label(spleen, tRoll2 + 0.3, T.bone, 'ม้าม', () => spleen.spg.position.clone().add(V(0, 4.4, 0)), { len: 120 });

// ---------------- BONE-MARROW FACTORY ----------------
const bone = (() => {
  const s = toonScene('#CDD7E2', V(0, 0, 0), 60);
  const F = makeBoneFactory(s, { item: () => mk(DISC, RED, { ol: 2.5 }), every: 0.5, speed: 5 });
  for (let tb = T.bone + 0.2; tb < T.phone; tb += F.every * 2) cue('clunk', tb, { g: 0.7 });
  cue('factory', T.bone, { dur: T.phone - T.bone });
  const cam = newCam();
  const update = t => { F.update(t - T.bone + 6, t); camSet(cam, V(-2, 2, 4), 1.3, 0.82, push(100, t, T.bone, 0.022)); };
  return { s, cam, update, zone: .25 };
})();
label(bone, T.bone + 0.35, T.phone, 'ไขกระดูก', () => V(9, 4.3, 0.5), { len: 120 });
card({ t0: capT('วินาทีละราว') - 0.05, t1: T.phone, from: 0, to: 2000000, dur: 1.2, sub: 'เม็ด / วินาที' });

// ---------------- PHONE PLAYING THIS CLIP ----------------
const phone = (() => {
  const s = toonScene(DESK, V(0, 6, 0), 40); deskProps(s); const P = makePhone(s);
  const cam = newCam();
  const update = t => {
    micro.update(10 + (t - T.phone) * 0.8, P.rtCam, true); P.show(micro.s, P.rtCam);
    P.setProgress(lin(t, 0, END) * 0.92 + 0.05 * lin(t, T.phone, L[11]));
    camSet(cam, V(0, 10.5, 0), -0.45, 0.62, push(78, t, T.phone, 0.02));
  };
  return { s, cam, update, zone: .25 };
})();
card({ t0: T.phone + 0.35, t1: tOut, from: 0, to: 120000000, dur: capT('กว่าร้อยล้าน') + 0.6 - T.phone - 0.45, sub: 'เม็ดใหม่', ease: 'lin' });
cue('blip', T.phone + 0.05); cue('blip', T.phone + 0.22, { g: 0.7 });
cue('whoosh', tDive + 0.1, { dur: Z.tCross - tDive + 0.7 }); cue('whoosh', Z.tCrossOut - 1.3, { dur: 1.9, rev: 1 });

// ---------------- LAYERS ----------------
export function layers(t) {
  const zx = Z.inZoom(t) ? Z.xfade(t) : 1;
  if (t < tDive + 0.01 || (t < T.disc && zx <= 0)) return [[desk, 1]];
  if (t < T.disc && zx < 1) return [[desk, 1], [micro, zx]];
  if (t < T.disc) return [[micro, 1]];
  if (t < T.road) return [[discClose, 1]];
  if (t < T.cap) return [[road, 1]];
  if (t < T.globe) return [[capS, 1]];
  if (t < T.body) return [[globe, 1]];
  if (t < T.spleen) return [[body, 1]];
  if (t < T.bone) return [[spleen, 1]];
  if (t < T.phone) return [[bone, 1]];
  if (t < tOut) return [[phone, 1]];
  if (zx >= 1) return [[micro, 1]];
  return zx > 0 ? [[desk, 1], [micro, zx]] : [[desk, 1]];
}
// drop-red veil over the cell field while the camera passes through the drop surface
export function overlay(t, ls, g) {
  const m = ls.find(x => x[0] === micro); if (!Z.inZoom(t) || !m) return;
  const ta = Z.tint(t) * m[1]; if (ta > 0.002) { g.globalAlpha = ta; g.fillStyle = '#B8202E'; g.fillRect(0, 0, 1080, 1920); }
}
export function cover(v) {
  if (v === 0) { desk.update(0); camSet(desk.cam, V(0.9, 22.8, 1.6), 0.62, 0.74, 33); return [desk.s, desk.cam]; }
  micro.update(12); camSet(micro.cam, V(-10, 0, -24), 0.6, 0.9, 170); return [micro.s, micro.cam];
}
