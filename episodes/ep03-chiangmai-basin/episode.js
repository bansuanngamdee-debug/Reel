// ---------- episode: ทำไมเชียงใหม่ฝุ่นหนัก (96.38 s VO) ----------
const END = 97.2;
const CM = [98.9858, 18.7884];            // Chiang Mai Old City centre
const SUTHEP = [98.8917, 18.8153];        // Doi Suthep (1,676 m)
const INTHANON = [98.4872, 18.5880];      // Doi Inthanon (2,565 m)
const KHUNTAN = [99.27, 18.49];           // Khun Tan range
const MOAT_CM = [
  [98.9781, 18.7956],
  [98.9935, 18.7955],
  [98.9934, 18.7811],
  [98.9782, 18.7812],
  [98.9781, 18.7956],
];
const PING_CM_LOCAL = [
  [98.9970, 18.8220],
  [99.0008, 18.8105],
  [99.0038, 18.7990],
  [99.0052, 18.7900],
  [99.0038, 18.7810],
  [99.0010, 18.7715],
  [98.9970, 18.7600],
];
const NORTH_PROV = ['เชียงใหม่', 'ลำพูน', 'ลำปาง', 'เชียงราย', 'แม่ฮ่องสอน', 'พะเยา', 'แพร่', 'น่าน', 'ตาก', 'อุตรดิตถ์', 'สุโขทัย'];
const PING_PROV = ['เชียงใหม่', 'ลำพูน', 'ตาก'];
let GEO = null, M = {};

function river(name) {
  const r = GEO.rivers.filter(x => x.name === name);
  return r.flatMap(x => {
    if (!x.g || !x.g.length) return [];
    return (typeof x.g[0][0] === 'number') ? [x.g] : x.g;
  });
}
function orderSegs(segs, start) {
  if (!segs || !segs.length) return [];
  const out = [];
  let cur = start;
  const left = segs.map(s => s.slice());
  while (left.length) {
    let bi = 0, bd = 1e9, rev = false;
    left.forEach((s, i) => {
      const d0 = Math.hypot(s[0][0] - cur[0], s[0][1] - cur[1]);
      const d1 = Math.hypot(s[s.length - 1][0] - cur[0], s[s.length - 1][1] - cur[1]);
      if (d0 < bd) { bd = d0; bi = i; rev = false; }
      if (d1 < bd) { bd = d1; bi = i; rev = true; }
    });
    const s = left.splice(bi, 1)[0];
    if (rev) s.reverse();
    out.push(...s);
    cur = s[s.length - 1];
  }
  return out;
}

let PING = [], PINGL = null, YOM = [], SALWEEN = [], MEKONG = [];
function prepGeo() {
  PING = orderSegs(river('Ping'), [98.86, 19.78]);
  YOM = orderSegs(river('Yom'), [100.18, 19.33]);
  SALWEEN = orderSegs(river('Salween'), [97.7, 19.5]);
  MEKONG = orderSegs(river('Mekong'), [100.1, 20.4]);
  PINGL = null;
}
function pingGeoAt(f) {
  if (!PING.length) return CM;
  if (!PINGL) {
    PINGL = [0];
    for (let i = 1; i < PING.length; i++) {
      PINGL.push(PINGL[i - 1] + Math.hypot(PING[i][0] - PING[i - 1][0], PING[i][1] - PING[i - 1][1]));
    }
  }
  const L = PINGL[PINGL.length - 1] * clamp(f);
  let i = PINGL.findIndex(v => v >= L);
  if (i <= 0) return PING[0];
  const u = (L - PINGL[i - 1]) / Math.max(1e-9, PINGL[i] - PINGL[i - 1]);
  return [lerp(PING[i - 1][0], PING[i][0], u), lerp(PING[i - 1][1], PING[i][1], u)];
}
function satCredit() { return (M.cr && M.cr.sat) || 'ภาพดาวเทียม: Esri World Imagery'; }

// ---------- visual helpers ----------
function hazeLayer(c, t, amt, col = '210,128,48', specks = 60) {
  if (amt <= 0) return;
  c.save();
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgba(${col},${0.16 * amt})`);
  g.addColorStop(0.55, `rgba(${col},${0.36 * amt})`);
  g.addColorStop(1, `rgba(110,58,20,${0.48 * amt})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < specks; i++) {
    const r = 4 + hash(i + 19) * 14;
    const sp = 28 + hash(i + 7) * 55;
    const x = (hash(i) * (W + 160) - 80 + t * sp * (i % 2 ? 1 : 0.7)) % (W + 160) - 80;
    const y = (hash(i + 31) * H * 0.85 + Math.sin(t * 0.9 + i) * 24);
    c.fillStyle = `rgba(255,212,155,${(0.14 + 0.16 * hash(i + 3)) * amt})`;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fill();
  }
  c.restore();
}
function mountainPeak(c, x, y, s, label, sub, a, col = '#5F4B36') {
  if (a <= 0) return;
  const k = eBack(a);
  c.save();
  c.globalAlpha = clamp(a * 2);
  c.translate(x, y);
  c.scale(k, k);
  c.shadowColor = 'rgba(0,0,0,.55)';
  c.shadowBlur = 12;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-48 * s, 18 * s);
  c.lineTo(-4 * s, -48 * s);
  c.lineTo(48 * s, 18 * s);
  c.closePath();
  c.fill();
  c.strokeStyle = '#FFFDF5';
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.28)';
  c.beginPath();
  c.moveTo(-4 * s, -48 * s);
  c.lineTo(14 * s, -12 * s);
  c.lineTo(-2 * s, -18 * s);
  c.lineTo(-16 * s, -10 * s);
  c.closePath();
  c.fill();
  c.restore();
  if (label) txt(c, label, x, y + 48 * s, { font: F.pb, size: 36, col: '#FFF5B8', stroke: 'rgba(25,15,8,.88)', sw: 6, a });
  if (sub) txt(c, sub, x, y + 88 * s, { font: F.lab, size: 28, col: '#fff', stroke: 'rgba(25,15,8,.88)', sw: 5, a });
}
function waveArrow(c, x, y, ang, len, p, col = '#FF9C3B', t = 0) {
  if (p <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.globalAlpha = clamp(p * 3);
  const L = len * eOut(p);
  c.strokeStyle = col;
  c.lineWidth = 14;
  c.lineCap = 'round';
  c.shadowColor = col;
  c.shadowBlur = 18;
  c.beginPath();
  for (let i = 0; i <= 30; i++) {
    const xx = -L + L * i / 30;
    const yy = Math.sin(i / 30 * 3 * PI - t * 5) * 11;
    i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
  }
  c.stroke();
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(20, 0);
  c.lineTo(-20, -26);
  c.lineTo(-20, 26);
  c.closePath();
  c.fill();
  c.restore();
}
function warnTri(c, x, y, s, p, t) {
  if (p <= 0) return;
  const k = eBack(p) * s * (1 + 0.05 * Math.sin(t * 8));
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.shadowColor = '#DB373C';
  c.shadowBlur = 30;
  c.fillStyle = '#DB373C';
  c.beginPath();
  c.moveTo(0, -50);
  c.lineTo(48, 34);
  c.lineTo(-48, 34);
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
  c.lineJoin = 'round';
  c.strokeStyle = '#fff';
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = '#fff';
  c.fillRect(-5, -22, 10, 34);
  c.beginPath();
  c.arc(0, 22, 6, 0, 2 * PI);
  c.fill();
  c.restore();
}
function riceIcon(c, x, y, s, p) {
  if (p <= 0) return;
  const k = eBack(p) * s;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.globalAlpha = clamp(p * 3);
  c.shadowColor = 'rgba(0,0,0,.45)';
  c.shadowBlur = 8;
  c.strokeStyle = '#3d2a10';
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(0, 30);
    c.quadraticCurveTo(i * 6, 0, i * 14, -26);
    c.stroke();
  }
  c.fillStyle = '#F2C230';
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) {
    c.beginPath();
    c.ellipse(i * 14 - i * j * 2.6 + (j % 2 ? 4 : -4), -26 + j * 9, 5, 8, 0.3 * i, 0, 2 * PI);
    c.fill();
  }
  c.fillStyle = '#7a4e1e';
  c.fillRect(-14, 22, 28, 8);
  c.restore();
}
function coinIcon(c, x, y, s, p) {
  if (p <= 0) return;
  const k = eBack(p) * s;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.globalAlpha = clamp(p * 3);
  c.shadowColor = 'rgba(0,0,0,.5)';
  c.shadowBlur = 10;
  c.fillStyle = '#F2C230';
  c.beginPath();
  c.arc(0, 0, 30, 0, 2 * PI);
  c.fill();
  c.strokeStyle = '#b8860b';
  c.lineWidth = 5;
  c.stroke();
  txt(c, '฿', 0, 3, { font: F.pb, size: 40, col: '#7a5200', shadow: 0 });
  c.restore();
}

