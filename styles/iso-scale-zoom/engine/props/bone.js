// bone.js - bone factory: a long bone cut open lengthwise (cream shell, red marrow inside, speckles), a tiny factory hut with a
// smoking chimney sitting in the marrow, and a conveyor belt that pops out new items (default: red cells) every `every` s.
// makeBoneFactory(s, {item: () => mesh, every, speed}) -> { update(rel) (rel = seconds since the scene started + warm-up), hut }
import * as THREE from 'three';
import { rng, lin, backOut } from '/core.js';
import { mk, at, rbox, cyl, toon } from '/toon.js';
export function makeBoneFactory(s, o = {}) {
  const { Y0 = 4.2, shell = '#F1E6CC', marrow = '#B8303A', item, every: EVERY = 0.5, speed: BV = 5, pool: NP = 26 } = o, CR = shell, MR = marrow;
  const shaft = mk(new THREE.CylinderGeometry(4, 4, 30, 32, 1, true, Math.PI, Math.PI), CR, { ol: 3 }); shaft.rotation.z = Math.PI / 2; shaft.position.y = Y0; shaft.material.side = THREE.DoubleSide; s.add(shaft);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = mk(new THREE.SphereGeometry(4.6, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), CR, { ol: 3 }); k.material.side = THREE.DoubleSide; k.position.set(sx * 17, Y0, sz * 2.9); s.add(k); }
  const cap = (geo, c, y) => { const m = new THREE.Mesh(geo, toon(c)); m.rotation.x = -Math.PI / 2; m.position.y = Y0 + y; m.receiveShadow = true; s.add(m); return m; };
  cap(new THREE.PlaneGeometry(34, 8), CR, 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(cap(new THREE.CircleGeometry(4.6, 32), CR, 0.01), sx * 17, Y0 + 0.01, sz * 2.9);
  cap(new THREE.PlaneGeometry(34, 5.6), MR, 0.03); for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(cap(new THREE.CircleGeometry(3.3, 32), MR, 0.03), sx * 17, Y0 + 0.03, sz * 2.9);
  const r = rng(4); for (let i = 0; i < 90; i++) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.25 + r() * 0.45, 10), toon(r() < .3 ? '#F2C66B' : '#8E1E2A')); c.rotation.x = -Math.PI / 2; c.position.set((r() - .5) * 40, Y0 + 0.05, (r() - .5) * 5.2); if (Math.abs(c.position.x) > 17 && Math.hypot(Math.abs(c.position.x) - 17, Math.abs(c.position.z) - 2.9) > 3) continue; if (Math.abs(c.position.x) > 21) continue; s.add(c); }
  const hut = new THREE.Group(); at(rbox(4.6, 3.2, 3.6, 0.25, '#EDE6D6'), 0, 1.6, 0, hut);
  for (const sd of [-1, 1]) { const rf = rbox(5.2, 0.35, 2.5, 0.12, '#D0574A'); rf.position.set(0, 3.75, sd * 0.95); rf.rotation.x = sd * 0.55; hut.add(rf); }
  at(rbox(1.3, 1.9, 0.2, 0.1, '#3A3A44'), 0.6, 0.95, 1.8, hut); at(cyl(0.45, 0.55, 3, '#9C9CA6', 12), -1.6, 4.4, -0.9, hut);
  hut.position.set(-3, Y0, -0.4); s.add(hut);
  const puffs = []; for (let i = 0; i < 6; i++) { const p = mk(new THREE.IcosahedronGeometry(0.7, 1), '#FFFFFF', { ol: 1.5 }); s.add(p); puffs.push(p); }
  const BL = 26, belt = new THREE.Group(); const bt = mk(new THREE.BoxGeometry(3.0, 0.45, BL), '#3F434B', { ol: 2.5 }); bt.position.set(0, 0, BL / 2); belt.add(bt);
  for (let z = 1; z < BL; z += 1.6) { const rl = mk(new THREE.CylinderGeometry(0.3, 0.3, 3.3, 10), '#9AA0AA', { ol: 0 }); rl.rotation.z = Math.PI / 2; rl.position.set(0, -0.15, z); belt.add(rl); }
  const strips = []; for (let i = 0; i < 16; i++) { const st = mk(new THREE.BoxGeometry(2.9, 0.06, 0.25), '#F2C230', { ol: 0, cast: false }); st.position.set(0, 0.25, 0); belt.add(st); strips.push(st); }
  for (const z of [10, 18, 25]) for (const sx of [-1.3, 1.3]) { const lg = cyl(0.22, 0.22, Y0 + 0.6, '#7C828C', 8); lg.position.set(sx, -(Y0 + 0.6) / 2, z); belt.add(lg); }
  belt.position.set(-2.4, Y0 + 0.75, 1.4); s.add(belt);
  const pool = []; for (let i = 0; i < NP; i++) { const m = item(); s.add(m); pool.push(m); }
  const update = (rel, t) => {
    strips.forEach((st, i) => { st.position.z = ((i * 1.65 + rel * BV) % BL); });
    pool.forEach((m, i) => { const n = Math.floor(rel / EVERY) - i; const age = rel - n * EVERY; const z = 1.6 + age * BV; m.visible = n >= 0 && z < BL - 0.5;
      const pop = backOut(lin(age, 0, 0.3)); m.scale.setScalar(1.05 * pop); m.position.set(-2.4 + 0.35 * Math.sin(n * 2.1), Y0 + 1.0 + 0.5, 1.4 + z); m.rotation.set(0.1, n, 0); });
    puffs.forEach((p, i) => { const a = ((t * 0.9 + i / 6) % 1); p.position.set(-4.6 + a * 1.2, Y0 + 6.2 + a * 5, -1.3); p.scale.setScalar((0.5 + a * 1.4) * (a < .85 ? 1 : 1 - (a - .85) / .15)); });
  };
  return { update, hut, Y0, every: EVERY };
}
