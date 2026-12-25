// "ถ้าดื่มน้ำหวานทุกวัน" — 10 shots synced to Gemini 3.8 TTS (35.93 s VO, END = 36.63 s)
import { rng, camera, THREE, camKeys, clamp, lerp, ease, eOut, eIO, canvasTex } from '/core3.js';
import { xman, lab } from '/body.js';
import { organs, tissue, tube } from '/organs.js';
import { place } from '/real.js';
import { flow } from '/fx.js';

export const END = 36.63, XF = 0.32;

const C3 = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
const kin = (t, a, d = 0.25) => clamp((t - a) / d, 0, 1);
const win = (t, a, b, d = 0.25) => Math.min(kin(t, a, d), clamp((b - t) / 0.2, 0, 1));
const D2 = new THREE.Object3D();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const SKEL = { h: 1.72, pos: [0, 0.905, -0.005], a: 0.11 };
const LIVER_BASE_COL = new THREE.Color('#7a2b25');
const LIVER_FAT_COL = new THREE.Color('#bf8b2c');

// S2: mouth -> esophagus -> stomach -> small intestine
const SWALLOW = [
  C3([[0, 1.641, 0.064], [0, 1.62, 0.025], [0, 1.54, 0.012], [0.005, 1.41, 0.005], [0.02, 1.28, 0.012], [0.042, 1.17, 0.024], [0.064, 1.10, 0.042], [0.052, 1.04, 0.046], [0.015, 0.985, 0.04], [-0.03, 0.945, 0.038]]),
  C3([[0, 1.638, 0.06], [0, 1.60, 0.02], [-0.004, 1.48, 0.008], [0.01, 1.35, 0.008], [0.03, 1.22, 0.02], [0.068, 1.12, 0.04], [0.06, 1.06, 0.048], [0.02, 1.00, 0.042], [0.045, 0.95, 0.038]]),
  C3([[0, 1.641, 0.062], [0.003, 1.57, 0.018], [0, 1.44, 0.006], [0.015, 1.31, 0.01], [0.035, 1.19, 0.022], [0.056, 1.08, 0.042], [0.01, 1.02, 0.045], [-0.05, 0.96, 0.036], [0.0, 0.915, 0.035]]),
];

// S4: chest/heart -> carotids -> brain dopamine reward pathway
const DOPA = [];
for (const s of [1, -1]) {
  for (const [bx, by, bz] of [[0.03, 1.75, 0.02], [0.045, 1.72, -0.03], [0.02, 1.70, -0.06], [0.04, 1.77, -0.02]]) {
    DOPA.push(C3([
      [s * 0.04, 1.29, 0.02],
      [0.015, 1.27, 0.04],
      [0.005, 1.32, 0.038],
      [0, 1.36, 0.028],
      [s * 0.016, 1.41, 0.012],
      [s * 0.025, 1.48, -0.002],
      [s * 0.027, 1.55, -0.012],
      [s * 0.026, 1.63, -0.022],
      [s * 0.02, 1.68, -0.025],
      [s * bx, by, bz],
    ]));
  }
}

// S5: small intestine -> portal vein -> liver lobes
const FRUCTOSE = [
  C3([[0.04, 0.96, 0.038], [0.022, 1.01, 0.034], [0.004, 1.055, 0.024], [-0.018, 1.095, 0.015], [-0.045, 1.125, 0.012]]),
  C3([[0.0, 0.955, 0.042], [0.002, 1.015, 0.03], [-0.008, 1.065, 0.022], [-0.028, 1.105, 0.014], [-0.065, 1.115, 0.018]]),
  C3([[-0.035, 0.97, 0.038], [-0.02, 1.02, 0.032], [-0.012, 1.07, 0.02], [-0.025, 1.115, 0.012], [-0.01, 1.14, 0.022]]),
  C3([[0.025, 0.985, 0.035], [0.01, 1.035, 0.028], [-0.015, 1.08, 0.022], [-0.042, 1.118, 0.018], [-0.072, 1.128, 0.008]]),
];