// ---------- shot list (13 shots, synced to islands.json) ----------
const SHOTS = [
  { id: 'hall', t0: 0, t1: 6.53, trans: 'cut', draw: shHall },
  { id: 'hazeToday', t0: 6.53, t1: 12.22, trans: 'zoom', draw: shHazeToday },
  { id: 'reveal', t0: 12.22, t1: 15.19, trans: 'wipe', draw: shReveal },
  { id: 'moat', t0: 15.19, t1: 20.25, trans: 'zoom', draw: shMoat },
  { id: 'fortress', t0: 20.25, t1: 26.28, trans: 'xfade', draw: shFortress },
  { id: 'pingArtery', t0: 26.28, t1: 31.47, trans: 'zoom', draw: shPingArtery },
  { id: 'trade', t0: 31.47, t1: 37.35, trans: 'xfade', draw: shTrade },
  { id: 'twist', t0: 37.35, t1: 42.74, trans: 'dip', draw: shTwist },
  { id: 'basinMap', t0: 42.74, t1: 52.56, trans: 'zoom', draw: shBasinMap },
  { id: 'inversion', t0: 52.56, t1: 72.24, trans: 'cut', draw: shInversion },
  { id: 'transboundary', t0: 72.24, t1: 80.19, trans: 'zoom', draw: shTransboundary },
  { id: 'solution', t0: 80.19, t1: 88.95, trans: 'zoom', draw: shSolution },
  { id: 'outro', t0: 88.95, t1: END, trans: 'zoom', draw: shOutro },
];

// ---------- 1. Hall Opening (0.00 - 6.53) ----------
function boardMapNorth(c, t) {
  setCam([[0, 99.3, 18.8, 6.2], [6.53, 99.1, 18.8, 6.6]], t, { cy: 0.5 });
  drawParch(c);
  drawProvMap(c, t, { fillA: 0.0, borderA: 0.55, bw: 1.6 });
  if (PING.length) glowLine(c, PING, ramp(t, 1.0, 2.2), { col: '#32C8FF', w: 12, glow: 22 });
  const [lx, ly] = P(99.85, 19.95);
  txt(c, 'ล้านนา', lx, ly, { font: F.serif, size: 78, col: 'rgba(250,240,215,.95)', rot: -0.05, shadow: 0.6, blur: 8 });
  const [x, y] = P(...CM);
  const p = ramp(t, 2.3, 0.45);
  if (p > 0) {
    c.save();
    c.translate(x, y);
    c.rotate(PI / 4);
    const s = 44 * eBack(p);
    c.shadowColor = '#3fd2ff';
    c.shadowBlur = 40;
    c.fillStyle = '#7fe3ff';
    c.fillRect(-s / 2, -s / 2, s, s);
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.strokeRect(-s / 2, -s / 2, s, s);
    c.restore();
    mapLabel(c, 'กำแพงธรรมชาติ', x, y + 125, t, 3.3, { size: 72, col: '#FFF59A' });
  }
}
function shHall(c, t) {
  const push = eIO(ramp(t, 0, 6.53)) * 0.28;
  drawHall(c, t, { push, mapDraw: (bc, tt) => boardMapNorth(bc, tt) });
  // Screen-anchored chibis keep heads well below caption zone (y=1363)
  const sc = 1 + push * 0.1;
  const stick = lerp(0.85, -1.05, eOut(ramp(t, 1.6, 0.9)));
  chibi(c, 'C01', 280, 1855, 345 * sc, {
    t, pose: 'point', ex: t > 3.2 ? 'happy' : 'idle', stick,
    arms: [0.25, lerp(0.3, 1.85, eOut(ramp(t, 1.6, 0.9)))], look: 0.5, pop: ramp(t, 0, 0.08),
  });
  const nod = (t > 2.2 && t < 3.6) ? Math.max(0, Math.sin((t - 2.2) * 2 * PI * 1.5)) * 0.06 : 0;
  chibi(c, 'C02', 800, 1855, 325 * sc, {
    t, ex: t > 3.2 ? 'happy' : 'idle', look: -0.6, rot: nod, rock: 0.5,
  });
  pill(c, 'เมืองเหนือกลางขุนเขา', W / 2, H * 0.15, ramp(t, 0.35, 0.4), { bg: '#9A3020', size: 48 });
  vignette(c, 0.42);
}

