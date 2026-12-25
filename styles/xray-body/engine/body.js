// X-ray human (three.js Xbot mannequin, MIT) + white lab room + posing helpers
import { THREE, renderer, scene, rng, clamp, lerp } from './core3.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
let COOL = null;

let RAW = null;
export async function loadBody() {
  const hdr = await new RGBELoader().loadAsync('models/royal_esplanade_1k.hdr');
  const pm = new THREE.PMREMGenerator(renderer); COOL = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); scene.environmentIntensity = .7;
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); RAW = await l.loadAsync('models/strongman2_187badd1.glb');
  RAW.scene.traverse(o => { if (o.geometry) { floatify(o.geometry); o.geometry.userData.keep = true; } });
}
export function floatify(g) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; if (!a.isInterleavedBufferAttribute && !a.normalized) continue; const n = a.count, s = a.itemSize, out = new Float32Array(n * s), get = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) out[i * s + j] = a[get[j]](i); g.setAttribute(k, new THREE.BufferAttribute(out, s)); } }

// ---------- translucent navy glass skin with fresnel rim + faint blue veins ----------
export function xrayMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color || '#1b2b48', roughness: .3, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: o.env ?? .45, side: THREE.FrontSide }); if (COOL) m.envMap = COOL;
  const U = { uA0: { value: o.a0 ?? .975 }, uA1: { value: o.a1 ?? .995 }, uRim: { value: new THREE.Color(o.rim || '#8fb4ea') }, uVein: { value: o.vein ?? 1 }, uVeinCol: { value: new THREE.Color('#7fb0ff') } };
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uA0,uA1,uVein; uniform vec3 uRim,uVeinCol; varying vec3 vOP;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float veins(vec3 p){ float v=0., a=1.; for(int k=0;k<3;k++){ float n=n3(p); v+=a*(1.-smoothstep(.0,.012,abs(n-.5))); p=p*2.1+3.1; a*=.55; } return v; }`)
      .replace('#include <opaque_fragment>', `
  vec3 vd=normalize(vViewPosition); float fr=1.-abs(dot(normalize(normal),vd)); fr=pow(fr,1.6);
  vec3 wp=vOP+vec3(n3(vOP*3.)*.25,0.,n3(vOP*3.+7.)*.25); float vn=veins(wp*vec3(7.,2.2,7.))*uVein*smoothstep(.62,.5,n3(vOP*1.3+11.));
  outgoingLight+=uRim*pow(fr,1.4)*.55+uVeinCol*vn*.6*(.35+.65*fr);
  diffuseColor.a=clamp(mix(uA0,uA1,fr)+vn*.08,0.,1.);
  #include <opaque_fragment>`);
  };
  return m;
}

