// "ถ้าสูบบุหรี่ทุกวัน" — 12 shots on the tightened VO (34.7 s)
import { rng, camera, THREE, lookCam, camKeys, clamp, lerp, ease, eOut, eIO } from './core3.js';
import { xman, lab } from './body.js';
import { organs, tube } from './organs.js';
import { place } from './real.js';
import { cigarette, smokePlume, flow, lighter, vessel, cilia } from './fx.js';
export const END = 35.2, XF = .32;
const C3 = (pts) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
const kin = (t, a, d = .25) => clamp((t - a) / d, 0, 1);                 // 0..1 pop-in
const win = (t, a, b, d = .25) => Math.min(kin(t, a, d), clamp((b - t) / .2, 0, 1));
const LIPS = [0, 1.641, .064];
const SKEL = { h: 1.72, pos: [0, .905, -.005], a: .11 };
// smoke: mouth -> pharynx -> trachea -> bronchi -> lobes
const MOUTH = [[0, 1.642, .07], [0, 1.636, .035], [0, 1.615, .01], [0, 1.588, .012], [0, 1.55, .018], [0, 1.49, .013], [0, 1.43, .007], [0, 1.39, .004]];
const AIR = [];
for (const s of [1, -1]) for (const [ex, ey, ez] of [[.10, 1.37, .01], [.11, 1.29, .03], [.10, 1.21, -.01], [.07, 1.25, -.04], [.13, 1.33, -.02]]) AIR.push(C3([...MOUTH, [s * .03, 1.362, .005], [s * .06, 1.335, 0], [s * ex * .8, (1.335 + ey) / 2, ez / 2], [s * ex, ey, ez]]));
// nicotine: lungs -> heart -> aorta -> carotids -> brain
const NIC = [];
for (const s of [1, -1]) for (const [bx, by, bz] of [[.03, 1.75, .02], [.045, 1.72, -.03], [.02, 1.7, -.06], [.04, 1.77, -.02]]) NIC.push(C3([[s * .07, 1.3, .0], [.02, 1.27, .04], [.005, 1.31, .04], [0, 1.35, .03], [s * .016, 1.4, .012], [s * .025, 1.47, -.002], [s * .027, 1.55, -.012], [s * .026, 1.63, -.022], [s * .02, 1.68, -.025], [s * bx, by, bz]]));

// lung / organ state over the whole clip
const smokeK = t => t < 3.6 ? 0 : t < 16.2 ? ease((t - 5.4) / 2.9) * (t > 13 ? .85 : 1) : Math.max(0, .85 - (t - 16.2) / 2);
const tarK = t => t < 16.3 ? 0 : t < 21.3 ? .32 * ease((t - 16.4) / 2.2) : Math.min(1, .32 + .68 * ease((t - 21.6) / 2.8));

