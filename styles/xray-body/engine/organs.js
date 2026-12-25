// procedural organs placed inside the X-ray man (metres, man faces +Z, feet at y=0, 1.8 m tall)
import { THREE, rng, clamp, lerp } from './core3.js';

const NOISE = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+1.7; a*=.5; } return s; }
float ridge(vec3 p){ float v=0., a=1.; for(int k=0;k<3;k++){ float n=n3(p); v+=a*(1.-smoothstep(.0,.05,abs(n-.5))); p=p*2.2+2.3; a*=.5; } return v; }`;

// organ material: glossy wet tissue + vessel lines + optional smoke-grey haze and tar-black blotches
export function tissue(col, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: o.rough ?? .38, metalness: 0, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: .9, transparent: true, opacity: 1, depthWrite: true });
  const U = { uVes: { value: o.ves ?? .5 }, uVesCol: { value: new THREE.Color(o.vesCol || '#9e2f3a') }, uVesScale: { value: o.vesScale ?? 28 }, uSmoke: { value: 0 }, uTar: { value: 0 }, uOrig: { value: new THREE.Vector3(...(o.orig || [0, 0, 0])) }, uReach: { value: o.reach ?? .2 }, uGlow: { value: 0 }, uGlowCol: { value: new THREE.Color(o.glowCol || '#ffb02e') }, uBright: { value: 0 }, uLight: { value: new THREE.Color(o.light || '#ffd2c8') } };
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uVes,uVesScale,uSmoke,uTar,uReach,uGlow,uBright; uniform vec3 uVesCol,uOrig,uGlowCol,uLight; varying vec3 vWP;` + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 p=vWP*uVesScale; float v=ridge(p)*uVes; float mott=fbm3(vWP*60.);
    diffuseColor.rgb*=.86+.28*mott; diffuseColor.rgb=mix(diffuseColor.rgb,uVesCol,clamp(v*.55,0.,.8));
    float d=length(vWP-uOrig); float sm=clamp(uSmoke*1.4-d/uReach*.9,0.,1.)*smoothstep(0.,.3,uSmoke);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.33,.32)*(.8+.4*mott),sm*.88);
    float bl=fbm3(vWP*38.+3.)*.65+fbm3(vWP*110.)*.35; float tk=smoothstep(.62-uTar*.55,.68-uTar*.5,bl+uTar*.25);
    vec3 tarc=mix(vec3(.30,.28,.28),vec3(.07,.06,.06),smoothstep(.3,1.,uTar));
    diffuseColor.rgb=mix(diffuseColor.rgb,tarc*(.7+.6*mott),clamp(uTar*1.25,0.,1.)*.55+tk*uTar*.45);
    diffuseColor.rgb=mix(diffuseColor.rgb,uLight,uBright*.25); }`)
      .replace('#include <opaque_fragment>', `outgoingLight+=uGlowCol*uGlow; outgoingLight+=uLight*uBright*.18;
  #include <opaque_fragment>`);
  };
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// deformed sphere: f(dir) -> radius vector multiplier, plus noise bumps
function blobGeo(seg, shape) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * .75)); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); shape(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// one lung. side = +1 (man's left, x>0) or -1
function lungGeo(side) {
  return blobGeo(72, v => {
    const y = v.y;                                   // -1 base .. 1 apex
    const taper = .58 + .42 * Math.pow(sstep(1.05, -.25, y), .6);   // narrow apex
    let x = v.x * taper, z = v.z * taper * 1.05;
    // flatten the medial face (toward the heart)
    const med = -side;                                // medial direction sign in x
    if (x * med > 0) x *= .55 + .1 * (1 - Math.abs(y));
    // cardiac notch on the left lung, lower-front-medial
    if (side > 0 && x < 0 && v.z > 0 && y < .2) { const k = sstep(.2, -.5, y) * sstep(0, .6, v.z); x *= 1 - .55 * k; }
    // concave base over the diaphragm
    let yy = y; if (y < -.55) yy = -.55 - (y + .55) * .35 + .12 * (1 - (v.x * v.x + v.z * v.z));
    // lobes: soft fissure bumps
    const bump = .025 * Math.sin(v.x * 9 + v.y * 7) * Math.sin(v.z * 8);
    v.set((x + bump) * .094, yy * .158, z * .1);
  });
}
function heartGeo() {
  return blobGeo(56, v => {
    // cone-ish: wide base (top), apex (bottom); tilt applied by the mesh
    const y = v.y; const w = .55 + .45 * sstep(-1, .5, y);
    const lobe = 1 + .08 * Math.sin(Math.atan2(v.z, v.x) * 2 + 1);
    v.set(v.x * w * lobe * .052, y * .066, v.z * w * .045);
  });
}
function brainGeo() {
  const g = blobGeo(110, v => {
    const fiss = 1 - .12 * Math.exp(-v.x * v.x * 120) * sstep(-.3, .6, v.y);   // longitudinal fissure
    let y = v.y; if (y < -.2) y = -.2 + (y + .2) * .7;
    v.set(v.x * .064 * fiss, y * .056, v.z * .082);
  });
  // gyri: displace along the normal with a ridged pattern
  const p = g.attributes.position, n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const s = a.clone().multiplyScalar(70); const r = Math.abs(Math.sin(s.x + 2 * Math.sin(s.y * .8 + s.z * .5)) * Math.sin(s.z * .9 + 1.7 * Math.sin(s.x * .6 + s.y))); a.addScaledVector(b, -.0045 * (1 - r)); p.setXYZ(i, a.x, a.y, a.z); }
  g.computeVertexNormals(); return g;
}
function liverGeo() {
  return blobGeo(56, v => { const w = .45 + .55 * sstep(.9, -.6, v.x); let y = v.y * w; if (y < 0) y *= .55; v.set(v.x * .1, y * .06, v.z * .07 * (.6 + .4 * w)); });
}
// tube through points
export function tube(pts, r, mat, seg = 64, rs = 12, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .5);
  const g = new THREE.TubeGeometry(c, seg, r, rs, false);
  if (o.rings) { const p = g.attributes.position, nrm = g.attributes.normal, v = new THREE.Vector3(), nn = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const k = Math.floor(i / (rs + 1)) / seg; v.fromBufferAttribute(p, i); nn.fromBufferAttribute(nrm, i); v.addScaledVector(nn, r * .14 * Math.max(0, Math.sin(k * o.rings * Math.PI * 2))); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); m.userData.curve = c; return m;
}
// snake path for the small intestine inside a box
function gutPath(seed, box, n) {
  const r = rng(seed), pts = []; const [x0, x1, y0, y1, z0, z1] = box; let y = y1;
  const rows = 7; for (let i = 0; i < rows; i++) {
    const yy = lerp(y1, y0, i / (rows - 1)); const dir = i % 2 ? -1 : 1; const m = 7;
    for (let j = 0; j <= m; j++) { const u = j / m; const xx = lerp(dir > 0 ? x0 : x1, dir > 0 ? x1 : x0, u); pts.push([xx + (r() - .5) * .012, yy + Math.sin(u * Math.PI * 3 + i) * .012 + (r() - .5) * .008, lerp(z0, z1, .5 + .5 * Math.sin(u * 9 + i * 2)) ]); }
  }
  return pts;
}