// ---------- 2. Haze Today Title (6.53 - 12.22) ----------
function shHazeToday(c, t) {
  const lt = t - 6.53;
  setCam([[6.53, 99.00, 18.78, 10.1], [9.5, 98.99, 18.79, 10.55], [12.22, 98.985, 18.79, 10.85]], t, { cy: 0.45 });
  drawSat(c);
  hazeLayer(c, t, 0.92 * ramp(lt, 0.1, 0.6), '215,118,42', 75);
  const [x, y] = P(...CM);
  handEllipse(c, x, y + 6, 155, 115, ramp(t, 7.1, 0.55), { col: '#FFB830', w: 8 });
  pill(c, 'วันนี้', W / 2, H * 0.19, ramp(t, 6.75, 0.35), { bg: '#E8322F', size: 54 });
  const ap = ramp(t, 8.35, 0.35);
  const fly = ramp(t, 11.75, 0.45);
  txt(c, 'กับดักฝุ่นพิษ', W / 2, H * 0.32 + (1 - eOut(ap)) * 40, {
    font: F.bold, size: 128, col: '#fff', glow: 'rgba(214,75,25,.95)',
    rot: -0.05, a: ap * (1 - fly), sc: 1 + eIn(fly) * 1.9, spacing: fly * 40, shadow: 0.85, blur: 20,
  });
  txt(c, 'ขังควันไว้ทั้งเมือง', W / 2, H * 0.405 + (1 - eOut(ap)) * 30, {
    font: F.pb, size: 60, col: '#FFF2A6', rot: -0.05, a: ramp(t, 9.2, 0.35) * (1 - fly), shadow: 0.85, blur: 12,
  });
  creditTag(c, satCredit());
  vignette(c, 0.4);
}

// ---------- 3. Reveal Chiang Mai (12.22 - 15.19) ----------
function shReveal(c, t) {
  setCam([[12.22, 99.1, 18.95, 7.0], [13.5, 98.95, 18.82, 7.65, eOut], [15.19, 98.92, 18.78, 7.9]], t, { cy: 0.45 });
  drawParch(c);
  drawProvMap(c, t, { focus: NORTH_PROV, dimA: 0.18, fillA: 0.72, a: ramp(t, 12.22, 0.25) });
  provGlow(c, 'เชียงใหม่', ramp(t, 13.55, 0.35));
  provLabels(c, t, [
    ['แม่ฮ่องสอน', { d: [-195, -40] }],
    ['เชียงราย', { d: [130, -140] }],
    ['ลำปาง', { d: [190, 50] }],
    ['ลำพูน', { d: [-120, 145] }],
    ['พะเยา', { d: [200, -40] }],
    ['ตาก', { d: [-170, 130] }],
  ], 12.45, { stagger: 0.06, size: 30, force: 'lead' });
  const [x, y] = P(...CM);
  txt(c, 'เชียงใหม่', W / 2, H * 0.21, {
    font: F.bold, size: 122, a: ramp(t, 13.6, 0.22),
    sc: lerp(1.4, 1, eOut(ramp(t, 13.6, 0.3))), stroke: 'rgba(40,24,12,.9)', sw: 11, shadow: 0.9, blur: 16,
  });
  pointer(c, x, y - 16, -PI / 2, 125, ramp(t, 13.7, 0.3), 1, '#FFE600');
  vignette(c, 0.35);
}

// ---------- 4. 1839 Old City Moat (15.19 - 20.25) ----------
function shMoat(c, t) {
  setCam([[15.19, 98.988, 18.788, 13.75], [17.8, 98.990, 18.788, 14.25], [20.25, 98.992, 18.789, 13.95]], t, { cy: 0.44 });
  drawSat(c);
  c.fillStyle = 'rgba(0,12,24,.10)';
  c.fillRect(0, 0, W, H);
  pill(c, 'พ.ศ. 1839', W / 2, H * 0.16, ramp(t, 15.35, 0.35), { bg: '#F2C230', col: '#1b1b1b', size: 60 });
  glowLine(c, MOAT_CM, ramp(t, 16.2, 1.4), { col: '#3FE0FF', w: 18, glow: 30 });
  glowLine(c, catmull(PING_CM_LOCAL), ramp(t, 17.5, 1.2), { col: '#00B1FF', w: 22, glow: 34 });
  const [mx, my] = P(98.9858, 18.7956);
  pill(c, 'คูเมืองเชียงใหม่', mx, my - 72, ramp(t, 17.3, 0.4), { bg: '#0B79B8', size: 42 });
  const [px, py] = P(99.0052, 18.7900);
  mapLabel(c, 'แม่น้ำปิง', px - 10, py + 76, t, 18.4, { size: 44, col: '#C4F3FF', stroke: 'rgba(10,30,50,.9)', sw: 8 });
  chibi(c, 'C01', 210, 1855, 345, {
    t, pose: 'point', stick: -0.95, arms: [0.25, 1.85], ex: 'happy', look: 0.5,
    pop: ramp(t, 15.6, 0.35),
  });
  creditTag(c, satCredit());
  vignette(c, 0.35);
}

// ---------- 5. Doi Suthep & Ping Fortress (20.25 - 26.28) ----------
function shFortress(c, t) {
  setCam([[20.25, 98.95, 18.80, 11.2], [23.3, 98.94, 18.80, 11.6], [26.28, 98.97, 18.79, 11.45]], t, { cy: 0.45 });
  drawSat(c);
  // Subtle west mountain ridge shading
  const [sx, sy] = P(...SUTHEP);
  const [cx, cy] = P(...CM);
  const ridgeA = ramp(t, 20.6, 0.5);
  if (ridgeA > 0) {
    c.save();
    c.globalAlpha = ridgeA;
    const rg = c.createRadialGradient(sx, sy, 20, sx, sy, 260);
    rg.addColorStop(0, 'rgba(62,140,70,.38)');
    rg.addColorStop(1, 'rgba(62,140,70,0)');
    c.fillStyle = rg;
    c.beginPath();
    c.arc(sx, sy, 260, 0, 2 * PI);
    c.fill();
    c.restore();
  }
  mountainPeak(c, sx - 120, sy - 20, 1.15, 'ดอยสุเทพ', '1,676 ม.', ramp(t, 21.1, 0.45), '#3C6E42');
  glowDot(c, cx, cy, 12, '#FFFE1A', ramp(t, 20.5, 0.3), t);
  txt(c, 'เวียงเชียงใหม่', cx - 10, cy + 72, { font: F.pb, size: 34, col: '#FFF59A', stroke: 'rgba(20,15,8,.9)', sw: 6, a: ramp(t, 20.6, 0.3) });
  // East Ping River
  if (PING.length) glowLine(c, PING, ramp(t, 23.4, 1.4), { col: '#00B8FF', w: 16, glow: 30 });
  const [px, py] = P(99.04, 18.77);
  pill(c, 'แม่น้ำปิง (ตะวันออก)', px + 95, py - 150, ramp(t, 24.3, 0.4), { bg: '#0B79B8', size: 38 });
  chibi(c, 'C03', 200, 1865, 310, {
    t, pose: t < 23.4 ? 'stop' : 'cross', ex: 'stern', look: 0.5, pop: ramp(t, 20.8, 0.35),
  });
  creditTag(c, satCredit());
  vignette(c, 0.35);
}

