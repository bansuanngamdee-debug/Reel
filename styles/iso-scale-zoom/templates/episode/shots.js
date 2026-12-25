// TEMPLATE episode - the smallest complete scale-zoom short. Copy (tools/new_episode.sh), then replace scenes / words / colours.
// Beats (5 placeholder lines): L0 hook on the macro object -> L1 card -> L2 "ลองซูมเข้าไปดู" = the dive -> L3 metaphor scene (globe)
// -> L4 the same zoom reversed back to the first frame (loop). Times are tied to words with capT('...') and line starts L[i].
// Renders before any VO exists: python3 tools/draft_tl.py <ep> (placeholder timeline), then tools/stills.sh for a look test.
import * as THREE from 'three';
import { L, END, SS, capT, cue, CUT, V, cl, lin, lerp, eo, eio } from '/core.js';
import { mk, toonScene } from '/toon.js';
import { camSet, newCam, push, makeScaleZoom } from '/camera.js';
import { label } from '/labels.js';
import { card, tag } from '/counters.js';
import { makeHand } from '/props/hand.js';
import { makeDrop } from '/props/drop.js';
import { deskProps, DESK } from '/props/desk.js';
import { cellField } from '/props/cells.js';
import { makeGlobe } from '/props/globe.js';

const WATER = '#4DA3E0', WATER2 = '#7CC3EE';
const tDive = L[2] + 0.05, tOut = CUT(L[4]);
const T = { globe: CUT(capT('ถ้าเอามาเรียง')) };   // the dive runs through 'ลองซูมเข้าไปดู' + 'ของเล็กๆ พวกนี้'

// ONE continuous scale-zoom. tZ1 = end of the dive (= next scene's cut), tBack = the word where the macro object is back.
const Z = makeScaleZoom({ D0: 30, pushK: 0.016, DX: 0.6, MD0: 2400, MD1: 250, tDive, tZ1: T.globe, tOut, tBack: capT('บนปลายนิ้วเรา') - 0.05, END });

// ---------------- MACRO: desk + pointing hand + a drop at REAL proportion ----------------
const hand = makeHand({ pos: V(0.6, 16.4, 1.0), ry: 0.18, scale: 0.62 });
const DROP_R = 0.27 * hand.scale;
const desk = (() => {
  const s = toonScene(DESK, V(0, 8, 0), 40); deskProps(s); s.add(hand.group);
  makeDrop(s, hand.pad, hand.padN, DROP_R, WATER);
  const cam = newCam(), TG = V(0.9, 21.6, 1.6);
  const update = t => { const z = Z.zoomZ(t); camSet(cam, TG.clone().lerp(hand.pad, eio(lin(z, Z.zD, Z.zD + 1.9))), 0.62, 0.74, Z.macroD(t)); };
  return { s, cam, update, zone: .25 };
})();
label(desk, 0.7, tDive, 'น้ำ 1 หยด', () => hand.pad.clone().add(V(0, DROP_R * 1.6, 0)), { len: 150 });
card({ t0: capT('มีของเล็กๆ') - 0.1, t1: tDive + 0.5, from: 0, to: 1000000, dur: 1.4, sub: 'ตัวเลขตัวอย่าง' });

// ---------------- MICRO: inside the drop (any small geometry; dots first, detail later) ----------------
const micro = (() => {
  const s = toonScene('#E6F3FA', V(0, 0, 0), 160, [-0.5, 1, 0.6], 1.2, 1.7);
  const geo = new THREE.IcosahedronGeometry(1, 1), far = new THREE.IcosahedronGeometry(1, 0);
  const { olm } = cellField(s, { seed: 3, colors: [WATER, WATER2], geo, geoFar: far });
  const hero = mk(new THREE.IcosahedronGeometry(1.4, 2), '#2F86C8', { ol: 2.5 }); hero.position.set(3, 1.4, 7); s.add(hero);
  const cam = newCam(), TG = V(-13, 0, -31);
  const update = t => {
    const z = Z.zoomZ(t), d = Z.microD(t), el = lerp(1.42, 0.9, eio(lin(z, Z.Z_X - 0.3, Z.Z_E)));
    camSet(cam, TG, 0.55 + t * 0.006, el, d);
    olm.uniforms.px.value = SS * cl(2.2 * 260 / d, 0.0, 2.2) * (1 - lin(d, 650, 1300));   // dots have no outline; outlines grow in
  };
  return { s, cam, update, zone: .25, hero };
})();
label(micro, capT('ของเล็กๆ พวกนี้') + 0.1, T.globe, 'ของเล็กๆ', () => micro.hero.position.clone().add(V(0, 1.2, 0)), { len: 120 });

// ---------------- METAPHOR: wraps around the Earth ----------------
const tW0 = capT('ยาวพันรอบโลก') - 0.4, tW1 = tOut - 0.4;
const globe = (() => {
  const s = toonScene('#DCD3C4', V(0, 10, 0), 40); const G = makeGlobe(s, { turns: 2, line: WATER, head: WATER2 });
  const cam = newCam();
  const update = t => { G.spin.rotation.y = 0.45 * (t - T.globe); G.setWrap(eio(lin(t, tW0, tW1)), t > tW0); camSet(cam, V(0, 16.5, 0), 0.5, 0.62, push(108, t, T.globe, 0.022)); };
  return { s, cam, update, zone: .25, tip: G.tip };
})();
tag({ t0: T.globe + 0.3, t1: tOut, text: t => `รอบที่ ${Math.max(1, Math.ceil(2 * eio(lin(t, tW0, tW1))))}`, minText: 'รอบที่ 2' });
cue('swish', tW0, { dur: tW1 - tW0 });
cue('whoosh', tDive + 0.1, { dur: Z.tCross - tDive + 0.7 }); cue('whoosh', Z.tCrossOut - 1.3, { dur: 1.9, rev: 1 });

// ---------------- LAYERS (base first; [scene, alpha]) ----------------
export function layers(t) {
  const zx = Z.inZoom(t) ? Z.xfade(t) : 1;
  if (t < T.globe) { if (t < tDive + 0.01 || zx <= 0) return [[desk, 1]]; return zx < 1 ? [[desk, 1], [micro, zx]] : [[micro, 1]]; }
  if (t < tOut) return [[globe, 1]];
  if (zx >= 1) return [[micro, 1]];
  return zx > 0 ? [[desk, 1], [micro, zx]] : [[desk, 1]];
}
// colour veil while the camera passes through the drop surface
export function overlay(t, ls, g) {
  const m = ls.find(x => x[0] === micro); if (!Z.inZoom(t) || !m) return;
  const a = Z.tint(t) * m[1]; if (a > 0.002) { g.globalAlpha = a; g.fillStyle = '#2C7FC0'; g.fillRect(0, 0, 1080, 1920); }
}
export function cover(v) {
  if (v === 0) { desk.update(0); camSet(desk.cam, V(0.9, 22.8, 1.6), 0.62, 0.74, 33); return [desk.s, desk.cam]; }
  micro.update(T.globe - 0.2); return [micro.s, micro.cam];
}
