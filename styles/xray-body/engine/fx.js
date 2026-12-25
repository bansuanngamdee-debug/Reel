// props + particle effects: cigarette, smoke, flow particles along curves, blood-vessel macro, cilia macro, lighter
import { THREE, rng, clamp, lerp, ease, eOut, softTex, canvasTex } from './core3.js';
import { place } from './real.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2 = new THREE.Object3D();

// ---------- cigarette: paper + orange filter + ember. pointing along +Z of its group, filter end at origin ----------
export function cigarette(o = {}) {
  const g = new THREE.Group(); const L = .088, F = .026, r = .004;
  const filt = new THREE.Mesh(new THREE.CylinderGeometry(r, r, F, 24), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (x) => { x.fillStyle = '#d98a3a'; x.fillRect(0, 0, 64, 64); const R = rng(4); for (let i = 0; i < 260; i++) { x.fillStyle = R() < .5 ? '#b8692a' : '#f0b060'; x.fillRect(R() * 64, R() * 64, 1.5, 1.5); } }), roughness: .7 }));
  filt.rotation.x = Math.PI / 2; filt.position.z = F / 2; g.add(filt);
  const pap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L - F, 24), new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: .8 })); pap.rotation.x = Math.PI / 2; pap.position.z = F + (L - F) / 2; g.add(pap);
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(r * .97, r, .007, 24), new THREE.MeshStandardMaterial({ color: '#8d8a86', roughness: 1 })); ash.rotation.x = Math.PI / 2; ash.position.z = L + .0035; g.add(ash);
  const emb = new THREE.Mesh(new THREE.CircleGeometry(r * .95, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .8, .2), toneMapped: false })); emb.position.z = L + .0005; g.add(emb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: new THREE.Color(1, .35, .08), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.position.z = L + .002; glow.scale.setScalar(.03); g.add(glow);
  filt.visible = pap.visible = false;
  const real = place('cig', { size: ['x', L], pos: [0, 0, 0], order: 26 }); const holder = new THREE.Group(); holder.rotation.y = -Math.PI / 2; holder.position.z = L / 2; holder.add(real); g.add(holder);
  const capW = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, .007, 24), new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: .8 })); capW.rotation.x = Math.PI / 2; capW.position.z = L - .0025; g.add(capW);
  g.traverse(m => { if (m.isMesh || m.isSprite) m.renderOrder = 26; });
  // lit: 0 = unlit (no ash/ember), 1 = burning; k = ember intensity
  g.userData.set = (lit, k = 1) => { ash.visible = false; emb.visible = glow.visible = lit > 0; capW.visible = !lit; emb.material.color.setRGB(2.4 * k + .3, .55 * k + .1, .12 * k); glow.material.opacity = clamp(k, 0, 1.5) * .9; glow.scale.setScalar(.02 + .03 * k); if (!lit) { pap.position.z = F + (L - F) / 2; } };
  g.userData.set(o.lit ?? 1, o.k ?? 1); g.userData.tip = () => emb.getWorldPosition(new THREE.Vector3());
  return g;
}

// ---------- rising smoke from a point (soft grey sprites, stateless by time) ----------
export function smokePlume(G, tipFn, o = {}) {
  const n = o.n || 70, R = rng(o.seed || 7), P = [];
  for (let i = 0; i < n; i++) P.push({ ph: R(), sx: (R() - .5) * 2, sz: (R() - .5) * 2, sp: .7 + R() * .6, rot: R() * 6 });
  const mats = [], spr = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: softTex(), color: new THREE.Color(o.col || '#d7dbe0'), transparent: true, depthWrite: false, opacity: 0 }); const s = new THREE.Sprite(m); s.renderOrder = 27; G.add(s); spr.push(s); }
  const life = o.life || 2.6;
  return { update(t, k = 1) { const tip = tipFn(); for (let i = 0; i < n; i++) { const p = P[i]; const a = ((t / life * p.sp + p.ph) % 1); const s = spr[i];
      const h = a * (o.h || .45); s.position.set(tip.x + p.sx * (.004 + a * .05) + Math.sin(a * 6 + p.rot) * .015 * a, tip.y + h, tip.z + p.sz * (.004 + a * .04));
      s.scale.setScalar(.012 + a * (o.grow || .09)); s.material.opacity = k * (o.a || .22) * Math.sin(Math.PI * Math.min(1, a * 1.2)) * (1 - a * .4); } } };
}