// ---------- the X-ray man ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function aim(bone, child, d) {
  bone.updateMatrixWorld(true); bone.getWorldPosition(_a); child.getWorldPosition(_b); _b.sub(_a).normalize();
  _q.setFromUnitVectors(_b, _a.copy(d).normalize()); bone.parent.getWorldQuaternion(_q2); const pinv = _q2.clone().invert();
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q); bone.quaternion.copy(pinv.multiply(_q2)); bone.updateMatrixWorld(true);
}
const BN = { hips: 'hip', abdL: 'abdomenLower', abdU: 'abdomenUpper', chestL: 'chestLower', chestU: 'chestUpper', neck: 'neckLower', neckU: 'neckUpper', head: 'head', eyeL: 'lEye', eyeR: 'rEye', jaw: 'lowerJaw', armL: 'lShldrBend', foreL: 'lForearmBend', handL: 'lHand', midL: 'lMid1', armR: 'rShldrBend', foreR: 'rForearmBend', handR: 'rHand', idxR: 'rIndex1', midR: 'rMid1', ringR: 'rRing1', pinkR: 'rPinky1', thumbR: 'rThumb1', idxR2: 'rIndex2', midR2: 'rMid2', legL: 'lThighBend', shinL: 'lShin', footL: 'lFoot', legR: 'rThighBend', shinR: 'rShin', footR: 'rFoot' };
const HIDE = /Teeth|Mouth|EyeMoisture|Cornea|Eyelashes|Briefs|Fingernails|Toenails|EyeSocket/;
export const DEF0 = { armL: [.2, -1, .03], foreL: [.1, -1, .12], armR: [-.2, -1, .03], foreR: [-.1, -1, .12], head: [0, 1, .04] };
export function xman(o = {}) {
  const inner = SkeletonUtils.clone(RAW.scene); const root = new THREE.Group(); root.add(inner);
  inner.updateMatrixWorld(true); inner.traverse(o => { if (o.isSkinnedMesh) o.skeleton.pose(); });
  const by = {}; inner.traverse(o => { if (o.isBone) by[o.name.replace(/_\d+$/, '')] = o; });
  const B = {}; for (const k in BN) B[k] = by[BN[k]];
  // draw order: organs (renderOrder 20, they stamp stencil=1) -> skin depth pre-pass (23) -> skin colour (24): nearly opaque over the room,
  // but only a thin glass sheen where an organ is behind it (stencil test), so organs read clearly through a glossy navy shell
  const mat = xrayMat(o); Object.assign(mat, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  const EYE = { Sclera: '#b7c4d6', Irises: '#4f6784', Pupils: '#070c16' };
  // colourless glass eyes: same navy glass as the skin, a touch lighter + glossier so the eyeball still reads; iris only a faint ring
  const eyeGlass = (c, a0, a1, env) => { const e = xrayMat({ color: c, a0, a1, vein: 0, env, rim: '#c4dcff' }); e.roughness = .06; return e; };
  const eyeM = { Sclera: eyeGlass('#2a3d5e', .55, .9, 1.4), Irises: eyeGlass('#22324f', .6, .9, 1.2), Pupils: eyeGlass('#121c30', .7, .92, 1.0) };
  const pre = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, depthWrite: true });   // depth pre-pass: only the front-most skin layer gets coloured (no inner sockets / far arm showing through)
  const depthMeshes = [];
  inner.traverse(m => { if (m.isMesh) { const mn = m.material.name; if (HIDE.test(m.name) || HIDE.test(mn)) { m.visible = false; return; } m.material = EYE[mn] ? eyeM[mn] : mat; m.userData.eye = !!EYE[mn]; m.frustumCulled = false; m.renderOrder = 24; m.castShadow = false; depthMeshes.push(m); } });
  const sheen = xrayMat({ a0: .12, a1: .6, color: '#0b1528', rim: '#b4d0ff', vein: .35, env: 1.1 });
  const twin = (m, mt, ro) => { const d = new THREE.SkinnedMesh(m.geometry, mt); d.bind(m.skeleton, m.bindMatrix); d.frustumCulled = false; d.renderOrder = ro; m.parent.add(d); d.position.copy(m.position); d.quaternion.copy(m.quaternion); d.scale.copy(m.scale); return d; };
  for (const m of depthMeshes) { twin(m, pre, 23); if (!m.userData.eye) twin(m, sheen, 25); }
  // scale to 1.78 m, feet on floor
  root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(inner, true); const k = 1.8 / (bb.max.y - bb.min.y);
  inner.scale.setScalar(k * inner.scale.x); root.updateMatrixWorld(true); const bb2 = new THREE.Box3().setFromObject(inner, true); inner.position.y -= bb2.min.y; inner.position.x -= (bb2.min.x + bb2.max.x) / 2; inner.position.z -= (bb2.min.z + bb2.max.z) / 2; root.updateMatrixWorld(true);
  const rest = {}; for (const kk in B) if (B[kk]) rest[kk] = B[kk].quaternion.clone();
  const W = v => new THREE.Vector3(...v).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
  function pose(P = {}) {
    for (const kk in rest) B[kk].quaternion.copy(rest[kk]); root.updateMatrixWorld(true);
    const Q = Object.assign({}, DEF0, P);
    if (Q.head) { aim(B.neck, B.neckU, W(Q.head)); aim(B.neckU, B.head, W(Q.head)); }
    for (const s of ['L', 'R']) { aim(B['arm' + s], B['fore' + s], W(Q['arm' + s])); aim(B['fore' + s], B['hand' + s], W(Q['fore' + s])); if (Q['hand' + s]) aim(B['hand' + s], s === 'R' ? B.midR : B.midL, W(Q['hand' + s])); }
    if (Q.pinch) for (const f of ['idxR', 'midR']) { const b = B[f]; b.rotateZ(Q.pinch); }
    root.updateMatrixWorld(true);
  }
  pose(o.pose || {});
  const wp = (n) => B[n].getWorldPosition(new THREE.Vector3());
  return { root, B, by, pose, wp, mat, sheen };
}