function body(G, o = {}) {
  lab(G); const m = xman(); G.add(m.root); const R = organs(G);
  for (const k of ['lungL', 'lungR', 'heart', 'liver', 'stomach', 'gut', 'colon', 'brain', 'aorta', 'bronL', 'bronR']) R[k].visible = false;
  R.trachea.visible = false; G.add(R.trach2 = (() => { const t = R.trachea.clone(); t.visible = true; return t; })());
  R.lungMat.userData.U.uVes.value = .35;
  G.add(place('lungs', { size: ['x', .27], pos: [0, 1.31, -.012], mat: R.lungMat })).children.at(-1).scale.z = .82;
  R.heartMat.userData.U.uVes.value = .22;
  R.heartMat.color.set('#992631'); R.heart = place('heart', { size: ['y', .132], pos: [.018, 1.262, .022], mat: R.heartMat, rot2: [0, 0, .25] }); G.add(R.heart);
  { const lv = place('liver', { size: ['x', .155], pos: [-.035, 1.118, .0], rot: [0, -Math.PI / 2, 0], hide: ['inferior_vena_cava001_Material012_0'] }); lv.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.roughness = .5; o.material.metalness = 0; } }); G.add(lv); }
  G.add(place('stomach', { size: ['y', .17], pos: [.06, 1.08, .04] }));
  G.add(place('gut', { size: ['x', .25], pos: [0, .95, .035] }));
  const br = place('brain', { size: ['y', .1], pos: [0, 1.745, -.03] }); G.add(br);
  const bm = []; br.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffb020'); o.material.emissiveIntensity = 0; bm.push(o.material); } });
  R.brainGlow = k => bm.forEach(mm => mm.emissiveIntensity = k);
  // skeleton (CC BY samura2021): faint ivory X-ray bones, drawn after the organs, fading out as the camera closes in
  const bone = new THREE.MeshStandardMaterial({ color: '#e3e8ee', roughness: .35, metalness: 0, transparent: true, opacity: .25, depthWrite: false, depthTest: false, emissive: '#1a2436', emissiveIntensity: .15 });
  const sk = place('skel', { size: ['y', SKEL.h], pos: SKEL.pos, mat: bone, order: 24.5 }); G.add(sk);
  sk.userData.tick = () => { const d = Math.hypot(camera.position.x, camera.position.z - .02); bone.opacity = SKEL.a * clamp((d - .55) / .55, 0, 1); sk.visible = bone.opacity > .005; };
  // nervous system (no free full-body nerve model exists -> thin glowing nerve tubes following the posed bones): spinal cord, cranial, brachial, intercostal, sciatic + twigs
  const nv = new THREE.Group(); G.add(nv);
  const nm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9a8').multiplyScalar(1.15), transparent: true, opacity: .5, depthWrite: false, depthTest: false, toneMapped: false });
  const P = n => m.wp(n).toArray(), off = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + d[2]], r = rng(7);
  const twigs = (pts, n, len, rad) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))); for (let i = 0; i < n; i++) { const u = .12 + .8 * r(), a = c.getPoint(u), tg = c.getTangent(u); const sd = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(tg).normalize(); const b = a.clone().addScaledVector(sd, len * (.5 + r())).addScaledVector(tg, len * .6), mid = a.clone().lerp(b, .5).addScaledVector(sd, len * .15); nv.add(tube([a.toArray(), mid.toArray(), b.toArray()], rad, nm, 10, 4)); } };
  const nerve = (pts, rad, nt = 0, tl = .05) => { nv.add(tube(pts, rad, nm, Math.max(24, pts.length * 10), 5)); if (nt) twigs(pts, nt, tl, rad * .55); };
  const back = [0, 0, -.035];
  const cord = [[0, 1.665, -.035], off(P('neckU'), back), off(P('neck'), back), off(P('chestU'), back), off(P('chestL'), back), off(P('abdU'), back), off(P('abdL'), back), off(P('hips'), [0, -.02, -.04])];
  nerve(cord, .0032);
  for (const sd of [1, -1]) {
    const L = sd > 0 ? 'L' : 'R', X = v => [v[0], v[1], v[2]];
    // cranial / facial branches fanning to the face
    for (const [ey, ez, ex] of [[1.69, .055, .035], [1.6, .045, .055]]) nerve([[0, 1.665, -.03], [sd * .04, 1.65, -.01], [sd * ex, ey, ez]], .0009);
    // brachial plexus -> arm -> hand
    const sh = P('arm' + L), el = P('fore' + L), wr = P('hand' + L), fi = P('mid' + L);
    const nk = off(P('neck'), [sd * .03, -.02, -.02]);
    nerve([nk, off(sh, [-sd * .03, -.02, 0]), off(sh, [0, -.04, .005]), off(el, [-sd * .008, 0, .008]), off(wr, [-sd * .005, 0, .006]), fi], .0019, 7, .045);
    nerve([nk, off(sh, [-sd * .025, -.03, -.01]), off(el, [sd * .01, .01, -.012]), off(wr, [sd * .01, 0, -.004]), off(fi, [sd * .01, -.01, 0])], .0014, 5, .04);
    // lumbar -> femoral (front) + sciatic (back) down the leg
    const hp = P('leg' + L), kn = P('shin' + L), an = P('foot' + L);
    nerve([off(P('abdL'), [sd * .03, 0, -.03]), off(hp, [-sd * .02, .04, .03]), off(hp, [0, -.08, .04]), off(kn, [0, .1, .03])], .0016, 5, .05);
    nerve([off(P('hips'), [sd * .04, -.03, -.05]), off(hp, [0, -.06, -.05]), off(kn, [0, .06, -.035]), off(kn, [0, -.06, -.02]), off(an, [0, .03, -.01]), off(an, [0, -.04, .08])], .0021, 8, .055);
  }
  nv.traverse(o => { if (o.isMesh) { o.renderOrder = 24.6; o.frustumCulled = false; } });
  nv.userData.tick = () => { nm.opacity = .42 * clamp((Math.hypot(camera.position.x, camera.position.z - .02) - .55) / .55, 0, 1); nv.visible = nm.opacity > .005; };
  const S = { m, R, sk, nv };
  if (o.cig !== false) { const c = cigarette({ lit: o.lit ?? 1 }); c.position.set(...LIPS); c.rotation.set(.22, -.32, 0); G.add(c); S.cig = c; S.plume = smokePlume(G, () => c.userData.tip(), { n: 60, a: .2 }); }
  if (o.air) S.air = flow(G, AIR, { n: 700, col: '#6f6a66', size: 34, a: .5, speed: .38, jit: .0045 });
  if (o.nic) S.nic = flow(G, NIC, { n: 420, col: '#ffcf3a', size: 13, a: .9, speed: .5, add: true, jit: .003 });
  return S;
}
function organState(S, t) {
  const L = S.R.lungMat.userData.U; L.uSmoke.value = smokeK(t); L.uTar.value = tarK(t);
}
// heart beat: rate in Hz; returns scale pulse 0..1
const beat = (t, hz) => { const p = (t * hz) % 1; return Math.exp(-p * 9) + .5 * Math.exp(-Math.max(0, p - .18) * 12) * (p > .18 ? 1 : 0); };
function heart(S, t, hz, glow = 0) { const b = beat(t, hz); S.R.heart.scale.setScalar(1 + .06 * b); S.R.heartMat.userData.U.uGlow.value = glow * b * .35; }
const DOF = (focus, ap = .32) => ({ ap, focus, exp: .92 });