// ---------- particles flowing along curves (smoke in airways / nicotine in arteries) ----------
export function flow(G, curves, o = {}) {
  const n = o.n || 300, R = rng(o.seed || 3), P = [];
  for (let i = 0; i < n; i++) P.push({ c: Math.floor(R() * curves.length), off: R(), j: [(R() - .5), (R() - .5), (R() - .5)], sp: .8 + R() * .4 });
  const pos = new Float32Array(n * 3), al = new Float32Array(n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { map: { value: softTex() }, col: { value: new THREE.Color(o.col || '#cfd3d8') }, size: { value: o.size || 40 }, k: { value: 1 } },
    vertexShader: `attribute float a; varying float vA; uniform float size; void main(){ vA=a; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size/(-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; uniform float k; varying float vA; void main(){ float t=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(col,t*vA*k); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 28; G.add(pts);
  const tmp = new THREE.Vector3();
  // head: 0..1 how far along the curves the front has travelled; dens: overall alpha
  return { m, update(t, head, dens = 1) { for (let i = 0; i < n; i++) { const p = P[i]; const c = curves[p.c]; const span = c.span || 1; let u = (p.off + t * (o.speed || .6) * p.sp) % 1; u = u * Math.min(1, head * span) ;
      const vis = head > 0 ? 1 : 0; c.getPointAt(clamp(u, 0, 1), tmp); const jr = o.jit || .004; pos[i * 3] = tmp.x + p.j[0] * jr; pos[i * 3 + 1] = tmp.y + p.j[1] * jr; pos[i * 3 + 2] = tmp.z + p.j[2] * jr;
      al[i] = vis * dens * (o.a || .6) * (u > Math.min(1, head * span) - .02 ? .4 : 1); }
      g.attributes.position.needsUpdate = true; g.attributes.a.needsUpdate = true; } };
}

// ---------- lighter (top part only) ----------
export function lighter() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.024, .07, .012), new THREE.MeshPhysicalMaterial({ color: '#c0262a', roughness: .25, clearcoat: 1, transparent: true })); body.position.y = -.04; g.add(body);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(.022, .012, .011), new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: .9, roughness: .3 })); cap.position.y = .0; g.add(cap);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .008, 16), new THREE.MeshStandardMaterial({ color: '#555', metalness: .8, roughness: .4 })); wheel.rotation.x = Math.PI / 2; wheel.position.set(.006, .009, 0); g.add(wheel);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 128, (x) => { const gr = x.createRadialGradient(32, 92, 2, 32, 80, 50); gr.addColorStop(0, 'rgba(160,200,255,1)'); gr.addColorStop(.18, 'rgba(255,230,140,1)'); gr.addColorStop(.5, 'rgba(255,140,30,.8)'); gr.addColorStop(1, 'rgba(255,90,0,0)'); x.fillStyle = gr; x.beginPath(); x.ellipse(32, 72, 16, 54, 0, 0, Math.PI * 2); x.fill(); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fl.scale.set(.016, .034, 1); fl.position.y = .022; g.add(fl);
  body.visible = cap.visible = wheel.visible = false; const real = place('lighter', { size: ['y', .078], pos: [0, -.039 + .014, 0], order: 27 }); g.add(real);
  g.traverse(m => { if (m.isMesh || m.isSprite) m.renderOrder = 27; });
  g.userData.flame = (k, t) => { fl.visible = k > .01; fl.scale.set(.022 * k * (1 + .06 * Math.sin(t * 40)), .05 * k * (1 + .1 * Math.sin(t * 31)), 1); fl.position.y = .006 + .025 * k; };
  return g;
}

// ---------- macro: inside a blood vessel ----------
function rbcGeo() { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, r = u * .5; const y = (.5 - .38 * Math.exp(-u * u * 6)) * Math.sqrt(Math.max(0, 1 - u * u)) * .55 + .02; pts.push(new THREE.Vector2(r, y)); } for (let i = 24; i >= 0; i--) { const p = pts[i]; pts.push(new THREE.Vector2(p.x, -p.y)); } const g = new THREE.LatheGeometry(pts, 40); g.computeVertexNormals(); return g; }
export function vessel(G, o = {}) {
  const R = rng(o.seed || 11);
  G.add(new THREE.HemisphereLight('#ffd0c8', '#400808', 1.2)); const key = new THREE.PointLight('#fff0e8', 6, 30, 1.5); key.position.set(0, 1.5, 3); G.add(key);
  const wallTex = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#7a1418'; x.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${150 + r() * 80},${30 + r() * 30},${30 + r() * 20},${.15 + r() * .2})`; const a = r() * w, b = r() * h; x.beginPath(); x.ellipse(a, b, 4 + r() * 18, 2 + r() * 6, r() * 3, 0, 7); x.fill(); } for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(255,140,140,${.1 + r() * .15})`; x.lineWidth = 1 + r() * 2; x.beginPath(); let a = r() * w, b = r() * h; x.moveTo(a, b); for (let k = 0; k < 8; k++) { a += (r() - .3) * 40; b += (r() - .5) * 20; x.lineTo(a, b); } x.stroke(); } });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 2);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 80, 64, 1, true), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: .5, emissive: '#3a0606', emissiveIntensity: .6 }));
  wall.rotation.z = Math.PI / 2; G.add(wall);
  const N = o.n || 90, geo = rbcGeo();
  const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .35, clearcoat: .5, sheen: .5, sheenColor: new THREE.Color('#ff8080') });
  const cells = new THREE.InstancedMesh(geo, cm, N); G.add(cells);
  const C = []; for (let i = 0; i < N; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 3.0; C.push({ x: -14 + R() * 30, y: Math.cos(a) * rr, z: Math.sin(a) * rr, rx: R() * 6, ry: R() * 6, sp: .8 + R() * .5, s: .9 + R() * .25, ts: (o.ts || 14.3) + (R() - .5) * (o.tspan || 1.4) }); }
  const O2 = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#7fd0ff', emissive: '#3aa0ff', emissiveIntensity: .7, roughness: .15, clearcoat: 1, transparent: true }), N * 3); G.add(O2);
  const CO = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 16, 12), new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: .6, transparent: true }), N * 3); G.add(CO);
  const free = new THREE.InstancedMesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: '#3a3a3e', roughness: .7 }), 160); G.add(free);
  const FR = []; for (let i = 0; i < 160; i++) FR.push({ x: -14 + R() * 30, y: (R() - .5) * 5, z: (R() - .5) * 5, ph: R() * 6 });
  const red = new THREE.Color('#d0202a'), dull = new THREE.Color('#6a1a22'), q = new THREE.Quaternion(), e = new THREE.Euler(), tmp = new THREE.Vector3(), cc = new THREE.Color();
  const OFF = [V(.32, .14, .05), V(-.18, .12, .26), V(-.12, .13, -.28)];
  // mode 'steal': O2 leaves, CO arrives at ts. mode 'clear': reverse (CO leaves, O2 returns)
  return { update(t, lt) {
    for (let i = 0; i < N; i++) { const c = C[i]; const x = c.x + lt * .55 * c.sp; e.set(c.rx + lt * .3 * c.sp, c.ry + lt * .2, 0); q.setFromEuler(e);
      D2.position.set(x, c.y + Math.sin(lt + i) * .05, c.z); D2.quaternion.copy(q); D2.scale.setScalar(c.s); D2.updateMatrix(); cells.setMatrixAt(i, D2.matrix);
      let u = clamp((t - c.ts) / .6, 0, 1); if (o.mode === 'clear') u = 1 - u;   // u = 1 -> CO bound
      cc.copy(red).lerp(dull, u * .9); cells.setColorAt(i, cc);
      for (let k = 0; k < 3; k++) { const off = OFF[k].clone().multiplyScalar(c.s).applyQuaternion(q); const away = off.clone().normalize();
        // O2: bound when u=0, drifts away as u->1
        const uo = o.mode === 'clear' ? 1 - clamp((t - c.ts - .1) / .9, 0, 1) : clamp((t - c.ts) / 1.2, 0, 1);
        D2.position.set(x, c.y, c.z).add(off).addScaledVector(away, uo * 1.4); D2.scale.setScalar(1 - uo * .7); D2.updateMatrix(); O2.setMatrixAt(i * 3 + k, D2.matrix);
        // CO: approaches before ts, bound after
        const uc = o.mode === 'clear' ? 1 - clamp((t - c.ts) / 1.0, 0, 1) : clamp((t - c.ts + .9) / .9, 0, 1);
        const d = o.mode === 'clear' ? (1 - uc) * 1.6 : (1 - uc) * 1.6;
        D2.position.set(x, c.y, c.z).add(off.clone().multiplyScalar(1.12)).addScaledVector(away, d).add(tmp.set(-d * .4, 0, 0)); D2.scale.setScalar(uc > .01 ? .85 + .15 * uc : 0.0001); D2.updateMatrix(); CO.setMatrixAt(i * 3 + k, D2.matrix); }
    }
    for (let i = 0; i < 160; i++) { const f = FR[i]; D2.position.set(f.x + lt * .9, f.y + Math.sin(lt * 1.3 + f.ph) * .2, f.z); const k = o.mode === 'clear' ? clamp(1 - (t - o.ts + .4) / 1.4, 0, 1) : clamp((t - (o.ts || 14.3) + 1.8) / 1.2, 0, 1); D2.scale.setScalar(k * (.6 + .5 * Math.sin(f.ph * 3) ** 2) + .0001); D2.updateMatrix(); free.setMatrixAt(i, D2.matrix); }
    cells.instanceMatrix.needsUpdate = O2.instanceMatrix.needsUpdate = CO.instanceMatrix.needsUpdate = free.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  } };
}

// ---------- macro: airway lining with cilia, then tar flowing over them ----------
export function cilia(G, o = {}) {
  const R = rng(o.seed || 21);
  G.add(new THREE.HemisphereLight('#ffe6ea', '#5a2030', 1.3)); const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(2, 5, 4); G.add(key);
  const flTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#c86a78'; x.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${200 + r() * 50},${90 + r() * 50},${100 + r() * 40},${.25})`; x.beginPath(); x.arc(r() * w, r() * h, 3 + r() * 9, 0, 7); x.fill(); } });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14, 60, 60), new THREE.MeshStandardMaterial({ map: flTex, roughness: .45 }));
  { const p = floor.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 1.3) * .12 + Math.cos(y * 1.1) * .1); } floor.geometry.computeVertexNormals(); }
  floor.rotation.x = -Math.PI / 2; G.add(floor);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: '#5a1c28', side: THREE.BackSide })); G.add(dome);
  const N = 2600, hair = new THREE.CapsuleGeometry(.022, .55, 3, 6); hair.translate(0, .3, 0);
  const hm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .35, clearcoat: .6 });
  const H = new THREE.InstancedMesh(hair, hm, N); G.add(H);
  const P = []; for (let i = 0; i < N; i++) { const x = (R() - .5) * 9, z = (R() - .5) * 9; P.push({ x, z, y: Math.sin(x * 1.3) * .12 + Math.cos(-z * 1.1) * .1, ph: R() * .6, s: .8 + R() * .4, lean: (R() - .5) * .2 }); }
  // tar sheet: glossy dark-brown blob front moving across (from -z far side toward camera)
  const tarMat = new THREE.MeshPhysicalMaterial({ color: '#3b2108', roughness: .3, clearcoat: .4, clearcoatRoughness: .15, envMapIntensity: .25, transparent: true, opacity: .97 });
  const tarGeo = new THREE.PlaneGeometry(10, 10, 120, 120); const tar = new THREE.Mesh(tarGeo, tarMat); tar.rotation.x = -Math.PI / 2; G.add(tar);
  const tp = tarGeo.attributes.position, base = Float32Array.from(tp.array);
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 1), new THREE.MeshStandardMaterial({ color: '#d8c9a8', roughness: .9 }), 60); G.add(dust);
  const DU = []; for (let i = 0; i < 60; i++) DU.push({ x: (R() - .5) * 8, z: (R() - .5) * 8, ph: R() });
  const brown = new THREE.Color('#5a3418'), wh = new THREE.Color('#f3d6dc'), cc = new THREE.Color(), e = new THREE.Euler();
  return { update(t, lt, front) {   // front: z position of the tar edge (moves +z toward camera); -99 = no tar
    for (let i = 0; i < N; i++) { const p = P[i]; const cov = clamp((front - p.z) / .6, 0, 1); const amp = .55 * (1 - cov * .97);
      const sw = Math.sin(lt * 7.5 - p.x * 1.1 + p.ph * 6) * amp; e.set(sw * .9, 0, p.lean - sw * .25); D2.rotation.copy(e); D2.position.set(p.x, p.y, p.z); D2.scale.set(p.s, p.s * (1 - cov * .25), p.s); D2.updateMatrix(); H.setMatrixAt(i, D2.matrix);
      cc.copy(wh).lerp(brown, cov); H.setColorAt(i, cc); }
    H.instanceMatrix.needsUpdate = true; if (H.instanceColor) H.instanceColor.needsUpdate = true;
    for (let i = 0; i < tp.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; const z = -y; const edge = front + Math.sin(x * 2.1) * .35 + Math.sin(x * 5.3 + 1) * .12; const inside = z < edge ? 1 : 0; const d = edge - z;
      const hgt = inside ? .42 + .1 * Math.sin(x * 3 + z * 2) * .5 + .08 * Math.min(1, d) - (d < .5 ? (.5 - d) * .6 : 0) : -1; tp.setZ(i, hgt + (Math.sin(x * 1.3) * .12 + Math.cos(z * 1.1) * .1)); }
    tp.needsUpdate = true; tarGeo.computeVertexNormals();
    for (let i = 0; i < 60; i++) { const d = DU[i]; const cov = clamp((front - d.z) / .6, 0, 1); const x = d.x + ((lt * .9 + d.ph * 8) % 8) * (1 - cov) - 4 * 0; D2.position.set(((x + 4) % 8) - 4, .78 + Math.sin(lt * 7 + d.x) * .05, d.z); D2.rotation.set(lt, d.ph * 6, 0); D2.scale.setScalar(1); D2.updateMatrix(); dust.setMatrixAt(i, D2.matrix); }
    dust.instanceMatrix.needsUpdate = true;
  } };
}
