// hand.js - the pointing hand (index finger up, palm toward camera-ish). Anatomy (as in the เลือดหนึ่งหยด example):
// index finger = 3 segments with soft joint bulges + creases, nail + white free edge on the back, fingerprint ridges on the pad;
// middle / ring / little fingers curled with a knuckle row on top and tips tucked into the palm; thumb folded across the curled
// middle finger; thenar + hypothenar pads; oval wrist, forearm going down-back to an elbow, rolled sleeve.
// makeHand({pos, ry, scale, skin, sleeve}) -> { group, pad (world pos of the fingertip pad), padN (world normal of the pad),
//   fingerW (world width of the fingertip), center/radius (for tools/hand_check.sh) }.  Units: local cm * scale.
// ALWAYS run tools/hand_check.sh (front / 3-4 / side / back / camera) after changing anything here.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, cl, lerp } from '/core.js';
import { mk, at, capsule, toon } from '/toon.js';
export const SKIN = { SK: '#F2C29B', SK2: '#E2A57F', CREASE: '#B97556', NAIL: '#F5CBBB', EDGE: '#FBEAE2' };
const IX = 2.9, IR = [0.95, 0.88, 0.82], IJ = [3.8, 8.3, 10.9, 12.6];   // index finger: x, radii, joint heights (local cm)
const DIST_AX = (IJ[2] + IJ[3]) / 2;
const PAD_N = V(0, Math.sin(0.62), Math.cos(0.62)), PAD_L = V(IX, IJ[3] - 0.15, 0).add(PAD_N.clone().multiplyScalar(IR[2] - 0.02));   // pad: palm side, tilted up
function buildHand(H, C, sleeve, cuffC) {
  const { SK, SK2, CREASE, NAIL, EDGE } = C;
  const add = m => { H.add(m); return m; };
  const pg = new RoundedBoxGeometry(8.2, 10, 3.3, 5, 1.45), pp = pg.attributes.position;       // palm volume tapered to the wrist, padded palm side
  for (let i = 0; i < pp.count; i++) { let x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const k = cl((y + 5) / 6); x *= lerp(0.84, 1, k * k * (3 - 2 * k)); if (z > 0) z *= 1 + 0.18 * Math.exp(-((x - 0.6) ** 2) / 6 - ((y + 0.5) ** 2) / 10); z -= 0.25 * Math.max(0, (y - 2.5)) * (z > 0 ? 0.6 : 0); pp.setXYZ(i, x, y, z); }
  pg.computeVertexNormals(); const palm = add(mk(pg, SK, { ol: 3 })); palm.position.set(0, -0.3, 0);
  add(at(mk(new THREE.SphereGeometry(1, 28, 20), SK, { ol: 3 }), 2.7, -2.4, 0.9)).scale.set(1.75, 2.7, 1.25);           // thenar (thumb) pad
  add(at(mk(new THREE.SphereGeometry(1, 24, 16), SK, { ol: 0 }), -2.4, -2.6, 0.7)).scale.set(1.6, 2.4, 1.0);             // hypothenar pad
  for (let s = 0; s < 3; s++) add(capsule([IX, IJ[s], 0], [IX, IJ[s + 1], 0], IR[s], SK, { ol: 3 }));                     // index finger
  const crease = (x, y, r, front, arc = 1.9, w = 0.05) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r + 0.01, w, 4, 20, arc), toon(CREASE)); m.rotation.x = Math.PI / 2; m.rotation.z = (front ? Math.PI / 2 : -Math.PI / 2) - arc / 2; m.position.set(x, y, 0); H.add(m); return m; };
  for (const [y, r] of [[IJ[1] - 0.18, IR[1] + 0.05], [IJ[1] + 0.12, IR[1] + 0.04], [IJ[2] - 0.1, IR[2] + 0.05], [IJ[2] + 0.12, IR[2] + 0.03], [IJ[0] + 1.1, IR[0] - 0.02]]) crease(IX, y, r, true);
  for (const [y, r] of [[IJ[1] - 0.25, IR[1] + 0.06], [IJ[1], IR[1] + 0.07], [IJ[1] + 0.25, IR[1] + 0.05], [IJ[2] - 0.12, IR[2] + 0.05], [IJ[2] + 0.1, IR[2] + 0.05]]) crease(IX, y, r, false, 1.3, 0.04);
  const nail = add(mk(new THREE.SphereGeometry(1, 24, 16), NAIL, { ol: 1.4 })); nail.scale.set(0.6, 0.78, 0.2); nail.position.set(IX, IJ[3] - 0.3, -IR[2] + 0.1); nail.rotation.x = -0.12;
  const tipEdge = add(mk(new THREE.SphereGeometry(1, 20, 10), EDGE, { ol: 0 })); tipEdge.scale.set(0.5, 0.14, 0.12); tipEdge.position.set(IX, IJ[3] + 0.42, -IR[2] + 0.2); tipEdge.rotation.x = -0.4;
  // fingerprint ridges: concentric arcs drawn in the shader around the pad centre
  const dist = H.children.find(c => c.geometry?.type === 'CapsuleGeometry' && Math.abs(c.position.y - DIST_AX) < 0.01);
  dist.material = toon(SK); dist.material.onBeforeCompile = sh => {
    sh.uniforms.padC = { value: PAD_L.clone().sub(dist.position).add(V(0.12, -0.32, 0)) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform vec3 padC;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vOP - padC; float r = length(vec2(q.x*1.15, q.y*0.85)); float side = smoothstep(0.15, 0.45, vOP.z);
        float ph = r*95.0; float aa = 1.0 - smoothstep(0.35, 0.9, fwidth(ph));
        float ring = smoothstep(0.55, 0.95, abs(sin(ph))) * side * smoothstep(0.85, 0.45, r) * aa;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*0.88, ring); }`);
  };
  // curled middle / ring / little fingers: knuckles (PIP joints) in a row on top, tips tucked into the palm
  for (const [x, r, ky] of [[1.0, 0.92, 4.6], [-0.95, 0.88, 4.35], [-2.75, 0.76, 3.75]]) {
    const K = [x, ky, 0.15], P1 = [x, ky + 0.45, 3.2], P2 = [x, ky - 2.5, 3.45], P3 = [x, ky - 2.9, 1.8];
    add(capsule(K, P1, r, SK, { ol: 3 })); add(capsule(P1, P2, r * 0.95, SK, { ol: 3 })); add(capsule(P2, P3, r * 0.88, SK, { ol: 3 }));
    const kn = add(mk(new THREE.SphereGeometry(r * 0.55, 12, 8), SK2, { ol: 0 })); kn.position.set(x, ky + 0.5, 3.55); kn.scale.set(1, 0.6, 0.6);
    const c1 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.045, 4, 16, 1.4), toon(CREASE)); c1.position.set(x, ky - 0.25, 3.45); c1.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.7); H.add(c1);
  }
  // thumb: metacarpal from the heel of the palm, folded across the curled middle finger
  add(capsule([3.4, -3.8, 0.5], [4.25, -0.5, 2.2], 1.22, SK, { ol: 3 }));
  add(capsule([4.25, -0.5, 2.2], [3.15, 1.75, 4.85], 1.02, SK, { ol: 3 }));
  const thD = add(capsule([3.15, 1.75, 4.85], [1.05, 2.55, 5.35], 0.92, SK, { ol: 3 }));
  const tn = add(mk(new THREE.SphereGeometry(1, 20, 14), NAIL, { ol: 1.3 })); tn.scale.set(0.42, 0.55, 0.16); tn.quaternion.copy(thD.quaternion);
  tn.position.copy(V(3.15, 1.75, 4.85).lerp(V(1.05, 2.55, 5.35), 0.9)).add(V(0.0, 0.25, 0.78));
  add(capsule([-2.6, 3.0, 1.8], [1.6, 3.3, 1.9], 1.0, SK, { ol: 0 }));   // flesh inside the fist (no see-through gap)
  add(at(mk(new THREE.SphereGeometry(1, 20, 14), SK, { ol: 0 }), 3.55, 1.0, 1.9)).scale.set(1.0, 1.9, 1.5);   // thumb-index web
  const tc = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.045, 4, 16, 1.6), toon(CREASE)); tc.position.set(3.15, 1.75, 4.85); tc.quaternion.copy(thD.quaternion); tc.rotateX(Math.PI / 2); H.add(tc);
  // wrist (oval) + forearm down and back to an elbow, rolled sleeve
  const wr = new THREE.Group(); wr.add(capsule([0, -4.6, -0.2], [0, -8.4, -0.9], 2.5, SK, { ol: 3 })); wr.scale.set(1.1, 1, 0.74); H.add(wr);
  const EL = V(0, -8.4, -0.9).add(V(0, -0.74, -0.67).multiplyScalar(27));
  add(capsule([0, -8.0, -0.9], [EL.x, EL.y, EL.z], 2.6, SK, { ol: 3 }));
  const mid = V(0, -8.4, -0.9).add(V(0, -0.74, -0.67).multiplyScalar(11));
  add(capsule([mid.x, mid.y, mid.z], [EL.x, EL.y - 2, EL.z - 2], 3.55, sleeve, { ol: 3 }));
  const cuff = mk(new THREE.TorusGeometry(3.55, 0.7, 10, 28), cuffC, { ol: 3 }); cuff.position.copy(mid); cuff.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, -0.74, -0.67)); H.add(cuff);
}
export function makeHand(o = {}) {
  const { pos = V(0.6, 16.4, 1.0), ry = 0.18, scale = 0.62, skin = SKIN, sleeve = '#4F6D9A', cuff = '#5E7DAA' } = o;
  const group = new THREE.Group(); group.position.copy(pos); group.rotation.y = ry; group.scale.setScalar(scale);
  buildHand(group, { ...SKIN, ...skin }, sleeve, cuff); group.updateMatrixWorld(true);
  const pad = group.localToWorld(PAD_L.clone()), padN = PAD_N.clone().applyQuaternion(group.quaternion).normalize();
  const center = group.localToWorld(V(0.5, 4, 1)), H = { group, pad, padN, fingerW: 2 * IR[2] * scale, scale, ry, center, radius: 13 * scale };
  window.QA_HAND = { c: center.toArray(), r: H.radius, ry, pad: pad.toArray() };
  return H;
}
