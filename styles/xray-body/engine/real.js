// real downloaded anatomy / prop models (Sketchfab CC BY, see CREDITS.txt), normalised and placed in the X-ray man
import { THREE } from './core3.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { floatify } from './body.js';
const FILES = { lungs: 'lungs_8812aa5f', heart: 'heart_30f93d9d', liver: 'liver_6c4e9bd0', stomach: 'stomach_f4ccc8dd', gut: 'intestine_8a1ca8e3', brain: 'brain_0aa0e33c', cig: 'cigarette_eff40b15', lighter: 'lighter_d593d46b', rbc: 'rbc_c3f0295d', skel: 'skeleton_32dfb183' };
export const RAW = {};
export async function loadReal() {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => { const g = await L.loadAsync(`models/org/${f}.glb`); g.scene.traverse(o => { if (o.geometry) { floatify(o.geometry); o.geometry.userData.keep = true; } if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.transparent = true; m.depthWrite = true; m.opacity = 1; }); } }); RAW[k] = g.scene; }));
}
// clone, rotate, scale so that bbox[axis] = metres, centre at pos. o.mat replaces every material; o.hide = mesh names to drop
export function place(k, o) {
  const inner = RAW[k].clone(true); if (o.rot) inner.rotation.set(...o.rot);
  const piv = new THREE.Group(); piv.add(inner); piv.updateMatrixWorld(true);
  inner.traverse(m => { if (m.isMesh) { if (o.hide && o.hide.includes(m.name)) m.visible = false; if (o.mat) m.material = o.mat; m.renderOrder = o.order ?? 20; m.frustumCulled = false; } });
  const bb = new THREE.Box3(); inner.traverse(m => { if (m.isMesh && m.visible) bb.expandByObject(m, true); });
  const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const s = o.size[1] / sz[o.size[0]]; inner.position.sub(c); piv.scale.setScalar(s);
  const root = new THREE.Group(); root.add(piv); root.position.set(...o.pos); if (o.rot2) root.rotation.set(...o.rot2);
  root.userData.size = sz.multiplyScalar(s); return root;
}
// single geometry of a model (first visible mesh named n), centred, scaled so its largest extent = 1
export function geoOf(k, n) {
  let src = null; RAW[k].updateMatrixWorld(true); RAW[k].traverse(o => { if (o.isMesh && (!n || o.name === n) && !src) src = o; });
  const g = src.geometry.clone(); g.applyMatrix4(src.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z); g.scale(1 / Math.max(sz.x, sz.y, sz.z), 1 / Math.max(sz.x, sz.y, sz.z), 1 / Math.max(sz.x, sz.y, sz.z)); g.computeVertexNormals(); return { g, mat: src.material };
}