// ---------- 6. Ping River Artery (26.28 - 31.47) ----------
function shPingArtery(c, t) {
  setCam([[26.28, 99.1, 18.85, 7.65], [29.0, 99.05, 18.35, 7.9], [31.47, 99.0, 17.85, 8.15]], t, { cy: 0.45 });
  drawParch(c);
  const sp = ramp(t, 26.35, 2.5);
  const front = sp > 0 ? pingGeoAt(eOut(sp))[1] : 99;
  drawProvMap(c, t, { front, fillA: 0.46, focus: NORTH_PROV });
  PING_PROV.forEach((n, i) => {
    const pr = prov(n);
    if (!pr) return;
    const pp = ramp(t, 26.6 + i * 0.35, 0.45) * clamp((pr.c[1] - front) / 0.35 + 1);
    paperProv(c, n, pp, { lift: 14 });
  });
  if (PING.length) glowLine(c, PING, eOut(sp), { col: '#00B1FF', w: 14, glow: 30 });
  if (YOM.length) glowLine(c, YOM, ramp(t, 27.1, 1.8), { col: '#35A8E8', w: 8, glow: 18, a: 0.65 });
  provLabels(c, t, [
    ['เชียงใหม่', { d: [-190, -110], hl: true }],
    ['ลำพูน', { d: [220, 45] }],
    ['ตาก', { d: [-160, 110] }],
  ], 26.9, { stagger: 0.25, size: 32, force: 'lead' });
  [[98.78, 18.65], [99.18, 18.42], [98.76, 18.12], [99.16, 17.78], [98.76, 17.42]].forEach((p, i) => {
    const [x, y] = P(...p);
    riceIcon(c, x, y, 1.05, ramp(t, 27.2 + i * 0.16, 0.35));
  });
  const [rx, ry] = P(98.95, 18.45);
  txt(c, 'แม่น้ำปิง', rx + 165, ry - 95, { font: F.serif, size: 46, col: '#D4F4FF', stroke: 'rgba(10,40,70,.85)', sw: 7, a: ramp(t, 27.3, 0.4) });
  pill(c, 'เส้นเลือดใหญ่เมืองเหนือ', W / 2, H * 0.16, ramp(t, 28.4, 0.4), { bg: '#0B79B8', size: 48 });
  chibi(c, 'C05', 220, 1855, 340, { t, pose: 'wave', ex: 'happy', look: 0.5, pop: ramp(t, 27.0, 0.35) });
  if (hasF('P01')) spr(c, 'P01', 385, 1855, 120, ramp(t, 27.3, 0.35));
  vignette(c, 0.35);
}

// ---------- 7. Lanna Trade Route (31.47 - 37.35) ----------
function shTrade(c, t) {
  const lt = t - 31.47;
  setCam([[31.47, 99.10, 18.45, 8.3], [34.4, 99.08, 17.95, 8.6], [37.35, 99.2, 17.4, 8.35]], t, { cy: 0.44 });
  drawParch(c);
  drawProvMap(c, t, { fillA: 0.25, focus: NORTH_PROV, bw: 2.2 });
  if (PING.length) {
    glowLine(c, PING, 1, { col: '#00B1FF', w: 18, glow: 34 });
    const s = toS(PING);
    const items = [['P05', 0.18, 145], ['P01', 0.08, 95], ['P02', -0.02, 85], ['P03', -0.11, 90], ['P05', -0.22, 130]];
    items.forEach(([id, off, h], i) => {
      if (!hasF(id)) return;
      const f = clamp(0.45 + lt / 5.88 * 0.32 + off);
      const [x, y] = tipOf(s, f);
      spr(c, id, x, y + h * 0.32, h, ramp(t, 31.6 + i * 0.22, 0.35), {
        bob: 1.3, t: t + i, shadow: false, rot: Math.sin(t * 2 + i) * 0.04,
      });
    });
  }
  const route = [[98.98, 18.78], [98.95, 18.2], [98.95, 17.6], [99.15, 17.0], [99.55, 16.45]];
  const rp = ramp(t, 33.4, 1.8);
  if (rp > 0) {
    const s = catmull(toS(route));
    c.save();
    c.strokeStyle = '#FFE600';
    c.lineWidth = 10;
    c.setLineDash([24, 16]);
    c.lineDashOffset = -t * 75;
    c.lineCap = 'round';
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 8;
    strokePart(c, s, eOut(rp));
    c.restore();
    const [tx, ty, an] = tipOf(s, eOut(rp));
    pointer(c, tx, ty, an, 68, rp, 1, '#FFE600');
  }
  pill(c, 'เส้นทางค้าขายล้านนา', W / 2, H * 0.16, ramp(t, 31.8, 0.35), { bg: '#0B79B8', size: 48 });
  coinIcon(c, 745, 1525, 1.15, ramp(t, 32.8, 0.3));
  coinIcon(c, 815, 1485, 0.95, ramp(t, 33.0, 0.3));
  chibi(c, 'C04', 850, 1855, 345, { t, pose: 'offer', ex: 'happy', look: -0.5, pop: ramp(t, 32.0, 0.35) });
  vignette(c, 0.35);
}

