// bodymap.js - simple faceless toon body lying on a mat seen from above (a "map"), a beating heart, and a closed red loop
// heart -> arms/legs -> head -> heart that draws on; a glowing runner dot with a trail travels it ("goes round the body in 1 min").
import * as THREE from 'three';
import { V } from '/core.js';
import { mk, at, rbox, capsule } from '/toon.js';
export function makeBodyMap(s, o = {}) {
  const { skin = '#EEEAF3', mat: matC = '#D9EEE9', line = '#E2404A', heartC = '#D8303A' } = o, C = skin;
  const mat = rbox(30, 0.4, 56, 0.2, matC, { ol: 2 }); mat.position.set(0, 0.2, 9); s.add(mat);
  at(rbox(10, 3.2, 12.5, 1.4, C), 0, 2.0, -3, s); at(rbox(8.6, 3.0, 5.5, 1.3, C), 0, 1.9, 6.5, s);
  at(mk(new THREE.SphereGeometry(3, 28, 20), C), 0, 3.0, -13, s); s.add(capsule([0, 2.4, -10.5], [0, 2.4, -9], 1.4, C));
  for (const sd of [-1, 1]) { s.add(capsule([sd * 6.0, 1.9, -7.5], [sd * 7.6, 1.6, 7.5], 1.25, C)); s.add(capsule([sd * 2.3, 2.0, 9.5], [sd * 3.0, 1.8, 30], 1.65, C)); }
  const heart = new THREE.Group(); at(mk(new THREE.SphereGeometry(0.95, 16, 12), heartC), -0.6, 0, 0, heart); at(mk(new THREE.SphereGeometry(0.95, 16, 12), heartC), 0.6, 0, 0, heart);
  const cn = mk(new THREE.ConeGeometry(1.35, 1.9, 16), heartC); cn.rotation.x = Math.PI / 2; cn.position.z = 1.05; heart.add(cn); heart.position.set(1.9, 4.2, -6); s.add(heart);
  const P = [[1.9, 4.4, -6], [5.8, 3.4, -7], [7.4, 3.1, 6], [3, 3.9, 9], [3.1, 3.7, 28], [-3.1, 3.7, 28], [-3, 3.9, 9], [-7.4, 3.1, 6], [-5.8, 3.4, -7], [0, 4.2, -9.5], [0, 6.3, -13], [0, 4.6, -8.2]].map(p => V(...p));
  const path = new THREE.CatmullRomCurve3(P, true, 'centripetal', 0.5);
  const TS = 400, RS = 8, pg = new THREE.TubeGeometry(path, TS, 0.32, RS, true); const pm = mk(pg, line, { ol: 2, raw: true }); s.add(pm);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFF1C9 })); s.add(dot);
  const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'); const gr = hx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(.35, 'rgba(255,120,90,.6)'); gr.addColorStop(1, 'rgba(255,80,80,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); halo.scale.setScalar(5); s.add(halo);
  const trail = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6 * (1 - i / 11), 10, 8), new THREE.MeshBasicMaterial({ color: 0xFF8A6A })); s.add(m); trail.push(m); }
  const setDraw = k => { const n = Math.floor(k * TS) * RS * 6; pg.setDrawRange(0, n); pm.userData.ol.geometry.setDrawRange(0, n); };
  const beat = (t, period = 0.8) => heart.scale.setScalar(1 + 0.12 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 / period)), 6));
  // uu 0..1 position on the loop, on = visible, trailOn = show the trail
  const setRunner = (uu, on, trailOn) => { dot.visible = halo.visible = on; dot.position.copy(path.getPointAt(uu)).add(V(0, 0.3, 0)); halo.position.copy(dot.position);
    trail.forEach((m, i) => { m.visible = trailOn; m.position.copy(path.getPointAt(((uu - (i + 1) * 0.008) % 1 + 1) % 1)).add(V(0, 0.3, 0)); }); };
  return { heart, path, setDraw, beat, setRunner };
}