// ---------- bright white lab, heavily defocused behind the man ----------
export function lab(G, o = {}) {
  const r = rng(o.seed || 3);
  const hemi = new THREE.HemisphereLight('#f4f8ff', '#c9d2dc', 1.4); G.add(hemi);
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(2, 4, 4); G.add(key);
  const rimL = new THREE.DirectionalLight('#cfe0ff', 1.6); rimL.position.set(-4, 2, -3); G.add(rimL);
  const M = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: 0, emissive: e ? c : '#000', emissiveIntensity: e });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M('#d9dee4')); floor.rotation.x = -Math.PI / 2; G.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), M('#eef1f4')); back.position.set(0, 4, -7); G.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), M('#e8ecf0')); side.position.set(-7, 4, 0); side.rotation.y = Math.PI / 2; G.add(side);
  const side2 = side.clone(); side2.position.x = 7; side2.rotation.y = -Math.PI / 2; G.add(side2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M('#f2f4f6')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.3; G.add(ceil);
  // ceiling light panels
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 2; j++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.45, 2.5), toneMapped: false })); p.rotation.x = Math.PI / 2; p.position.set(i * 2.2, 3.29, j * 2.2); G.add(p); }
  // cabinets along the walls
  const cab = M('#c9d6e2'), cab2 = M('#f4f6f8');
  for (let i = -6; i <= 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, .95, .6), i % 3 ? cab2 : cab); b.position.set(i * 1.2, .48, -6.6); G.add(b); const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, .04, .64), M('#b8c2cc')); top.position.set(i * 1.2, .97, -6.6); G.add(top); const up = new THREE.Mesh(new THREE.BoxGeometry(1.15, .8, .4), cab2); up.position.set(i * 1.2, 2.1, -6.75); G.add(up); }
  for (let i = -4; i <= 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .95, 1.1), i % 2 ? cab : cab2); b.position.set(-6.65, .48, i * 1.3); G.add(b); const b2 = b.clone(); b2.position.x = 6.65; G.add(b2); }
  // window strip with a hint of green outside (far window)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.75, .95, .55), toneMapped: false })); win.position.set(3, 1.9, -6.98); G.add(win);
  // surgical lamp (three discs on an arm) up-left
  const lamp = new THREE.Group(); lamp.position.set(-2.6, 2.75, -2.5); G.add(lamp);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.32, .36, .12, 40), M('#e6eaee')); d.position.set(Math.cos(i * 2.1) * .5, -.1 - i * .05, Math.sin(i * 2.1) * .5); lamp.add(d); const l = new THREE.Mesh(new THREE.CircleGeometry(.27, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0), toneMapped: false })); l.rotation.x = Math.PI / 2; l.position.copy(d.position); l.position.y -= .062; lamp.add(l); }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .8), M('#cfd5db')); arm.position.y = .35; lamp.add(arm);
  // trolley + monitor
  const tr = new THREE.Mesh(new THREE.BoxGeometry(.7, .9, .5), cab2); tr.position.set(2.4, .45, -2.8); G.add(tr);
  const mon = new THREE.Mesh(new THREE.BoxGeometry(.6, .4, .05), M('#2a3440')); mon.position.set(2.4, 1.35, -2.8); G.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.54, .34), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .9, .7), toneMapped: false })); scr.position.set(2.4, 1.35, -2.77); G.add(scr);
  return { hemi, key, rimL };
}