// ---------- 8. Dramatic Twist (37.35 - 42.74) ----------
function shTwist(c, t) {
  const lt = t - 37.35;
  setCam([[37.35, 98.98, 18.78, 10.2], [40.1, 98.99, 18.79, 10.55], [42.74, 98.985, 18.785, 10.8]], t, { cy: 0.45 });
  drawSat(c);
  hazeLayer(c, t, 0.95 * ramp(lt, 0.1, 0.8), '195,95,28', 85);
  const [x, y] = P(...CM);
  glowDot(c, x, y, 14, '#FF3B30', ramp(t, 37.5, 0.3), t);
  pill(c, 'ฤดูแล้ง', W / 2, H * 0.18, ramp(t, 39.8, 0.35), { bg: '#C9493F', size: 52 });
  const a = ramp(t, 40.5, 0.25);
  const z = ramp(t, 41.9, 0.8);
  txt(c, 'ขังควัน', W / 2, H * 0.37, {
    font: F.bold, size: 175, rot: -0.05, col: '#FFF3C4', glow: 'rgba(220,70,20,.95)',
    a: a * (1 - clamp((z - 0.55) / 0.45)), sc: (1 + eIn(z) * 4.2) * lerp(1.3, 1, eOut(a)), shadow: 0.9, blur: 22,
  });
  chibi(c, 'C06', 845, 1855, 355, {
    t, pose: 'idle', ex: t < 39.8 ? 'worried' : 'surprised', look: -0.45,
    pop: ramp(t, 37.6, 0.35), hop: t > 39.8 && t < 40.6 ? 2.5 : 0,
  });
  creditTag(c, satCredit());
  vignette(c, 0.42);
}

// ---------- 9. Basin Topography Map (42.74 - 52.56) ----------
function shBasinMap(c, t) {
  setCam([[42.74, 98.96, 18.72, 9.75], [47.2, 98.90, 18.72, 9.25], [52.56, 98.92, 18.74, 8.95]], t, { cy: 0.46 });
  drawSat(c);
  drawProvMap(c, t, { sat: true, a: ramp(t, 43.0, 0.45) });
  if (GEO.bkk) polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 42.9, { col: '255,190,60', edge: '#FFD84A', a: 0.85, hatch: false });
  const [cx, cy] = P(...CM);
  // Mountain-rim ellipse enclosing the Chiang Mai-Lamphun basin
  handEllipse(c, cx - 10, cy + 10, 265, 290, ramp(t, 47.9, 0.9), { col: '#FF6B3D', w: 9, rot: 0.08 });
  const [hx, hy] = P(98.96, 18.78);
  if (hasF('P11')) spr(c, 'P11', hx - 55, hy + 20, 120, ramp(t, 43.3, 0.35));
  if (hasF('P12')) spr(c, 'P12', hx + 50, hy + 20, 180, ramp(t, 43.45, 0.35));
  // Elevation badge cleanly above caption safe zone
  const e = ramp(t, 45.2, 0.35);
  if (e > 0) {
    txt(c, '~310 ม.', W / 2, H * 0.165, {
      font: F.bold, size: 138, col: '#fff', a: e, sc: lerp(1.3, 1, eOut(e)), shadow: 0.9, blur: 18,
    });
    txt(c, 'แอ่งกระทะเหนือระดับน้ำทะเล', W / 2, H * 0.23, {
      font: F.pb, size: 42, col: '#FFE680', a: ramp(t, 45.5, 0.35), stroke: 'rgba(20,14,8,.85)', sw: 6,
    });
  }
  const [sx, sy] = P(...SUTHEP);
  const [ix, iy] = P(...INTHANON);
  const [kx, ky] = P(...KHUNTAN);
  mountainPeak(c, sx - 180, sy - 90, 0.9, 'ดอยสุเทพ', '1,676 ม.', ramp(t, 48.1, 0.35), '#5E4B32');
  mountainPeak(c, ix - 50, iy + 35, 1.0, 'ดอยอินทนนท์', '2,565 ม.', ramp(t, 48.6, 0.35), '#4A3A28');
  mountainPeak(c, kx + 140, ky - 30, 0.85, 'ขุนตาล', '> 1,300 ม.', ramp(t, 49.0, 0.35), '#5E4B32');
  pill(c, 'ล้อมรอบด้วยเขา > 1,600 ม.', W / 2, H * 0.59, ramp(t, 49.9, 0.35), { bg: '#C9493F', size: 44 });
  creditTag(c, satCredit());
  vignette(c, 0.36);
}

