// desk.js - warm desk set dressing (notebook, mug, pencil, cutting mat) around the origin; macro scenes sit on it.
import * as THREE from 'three';
import { mk, at, rbox, cyl } from '/toon.js';
export const DESK = '#E7D8BE';
export function deskProps(s) {
  const nb = new THREE.Group(); at(rbox(13, 0.9, 17, 0.3, '#5E8FC8'), 0, 0.45, 0, nb); at(rbox(12, 0.5, 16, 0.2, '#FBF7EE'), 0.3, 1.0, 0, nb); nb.position.set(-21, 0, -15); nb.rotation.y = 0.35; s.add(nb);
  const mug = new THREE.Group(); at(cyl(3, 2.8, 6, '#F3EFE7', 28), 0, 3, 0, mug); at(cyl(2.6, 2.6, 0.2, '#6B4126', 28), 0, 5.9, 0, mug);
  const hd = mk(new THREE.TorusGeometry(1.5, 0.45, 10, 20), '#F3EFE7'); hd.position.set(3.1, 3.2, 0); hd.rotation.y = 0; mug.add(hd); mug.position.set(16, 0, -14); s.add(mug);
  const pen = new THREE.Group(); const body = mk(new THREE.CylinderGeometry(0.55, 0.55, 15, 6), '#F2C230'); body.rotation.z = Math.PI / 2; pen.add(body);
  const tip = mk(new THREE.ConeGeometry(0.55, 2, 6), '#E9C49A'); tip.rotation.z = -Math.PI / 2; tip.position.x = 8.5; pen.add(tip);
  const er = mk(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12), '#EE8FA0'); er.rotation.z = Math.PI / 2; er.position.x = -8.2; pen.add(er);
  pen.position.set(12, 0.55, 9); pen.rotation.y = 0.6; s.add(pen);
  const mat = rbox(30, 0.3, 22, 0.15, '#7E9C8C'); mat.position.set(0, 0.15, 3); s.add(mat);
}