function body(G, o = {}) {
  lab(G);
  const m = xman();
  G.add(m.root);
  const R = organs(G);

  for (const k of ['lungL', 'lungR', 'heart', 'liver', 'stomach', 'gut', 'colon', 'brain', 'aorta', 'bronL', 'bronR']) {
    R[k].visible = false;
  }
  R.trachea.visible = false;
  R.trach2 = R.trachea.clone();
  R.trach2.visible = true;
  G.add(R.trach2);

  // Healthy pink lungs
  R.lungMat.userData.U.uVes.value = 0.3;
  R.lungMat.userData.U.uSmoke.value = 0;
  R.lungMat.userData.U.uTar.value = 0;
  G.add(place('lungs', { size: ['x', 0.27], pos: [0, 1.31, -0.012], mat: R.lungMat })).children.at(-1).scale.z = 0.82;

  // Heart
  R.heartMat.userData.U.uVes.value = 0.22;
  R.heartMat.color.set('#992631');
  R.heart = place('heart', { size: ['y', 0.132], pos: [0.018, 1.262, 0.022], mat: R.heartMat, rot2: [0, 0, 0.25] });
  G.add(R.heart);

  // Real liver GLB with dynamic healthy -> fatty shift + lipid droplets
  R.liverMat = tissue('#7a2b25', { ves: 0.26, vesCol: '#451414', rough: 0.34, light: '#f4d36b', glowCol: '#f2b632' });
  const lv = place('liver', {
    size: ['x', 0.158],
    pos: [-0.036, 1.118, 0.008],
    rot: [0, -Math.PI / 2, 0],
    hide: ['inferior_vena_cava001_Material012_0'],
    mat: R.liverMat,
    order: 20,
  });
  G.add(lv);

  // 42 golden lipid droplets nestled tightly across the liver lobes
  const dr = rng(42);
  const dropCount = 42;
  const dropGeo = new THREE.SphereGeometry(0.0072, 14, 10);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: '#e5a92a',
    emissive: '#8f5d08',
    emissiveIntensity: 0.25,
    roughness: 0.25,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.95,
    depthWrite: true,
  });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  drops.renderOrder = 21;
  drops.frustumCulled = false;
  const dropData = [];
  for (let i = 0; i < dropCount; i++) {
    const u = dr();
    const x = lerp(-0.102, -0.012, u);
    const yMid = lerp(1.106, 1.132, u);
    const spreadY = u < 0.55 ? 0.028 : 0.018;
    const y = yMid + (dr() - 0.5) * spreadY * 1.5;
    const z = 0.024 + (dr() - 0.35) * 0.022;
    dropData.push({ p: V(x, y, z), s: 0.55 + dr() * 0.72, thresh: dr() * 0.7 });
  }
  G.add(drops);

  R.setLiverFat = (k, t = 0) => {
    const f = clamp(k, 0, 1);
    R.liverMat.color.copy(LIVER_BASE_COL).lerp(LIVER_FAT_COL, f);
    R.liverMat.userData.U.uBright.value = f * 0.28;
    R.liverMat.userData.U.uGlow.value = f * 0.08;
    R.liverMat.roughness = lerp(0.34, 0.26, f);
    let any = false;
    for (let i = 0; i < dropCount; i++) {
      const d = dropData[i];
      const sc = clamp((f - d.thresh * 0.8) / 0.35, 0, 1);
      if (sc > 0.01) any = true;
      const pulse = 1 + 0.06 * Math.sin(t * 2.8 + i);
      D2.position.copy(d.p);
      D2.scale.setScalar(Math.max(0.0001, d.s * ease(sc) * pulse));
      D2.updateMatrix();
      drops.setMatrixAt(i, D2.matrix);
    }
    drops.visible = any;
    drops.instanceMatrix.needsUpdate = true;
  };
  R.setLiverFat(0, 0);

  // Stomach & intestine with warm amber emissive glow for intake beat
  const gutMats = [];
  const collectGlow = grp => grp.traverse(obj => {
    if (obj.isMesh && obj.material) {
      obj.material = obj.material.clone();
      if ('emissive' in obj.material) {
        obj.material.emissive = new THREE.Color('#ff9c2a');
        obj.material.emissiveIntensity = 0;
        gutMats.push(obj.material);
      }
    }
  });
  const stomach = place('stomach', { size: ['y', 0.17], pos: [0.06, 1.08, 0.04] });
  collectGlow(stomach);
  G.add(stomach);
  const gut = place('gut', { size: ['x', 0.25], pos: [0, 0.95, 0.035] });
  collectGlow(gut);
  G.add(gut);
  R.gutGlow = k => gutMats.forEach(mm => { mm.emissiveIntensity = k; });

  // Brain with golden dopamine glow
  const br = place('brain', { size: ['y', 0.1], pos: [0, 1.745, -0.03] });
  G.add(br);
  const bm = [];
  br.traverse(obj => {
    if (obj.isMesh) {
      obj.material = obj.material.clone();
      obj.material.emissive = new THREE.Color('#ffb020');
      obj.material.emissiveIntensity = 0;
      bm.push(obj.material);
    }
  });
  R.brainGlow = k => bm.forEach(mm => { mm.emissiveIntensity = k; });

  // Faint ivory X-ray skeleton (fades out closer than ~1.1 m)
  const bone = new THREE.MeshStandardMaterial({
    color: '#e3e8ee', roughness: 0.35, metalness: 0,
    transparent: true, opacity: 0.25, depthWrite: false, depthTest: false,
    emissive: '#1a2436', emissiveIntensity: 0.15,
  });
  const sk = place('skel', { size: ['y', SKEL.h], pos: SKEL.pos, mat: bone, order: 24.5 });
  G.add(sk);
  sk.userData.tick = () => {
    const d = Math.hypot(camera.position.x, camera.position.z - 0.02);
    bone.opacity = SKEL.a * clamp((d - 0.55) / 0.55, 0, 1);
    sk.visible = bone.opacity > 0.005;
  };

  // Faint golden nervous system following posed bones
  const nv = new THREE.Group();
  G.add(nv);
  const nm = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffe9a8').multiplyScalar(1.15),
    transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, toneMapped: false,
  });
  const P = n => m.wp(n).toArray();
  const off = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
  const r = rng(7);
  const twigs = (pts, n, len, rad) => {
    const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)));
    for (let i = 0; i < n; i++) {
      const u = 0.12 + 0.8 * r();
      const a = c.getPoint(u);
      const tg = c.getTangent(u);
      const sd = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(tg).normalize();
      const b = a.clone().addScaledVector(sd, len * (0.5 + r())).addScaledVector(tg, len * 0.6);
      const mid = a.clone().lerp(b, 0.5).addScaledVector(sd, len * 0.15);
      nv.add(tube([a.toArray(), mid.toArray(), b.toArray()], rad, nm, 10, 4));
    }
  };
  const nerve = (pts, rad, nt = 0, tl = 0.05) => {
    nv.add(tube(pts, rad, nm, Math.max(24, pts.length * 10), 5));
    if (nt) twigs(pts, nt, tl, rad * 0.55);
  };
  const back = [0, 0, -0.035];
  nerve([
    [0, 1.665, -0.035], off(P('neckU'), back), off(P('neck'), back),
    off(P('chestU'), back), off(P('chestL'), back), off(P('abdU'), back),
    off(P('abdL'), back), off(P('hips'), [0, -0.02, -0.04]),
  ], 0.0032);
  for (const sd of [1, -1]) {
    const L = sd > 0 ? 'L' : 'R';
    for (const [ey, ez, ex] of [[1.69, 0.055, 0.035], [1.6, 0.045, 0.055]]) {
      nerve([[0, 1.665, -0.03], [sd * 0.04, 1.65, -0.01], [sd * ex, ey, ez]], 0.0009);
    }
    const sh = P('arm' + L), el = P('fore' + L), wr = P('hand' + L), fi = P('mid' + L);
    const nk = off(P('neck'), [sd * 0.03, -0.02, -0.02]);
    nerve([nk, off(sh, [-sd * 0.03, -0.02, 0]), off(sh, [0, -0.04, 0.005]), off(el, [-sd * 0.008, 0, 0.008]), off(wr, [-sd * 0.005, 0, 0.006]), fi], 0.0019, 7, 0.045);
    nerve([nk, off(sh, [-sd * 0.025, -0.03, -0.01]), off(el, [sd * 0.01, 0.01, -0.012]), off(wr, [sd * 0.01, 0, -0.004]), off(fi, [sd * 0.01, -0.01, 0])], 0.0014, 5, 0.04);
    const hp = P('leg' + L), kn = P('shin' + L), an = P('foot' + L);
    nerve([off(P('abdL'), [sd * 0.03, 0, -0.03]), off(hp, [-sd * 0.02, 0.04, 0.03]), off(hp, [0, -0.08, 0.04]), off(kn, [0, 0.1, 0.03])], 0.0016, 5, 0.05);
    nerve([off(P('hips'), [sd * 0.04, -0.03, -0.05]), off(hp, [0, -0.06, -0.05]), off(kn, [0, 0.06, -0.035]), off(kn, [0, -0.06, -0.02]), off(an, [0, 0.03, -0.01]), off(an, [0, -0.04, 0.08])], 0.0021, 8, 0.055);
  }
  nv.traverse(obj => { if (obj.isMesh) { obj.renderOrder = 24.6; obj.frustumCulled = false; } });
  nv.userData.tick = () => {
    nm.opacity = 0.42 * clamp((Math.hypot(camera.position.x, camera.position.z - 0.02) - 0.55) / 0.55, 0, 1);
    nv.visible = nm.opacity > 0.005;
  };

  const S = { m, R, sk, nv };
  if (o.swallow) S.swallow = flow(G, SWALLOW, { n: 520, col: '#ffae2b', size: 22, a: 0.9, speed: 0.48, add: true, jit: 0.006, seed: 13 });
  if (o.dopa) S.dopa = flow(G, DOPA, { n: 440, col: '#ffcf3a', size: 15, a: 0.92, speed: 0.55, add: true, jit: 0.003, seed: 17 });
  if (o.fructose) S.fructose = flow(G, FRUCTOSE, { n: 380, col: '#ff9c2a', size: 17, a: 0.92, speed: 0.58, add: true, jit: 0.004, seed: 23 });
  return S;
}