// ---------- 10. Temperature Inversion Cross-Section (52.56 - 72.24) ----------
function shInversion(c, t) {
  const lt = t - 52.56;
  const trap = ss(ramp(t, 56.5, 2.5));      // lid comes down
  const smoke = ss(ramp(t, 61.3, 6.8));     // smoke fills valley

  // Subtle camera breath
  const z = 1 + 0.04 * ss(ramp(lt, 0, 19.6));
  c.save();
  c.translate(W / 2, H * 0.45);
  c.scale(z, z);
  c.translate(-W / 2, -H * 0.45);

  // Sky gradient (blue -> hazy amber)
  const sky = c.createLinearGradient(0, 0, 0, H * 0.58);
  sky.addColorStop(0, `rgb(${Math.round(lerp(56, 128, smoke))},${Math.round(lerp(128, 92, smoke))},${Math.round(lerp(182, 58, smoke))})`);
  sky.addColorStop(1, `rgb(${Math.round(lerp(182, 224, smoke))},${Math.round(lerp(212, 152, smoke))},${Math.round(lerp(232, 92, smoke))})`);
  c.fillStyle = sky;
  c.fillRect(-120, -120, W + 240, H + 240);

  const FLOOR = 1090;     // valley floor (buildings & chibi sit above y=1090, caption y=1363 sits on clean earth below!)
  const LID_Y = lerp(495, 690, trap);

  // Distant hazy mountain silhouette
  c.fillStyle = 'rgba(72,88,76,.35)';
  c.beginPath();
  c.moveTo(-60, FLOOR);
  c.lineTo(140, 740);
  c.lineTo(320, 860);
  c.lineTo(540, 760);
  c.lineTo(790, 870);
  c.lineTo(960, 730);
  c.lineTo(W + 60, FLOOR);
  c.closePath();
  c.fill();

  // Warm upper air band pressing down ("ฝาชีครอบ")
  const warmA = ramp(t, 54.9, 0.7);
  if (warmA > 0) {
    const wg = c.createLinearGradient(0, LID_Y - 190, 0, LID_Y + 6);
    wg.addColorStop(0, `rgba(255,112,42,${0.05 * warmA})`);
    wg.addColorStop(0.7, `rgba(255,118,36,${0.48 * warmA})`);
    wg.addColorStop(1, `rgba(255,148,48,${0.66 * warmA})`);
    c.fillStyle = wg;
    c.fillRect(-60, LID_Y - 190, W + 120, 196);
    // Warm pressing-down arrows
    for (const ax of [270, 540, 810]) {
      const ay = LID_Y - 95 + Math.sin(t * 4.5 + ax) * 9;
      c.save();
      c.globalAlpha = warmA * 0.92;
      c.fillStyle = '#FF7B2C';
      c.beginPath();
      c.moveTo(ax - 18, ay - 26);
      c.lineTo(ax + 18, ay - 26);
      c.lineTo(ax + 18, ay + 6);
      c.lineTo(ax + 34, ay + 6);
      c.lineTo(ax, ay + 40);
      c.lineTo(ax - 34, ay + 6);
      c.lineTo(ax - 18, ay + 6);
      c.closePath();
      c.fill();
      c.restore();
    }
    txt(c, 'อากาศอุ่น (กดทับ)', W / 2, LID_Y - 120, { font: F.pb, size: 42, col: '#FFF2C8', stroke: 'rgba(130,38,8,.85)', sw: 7, a: warmA * (1 - ramp(t, 66.35, 0.35)) });
  }

  // Trapped brown-orange smog filling the bowl below the lid
  if (smoke > 0.01) {
    const sg = c.createLinearGradient(0, LID_Y, 0, FLOOR);
    sg.addColorStop(0, `rgba(196,108,42,${0.55 * smoke})`);
    sg.addColorStop(0.55, `rgba(156,78,30,${0.72 * smoke})`);
    sg.addColorStop(1, `rgba(118,52,18,${0.86 * smoke})`);
    c.fillStyle = sg;
    c.beginPath();
    c.moveTo(155, LID_Y);
    c.lineTo(W - 155, LID_Y);
    c.lineTo(W - 210, FLOOR);
    c.lineTo(210, FLOOR);
    c.closePath();
    c.fill();
  }

  // Smoke puffs rising and bouncing back off the lid!
  if (t > 61.1) {
    const pA = ramp(t, 61.1, 0.5);
    c.save();
    for (let i = 0; i < 32; i++) {
      const cyc = ((t - 61.1) * (0.28 + hash(i + 1) * 0.22) + hash(i + 5)) % 1;
      const sx = 240 + hash(i + 11) * 600 + Math.sin(t * 2.1 + i) * 24;
      const sy = cyc < 0.72 ? lerp(FLOOR - 25, LID_Y + 36, cyc / 0.72) : lerp(LID_Y + 36, LID_Y + 120, (cyc - 0.72) / 0.28);
      const r = 18 + hash(i + 17) * 32;
      c.fillStyle = `rgba(92,58,36,${(0.32 + 0.25 * hash(i)) * pA})`;
      c.beginPath();
      c.arc(sx, sy, r, 0, 2 * PI);
      c.fill();
    }
    c.restore();
  }

  // City on valley floor (above y=1090)
  if (hasF('P11')) spr(c, 'P11', 350, FLOOR + 8, 120, 1, { shadow: false });
  if (hasF('P12')) spr(c, 'P12', 495, FLOOR + 12, 235, 1, { shadow: false });
  if (hasF('P12')) spr(c, 'P12', 610, FLOOR + 10, 195, 1, { shadow: false });
  if (hasF('P11')) spr(c, 'P11', 735, FLOOR + 8, 115, 1, { shadow: false });
  chibi(c, 'C06', 290, FLOOR + 4, 190, { t, pose: 'idle', ex: smoke > 0.35 ? 'surprised' : 'worried', look: 0.4, shadow: false });

  // Steep mountain walls (bowl shape) + layered earth below FLOOR (clean zone for captions at y=1363!)
  c.fillStyle = '#4B6B3B';
  c.beginPath();
  c.moveTo(-100, 620);
  c.lineTo(130, 640);
  c.lineTo(235, FLOOR);
  c.lineTo(W - 235, FLOOR);
  c.lineTo(W - 130, 640);
  c.lineTo(W + 100, 620);
  c.lineTo(W + 100, H + 200);
  c.lineTo(-100, H + 200);
  c.closePath();
  c.fill();

  // Geological rock strata below valley floor
  const strata = [
    [0, '#8A5A2F'],
    [95, '#6B4221'],
    [220, '#4A2C16'],
    [430, '#2F1B0E'],
  ];
  strata.forEach(([off, col]) => {
    c.fillStyle = col;
    c.fillRect(-100, FLOOR + off, W + 200, H);
  });
  // Rim highlight lines on slopes
  c.strokeStyle = 'rgba(255,244,210,.35)';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-60, 622); c.lineTo(130, 640); c.lineTo(235, FLOOR);
  c.moveTo(W - 235, FLOOR); c.lineTo(W - 130, 640); c.lineTo(W + 60, 622);
  c.stroke();

  // Lid dome arc ("ฝาชีครอบ")
  const lidP = ramp(t, 58.6, 0.7);
  if (lidP > 0) {
    c.save();
    c.strokeStyle = '#FFE84A';
    c.lineWidth = 10;
    c.setLineDash([28, 16]);
    c.lineDashOffset = -t * 45;
    c.shadowColor = '#FF9C2A';
    c.shadowBlur = 18;
    c.beginPath();
    c.moveTo(105, LID_Y + 8);
    c.quadraticCurveTo(W / 2, LID_Y - 12, W - 105, LID_Y + 8);
    c.stroke();
    c.restore();
    pill(c, 'เหมือนปิดฝาชีครอบเมือง', W / 2, LID_Y + 62, lidP * win(t, 58.6, 61.9, 0.25, 0.35), { bg: '#D64B19', size: 42 });
  }

  // Slope & floor labels
  txt(c, 'ดอยสุเทพ', 120, 965, { font: F.pb, size: 32, col: '#FFF5B8', shadow: 0.7 });
  txt(c, '1,676 ม.', 120, 1008, { font: F.lab, size: 26, col: '#fff', shadow: 0.7 });
  txt(c, 'ขุนตาล', W - 120, 965, { font: F.pb, size: 32, col: '#FFF5B8', shadow: 0.7 });
  txt(c, '>1,300 ม.', W - 120, 1008, { font: F.lab, size: 26, col: '#fff', shadow: 0.7 });
  txt(c, 'แอ่งเชียงใหม่ (~310 ม.)', W / 2, FLOOR + 50, { font: F.pb, size: 36, col: '#FFE6A0', shadow: 0.6 });

  // Source tags inside smoke phase
  const srcA = win(t, 61.3, 66.4, 0.25, 0.35);
  if (srcA > 0) {
    pill(c, '🔥 ไฟป่า + เผาในที่โล่ง', 360, FLOOR - 265, ramp(t, 61.4, 0.35) * srcA, { bg: '#B23B38', size: 34 });
    pill(c, '🚗 ควันรถ', 780, FLOOR - 185, ramp(t, 63.8, 0.35) * srcA, { bg: '#4A4E58', size: 34 });
  }
  c.restore();

  // Top season pill & title (screen space)
  pill(c, 'ก.พ. – เม.ย. (อากาศปิด)', W / 2, H * 0.125, ramp(t, 52.8, 0.35), { bg: '#185974', size: 46 });

  // Animated PM2.5 Counter (66.7 - 72.1)
  const cp = ramp(t, 66.75, 2.2);
  if (cp > 0) {
    const val = Math.round(150 * eOut(cp));
    const lbl = (cp >= 0.99 ? '> ' : '') + val;
    txt(c, 'ค่าฝุ่น PM2.5 พุ่งทะลุ', W / 2, H * 0.185, { font: F.pb, size: 40, col: '#FFF2A6', stroke: 'rgba(60,18,6,.9)', sw: 7, a: clamp(cp * 4) });
    txt(c, lbl, W / 2, H * 0.24, { font: F.bold, size: 128, col: '#FF5A36', stroke: '#2B0D06', sw: 12, shadow: 0.9, blur: 18, a: clamp(cp * 4) });
    txt(c, 'มคก./ลบ.ม.', W / 2, H * 0.292, { font: F.pb, size: 42, col: '#fff', stroke: 'rgba(60,18,6,.9)', sw: 7, a: clamp(cp * 4) });
  }
  grain(c, t, 0.05);
}

