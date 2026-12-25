// globe.js - low-poly toon globe (flat-shaded land/sea/ice by noise) on a gold stand, tilted, plus a red line that wraps it
// `turns` times pole to pole (draw-on with setWrap(k), a bright head rides the tip) - "X long = wraps the Earth N times".
import * as THREE from 'three';
import { V, lerp } from '/core.js';
import { mk, at, cyl, toon } from '/toon.js';
export function makeGlobe(s, o = {}) {
  const { R0 = 10, turns = 2.5, line = '#C8323C', head = '#E35A5A', y = 13, tilt: tz = 0.41 } = o;
  const gg = new THREE.IcosahedronGeometry(R0, 3), pa = gg.attributes.position, cols = [], cc = new THREE.Color();
  const nz = v => Math.sin(1.9 * v.x + .4) * Math.sin(1.6 * v.y + 1.2) * Math.sin(2.1 * v.z + 2.1) + 0.55 * Math.sin(3.7 * v.x + 2) * Math.sin(3.1 * v.z + .7) + 0.3 * Math.sin(5.3 * v.y + 1.4);
  for (let i = 0; i < pa.count; i += 3) { const c = V(0, 0, 0); for (let k = 0; k < 3; k++) c.add(V(pa.getX(i + k), pa.getY(i + k), pa.getZ(i + k))); c.normalize(); const lat = Math.abs(c.y);
    cc.set(lat > 0.9 ? '#F4F6F8' : nz(c) > 0.22 ? (nz(c) > 0.6 ? '#7DB35C' : '#93C96E') : '#5AB4E5'); for (let k = 0; k < 3; k++) cols.push(cc.r, cc.g, cc.b); }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const tilt = new THREE.Group(); tilt.position.set(0, y, 0); tilt.rotation.z = tz; s.add(tilt);
  const spin = new THREE.Group(); tilt.add(spin); gg.computeVertexNormals(); spin.add(mk(gg, toon('#ffffff', { vertexColors: true }), { ol: 3 }));
  const ring = mk(new THREE.TorusGeometry(R0 * 1.13, 0.4, 8, 64, Math.PI), '#D4A94A'); ring.rotation.y = Math.PI / 2; ring.rotation.z = Math.PI / 2; tilt.add(ring);
  at(cyl(0.5, 0.5, 4, '#D4A94A', 12), 0, 2, 0, s); at(cyl(5.5, 6.5, 1.6, '#8F6140', 32), 0, 0.8, 0, s);
  const helix = new THREE.Curve(); helix.getPoint = (u, op = V(0, 0, 0)) => { const lat = lerp(1.05, -1.05, u), lon = u * Math.PI * 2 * turns, rr = R0 * 1.035; return op.set(rr * Math.cos(lat) * Math.cos(lon), rr * Math.sin(lat), rr * Math.cos(lat) * Math.sin(lon)); };
  const TS = 500, RS = 10, tg = new THREE.TubeGeometry(helix, TS, 0.36, RS, false);
  const tube = mk(tg, line, { ol: 2, raw: true }); spin.add(tube);
  const hd = mk(new THREE.SphereGeometry(0.7, 16, 12), head, { ol: 2 }); spin.add(hd);
  // k 0..1 drawn fraction; on = show head
  const setWrap = (k, on = true) => { const n = Math.floor(k * TS) * RS * 6; tg.setDrawRange(0, n); tube.userData.ol.geometry.setDrawRange(0, n); tube.visible = n > 0; hd.visible = on; hd.position.copy(helix.getPoint(Math.max(0.001, k))); };
  return { tilt, spin, setWrap, tip: () => hd.getWorldPosition(V(0, 0, 0)) };
}
