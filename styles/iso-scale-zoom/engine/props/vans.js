// vans.js - toy delivery van carrying a stack of crates, and a small isometric street (road, kerbs, lane dashes, toy buildings,
// low-poly trees) for "X is like a delivery van" metaphor scenes.
import * as THREE from 'three';
import { rng } from '/core.js';
import { mk, at, rbox, cyl } from '/toon.js';
export function van(c, crate, cargo = 6) {
  const v = new THREE.Group(); at(rbox(6.2, 2.6, 3.0, 0.45, c), 0, 2.0, 0, v); at(rbox(2.4, 2.2, 2.9, 0.5, c), 3.9, 2.0, 0, v);
  at(rbox(1.2, 1.2, 2.95, 0.3, '#2E4A6B'), 4.4, 2.55, 0, v); const wl = [];
  for (const [x, z] of [[-1.8, 1.45], [-1.8, -1.45], [3.4, 1.45], [3.4, -1.45]]) { const w = mk(new THREE.CylinderGeometry(0.85, 0.85, 0.6, 14), '#26262b'); w.rotation.x = Math.PI / 2; at(w, x, 0.85, z, v); wl.push(w); }
  if (crate) { const st = new THREE.Group(); for (let i = 0; i < cargo; i++) { const cc = crate(1.05); cc.position.set(-2.1 + (i % 3) * 1.15, 3.85 + Math.floor(i / 3) * 1.1, (i % 2 ? .3 : -.3)); cc.rotation.y = (i % 3 - 1) * .1; st.add(cc); } v.add(st); }
  v.userData.w = wl; return v;
}
// drive a van: x position along the road + wheel spin + tiny bounce
export function driveVan(v, x, z, t, i = 0) { v.position.set(x, 0.05 * Math.abs(Math.sin(t * 9 + i)), z); v.userData.w.forEach(w => w.rotation.y = -x / 0.85); }
// street along x: road width 13, kerbs at z +-8.3, buildings x0..x1 both sides (seeded)
export function street(s, o = {}) {
  const { seed = 11, x0 = -160, x1 = 220, cols = ['#F2E3C6', '#F4C7A1', '#BFD8EA', '#F6D98B', '#E9B9B0'] } = o;
  const rd = mk(new THREE.BoxGeometry(900, 0.4, 13), '#6E7277', { ol: 0 }); rd.position.y = 0.2; s.add(rd);
  for (const z of [-8.3, 8.3]) { const sw = mk(new THREE.BoxGeometry(900, 0.8, 3.6), '#E2DBCC', { ol: 2 }); sw.position.set(0, 0.4, z); s.add(sw); }
  for (let x = -300; x < 300; x += 7) { const ds = mk(new THREE.BoxGeometry(3.2, 0.05, 0.45), '#F7F3E8', { ol: 0, cast: false }); ds.position.set(x, 0.43, 0); s.add(ds); }
  const r = rng(seed);
  for (let x = x0; x < x1; x += 13 + r() * 4) for (const side of [-1, 1]) {
    if (r() < 0.3) { const tr = new THREE.Group(); at(cyl(0.45, 0.6, 3, '#8A5A3B', 8), 0, 1.5, 0, tr); at(mk(new THREE.IcosahedronGeometry(2.8, 0), '#6DBB5A', { flat: true }), 0, 4.6, 0, tr); tr.position.set(x, 0, side * (14 + r() * 3) + (side > 0 ? 4 : 0)); s.add(tr); continue; }
    const w = 8 + r() * 3, h = 6 + r() * 7, dd = 7 + r() * 3, b = new THREE.Group(); at(rbox(w, h, dd, 0.3, cols[(r() * 5) | 0]), 0, h / 2, 0, b); at(rbox(w + .6, 0.6, dd + .6, 0.2, '#C9675A'), 0, h + .3, 0, b);
    for (let wy = 2.2; wy < h - 1; wy += 2.6) for (let wx = -w / 2 + 1.6; wx < w / 2 - 1; wx += 2.4) { const wn = mk(new THREE.BoxGeometry(1.2, 1.4, 0.2), '#3E6688', { ol: 1.5 }); wn.position.set(wx, wy, -side * (dd / 2 + 0.05)); b.add(wn); }
    b.position.set(x, 0, side * (11.5 + dd / 2 + 1) + (side > 0 ? 8 : 0)); s.add(b);
  }
}