// ---------- 11. Transboundary Haze & Hotspots (72.24 - 80.19) ----------
function shTransboundary(c, t) {
  setCam([[72.24, 98.95, 18.85, 6.75], [76.2, 99.05, 18.75, 7.15], [80.19, 99.00, 18.78, 7.55]], t, { cy: 0.45 });
  drawSat(c);
  drawProvMap(c, t, { sat: true, a: 0.72 });
  if (GEO.bkk) polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 72.3, { col: '255,140,40', edge: '#FF9E3D', a: 0.85, hatch: false });
  hazeLayer(c, t, 0.48 * ramp(t, 72.5, 0.8), '210,105,36', 55);
  // Neighbor labels
  const nl = (s, lon, lat) => { const [x, y] = P(lon, lat); txt(c, s, x, y, { font: F.serif, size: 46, col: 'rgba(255,244,220,.88)', stroke: 'rgba(20,14,8,.8)', sw: 6, a: ramp(t, 72.6, 0.4) }); };
  nl('เมียนมา', 97.1, 20.1);
  nl('สปป.ลาว', 101.15, 20.0);
  // Pulsing hotspot dots across surrounding ridges
  const spots = [
    [97.5, 19.5], [97.8, 18.9], [98.0, 19.7], [98.3, 20.1], [97.6, 18.3],
    [99.6, 20.2], [100.3, 19.8], [100.7, 19.2], [100.4, 18.4], [99.8, 17.9],
    [98.1, 17.7], [97.7, 20.0], [101.0, 19.9], [99.2, 20.4],
  ];
  spots.forEach((p, i) => {
    const [x, y] = P(...p);
    glowDot(c, x, y, 10, '#FF4A2E', ramp(t, 73.0 + i * 0.08, 0.25), t + i * 0.4);
  });
  // Wind arrows pushing smoke inward toward Chiang Mai
  const [tx, ty] = P(...CM);
  const dirs = [
    [97.4, 19.2, 0.15],
    [97.9, 18.1, -0.35],
    [100.6, 19.5, Math.PI - 0.25],
    [100.5, 18.3, Math.PI + 0.3],
  ];
  dirs.forEach(([lo, la, ang], i) => {
    const [wx, wy] = P(lo, la);
    waveArrow(c, wx, wy, ang, 195, ramp(t, 74.1 + i * 0.22, 0.55), '#FF9B3B', t);
  });
  glowDot(c, tx, ty, 13, '#FFFE1A', 1, t);
  pill(c, 'หมอกควันข้ามพรมแดน', W / 2, H * 0.165, ramp(t, 73.4, 0.35), { bg: '#D64B19', size: 48 });
  pill(c, '● จุดความร้อนรอบทิศ', W / 2, H * 0.24, ramp(t, 75.5, 0.35), { bg: '#8C1F1A', size: 38 });
  creditTag(c, satCredit());
  vignette(c, 0.38);
}