// ---------- macro: blood vessel flooded with golden glucose crystals ----------
function rbcGeo() {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24, r = u * 0.5;
    const y = (0.5 - 0.38 * Math.exp(-u * u * 6)) * Math.sqrt(Math.max(0, 1 - u * u)) * 0.55 + 0.02;
    pts.push(new THREE.Vector2(r, y));
  }
  for (let i = 24; i >= 0; i--) {
    const p = pts[i];
    pts.push(new THREE.Vector2(p.x, -p.y));
  }
  const g = new THREE.LatheGeometry(pts, 40);
  g.computeVertexNormals();
  return g;
}

function sugarVessel(G, o = {}) {
  const R = rng(o.seed || 19);
  G.add(new THREE.HemisphereLight('#ffd8c8', '#3c0808', 1.25));
  const key = new THREE.PointLight('#fff0e2', 7, 30, 1.4);
  key.position.set(0, 1.6, 3.2);
  G.add(key);

  const wallTex = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#7a1418';
    x.fillRect(0, 0, w, h);
    const r = rng(8);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(${150 + r() * 80},${28 + r() * 28},${28 + r() * 20},${0.15 + r() * 0.2})`;
      x.beginPath();
      x.ellipse(r() * w, r() * h, 4 + r() * 18, 2 + r() * 6, r() * 3, 0, 7);
      x.fill();
    }
    for (let i = 0; i < 40; i++) {
      x.strokeStyle = `rgba(255,150,140,${0.1 + r() * 0.14})`;
      x.lineWidth = 1 + r() * 2;
      x.beginPath();
      let a = r() * w, b = r() * h;
      x.moveTo(a, b);
      for (let k = 0; k < 8; k++) { a += (r() - 0.3) * 40; b += (r() - 0.5) * 20; x.lineTo(a, b); }
      x.stroke();
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(6, 2);
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(4, 4, 80, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: 0.5, emissive: '#3a0606', emissiveIntensity: 0.55 })
  );
  wall.rotation.z = Math.PI / 2;
  G.add(wall);

  const N = 90;
  const cells = new THREE.InstancedMesh(
    rbcGeo(),
    new THREE.MeshPhysicalMaterial({ color: '#d0202a', roughness: 0.35, clearcoat: 0.55, sheen: 0.45, sheenColor: new THREE.Color('#ff8a80') }),
    N
  );
  G.add(cells);
  const C = [];
  for (let i = 0; i < N; i++) {
    const a = R() * 6.28, rr = Math.sqrt(R()) * 2.9;
    C.push({ x: -12 + R() * 26, y: Math.cos(a) * rr, z: Math.sin(a) * rr, rx: R() * 6, ry: R() * 6, sp: 0.8 + R() * 0.5, s: 0.9 + R() * 0.25 });
  }

  const GN = 220;
  const gluc = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({
      color: '#fff1b8',
      emissive: '#ffbe3b',
      emissiveIntensity: 1.05,
      roughness: 0.16,
      metalness: 0.15,
    }),
    GN
  );
  G.add(gluc);
  const GL = [];
  for (let i = 0; i < GN; i++) {
    const a = R() * 6.28, rr = Math.sqrt(R()) * 2.75;
    GL.push({
      x: -10 + R() * 22,
      y: Math.cos(a) * rr,
      z: Math.sin(a) * rr,
      rx: R() * 6,
      ry: R() * 6,
      sp: 0.95 + R() * 0.75,
      s: 0.65 + R() * 0.95,
      ph: R() * 6.28,
      baseKeep: i < 24,
    });
  }

  const e = new THREE.Euler(), q = new THREE.Quaternion();
  const ts = o.ts ?? 9.5;
  const tspan = o.tspan ?? 1.8;

  return {
    update(t, lt) {
      for (let i = 0; i < N; i++) {
        const c = C[i];
        const x = c.x + lt * 0.62 * c.sp;
        e.set(c.rx + lt * 0.3 * c.sp, c.ry + lt * 0.22, 0);
        q.setFromEuler(e);
        D2.position.set(x, c.y + Math.sin(lt + i) * 0.05, c.z);
        D2.quaternion.copy(q);
        D2.scale.setScalar(c.s);
        D2.updateMatrix();
        cells.setMatrixAt(i, D2.matrix);
      }
      cells.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < GN; i++) {
        const g = GL[i];
        const k = o.mode === 'clear'
          ? (g.baseKeep ? 0.85 : clamp(1 - (t - ts) / tspan, 0, 1))
          : (g.baseKeep ? 1.0 : clamp((t - (ts - g.ph * 0.16)) / tspan, 0, 1));
        const x = g.x + lt * 1.15 * g.sp;
        e.set(g.rx + lt * 1.1, g.ry + lt * 0.9, lt * 0.5);
        q.setFromEuler(e);
        D2.position.set(x, g.y + Math.sin(lt * 1.6 + g.ph) * 0.12, g.z + Math.cos(lt * 1.4 + g.ph) * 0.1);
        D2.quaternion.copy(q);
        D2.scale.setScalar(Math.max(0.0001, g.s * ease(k)));
        D2.updateMatrix();
        gluc.setMatrixAt(i, D2.matrix);
      }
      gluc.instanceMatrix.needsUpdate = true;
    },
  };
}

const beat = (t, hz) => {
  const p = (t * hz) % 1;
  return Math.exp(-p * 9) + 0.5 * Math.exp(-Math.max(0, p - 0.18) * 12) * (p > 0.18 ? 1 : 0);
};
function heart(S, t, hz, glow = 0) {
  const b = beat(t, hz);
  S.R.heart.scale.setScalar(1 + 0.06 * b);
  S.R.heartMat.userData.U.uGlow.value = glow * b * 0.35;
}
const DOF = (focus, ap = 0.32) => ({ ap, focus, exp: 0.92 });

export const SHOTS = [
  // S1 0.00–3.49 Hook: standing glass man, slow orbit + push-in
  {
    t0: 0, t1: 3.49, grade: DOF(1.55),
    build: G => body(G),
    update(t, lt, S) {
      heart(S, t, 1.15);
      S.R.setLiverFat(0, t);
      camKeys([
        [0, [0.92, 1.54, 2.02], [0, 1.49, 0], 34],
        [3.49, [0.30, 1.54, 1.46], [0, 1.50, 0], 34],
      ], lt, 0.003);
    },
    ov(t) {
      pill('ถ้าดื่มน้ำหวานทุกวัน', W / 2, 205, { size: 66, k: kin(t, 0.12, 0.28) });
      pill('ร่างกายจะเป็นยังไง?', W / 2, 330, { size: 56, k: kin(t, 0.45, 0.28), fg: '#ffb23e' });
    },
  },

  // S2 3.49–7.82 Intake: golden sugar streams down esophagus into stomach & small intestine
  {
    t0: 3.49, t1: 7.82, grade: DOF(1.02),
    build: G => body(G, { swallow: true }),
    update(t, lt, S) {
      heart(S, t, 1.2);
      S.R.setLiverFat(0, t);
      const p = eIO((t - 3.65) / 3.4);
      S.swallow.update(t, p, clamp((t - 3.6) / 0.3, 0, 1));
      S.R.gutGlow(0.35 * clamp((t - 5.4) / 0.8, 0, 1) * (0.85 + 0.15 * Math.sin(t * 5)));
      camKeys([
        [0, [0.22, 1.38, 1.26], [0.02, 1.24, 0.02], 36],
        [4.33, [0.08, 1.22, 0.96], [0.02, 1.12, 0.03], 36],
      ], lt, 0.002);
    },
    ov(t) {
      pill('น้ำตาล 10+ ช้อนชา', W / 2, 245, { size: 56, k: win(t, 4.45, 7.65), dot: '#ffae2b' });
    },
  },

  // S3 7.82–12.71 Macro blood vessel: glucose crystals surge rapidly
  {
    t0: 7.82, t1: 12.71, grade: { exp: 1.06, bloom: 0.34, ap: 0.48, focus: 3.2, sat: 1.08 },
    build: G => ({ v: sugarVessel(G, { mode: 'spike', ts: 9.0, tspan: 1.6, seed: 19 }) }),
    update(t, lt, S) {
      S.v.update(t, lt);
      camKeys([
        [0, [-3.3, 0.45, 1.55], [1.6, -0.05, -0.2], 46],
        [4.89, [-2.2, 0.25, 1.15], [2.7, -0.08, -0.3], 46],
      ], lt, 0.01);
    },
    ov(t) {
      const m = Math.min(15, 1 + Math.floor(14 * clamp((t - 7.95) / 1.25, 0, 1)));
      big(`${m} นาที`, W / 2, 325, 110, '#ffcf3a', kin(t, 7.9, 0.2));
      if (t > 9.0) pill('น้ำตาลในเลือดพุ่งสูง', W / 2, 465, { size: 50, k: kin(t, 9.05), dot: '#ffe07d' });
    },
  },

  // S4 12.71–17.89 Dopamine surge -> crash craving loop
  {
    t0: 12.71, t1: 17.89, grade: DOF(0.52),
    build: G => body(G, { dopa: true }),
    update(t, lt, S) {
      heart(S, t, 1.38);
      S.R.setLiverFat(0, t);
      const crash = clamp((t - 15.7) / 0.85, 0, 1);
      const head = eIO((t - 12.85) / 1.6);
      S.dopa.update(t, head, (1 - 0.65 * crash) * clamp((t - 12.8) / 0.25, 0, 1));
      const peak = clamp((t - 13.4) / 0.55, 0, 1) * (0.8 + 0.2 * Math.sin(t * 9));
      S.R.brainGlow(lerp(peak * 0.6, 0.08, crash));
      camKeys([
        [0, [0.46, 1.60, 0.60], [0, 1.61, 0], 34],
        [5.18, [0.32, 1.72, 0.48], [0, 1.72, -0.01], 34],
      ], lt, 0.002);
    },
    ov(t) {
      pill('โดพามีนพุ่ง → รู้สึกฟิน', W / 2, 195, { size: 50, k: win(t, 12.95, 15.65), dot: '#ffcf3a' });
      pill('พอกระแสตก → อยากหวานอีก', W / 2, 195, { size: 46, k: kin(t, 15.75), bg: 'rgba(135,34,40,.92)', dot: '#ff9c7a' });
    },
  },

  // S5 17.89–22.85 Excess fructose -> liver fat accumulation
  {
    t0: 17.89, t1: 22.85, grade: DOF(0.5),
    build: G => body(G, { fructose: true }),
    update(t, lt, S) {
      heart(S, t, 1.32);
      const k = 0.58 * ease((t - 19.6) / 2.8);
      S.R.setLiverFat(k, t);
      S.fructose.update(t, eIO((t - 18.05) / 2.0), clamp((t - 18.0) / 0.3, 0, 1));
      camKeys([
        [0, [-0.22, 1.15, 0.56], [-0.03, 1.10, 0.02], 36],
        [4.96, [-0.09, 1.13, 0.45], [-0.03, 1.12, 0.01], 36],
      ], lt, 0.002);
    },
    ov(t) {
      pill('ฟรุกโตส → ตับสะสมไขมัน', W / 2, 245, { size: 48, k: kin(t, 18.2), dot: '#f5b82e' });
    },
  },

  // S6a 22.85–26.29 Years pass: fatty liver thickens & heart works harder
  {
    t0: 22.85, t1: 26.29, grade: DOF(0.62),
    build: G => body(G),
    update(t, lt, S) {
      const k = lerp(0.58, 1.0, ease((t - 22.9) / 2.9));
      S.R.setLiverFat(k, t);
      const hz = lerp(1.5, 2.25, clamp((t - 24.4) / 1.0, 0, 1));
      heart(S, t, hz, 0.55);
      S.R.artMat.userData.U.uGlow.value = 0.22 * beat(t, hz);
      camKeys([
        [0, [-0.22, 1.24, 0.66], [0, 1.18, 0.01], 36],
        [3.44, [0.20, 1.22, 0.58], [0, 1.18, 0.01], 36],
      ], lt, 0.002);
    },
    ov(t) {
      const y = Math.min(10, 1 + Math.floor(9 * clamp((t - 22.95) / 2.5, 0, 1)));
      big(`ปีที่ ${y}`, W / 2, 320, 112, '#fff', kin(t, 22.9, 0.2));
    },
  },

  // S6b 26.29–28.80 Wide hero: fatty liver + racing heart, 2x+ diabetes risk
  {
    t0: 26.29, t1: 28.80, grade: DOF(1.48),
    build: G => body(G),
    update(t, lt, S) {
      S.R.setLiverFat(1.0, t);
      heart(S, t, 2.2, 0.6);
      camKeys([
        [0, [0.76, 1.48, 1.68], [0, 1.45, 0], 36],
        [2.51, [-0.50, 1.46, 1.56], [0, 1.45, 0], 36],
      ], lt, 0.003);
    },
    ov(t) {
      pill('เสี่ยงเบาหวาน & ไขมันพอกตับ', W / 2, 200, { size: 46, k: kin(t, 26.35), bg: 'rgba(150,24,24,.92)' });
      big('2 เท่า+', W / 2, 365, 132, '#ffb23e', kin(t, 27.15, 0.22));
    },
  },

  // S7a 28.80–31.76 Recovery macro: 14 days low sugar clears excess glucose
  {
    t0: 28.80, t1: 31.76, grade: { exp: 1.12, bloom: 0.30, ap: 0.48, focus: 3.2, sat: 1.08 },
    build: G => ({ v: sugarVessel(G, { mode: 'clear', ts: 29.25, tspan: 1.5, seed: 31 }) }),
    update(t, lt, S) {
      S.v.update(t, lt);
      camKeys([
        [0, [-3.1, 0.42, 1.48], [1.6, -0.05, -0.2], 46],
        [2.96, [-2.4, 0.28, 1.2], [2.5, -0.06, -0.3], 46],
      ], lt, 0.01);
    },
    ov(t) {
      pill('ลดหวานแค่ 14 วัน', W / 2, 245, { size: 56, k: kin(t, 28.95), bg: 'rgba(16,120,96,.94)' });
    },
  },

  // S7b 31.76–33.18 Liver burns off excess fat & heart calms down
  {
    t0: 31.76, t1: 33.18, grade: DOF(0.58),
    build: G => body(G),
    update(t, lt, S) {
      const k = lerp(1.0, 0.25, ease(lt / 1.3));
      S.R.setLiverFat(k, t);
      heart(S, t, 1.12, 0.18);
      camKeys([
        [0, [-0.16, 1.20, 0.62], [-0.01, 1.16, 0.01], 36],
        [1.42, [0.08, 1.18, 0.54], [-0.01, 1.16, 0.01], 36],
      ], lt, 0.002);
    },
    ov(t) {
      pill('น้ำตาลนิ่ง • ตับเผาไขมัน', W / 2, 245, { size: 48, k: kin(t, 31.82), bg: 'rgba(16,120,96,.94)' });
    },
  },

  // S8 33.18–36.63 Closing question: clean calm glass human
  {
    t0: 33.18, t1: END, grade: DOF(1.12),
    build: G => body(G),
    update(t, lt, S) {
      S.R.setLiverFat(0.18, t);
      heart(S, t, 1.1);
      camKeys([
        [0, [0.38, 1.54, 1.48], [0, 1.54, 0], 34],
        [3.45, [0.16, 1.55, 1.28], [0, 1.55, 0], 34],
      ], lt, 0.002);
    },
    ov(t) {
      pill('แก้วต่อไป...', W / 2, 200, { size: 54, k: kin(t, 33.3, 0.22) });
      big('หวานกี่เปอร์เซ็นต์?', W / 2, 355, 92, '#ffb23e', kin(t, 34.35, 0.25));
    },
  },
];

export const COVERS = [
  {
    t: 27.55,
    draw() {
      pill('ถ้าดื่มน้ำหวานทุกวัน', W / 2, 150, { size: 66 });
      big('ตับจะเป็นแบบนี้', W / 2, 295, 98, '#ffb23e');
    },
  },
];
