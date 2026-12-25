// drop.js - small flattened glossy bead resting on a surface (a drop of blood / water / honey ...) with two white highlights.
// makeDrop(parent, pos, normal, r, colour) - r = radius at REAL proportion (blood drop on a fingertip: r ~ 1/3 of fingertip width / 2).
import * as THREE from 'three';
import { V } from '/core.js';
import { mk, toon, GRAD } from '/toon.js';
export function makeDrop(parent, pos, normal, r, col = '#C8323C') {
  const dg = new THREE.Group(); dg.position.copy(pos).add(normal.clone().multiplyScalar(r * 0.18)); dg.quaternion.setFromUnitVectors(V(0, 1, 0), normal); parent.add(dg);
  const drop = mk(new THREE.SphereGeometry(1, 48, 32), toon(col, { gradientMap: GRAD }), { ol: 2 }); drop.scale.set(r, r * 0.6, r * 1.08); drop.position.y = r * 0.12; dg.add(drop);
  const hlm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), hlm); hl.scale.set(r * 0.22, r * 0.06, r * 0.12); hl.position.set(-r * 0.3, r * 0.62, r * 0.25); hl.rotation.y = 0.6; dg.add(hl);
  const hl2 = hl.clone(); hl2.scale.set(r * 0.11, r * 0.05, r * 0.09); hl2.position.set(r * 0.2, r * 0.64, -r * 0.05); dg.add(hl2);
  return { group: dg, drop };
}
