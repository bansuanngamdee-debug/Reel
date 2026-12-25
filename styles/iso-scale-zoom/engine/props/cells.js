// cells.js - the MICRO world: red-blood-cell disc geometry (Evans-Fung biconcave profile, optional ageing wrinkles) and a dense
// instanced field that reads as tiny dots at the start of the scale-zoom and as cells at the end (no grid moire, no seams):
//   inner field (outlined, full detail)  +  fill under a keep-out strip (e.g. a hair that drops in later)  +  ring  +
//   wide low-poly outer field (no outline) out to outerR so the far view is a continuous dot field.
// Other topics: pass any small geometry (grain, bacterium, pixel ...) as geo / geoFar and your own colours.
import * as THREE from 'three';
import { V, rng } from '/core.js';
import { mk, toon, olMat, smoothGeo } from '/toon.js';
export const RED = '#C8323C', RED2 = '#E35A5A', RED3 = '#8E1E2A', RED_ALT = '#C02C37', BLUE = '#4DA3E0';
export function discGeo(n = 14, seg = 40, wr = 0, seed = 1) {
  const h = x => 0.72 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.11 + 2.25 * x * x - 1.3 * x ** 4);
  const P = []; for (let i = 0; i <= n; i++) { const x = Math.sin(i / n * Math.PI / 2); P.push([x, -h(x)]); } for (let i = n - 1; i >= 0; i--) { const x = Math.sin(i / n * Math.PI / 2); P.push([x, h(x)]); }
  const np = P.length, pos = [], idx = [];
  for (let j = 0; j <= seg; j++) { const ph = j / seg * Math.PI * 2;
    for (let i = 0; i < np; i++) { let [x, y] = P[i];
      if (wr > 0) { const k = Math.sin(Math.PI * Math.min(1, x)); x *= 1 + wr * (0.07 * Math.sin(6 * ph + seed) + 0.05 * Math.sin(11 * ph + 2 * seed)) * x; y = y * (1 - 0.25 * wr) + wr * 0.09 * k * Math.sin(7 * ph + i * 0.9 + seed) + wr * 0.05 * Math.sin(3 * ph) * x; }
      pos.push(x * Math.sin(ph), y, x * Math.cos(ph)); } }
  for (let j = 0; j < seg; j++) for (let i = 0; i < np - 1; i++) { const a = i + j * np, b = a + np, c = a + np + 1, d = a + 1; idx.push(a, b, d, c, d, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
export const DISC = discGeo(), DISC_LO = discGeo(7, 22);
// cellField(scene, o) -> { olm (outline material: animate olm.uniforms.px with distance), r (the field rng, keep using it for extras), count }
//  o.step grid spacing, o.R inner radius, o.outerR far radius, o.strip(p) = distance to a keep-out strip (default none),
//  o.stripIn / o.stripFill = strip half-widths for the inner field / the fill, o.special = spot kept empty for a hero mesh,
//  o.colors, o.geo / o.geoFar, o.seed / o.seeds.
export function cellField(s, o = {}) {
  const { seed = 7, seeds = [71, 72, 74, 73], step = 2.75, R = 135, Rgrid = 130, outerR = 620, ringR = 230, fillR = 126, innerEdge = 136,
    strip = () => 1e9, stripIn = 9.4, stripFill = 11, special = null, colors = [RED, RED_ALT], geo = DISC_LO, geoFar = discGeo(3, 9), olPx = 2 } = o;
  const r = rng(seed), list = [];
  for (let gx = -Rgrid; gx < Rgrid; gx += step) for (let gz = -Rgrid; gz < Rgrid; gz += step) {
    const p = V(gx + (r() - .5) * 1.6, 0, gz + (r() - .5) * 1.6); if (p.length() > R || strip(p) < stripIn) { r(); r(); continue; }
    if (r() < 0.12) continue; list.push(p);
  }
  const inst = new THREE.InstancedMesh(geo, toon('#ffffff'), list.length), olm = olMat(olPx, true), oli = new THREE.InstancedMesh(smoothGeo(geo), olm, list.length);
  inst.castShadow = true; inst.receiveShadow = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  list.forEach((p, i) => { if (special && p.distanceTo(special) < 3.2) p.y = -50; const tilt = r() * 0.7; e.set(tilt * Math.cos(r() * 6.28), r() * 6.28, tilt * Math.sin(r() * 6.28)); q.setFromEuler(e);
    M.compose(V(p.x, p.y + 0.3 + Math.sin(tilt) * 0.95, p.z), q, V(1, 1, 1)); inst.setMatrixAt(i, M); oli.setMatrixAt(i, M); col.set(r() < .5 ? colors[0] : colors[1]).offsetHSL(0, 0, (r() - .5) * .05); inst.setColorAt(i, col); });
  s.add(inst, oli);
  const gap = [], outer = [], ring = [], HS = step, hash = new Map(), key = (x, z) => Math.floor(x / HS) + ',' + Math.floor(z / HS);
  list.forEach(p => { const k = key(p.x, p.z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p); });
  const near = (p, rad) => { const cx = Math.floor(p.x / HS), cz = Math.floor(p.z / HS); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of hash.get((cx + i) + ',' + (cz + j)) || []) if (Math.hypot(o.x - p.x, o.z - p.z) < rad) return true; return false; };
  const r3 = rng(seeds[0]), RO = outerR; for (let gx = -RO; gx < RO; gx += step) for (let gz = -RO; gz < RO; gz += step) { const p = V(gx + (r3() - .5) * step, 0, gz + (r3() - .5) * step), l = p.length(); const drop = r3() < 0.12; if (drop || l > RO) continue;
    if (l >= ringR) { outer.push(p); continue; }
    if (l < fillR && strip(p) > stripFill) continue; if (near(p, 2.3)) continue; (l < innerEdge ? gap : ring).push(p); }
  const put = (arr, g, rr, ol) => { const im = new THREE.InstancedMesh(g, toon('#ffffff'), arr.length); const oi = ol ? new THREE.InstancedMesh(smoothGeo(g), olm, arr.length) : null; im.castShadow = !!ol; im.receiveShadow = !!ol;
    arr.forEach((p, i) => { const tilt = rr() * 0.7; e.set(tilt * Math.cos(rr() * 6.28), rr() * 6.28, tilt * Math.sin(rr() * 6.28)); q.setFromEuler(e); M.compose(V(p.x, 0.3 + Math.sin(tilt) * 0.95, p.z), q, V(1, 1, 1)); im.setMatrixAt(i, M); if (oi) oi.setMatrixAt(i, M); col.set(rr() < .5 ? colors[0] : colors[1]).offsetHSL(0, 0, (rr() - .5) * .05); im.setColorAt(i, col); });
    s.add(im); if (oi) s.add(oi); };
  put(gap, geo, rng(seeds[1]), true); put(ring, geo, rng(seeds[2]), true); put(outer, geoFar, rng(seeds[3]), false);
  console.log('cell field', list.length, gap.length, ring.length, outer.length);
  return { olm, r, count: list.length + gap.length + ring.length + outer.length };
}
// a straight hair strand with cuticle scales (lathe), lying along x after rotation; group it and rotate/position it yourself
export function hairStrand(len = 420, rad = 9.2, col = '#6E4B2F') {
  const prof = [new THREE.Vector2(0.01, -len / 2)]; for (let y = -len / 2; y < len / 2; y += 4.2) { prof.push(new THREE.Vector2(rad - 0.3, y + 0.01)); prof.push(new THREE.Vector2(rad + 0.35, y + 3.9)); } prof.push(new THREE.Vector2(0.01, len / 2));
  const hair = mk(new THREE.LatheGeometry(prof, 22), col, { ol: 3 }); hair.rotation.z = Math.PI / 2; return hair;
}
// lumpy white blood cell with a purple nucleus
export function whiteCell(s, pos) {
  const wg = new THREE.IcosahedronGeometry(3.6, 3); const pa = wg.attributes.position; for (let i = 0; i < pa.count; i++) { const v = V(pa.getX(i), pa.getY(i), pa.getZ(i)); const k = 1 + 0.08 * Math.sin(v.x * 2.1) * Math.sin(v.y * 1.7 + 1) * Math.sin(v.z * 2.3 + 2); v.multiplyScalar(k); pa.setXYZ(i, v.x, v.y, v.z); } wg.computeVertexNormals();
  const wc = mk(wg, '#EFE7F6', { ol: 2.5 }); wc.position.copy(pos); s.add(wc);
  const nuc = mk(new THREE.SphereGeometry(1.3, 16, 12), '#9A7FC2', { ol: 0 }); nuc.position.copy(pos).add(V(1, 3, 1.4)); nuc.scale.set(1.3, .5, 1); s.add(nuc);
  return wc;
}
// n flat yellow platelets scattered in a square of side `area`, skipping where keep(p) is false
export function platelets(s, r, n = 26, area = 120, keep = () => true) {
  for (let i = 0; i < n; i++) { const pl = mk(new THREE.DodecahedronGeometry(0.55, 0), '#F0C35E', { ol: 1.5, flat: true }); pl.scale.set(1.2, 0.45, 0.9); pl.position.set((r() - .5) * area, 0.9, (r() - .5) * area); if (!keep(pl.position)) continue; s.add(pl); }
}
