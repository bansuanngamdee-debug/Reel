// toon.js - the look: 3-band toon shading + black inverted-hull outlines (constant pixel width), soft shadows, bright even light.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SS, RES, V } from '/core.js';
const gd = new Uint8Array([105, 190, 255]);
export const GRAD = new THREE.DataTexture(gd, 3, 1, THREE.RedFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
export const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: new THREE.Color(c), gradientMap: GRAD, ...o });
const OL_VS = `uniform float px; uniform vec2 res;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
 vec4 c=projectionMatrix*modelViewMatrix*p; vec3 vn=normalize(normalMatrix*n); vec2 d=(projectionMatrix*vec4(vn,0.)).xy; float l=length(d);
 d = l>1e-6 ? d/l : vec2(0.); c.xy += d*px*2./res*c.w; c.z += 0.00015*c.w; gl_Position=c; }`;
const OL_FS = `uniform vec3 col; void main(){ gl_FragColor=vec4(col,1.); }`;
const olMats = {};
// outline material, px = line width in output pixels. fresh=true -> own material (so its width can be animated, e.g. fade with distance)
export const olMat = (px, fresh) => { if (!fresh && olMats[px]) return olMats[px]; const m = new THREE.ShaderMaterial({ uniforms: { px: { value: px * SS }, res: { value: RES }, col: { value: new THREE.Color(0x1b1517) } }, vertexShader: OL_VS, fragmentShader: OL_FS, side: THREE.BackSide }); if (!fresh) olMats[px] = m; return m; };
const SMOOTH = new WeakMap();
export function smoothGeo(geo) { if (SMOOTH.has(geo)) return SMOOTH.get(geo); let s = new THREE.BufferGeometry(); s.setAttribute('position', geo.attributes.position.clone()); if (geo.index) s.setIndex(geo.index.clone()); s = mergeVertices(s, 1e-3); s.computeVertexNormals(); SMOOTH.set(geo, s); return s; }
// mk(geo, colour|material, {ol: outline px (0 = none, default 3), flat, cast, recv, raw (outline uses geo as is), olm})
export function mk(geo, mat, o = {}) {
  if (o.flat) { if (geo.index) geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
  if (!(mat instanceof THREE.Material) && !Array.isArray(mat)) mat = toon(mat);
  const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
  if (o.ol !== 0) { const ol = new THREE.Mesh(o.raw ? geo : smoothGeo(geo), o.olm || olMat(o.ol ?? 3)); ol.castShadow = ol.receiveShadow = false; m.add(ol); m.userData.ol = ol; }
  return m;
}
export const at = (m, x, y, z, parent) => { m.position.set(x, y, z); if (parent) parent.add(m); return m; };
export const rbox = (w, h, d, r, c, o) => mk(new RoundedBoxGeometry(w, h, d, 3, r), c, o);
export function capsule(a, b, r, c, o) { const A = V(...a), B = V(...b); const m = mk(new THREE.CapsuleGeometry(r, A.distanceTo(B), 6, 16), c, o); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m; }
export function cyl(rt, rb, h, c, seg = 24, o) { return mk(new THREE.CylinderGeometry(rt, rb, h, seg), c, o); }
export function ground(scene, c, size = 4000) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), toon(c)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); scene.background = new THREE.Color(c); return m; }
export function lights(scene, center, size, dir = [-0.55, 1, 0.75], amb = 1.15, sun = 1.9) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d6c4, amb));
  const d = new THREE.DirectionalLight(0xffffff, sun); d.position.copy(center).add(V(...dir).normalize().multiplyScalar(size * 2)); d.target.position.copy(center);
  d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.1; c.far = size * 5;
  d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02; d.shadow.radius = 5; scene.add(d, d.target); return d;
}
// a toon scene: flat ground colour + hemi/sun lights. Returns THREE.Scene
export function toonScene(groundCol, center = V(0, 0, 0), size = 50, dir, amb, sun) { const s = new THREE.Scene(); ground(s, groundCol); lights(s, center, size, dir, amb, sun); return s; }