// ---------- 12. Solutions (80.19 - 88.95) ----------
function shSolution(c, t) {
  setCam([[80.19, 98.98, 18.78, 9.8], [84.5, 98.98, 18.79, 10.2], [88.95, 98.985, 18.785, 10.45]], t, { cy: 0.45 });
  drawSat(c);
  // Subtle clean-air teal lift over time
  const clean = ramp(t, 82.8, 3.0);
  if (clean > 0) {
    c.save();
    c.fillStyle = `rgba(38,160,185,${0.14 * clean})`;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  const [cx, cy] = P(...CM);
  // Firebreak ring around Chiang Mai basin
  const ringP = ramp(t, 80.9, 1.4);
  if (ringP > 0) {
    handEllipse(c, cx, cy, 240, 220, ringP, { col: '#34D399', w: 12, rot: -0.05 });
    pill(c, 'แนวกันไฟ', W / 2, H * 0.16, ramp(t, 81.2, 0.35), { bg: '#209E6B', size: 46 });
  }
  // Sensor radar rings ("ระบบพยากรณ์ฝุ่น")
  const radP = ramp(t, 83.0, 0.4);
  if (radP > 0) {
    for (let k = 0; k < 3; k++) {
      const f = ((t - 83.0) * 0.55 + k / 3) % 1;
      c.save();
      c.globalAlpha = (1 - f) * 0.75 * radP;
      c.strokeStyle = '#38E0FF';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(cx, cy, 35 + f * 240, 0, 2 * PI);
      c.stroke();
      c.restore();
    }
    pill(c, 'ระบบพยากรณ์ฝุ่น', W * 0.66, H * 0.255, radP, { bg: '#0B79B8', size: 38 });
  }
  // Clean room & cross-border cooperation pills
  pill(c, 'ห้องปลอดฝุ่น', W * 0.33, H * 0.255, ramp(t, 84.5, 0.35), { bg: '#0E9F6E', size: 38 });
  pill(c, 'ร่วมมือลดเผาข้ามแดน', W / 2, H * 0.585, ramp(t, 85.9, 0.35), { bg: '#185974', size: 42 });
  if (hasF('P11')) spr(c, 'P11', cx - 65, cy + 45, 130, ramp(t, 84.6, 0.35));
  if (hasF('P12')) spr(c, 'P12', cx + 65, cy + 45, 185, ramp(t, 84.7, 0.35));
  chibi(c, 'C07', 210, 1855, 345, {
    t, pose: t < 84.2 ? 'point' : 'thumb', ex: 'proud', look: 0.5, pop: ramp(t, 80.5, 0.35),
  });
  creditTag(c, satCredit());
  vignette(c, 0.35);
}

// ---------- 13. Ironic Outro Zoom-Out (88.95 - 97.2) ----------
function shOutro(c, t) {
  setCam([[88.95, 98.985, 18.785, 10.6], [91.5, 98.95, 18.72, 8.8], [94.8, 99.1, 18.5, 7.35], [END, 99.2, 18.4, 7.0]], t, { cy: 0.45 });
  drawSat(c);
  if (GEO.bkk) polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 88.0, { col: '255,140,40', edge: '#FF9E3D', a: 1 - ramp(t, 92.2, 1.2), hatch: false });
  hazeLayer(c, t, 0.22, '210,115,40', 36);
  const [x, y] = P(...CM);
  glowDot(c, x, y, 13, '#FF3B30', ramp(t, 91.8, 0.3), t);
  warnTri(c, x, y - 92, 1.35, ramp(t, 93.1, 0.4), t);
  txt(c, 'ขุนเขาที่เคยปกป้อง', W / 2, H * 0.21, { font: F.pb, size: 54, col: '#FFF5B8', stroke: 'rgba(30,15,8,.88)', sw: 8, a: ramp(t, 90.1, 0.4) * (1 - ramp(t, 93.0, 0.35)) });
  txt(c, 'ขังลมหายใจของมันเอง', W / 2, H * 0.21, { font: F.bold, size: 64, col: '#fff', glow: 'rgba(214,75,25,.9)', a: ramp(t, 93.3, 0.4) });
  creditTag(c, satCredit());
  vignette(c, 0.42);
}

// ---------- frame composer ----------
const TD = { xfade: 0.5, zoom: 0.5, dip: 0.5, wipe: 0.35, cut: 0 };
function shotAt(t) { const i = SHOTS.findIndex(s => t >= s.t0 && t < s.t1); return i < 0 ? SHOTS.length - 1 : i; }
function renderShot(cv2, s, t) { const c = cv2.getContext('2d'); c.save(); c.clearRect(0, 0, W, H); s.draw(c, t); c.restore(); }
function compose(t) {
  const i = shotAt(t), S = SHOTS[i], N = SHOTS[i + 1];
  let A = S, B = null, f = 0, type = 'cut';
  if (N && TD[N.trans] && t > N.t0 - TD[N.trans] / 2) { B = N; type = N.trans; f = (t - (N.t0 - TD[type] / 2)) / TD[type]; }
  else if (i > 0 && TD[S.trans] && t < S.t0 + TD[S.trans] / 2) { A = SHOTS[i - 1]; B = S; type = S.trans; f = (t - (S.t0 - TD[type] / 2)) / TD[type]; }
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  if (!B) { renderShot(CA, A, t); ctx.drawImage(CA, 0, 0); }
  else if (type === 'xfade') { renderShot(CA, A, t); renderShot(CB, B, t); ctx.drawImage(CA, 0, 0); ctx.globalAlpha = ss(f); ctx.drawImage(CB, 0, 0); ctx.globalAlpha = 1; }
  else if (type === 'zoom') {
    if (f < 0.5) { renderShot(CA, A, t); ctx.drawImage(CA, 0, 0); punch(ctx, 1 + eIn(f * 2) * 0.35); zoomBlur(ctx, eIn(f * 2) * 2.2); }
    else { renderShot(CB, B, t); ctx.drawImage(CB, 0, 0); punch(ctx, 1 + eIn((1 - f) * 2) * 0.25); zoomBlur(ctx, eIn((1 - f) * 2) * 1.8); }
  }
  else if (type === 'dip') {
    const s = f < 0.5 ? A : B;
    renderShot(CA, s, t);
    ctx.drawImage(CA, 0, 0);
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(f - 0.5) * 2})`;
    ctx.fillRect(0, 0, W, H);
  }
  else if (type === 'wipe') {
    renderShot(CA, A, t);
    renderShot(CB, B, t);
    const x = W * eIO(f);
    ctx.drawImage(CA, 0, 0);
    ctx.drawImage(CB, 0, 0, x, H, 0, 0, x, H);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 30;
    ctx.fillRect(x - 5, 0, 10, H);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  captions(ctx, t);
}

// ---------- cover ----------
function drawCover(c) {
  setCam([[0, 98.96, 18.75, 9.85]], 0, { cy: 0.54 });
  drawSat(c);
  if (GEO.bkk) polyFill(c, GEO.bkk.g, GEO.bkk.t, 5, 0, { col: '255,160,40', edge: '#FFD84A' });
  hazeLayer(c, 0, 0.42, '215,110,36', 45);
  const g = c.createLinearGradient(0, 0, 0, H * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,.72)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H * 0.5);
  txt(c, 'เชียงใหม่', W / 2, H * 0.165, { font: F.bold, size: 190, rot: -0.04, shadow: 0.9, blur: 20 });
  txt(c, 'แอ่งกระทะฝุ่น?', W / 2, H * 0.285, { font: F.bold, size: 150, rot: -0.04, glow: 'rgba(220,75,25,.95)', shadow: 0.9, blur: 20 });
  pill(c, 'กับดักทางภูมิศาสตร์', W / 2, H * 0.385, 1, { bg: '#FEFA10', col: '#1b1b1b', size: 60 });
  const [x, y] = P(...CM);
  warnTri(c, x + 210, y - 55, 1.55, 1, 0);
  chibi(c, 'C06', 800, 1825, 535, { t: 0.5, pose: 'idle', ex: 'worried', look: -0.4, blink: false });
  chibi(c, 'C01', 260, 1810, 465, { t: 1.2, pose: 'scroll', ex: 'surprised', look: 0.5, blink: false });
  vignette(c, 0.45);
}
