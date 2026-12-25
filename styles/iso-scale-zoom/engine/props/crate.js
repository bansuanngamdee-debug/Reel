// crate.js - small cargo boxes with a printed symbol (O2 by default) - what the "delivery van" carries in a metaphor scene.
import * as THREE from 'three';
import { FONT } from '/core.js';
import { mk, toon } from '/toon.js';
export function crateTex(main = 'O', sub = '2', col = '#4DA3E0', edge = '#2f78b5') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 128, 128); x.strokeStyle = edge; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118); x.fillStyle = '#fff'; x.font = `700 62px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(main, sub ? 56 : 64, 66); if (sub) { x.font = `700 34px ${FONT}`; x.fillText(sub, 88, 84); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const G = new THREE.BoxGeometry(1, 1, 1);
// makeCrateKit({main, sub, col, light, dark}) -> crate(size) factory
export function makeCrateKit(o = {}) {
  const T = crateTex(o.main ?? 'O', o.sub ?? '2', o.col, o.edge);
  const mats = [toon('#fff', { map: T }), toon('#fff', { map: T }), toon(o.light || '#7cc0ee'), toon(o.dark || '#3b8bc8'), toon('#fff', { map: T }), toon('#fff', { map: T })];
  return (s = 1) => { const m = mk(G, mats, { ol: 2.5 }); m.scale.setScalar(s); return m; };
}