export const SHOTS = [
  // S1 0-3.42 hook: man with a lit cigarette, slow orbit + push-in
  { t0: 0, t1: 3.42, grade: DOF(1.55), build: G => body(G),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.15); S.cig.userData.set(1, .9 + .25 * Math.sin(t * 2.2)); S.plume.update(t, 1);
      camKeys([[0, [.95, 1.5, 1.95], [0, 1.43, 0], 34], [3.42, [.32, 1.52, 1.4], [0, 1.47, .0], 34]], lt, .003); },
    ov(t) { const k = kin(t, .15, .3); pill('ถ้าสูบบุหรี่ทุกวัน', W / 2, 230, { size: 72, k }); pill('ร่างกายจะเป็นยังไง?', W / 2, 362, { size: 60, k: kin(t, .45, .3), fg: '#ffb23e' }); } },
  // S2 3.42-8.42 inhale: smoke runs down the windpipe into both lungs
  { t0: 3.42, t1: 8.42, grade: DOF(.98), build: G => body(G, { air: true }),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.2); const inh = clamp((t - 3.55) / .5, 0, 1) * clamp((5.6 - t) / .6, 0, 1); S.cig.userData.set(1, 1 + inh * .9); S.plume.update(t, 1 - inh * .7);
      S.air.update(t, eIO((t - 3.7) / 3.6), clamp((t - 3.6) / .3, 0, 1) * (1 - .4 * clamp((t - 7.6) / .8, 0, 1)));
      camKeys([[0, [.16, 1.49, 1.22], [0, 1.455, 0], 34], [5, [.05, 1.48, 1.06], [0, 1.45, 0], 34]], lt, .002); },
    ov(t) { pill('สารเคมี 7,000+ ชนิด', W / 2, 250, { size: 58, k: win(t, 4.95, 8.3), dot: '#9aa3ad' }); } },
  // S3 8.42-11.48 nicotine to the brain in under 10 s
  { t0: 8.42, t1: 11.48, grade: DOF(.5), build: G => body(G, { nic: true }),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.35); S.cig.userData.set(1, .9); S.plume.update(t, 1);
      const head = eIO((t - 9.0) / 1.9); S.nic.update(t, head, clamp((t - 8.9) / .3, 0, 1));
      S.R.brainGlow(.45 * clamp((t - 10.6) / .5, 0, 1) * (.75 + .25 * Math.sin(t * 9)));
      camKeys([[0, [.44, 1.55, .5], [0, 1.55, 0], 34], [3.06, [.34, 1.66, .4], [0, 1.64, -.01], 34]], lt, .002); },
    ov(t) { const n = Math.min(10, Math.floor(1 + 9 * clamp((t - 8.55) / 1.05, 0, 1))); const k = kin(t, 8.5, .2);
      big(`${n} วินาที`, W / 2, 330, 120, '#ffcf3a', k); if (t > 9.9) pill('นิโคติน → สมอง', W / 2, 470, { size: 50, k: kin(t, 9.95), dot: '#ffcf3a' }); } },
  // S4 11.48-13.15 heart races
  { t0: 11.48, t1: 13.15, grade: DOF(.4), build: G => body(G),
    update(t, lt, S) { organState(S, t); const hz = lerp(1.3, 2.4, clamp((t - 11.5) / .8, 0, 1)); heart(S, t, hz, .5); S.cig.userData.set(1, .9); S.plume.update(t, 1);
      S.R.artMat.userData.U.uGlow.value = .25 * beat(t, hz);
      camKeys([[0, [.16, 1.22, .6], [.02, 1.25, .04], 34], [1.67, [.09, 1.24, .5], [.02, 1.25, .04], 34]], lt, .002); },
    ov(t) { pill('หัวใจเต้นเร็วขึ้น', W / 2, 250, { size: 56, k: kin(t, 11.6), dot: '#ff4a4a' }); } },
  // S5 13.15-16.15 inside a blood vessel: CO knocks oxygen off the red cells
  { t0: 13.15, t1: 16.15, grade: { exp: 1.05, bloom: .3, ap: .5, focus: 3.2, sat: 1.05 }, build: G => ({ v: vessel(G, { ts: 14.6, tspan: 1.3 }) }),
    update(t, lt, S) { S.v.update(t, lt); camKeys([[0, [-3.4, .5, 1.6], [1.5, -.1, -.2], 46], [3, [-2.4, .3, 1.2], [2.5, -.1, -.3], 46]], lt, .01); },
    ov(t) { pill('ออกซิเจน (O₂)', 300, 220, { size: 42, k: kin(t, 13.3), dot: '#7fd0ff' }); pill('คาร์บอนมอนอกไซด์ (CO)', 680, 330, { size: 42, k: kin(t, 13.5), dot: '#3a3a3e' }); } },
  // S6a 16.15-18.62 tar starts to coat the lungs
  { t0: 16.15, t1: 18.62, grade: DOF(.52), build: G => body(G),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.6); S.cig.userData.set(1, .9); S.plume.update(t, 1);
      camKeys([[0, [-.05, 1.33, .66], [0, 1.3, 0], 36], [2.47, [.03, 1.31, .52], [0, 1.29, 0], 36]], lt, .002); },
    ov(t) { pill('น้ำมันดิน (ทาร์)', W / 2, 250, { size: 56, k: kin(t, 16.3), dot: '#5a3418' }); } },
  // S6b 18.62-21.24 cilia waving, tar flows over them, they stop
  { t0: 18.62, t1: 21.24, grade: { exp: 1.0, bloom: .2, ap: .55, focus: 3.6 }, build: G => ({ c: cilia(G) }),
    update(t, lt, S) { const front = lerp(-5.5, 4.2, eIO((t - 18.9) / 2.0)); S.c.update(t, lt, front);
      camKeys([[0, [.2, 1.9, 4.6], [0, .35, 0], 40], [2.62, [-.1, 1.5, 3.6], [0, .35, .2], 40]], lt, .006); },
    ov(t) { pill('ขนกวัด (ซีเลีย)', W / 2, 250, { size: 54, k: win(t, 18.75, 20.4), dot: '#f3d6dc' }); pill('หยุดทำงาน', W / 2, 250, { size: 58, k: kin(t, 20.45), bg: 'rgba(150,24,24,.92)' }); } },
  // S7a 21.24-24.70 years pass: lungs turn grey-black
  { t0: 21.24, t1: 24.70, grade: DOF(.5), build: G => body(G),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.3); S.cig.userData.set(1, .9); S.plume.update(t, 1);
      camKeys([[0, [-.2, 1.34, .58], [0, 1.3, 0], 36], [3.46, [.16, 1.31, .5], [0, 1.29, 0], 36]], lt, .002); },
    ov(t) { const y = Math.min(20, 1 + Math.floor(19 * clamp((t - 21.4) / 3.0, 0, 1))); big(`ปีที่ ${y}`, W / 2, 320, 116, '#fff', kin(t, 21.3, .2)); } },
  // S7b 24.70-28.44 wide: black lungs, 15-30x lung-cancer risk
  { t0: 24.70, t1: 28.44, grade: DOF(1.5), build: G => body(G),
    update(t, lt, S) { organState(S, t); heart(S, t, 1.3); S.cig.userData.set(1, .9); S.plume.update(t, 1);
      camKeys([[0, [.75, 1.42, 1.45], [0, 1.36, 0], 36], [3.74, [-.5, 1.4, 1.35], [0, 1.37, 0], 36]], lt, .003); },
    ov(t) { pill('เสี่ยงมะเร็งปอด', W / 2, 230, { size: 56, k: kin(t, 24.8), bg: 'rgba(150,24,24,.92)' }); big('15–30 เท่า', W / 2, 410, 140, '#ffb23e', kin(t, 27.0, .2)); } },
  // S8a 28.44-30.30 quit: the cigarette goes out and falls away, blood brightens
  { t0: 28.44, t1: 30.30, grade: DOF(1.05), build: G => body(G),
    update(t, lt, S) { organState(S, t); const q = clamp((t - 28.6) / .6, 0, 1); S.cig.userData.set(q < 1 ? 1 : 0, .9 * (1 - q)); S.plume.update(t, 1 - q);
      const f = Math.max(0, t - 29.15); S.cig.position.set(LIPS[0], LIPS[1] - 4.9 * f * f, LIPS[2] + .1 * f); S.cig.rotation.set(.22 + f * 6, -.32, f * 3);
      const br = clamp((t - 29.2) / .9, 0, 1); heart(S, t, 1.1, .4); S.R.artMat.userData.U.uGlow.value = br * (.3 + .15 * beat(t, 1.1)); S.R.lungMat.userData.U.uBright.value = br * .5;
      camKeys([[0, [0, 1.5, 1.3], [0, 1.45, 0], 34], [1.86, [0, 1.49, 1.06], [0, 1.45, 0], 34]], lt, .002); },
    ov(t) { pill('เลิกได้ 12 ชั่วโมง', W / 2, 250, { size: 58, k: kin(t, 28.6), bg: 'rgba(16,120,96,.94)' }); } },
  // S8b 30.30-32.64 back in the vessel: CO leaves, oxygen returns
  { t0: 30.30, t1: 32.64, grade: { exp: 1.12, bloom: .32, ap: .5, focus: 3.2, sat: 1.08 }, build: G => ({ v: vessel(G, { ts: 30.75, tspan: 1.0, mode: 'clear', seed: 12 }) }),
    update(t, lt, S) { S.v.update(t, lt); camKeys([[0, [-3.2, .45, 1.5], [1.5, -.1, -.2], 46], [2.34, [-2.5, .3, 1.25], [2.5, -.1, -.3], 46]], lt, .01); },
    ov(t) { pill('CO ในเลือดกลับมาปกติ', W / 2, 250, { size: 54, k: kin(t, 31.55), bg: 'rgba(16,120,96,.94)' }); } },
  // S9 32.64-35.2 a new cigarette, a lighter rises... will you light it?
  { t0: 32.64, t1: 35.2, grade: DOF(.4, .25), build: G => { const S = body(G, { lit: 0 }); S.lt = lighter(); G.add(S.lt); return S; },
    update(t, lt, S) { organState(S, t); heart(S, t, 1.2); S.cig.userData.set(0); S.plume.update(t, 0);
      const tip = S.cig.userData.tip ? null : null; const up = eOut((t - 32.9) / 1.0);
      const tp = S.cig.userData.tip(); S.lt.position.set(tp.x + .004, lerp(tp.y - .16, tp.y - .045, up), tp.z + .004); S.lt.rotation.set(0, .5, 0); S.lt.userData.flame(clamp((t - 33.55) / .12, 0, 1), t);
      camKeys([[0, [.46, 1.615, .13], [0, 1.608, .11], 32], [2.56, [.36, 1.615, .125], [0, 1.61, .112], 32]], lt, .002); },
    ov(t) { big('คุณจะจุดไหม?', W / 2, 330, 104, '#fff', kin(t, 33.85, .2)); } },
];
export const COVERS = [
  { t: 26.4, draw() { pill('ถ้าสูบบุหรี่ทุกวัน', W / 2, 250, { size: 84 }); big('ปอดจะเป็นแบบนี้', W / 2, 470, 124, '#ffb23e'); } },
];