// build every organ, returns handles
export function organs(G, o = {}) {
  const R = {};
  const pink = '#e98f8c';
  // lungs
  R.lungMat = tissue(pink, { ves: .55, vesCol: '#b8424a', vesScale: 34, orig: [0, 1.36, 0], reach: .22, light: '#ffd9d6' });
  R.lungL = new THREE.Mesh(lungGeo(1), R.lungMat); R.lungL.position.set(.094, 1.30, .0);
  R.lungR = new THREE.Mesh(lungGeo(-1), R.lungMat); R.lungR.position.set(-.094, 1.30, .0); R.lungR.scale.x = 1.05;
  G.add(R.lungL, R.lungR);
  // trachea + bronchi (rings), slightly translucent cartilage
  R.airMat = tissue('#e9c3bb', { ves: .15, vesScale: 60, rough: .45 });
  R.trachea = tube([[0, 1.575, .02], [0, 1.52, .014], [0, 1.47, .006], [0, 1.44, .0]], .0105, R.airMat, 48, 14, { rings: 16 });
  R.bronL = tube([[0, 1.39, .01], [.03, 1.36, .005], [.06, 1.335, 0]], .0075, R.airMat, 24, 12, { rings: 5 });
  R.bronR = tube([[0, 1.39, .01], [-.03, 1.365, .005], [-.06, 1.34, 0]], .008, R.airMat, 24, 12, { rings: 5 });
  G.add(R.trachea, R.bronL, R.bronR);
  // heart
  R.heartMat = tissue('#a82a34', { ves: .4, vesCol: '#d88a70', vesScale: 22, light: '#ff8a80', glowCol: '#ff3b30' });
  R.heart = new THREE.Mesh(heartGeo(), R.heartMat); R.heart.position.set(.022, 1.235, .06); R.heart.rotation.set(.35, 0, .55); R.heart.userData.s0 = .85; G.add(R.heart);
  // aorta arch + carotids (to the brain)
  R.artMat = tissue('#c3343c', { ves: 0, rough: .3, glowCol: '#ff4040' });
  R.aorta = tube([[.005, 1.29, .045], [.0, 1.35, .03], [.02, 1.375, .0], [.035, 1.35, -.03], [.03, 1.26, -.04], [.02, 1.15, -.04]], .0085, R.artMat, 60, 12);
  R.carL = tube([[.012, 1.37, .015], [.024, 1.45, .0], [.028, 1.53, -.012], [.03, 1.585, -.025], [.028, 1.605, -.04]], .0026, R.artMat, 60, 10);
  R.carR = tube([[-.005, 1.365, .015], [-.024, 1.45, .0], [-.028, 1.53, -.012], [-.03, 1.585, -.025], [-.028, 1.605, -.04]], .0026, R.artMat, 60, 10);
  G.add(R.aorta, R.carL, R.carR);
  // brain
  R.brainMat = tissue('#e7a6a4', { ves: .25, vesCol: '#b85a62', vesScale: 40, glowCol: '#ffc23a', light: '#fff0c8' });
  R.brain = new THREE.Mesh(brainGeo(), R.brainMat); R.brain.position.set(0, 1.728, -.022); R.brain.scale.setScalar(.86); G.add(R.brain);
  // liver, stomach, intestines (context)
  R.liver = new THREE.Mesh(liverGeo(), tissue('#6d2a28', { ves: .2, vesCol: '#3c1414', rough: .3 })); R.liver.position.set(-.045, 1.13, .03); R.liver.rotation.z = -.18; G.add(R.liver);
  R.stomach = tube([[.035, 1.17, .02], [.085, 1.15, .035], [.10, 1.10, .045], [.075, 1.065, .055], [.025, 1.07, .055], [-.01, 1.085, .05]], .028, tissue('#e2793a', { ves: .25, vesCol: '#b8502a', rough: .32 }), 60, 18); G.add(R.stomach);
  const gm = tissue('#e98d7b', { ves: .2, vesCol: '#c45b52', vesScale: 50, rough: .35 });
  R.gut = tube(gutPath(5, [-.085, .085, .9, 1.03, .02, .08], 0), .0115, gm, 900, 10); G.add(R.gut);
  R.colon = tube([[-.11, .87, .05], [-.115, 1.0, .05], [-.105, 1.055, .055], [0, 1.045, .07], [.105, 1.055, .055], [.115, 1.0, .05], [.11, .9, .05], [.06, .86, .05], [.01, .84, .04]], .019, tissue('#d9806c', { ves: .25, rough: .4 }), 160, 14, { rings: 30 }); G.add(R.colon);
  for (const k in R) if (R[k] && R[k].isMesh) R[k].renderOrder = 20;
  return R;
}
