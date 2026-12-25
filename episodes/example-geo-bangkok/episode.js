// ---------- episode: กรุงเทพฯ กำลังจม (82.3 s VO) ----------
const END = 83.0;
const BKK = [100.5018, 13.7563];          // Bangkok centre (Rattanakosin)
const GP = [100.49103, 13.75083];           // Grand Palace (east bank)
const TB = [100.48609, 13.74604];           // Thonburi palace (west bank)
const MOUTH = [100.5977, 13.5300];        // Chao Phraya mouth (Samut Prakan)
let GEO = null, M = {};                   // geo.json, media manifest

function river(name) { const r = GEO.rivers.filter(x => x.name === name); return r.map(x => (typeof x.g[0][0] === 'number') ? x.g : x.g).flatMap(g => (typeof g[0][0] === 'number') ? [g] : g); }
// chained main stem north->south (Ping -> Chao Phraya)
let STEM = null, YOM = null;
function prepGeo() {
  const ping = river('Ping'), cp = river('Chao Phraya'), yom = river('Yom');
  const order = (segs, start) => { const out = []; let cur = start; const left = segs.slice();
    while (left.length) { let bi = 0, bd = 1e9; left.forEach((s, i) => { const d = Math.hypot(s[0][0] - cur[0], s[0][1] - cur[1]); if (d < bd) { bd = d; bi = i; } }); const s = left.splice(bi, 1)[0]; out.push(...s); cur = s[s.length - 1]; } return out; };
  const pingL = order(ping, [98.86, 19.78]);
  const cpMain = cp.reduce((a, b) => b.length > a.length ? b : a, cp[0]);
  STEM = pingL.concat(cpMain); YOM = order(yom, [101.18, 19.33]);
}

// ---------- shot list ----------
// trans = how this shot is entered: cut | xfade | zoom | dip | wipe
const SHOTS = [
  { id: 'hall', t0: 0, t1: 4.0, trans: 'cut', draw: shHall },
  { id: 'today', t0: 4.0, t1: 6.1, trans: 'zoom', draw: shToday },
  { id: 'title', t0: 6.1, t1: 8.6, trans: 'wipe', draw: shTitle },
  { id: 'reveal', t0: 8.6, t1: 11.2, trans: 'zoom', draw: shReveal },
  { id: 'rama1', t0: 11.2, t1: 19.6, trans: 'zoom', draw: shRama1 },
  { id: 'water', t0: 19.6, t1: 23.2, trans: 'zoom', draw: shWaterTrade },
  { id: 'artery', t0: 23.2, t1: 27.9, trans: 'xfade', draw: shArtery },
  { id: 'toll', t0: 27.9, t1: 30.4, trans: 'zoom', draw: shToll },
  { id: 'easy', t0: 30.4, t1: 32.9, trans: 'xfade', draw: shHallEasy },
  { id: 'sink', t0: 32.9, t1: 36.9, trans: 'dip', draw: shSink },
  { id: 'clay', t0: 36.9, t1: 42.6, trans: 'zoom', draw: shClay },
  { id: 'twowaters', t0: 42.6, t1: 47.9, trans: 'xfade', draw: shTwoWaters },
  { id: 'flood', t0: 47.9, t1: 52.95, trans: 'zoom', draw: shFlood },
  { id: 'section', t0: 52.95, t1: 69.0, trans: 'cut', draw: shSection },
  { id: 'defence', t0: 69.0, t1: 74.6, trans: 'zoom', draw: shDefence },
  { id: 'irony', t0: 74.6, t1: 78.2, trans: 'xfade', draw: shIrony },
  { id: 'outro', t0: 78.2, t1: END, trans: 'zoom', draw: shOutro },
];

// ---------- shots ----------
function bkkDot(c, t, a = 1) { const [x, y] = P(...BKK); glowDot(c, x, y, 13, '#FFFE1A', a, t); }

function shHookSat(c, t) {
  setCam([[0, 100.8, 13.6, 7.05], [2.6, 100.6, 13.6, 7.45]], t, { cy: .44 });
  drawSat(c);
  const [x, y] = P(...BKK);
  glowDot(c, x, y, 13, '#FFFE1A', ramp(t, .25, .3), t);
  pointer(c, x, y, -2.4, 230, ramp(t, .35, .45));
  vignette(c, .35);
}
function shHookParch(c, t) {
  setCam([[0, 100.8, 13.6, 7.05], [2.6, 100.6, 13.6, 7.45], [4.2, 100.5, 13.7, 7.7]], t, { cy: .44 });
  drawParch(c);
  // neighbour labels in old-map serif
  const lab = (s, lon, lat, r = 0, sz = 44) => { const [x, y] = P(lon, lat); txt(c, s, x, y, { font: F.serif, size: sz, col: 'rgba(250,240,215,.92)', rot: r, shadow: .5, blur: 6, a: ramp(t, 2.2, .5) }); };
  lab('สยาม', 102.6, 16.4, -.08, 64); lab('อ่าวไทย', 101.1, 11.6, .05, 44); lab('ทะเลอันดามัน', 97.6, 12.2, -.3, 40);
  const [x, y] = P(...BKK);
  // glowing blue diamond
  const p = ramp(t, 2.25, .35);
  if (p > 0) { c.save(); c.translate(x, y); c.rotate(PI / 4); const s = 26 * eBack(p); c.shadowColor = '#3fd2ff'; c.shadowBlur = 30; c.fillStyle = '#7fe3ff'; c.fillRect(-s / 2, -s / 2, s, s); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(-s / 2, -s / 2, s, s); c.restore(); }
  mapLabel(c, 'ทำเลทอง', x + 10, y - 78, t, 2.6, { size: 50, col: '#FFF59A' });
  vignette(c, .35);
}
function boardMap(c, t, keys, t0lab) {   // parchment map shown on the hall board
  setCam(keys, t, { cy: .5 }); drawParch(c);
  drawProvMap(c, t, { fillA: .0, borderA: .55, bw: 1.6 });
  const lab = (s, lon, lat, r = 0, sz = 44) => { const [x, y] = P(lon, lat); txt(c, s, x, y, { font: F.serif, size: sz, col: 'rgba(250,240,215,.95)', rot: r, shadow: .5, blur: 6 }); };
  lab('สยาม', 101.6, 16.8, -.08, 90); lab('อ่าวไทย', 101.1, 11.4, .05, 60);
  const [x, y] = P(...BKK), p = ramp(t, t0lab, .35);
  if (t0lab < 5) mapLabel(c, 'ทำเลทอง', x + 30, y - 120, t, t0lab + .3, { size: 96, col: '#FFF59A' });
  if (p > 0) { c.save(); c.translate(x, y); c.rotate(PI / 4); const s = 40 * eBack(p); c.shadowColor = '#3fd2ff'; c.shadowBlur = 40; c.fillStyle = '#7fe3ff'; c.fillRect(-s / 2, -s / 2, s, s); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(-s / 2, -s / 2, s, s); c.restore(); }
  return [x, y];
}
function shHall(c, t) {
  const push = eIO(ramp(t, 0, 4.2)) * .55;
  const V = drawHall(c, t, { push, mapDraw: (bc, tt) => boardMap(bc, tt, [[0, 101.0, 14.6, 6.15], [4.2, 100.7, 14.0, 6.6]], 2.2) });
  // characters on the floor (paper puppets), placed in hall space then mapped through the push
  const [ax, ay] = V.map(340, 1500), [bx, by] = V.map(760, 1510);
  const stick = lerp(.9, -1.05, eOut(ramp(t, .5, .8)));
  chibi(c, 'C01', ax, ay, 430 * V.s, { t, pose: 'point', ex: t > 2.3 ? 'happy' : 'idle', stick, arms: [.25, lerp(.3, 1.9, eOut(ramp(t, .5, .8)))], look: .5, pop: ramp(t, 0, .01) });
  const nod = (t > 1.4 && t < 2.6) ? Math.max(0, Math.sin((t - 1.4) * 2 * PI * 1.6)) * .06 : 0;
  chibi(c, 'C02', bx, by, 400 * V.s, { t, ex: t > 2.3 ? 'happy' : 'idle', look: -.6, rot: nod, rock: .5 });
  vignette(c, .45);
}
function shHallEasy(c, t) {
  const lt = t - 30.4, push = .15 + eIO(ramp(lt, 0, 2.6)) * .12;
  const V = drawHall(c, t, { push, mapDraw: (bc, tt) => boardMap(bc, tt, [[30.4, 100.6, 14.0, 6.9], [33, 100.55, 13.85, 7.1]], 30.3) });
  const [ax, ay] = V.map(360, 1500), [bx, by] = V.map(760, 1510);
  chibi(c, 'C01', ax, ay, 430 * V.s, { t, pose: 'scroll', ex: 'proud', hop: lt > .4 && lt < 1.4 ? 2 : 0 });
  chibi(c, 'C02', bx, by, 400 * V.s, { t, ex: 'happy', look: -.5 });
  pill(c, '✓ ส่วนที่ง่าย', W / 2, H * .17, ramp(t, 31.7, .35), { bg: '#2E9E5B', size: 56 });
  vignette(c, .45);
}
function shToday(c, t) {
  const lt = t - 4.0;
  const im = vframe('skyline', lt) || img(M.skyline_photo);
  fitDraw(c, im, .02 + lt * .03, 1.0, .45);
  c.fillStyle = 'rgba(10,20,30,.08)'; c.fillRect(0, 0, W, H);
  pill(c, 'วันนี้', W / 2, H * .3, ramp(t, 4.15, .35), { bg: '#E8322F', size: 54 });
  creditTag(c, M.cr.skyline);
}
function shTitle(c, t) {
  setCam([[6.1, 100.52, 13.72, 8.9], [8.6, 100.5, 13.74, 9.6]], t, { cy: .47 });
  drawSat(c);
  const [x, y] = P(...BKK);
  handEllipse(c, x, y + 4, 120, 82, ramp(t, 6.3, .5));
  pointer(c, x - 128, y + 92, -2.6 + PI, 160, ramp(t, 6.45, .4));
  // title with red-orange glow; letters scatter + fly at the end
  const ap = ramp(t, 6.25, .3), fly = ramp(t, 8.25, .35);
  const words = [['ฝันร้าย', H * .34, '#fff', '#D64B19', 150], ['ทางภูมิศาสตร์', H * .41, '#fff', null, 96]];
  words.forEach(([s, yy, col, glow, sz], wi) => {
    txt(c, s, W / 2, yy + (1 - eOut(ap)) * 40, { font: F.bold, size: sz, col, glow: glow ? 'rgba(214,75,25,.9)' : null, rot: -.07, a: ap * (1 - fly), sc: 1 + eIn(fly) * 2.2, spacing: fly * 60, shadow: .8, blur: 18 });
  });
  vignette(c, .4);
}
function shReveal(c, t) {
  setCam([[8.6, 100.45, 14.2, 7.7], [9.6, 100.55, 13.85, 8.7, eOut], [11.4, 100.56, 13.8, 9.0]], t, { cy: .47 });
  drawParch(c);
  drawProvMap(c, t, { focus: ['กรุงเทพฯ', 'นนทบุรี', 'ปทุมธานี', 'สมุทรปราการ', 'สมุทรสาคร', 'นครปฐม', 'อยุธยา', 'ฉะเชิงเทรา', 'นครนายก', 'สุพรรณบุรี', 'สระบุรี', 'ลพบุรี', 'อ่างทอง'], dimA: .1, a: ramp(t, 8.6, .25) });
  provGlow(c, 'กรุงเทพฯ', ramp(t, 9.88, .3));
  provLabels(c, t, ['อยุธยา', 'ปทุมธานี', 'นนทบุรี', 'นครปฐม', 'สมุทรสาคร', 'สมุทรปราการ', 'ฉะเชิงเทรา', 'นครนายก'], 8.75, { stagger: .07, force: 'lead' });
  provLabels(c, t, ['สุพรรณบุรี', 'ลพบุรี', 'สระบุรี'], 8.9, { stagger: .07 });
  const [x, y] = P(...BKK);
  txt(c, 'กรุงเทพฯ', x, y + 260, { font: F.bold, size: 104, a: ramp(t, 9.9, .2), sc: lerp(1.4, 1, eOut(ramp(t, 9.9, .3))), stroke: 'rgba(40,24,12,.9)', sw: 10, shadow: .9, blur: 16 });
  pointer(c, x, y + 40, PI / 2, 120, ramp(t, 10.0, .3));
  vignette(c, .35);
}
// Rattanakosin island: river bend + canals (traced on the z17 image)
const RIVER_BEND = [[100.49532, 13.77], [100.49403, 13.76625], [100.4906, 13.7625], [100.48803, 13.75958], [100.48717, 13.75625], [100.48717, 13.7525], [100.48803, 13.74833], [100.49017, 13.74417], [100.49403, 13.74167], [100.4979, 13.74], [100.50262, 13.73833], [100.50734, 13.73667]];
const MOAT = [[100.4921, 13.76062], [100.49575, 13.7575], [100.49597, 13.75125], [100.49618, 13.745], [100.49446, 13.74125]];
function shRama1(c, t) {
  setCam([[11.2, 100.4905, 13.7515, 14.7], [16.8, 100.4908, 13.7505, 15.35], [19.7, 100.4915, 13.7515, 15.0]], t, { cy: .47 });
  drawSat(c);
  c.fillStyle = 'rgba(0,10,20,.12)'; c.fillRect(0, 0, W, H);
  // year pill + Rama I portrait
  pill(c, 'พ.ศ. 2325', W / 2, H * .17, ramp(t, 11.3, .35), { bg: '#F2C230', col: '#1b1b1b', size: 58 });
  framedPhoto(c, img(M.rama1), W * .25, H * .3, 300, -.05, ramp(t, 11.95, .4) * win(t, 11.9, 16.9, .1, .3), { caption: 'รัชกาลที่ 1', credit: M.cr.rama1 });
  // move arrow west bank -> east bank
  const [ax, ay] = P(...TB), [bx, by] = P(...GP);
  const pa = ramp(t, 13.0, .9);
  if (pa > 0) {
    const pts = catmull([[ax, ay], [(ax + bx) / 2 - 60, (ay + by) / 2 - 40], [bx, by]]);
    c.save(); c.strokeStyle = '#FFE600'; c.lineWidth = 12; c.lineCap = 'round'; c.setLineDash([26, 18]); c.lineDashOffset = -t * 60; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 10; strokePart(c, pts, eOut(pa)); c.restore();
    const [tx, ty, an] = tipOf(pts, eOut(pa)); pointer(c, tx, ty, an, 70, pa, 1, '#FFE600');
  }
  mapLabel(c, 'ธนบุรี', ax - 150, ay + 40, t, 12.9, { size: 50 });
  glowDot(c, bx, by, 14, '#FFFE1A', ramp(t, 14.4, .3), t);
  mapLabel(c, 'ฝั่งตะวันออก', bx + 170, by - 70, t, 14.6, { size: 52, col: '#FFF59A' });
  // river + moat glow (17.08+)
  glowLine(c, catmull(RIVER_BEND), ramp(t, 17.1, 1.0), { w: 22, glow: 34 });
  glowLine(c, catmull(MOAT), ramp(t, 17.9, .9), { col: '#3FE0FF', w: 14, glow: 26 });
  const isl = ramp(t, 18.3, .5);
  if (isl > 0) { const [ix, iy] = P(100.4945, 13.7585); pill(c, 'คูเมืองธรรมชาติ', ix, iy, isl, { bg: '#0B79B8', size: 50 }); }
  chibi(c, 'C01', 190, 1820, 380, { t, pose: 'point', stick: -.9, arms: [.25, 1.9], ex: 'happy', look: .6, pop: ramp(t, 16.9, .35) * (1 - ramp(t, 19.9, .2)) });
  creditTag(c, M.cr.sat, ramp(t, 11.2, .3));
  vignette(c, .35);
}
function stemFAtLat(lat) { stemGeoAt(0); let best = 0, bd = 9; for (let i = 0; i < STEM.length; i++) { const d = Math.abs(STEM[i][1] - lat) + (STEM[i][1] < 13.5 ? 9 : 0); if (d < bd) { bd = d; best = i; } } return STEML[best] / STEML[STEML.length - 1]; }
let _WF = null;
function shWaterTrade(c, t) {
  if (!_WF) _WF = [stemFAtLat(14.75), stemFAtLat(13.62)];
  setCam([[19.6, 100.55, 14.45, 9.0], [23.4, 100.52, 14.05, 9.35]], t, { cy: .45 });
  drawParch(c);
  drawProvMap(c, t, { fillA: .2, dimA: 1, bw: 2.4 });
  glowLine(c, STEM, 1, { w: 18, glow: 34 });
  provLabels(c, t, [['อยุธยา', { d: [-230, -60] }], ['ปทุมธานี', { d: [220, 40] }], ['นนทบุรี', { d: [-220, 60] }]], 19.8, { stagger: .1, force: 'lead' });
  // cargo floats down the river (each item rides the river line)
  const items = [['P05', 0, 150], ['P01', -.13, 95], ['P02', -.23, 80], ['P03', -.33, 90], ['P05', -.47, 140]];
  const s = toS(STEM);
  items.forEach(([id, off, h], i) => {
    const f = lerp(_WF[0], _WF[1], .5 + (t - 19.6) / 3.6 * .4 + off);
    const [x, y] = tipOf(s, clamp(f)); spr(c, id, x, y + h * .35, h, ramp(t, 19.75 + i * .15, .35), { flip: false, bob: 1.3, t: t + i, shadow: false, rot: Math.sin(t * 2 + i) * .04 });
  });
  framedPhoto(c, img(M.oldbkk), W * .3, H * .2, 470, -.05, ramp(t, 19.8, .4) * win(t, 19.7, 21.6, .1, .3), { caption: 'บางกอก พ.ศ. 2371', credit: M.cr.oldbkk });
  pill(c, 'ทางน้ำ = เร็วที่สุด', W / 2, H * .6, ramp(t, 22.25, .35), { bg: '#0B79B8', size: 56 });
  vignette(c, .35);
}
function riceIcon(c, x, y, s, p) {
  if (p <= 0) return; const k = eBack(p) * s;
  c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = clamp(p * 3);
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 8; c.strokeStyle = '#3d2a10'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(i * 6, 0, i * 14, -26); c.stroke(); }
  c.fillStyle = '#F2C230'; for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(i * 14 - i * j * 2.6 + (j % 2 ? 4 : -4), -26 + j * 9, 5, 8, .3 * i, 0, 2 * PI); c.fill(); }
  c.fillStyle = '#7a4e1e'; c.fillRect(-14, 22, 28, 8);
  c.restore();
}
function junkIcon(c, x, y, s, p, flip = 1) {
  if (p <= 0) return; const k = eBack(p) * s;
  c.save(); c.translate(x, y); c.scale(k * flip, k); c.globalAlpha = clamp(p * 3); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10;
  c.fillStyle = '#6b3b1c'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(46, 0); c.lineTo(36, 18); c.lineTo(-38, 18); c.closePath(); c.fill();
  c.fillStyle = '#C8432B'; c.beginPath(); c.moveTo(-6, -4); c.lineTo(-6, -66); c.quadraticCurveTo(22, -40, 26, -6); c.closePath(); c.fill();
  c.fillStyle = '#E0A33A'; c.beginPath(); c.moveTo(-14, -4); c.lineTo(-14, -48); c.quadraticCurveTo(-34, -28, -36, -6); c.closePath(); c.fill();
  c.strokeStyle = '#3a2210'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -70); c.stroke();
  c.restore();
}
function crateIcon(c, x, y, s, p) {
  if (p <= 0) return; const k = eBack(p) * s;
  c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = clamp(p * 3); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8;
  c.fillStyle = '#B9803E'; c.fillRect(-22, -22, 44, 44); c.strokeStyle = '#6b4219'; c.lineWidth = 4; c.strokeRect(-22, -22, 44, 44);
  c.beginPath(); c.moveTo(-22, -22); c.lineTo(22, 22); c.moveTo(22, -22); c.lineTo(-22, 22); c.stroke(); c.restore();
}
function coinIcon(c, x, y, s, p) {
  if (p <= 0) return; const k = eBack(p) * s;
  c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = clamp(p * 3); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10;
  c.fillStyle = '#F2C230'; c.beginPath(); c.arc(0, 0, 30, 0, 2 * PI); c.fill(); c.strokeStyle = '#b8860b'; c.lineWidth = 5; c.stroke();
  txt(c, '฿', 0, 3, { font: F.pb, size: 40, col: '#7a5200', shadow: 0 }); c.restore();
}
let STEML = null;
function stemGeoAt(f) {
  if (!STEML) { STEML = [0]; for (let i = 1; i < STEM.length; i++) STEML.push(STEML[i - 1] + Math.hypot(STEM[i][0] - STEM[i - 1][0], STEM[i][1] - STEM[i - 1][1])); }
  const L = STEML[STEML.length - 1] * clamp(f); let i = STEML.findIndex(v => v >= L); if (i <= 0) return STEM[0];
  const u = (L - STEML[i - 1]) / (STEML[i] - STEML[i - 1]); return [lerp(STEM[i - 1][0], STEM[i][0], u), lerp(STEM[i - 1][1], STEM[i][1], u)];
}
const RIVERPROV = ['นครสวรรค์', 'ชัยนาท', 'สิงห์บุรี', 'อ่างทอง', 'อยุธยา', 'ปทุมธานี', 'นนทบุรี', 'กรุงเทพฯ', 'สมุทรปราการ'];
function shArtery(c, t) {
  setCam([[23.2, 100.3, 15.3, 7.45], [26.6, 100.42, 14.6, 7.75], [28.0, 100.58, 13.85, 8.75, eOut], [30.6, 100.58, 13.8, 8.95]], t, { cy: .45 });
  drawParch(c);
  const sp = ramp(t, 23.25, 2.1), front = sp > 0 ? stemGeoAt(eOut(sp))[1] : 99;
  // province borders appear behind the moving river tip (whole country stays faint)
  drawProvMap(c, t, { front, fillA: .42, focus: CENTRAL });
  const lab = (s, lon, lat, r = 0, sz = 40, a0 = 23.4) => { const [x, y] = P(lon, lat); txt(c, s, x, y, { font: F.serif, size: sz, col: 'rgba(250,240,215,.9)', rot: r, shadow: .5, blur: 6, a: ramp(t, a0, .5) }); };
  lab('อ่าวไทย', 101.5, 12.9, .04, 58, 26.8);
  // river provinces lift off the map as paper cut-outs, one by one as the river reaches them
  RIVERPROV.forEach((n, i) => { const pr = prov(n); const pp = ramp(t, 23.6 + i * .2, .45) * clamp((pr.c[1] - front) / 0.3 + 1); paperProv(c, n, pp, { lift: 14 }); });
  glowLine(c, YOM, ramp(t, 23.3, 1.6), { w: 9, glow: 20, col: '#29A8FF' });
  glowLine(c, STEM, eOut(sp), { w: 13, glow: 30 });
  const [rx, ry] = P(100.12, 15.35); txt(c, 'เจ้าพระยา', rx - 40, ry, { font: F.serif, size: 46, col: '#CFF1FF', rot: 1.2, italic: true, a: ramp(t, 24.0, .5), shadow: .6, stroke: 'rgba(10,40,70,.7)', sw: 6 });
  provLabels(c, t, RIVERPROV, 23.7, { stagger: .2, front, size: 32, force: 'lead' });
  // rice in central plain
  [[100.0, 14.9], [100.55, 15.15], [99.8, 14.3], [100.75, 14.55], [100.25, 14.15], [100.95, 15.5]].forEach((p, i) => { const [x, y] = P(...p); riceIcon(c, x, y, 1.15, ramp(t, 25.25 + i * .12, .35)); });
  if (hasF('C05-Q')) { const [fx, fy] = P(99.55, 14.95); spr(c, 'C05-Q', fx, fy, 210, ramp(t, 25.3, .4), { bob: 1.2, t }); if (hasF('P01')) spr(c, 'P01', fx + 120, fy + 10, 110, ramp(t, 25.5, .35)); }
  // yellow dashed route to the gulf
  const route = [[100.2, 15.5], [100.4, 14.6], [100.55, 14.0], [100.6, 13.55], [100.7, 13.0], [100.85, 12.3]];
  const rp = ramp(t, 26.0, 1.2);
  if (rp > 0) { const s = catmull(toS(route)); c.save(); c.strokeStyle = '#FFE600'; c.lineWidth = 9; c.setLineDash([22, 16]); c.lineDashOffset = -t * 70; c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; strokePart(c, s, eOut(rp)); c.restore(); const [tx, ty, an] = tipOf(s, eOut(rp)); pointer(c, tx, ty, an, 60, rp, 1, '#FFE600'); }
  vignette(c, .35);
}
function shToll(c, t) {
  setCam([[27.9, 100.6, 13.62, 9.9], [30.5, 100.6, 13.6, 10.25]], t, { cy: .45 });
  drawParch(c);
  drawProvMap(c, t, { focus: ['สมุทรปราการ', 'กรุงเทพฯ'], dimA: .35, fillA: .7 });
  glowLine(c, STEM, 1, { w: 16, glow: 30 });
  provLabels(c, t, [['กรุงเทพฯ', { d: [150, -150] }], ['สมุทรปราการ', { d: [200, -60] }]], 28.0, { stagger: .1 });
  const [mx_, my_] = P(...MOUTH);
  mapLabel(c, 'ปากแม่น้ำ', mx_ - 230, my_ + 330, t, 28.15, { size: 60, col: '#fff', stroke: 'rgba(40,24,12,.9)', sw: 9 });
  tollGate(c, t, mx_ - 20, my_ + 60);
  vignette(c, .35);
}
function tollGate(c, t, x, y) {
  const g = ramp(t, 28.0, .35); if (g <= 0) return;
  const gy = y + 40;
  // junk sails in from the gulf and stops at the gate
  if (hasF('P04')) { const jx = lerp(x + 520, x + 300, eOut(ramp(t, 28.2, 1.0))); spr(c, 'P04', jx, gy + 230, 260, ramp(t, 28.15, .3), { flip: true, bob: .8, t, shadow: false }); }
  // barrier arm (pivot at the post top), lifts after payment
  const open = eIO(ramp(t, 29.85, .45));
  if (hasF('P06b')) { const m = FLOW['P06b'], im = img('flow/P06b.png'), aw = 330, ah = aw * m.h / m.w; if (im) { c.save(); c.globalAlpha = clamp(g * 3); c.translate(x + 20, gy - 150); c.rotate(-1.25 * open); c.scale(eBack(g), eBack(g)); c.drawImage(im, 0, -ah / 2, aw, ah); c.restore(); } }
  spr(c, 'P06a', x, gy, 190, g);
  // officer left of the gate: arms crossed -> stop palm (when the junk arrives) -> nods after payment
  const pose = t < 28.6 ? 'cross' : t < 29.7 ? 'stop' : 'idle';
  chibi(c, 'C03', x - 170, gy + 10, 300, { t, pose, ex: t < 29.7 ? 'stern' : 'happy', pop: ramp(t, 28.05, .35), look: .6, rot: t > 29.9 && t < 30.4 ? Math.max(0, Math.sin((t - 29.9) * 2 * PI * 2)) * .05 : 0 });
  // merchant steps off the junk and offers the pouch
  chibi(c, 'C04', x + 190, gy + 20, 290, { t, pose: t < 29.0 ? 'idle' : 'offer', ex: 'happy', pop: ramp(t, 28.6, .35), look: -.6, rot: t > 29.0 && t < 29.6 ? -.08 * Math.sin((t - 29.0) / .6 * PI) : 0 });
  // coins pop above
  if (hasF('P07')) spr(c, 'P07', x + 60, lerp(gy - 140, gy - 380, eOut(ramp(t, 29.6, .5))), 90, ramp(t, 29.55, .3), { shadow: false }); coinIcon(c, x - 30, gy - 400, 1.4, ramp(t, 29.85, .3)); coinIcon(c, x + 40, gy - 440, 1.2, ramp(t, 29.95, .3)); coinIcon(c, x + 110, gy - 400, 1.3, ramp(t, 30.05, .3));
}
function shEasy(c, t) {
  setCam([[30.4, 100.58, 13.8, 8.75], [32.95, 100.6, 13.4, 9.6]], t, { cy: .45 });
  drawSat(c);
  bkkDot(c, t, ramp(t, 30.5, .3));
  const [x, y] = P(...BKK);
  pill(c, '✓ ส่วนที่ง่าย', x, y - 120, ramp(t, 31.7, .35), { bg: '#2E9E5B', size: 50 });
  vignette(c, .4);
}
function shSink(c, t) {
  setCam([[32.9, 100.55, 13.62, 10.1], [36.9, 100.55, 13.68, 10.55]], t, { cy: .45 });
  drawSat(c);
  const [x, y] = P(...BKK);
  glowDot(c, x, y, 14, '#FF3B30', ramp(t, 33.0, .3), t);
  const ra = ramp(t, 33.1, .4) * (1 - ramp(t, 36.3, .3));
  if (ra > 0) { c.save(); c.fillStyle = `rgba(10,25,45,${.25 * ra})`; c.fillRect(0, 0, W, H); c.strokeStyle = `rgba(215,235,255,${.7 * ra})`; c.lineWidth = 4; for (let i = 0; i < 110; i++) { const xx = hash(i) * W * 1.2 - 60, sp = 1300 + hash(i + 7) * 600; const yy = ((t - 33) * sp + hash(i + 3) * H) % H; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 12, yy + 46); c.stroke(); } c.restore(); }
  chibi(c, 'C06', 820, 1840, 420, { t, pose: 'umbrella', ex: t < 34.6 ? 'worried' : 'surprised', look: -.4, pop: ramp(t, 33.2, .35) * (1 - ramp(t, 35.9, .25)), hop: t > 34.6 && t < 35.4 ? 3 : 0 });
  // big word zooms through the camera
  const a = ramp(t, 35.95, .2), z = ramp(t, 36.35, .55);
  txt(c, 'จม', W / 2, H * .42, { font: F.bold, size: 260, rot: -.06, a: a * (1 - clamp((z - .6) / .4)), sc: (1 + eIn(z) * 7) * lerp(1.3, 1, eOut(a)), shadow: .9, blur: 24 });
  vignette(c, .4);
}
function shClay(c, t) {
  setCam([[36.9, 100.58, 13.74, 10.2], [39.8, 100.58, 13.72, 10.75], [42.7, 100.56, 13.66, 10.5]], t, { cy: .45 });
  drawSat(c);
  polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 37.0);
  // running light around the border
  if (t > 37.3) { c.save(); polyPath(c, GEO.bkk.g, GEO.bkk.t); c.setLineDash([60, 900]); c.lineDashOffset = -(t - 37.3) * 900; c.strokeStyle = '#fff'; c.lineWidth = 8; c.shadowColor = '#fff'; c.shadowBlur = 20; c.stroke(); c.restore(); }
  const [x, y] = P(100.62, 13.79);
  { const wob = ramp(t, 38.3, .3) > 0 ? Math.sin(t * 9) * .06 * (1 - ramp(t, 39.6, 1)) : 0; const [hx, hy] = P(100.5, 13.73), [cx2, cy2] = P(100.56, 13.74);
    spr(c, 'P11', hx - 60, hy + 40, 170, ramp(t, 37.6, .35), { sx: 1 + wob, sy: 1 - wob }); spr(c, 'P12', cx2 + 70, cy2 + 40, 280, ramp(t, 37.75, .35), { sx: 1 + wob * .7, sy: 1 - wob * .7 }); }
  pill(c, 'ดินเหนียวอ่อน', x, y - 220, ramp(t, 38.3, .35), { bg: '#9A5A26', size: 52 });
  // elevation badge
  const e = ramp(t, 40.8, .35);
  if (e > 0) {
    txt(c, '1–2 ม.', W / 2, H * .53, { font: F.bold, size: 150, a: e, sc: lerp(1.4, 1, eOut(e)), shadow: .9, blur: 20 });
    txt(c, 'เหนือระดับน้ำทะเล', W / 2, H * .53 + 108, { font: F.pb, size: 48, a: ramp(t, 41.0, .3), col: '#BFE8FF' });
  }
  vignette(c, .35);
}
function waveArrow(c, x, y, ang, len, p, col = '#5FD0FF') {
  if (p <= 0) return;
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = clamp(p * 3);
  const L = len * eOut(p); c.strokeStyle = col; c.lineWidth = 16; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 20;
  c.beginPath(); for (let i = 0; i <= 30; i++) { const xx = -L + L * i / 30; const yy = Math.sin(i / 30 * 3 * PI + 0) * 12; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(18, 0); c.lineTo(-22, -28); c.lineTo(-22, 28); c.closePath(); c.fill();
  c.restore();
}
function shTwoWaters(c, t) {
  setCam([[42.6, 100.56, 13.66, 10.5], [43.6, 100.45, 14.15, 8.2, eOut], [45.2, 100.5, 13.9, 8.1], [47.0, 100.55, 13.4, 8.45], [48.0, 100.55, 13.35, 8.6]], t, { cy: .45 });
  drawSat(c);
  drawProvMap(c, t, { sat: true, a: ramp(t, 43.0, .5) });
  polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 42.0, { a: .9, hatch: false });
  provLabels(c, t, ['อยุธยา', 'ปทุมธานี', 'นนทบุรี', 'กรุงเทพฯ', 'สมุทรปราการ', 'สมุทรสาคร'], 43.4, { stagger: .1, size: 30 });
  // northern runoff: river glows + blue flow particles moving down the river
  glowLine(c, STEM, ramp(t, 42.7, .8), { w: 10, glow: 24, a: .95 });
  if (t > 43.0) {
    const s = toS(STEM); c.save(); c.fillStyle = '#BFF3FF'; c.shadowColor = '#5FD0FF'; c.shadowBlur = 16;
    for (let i = 0; i < 14; i++) { const f = ((t - 43) * .09 + i / 14) % 1; if (f < .55) continue; const [x, y] = tipOf(s, f); c.beginPath(); c.arc(x, y, 9, 0, 2 * PI); c.fill(); }
    c.restore();
  }
  const [nx, ny] = P(100.45, 14.75);
  waveArrow(c, nx, ny - 120, PI / 2, 230, ramp(t, 43.2, .5));
  mapLabel(c, 'น้ำเหนือ', nx + 150, ny - 120, t, 43.3, { size: 60 });
  // sea push from the gulf
  [[100.35, 13.0], [100.6, 12.9], [100.85, 13.0]].forEach((p, i) => { const [x, y] = P(...p); waveArrow(c, x, y + 60, -PI / 2, 200, ramp(t, 45.1 + i * .12, .5), '#7FD8FF'); });
  const [gx, gy] = P(100.6, 12.75);
  mapLabel(c, 'น้ำทะเลหนุน', gx, gy + 130, t, 45.45, { size: 60 });
  // gulf wash
  const gw = ramp(t, 46.9, .5) * (1 - ramp(t, 47.6, .4));
  if (gw > 0) { c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = `rgba(40,120,220,${.35 * gw})`; const [, y0] = P(100.5, 13.45); c.fillRect(0, y0, W, H - y0); c.restore(); }
  vignette(c, .35);
}
function shFlood(c, t) {
  const lt = t - 47.9;
  if (t < 50.0) { const v = vframe('flood1', lt); v ? fitDraw(c, v, lt * .02, 1.25) : fitDraw(c, img(M.flood_a), .02 + lt * .035, 1.3, .47); creditTag(c, v ? M.cr.flood1 : M.cr.flood_a); }
  else { const v = vframe('flood2', t - 50.0); v ? fitDraw(c, v, (t - 50) * .02, 1.25) : fitDraw(c, img(M.flood_b), .02 + (t - 50) * .035, 1.3, .47); creditTag(c, v ? M.cr.flood2 : M.cr.flood_b); }
  spr(c, 'P08', W * .5, H * .93, 190, ramp(t, 50.4, .35));
  // yellow underlined label + leader line
  const p = ramp(t, 48.0, .35);
  if (p > 0) {
    txt(c, 'มหาอุทกภัย', W / 2, H * .22, { font: F.bold, size: 96, col: '#FEFA10', a: p, shadow: .9, blur: 16 });
    txt(c, '2554', W / 2, H * .22 + 100, { font: F.bold, size: 84, a: ramp(t, 48.2, .3), shadow: .9 });
    c.save(); c.strokeStyle = '#FEFA10'; c.lineWidth = 7; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8; c.beginPath(); c.moveTo(W / 2 - 240, H * .22 + 52); c.lineTo(W / 2 - 240 + 480 * eOut(p), H * .22 + 52); c.stroke(); c.restore();
  }
  pill(c, 'จมนานหลายสัปดาห์', W / 2, H * .58, ramp(t, 51.3, .35), { bg: '#E8322F', size: 50 });
  vignette(c, .4);
}

// ---------- cross-section infographic ----------
function house(c, x, y, s, col = '#fff') {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 6;
  c.beginPath(); c.moveTo(-30, 0); c.lineTo(-30, -36); c.lineTo(0, -62); c.lineTo(30, -36); c.lineTo(30, 0); c.closePath(); c.fill();
  c.fillStyle = 'rgba(24,89,116,.55)'; c.fillRect(-10, -26, 20, 26); c.restore();
}
function tower(c, x, y, w, h, col = '#fff') {
  c.save(); c.fillStyle = col; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 6; c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = 'rgba(24,89,116,.45)'; for (let r = 0; r < h / 28 - 1; r++) for (let k = 0; k < 3; k++) c.fillRect(x - w / 2 + 8 + k * (w - 16) / 3, y - h + 12 + r * 28, (w - 16) / 3 - 8, 14);
  c.restore();
}
function shSection(c, t) {
  // virtual camera zoom inside the infographic
  let z = 1, fx = W / 2, fy = H * .56;
  if (t > 58.3 && t < 61.0) { z = 1 + .35 * eIO(ramp(t, 58.3, .6)) * (1 - eIO(ramp(t, 60.4, .6))); fy = H * .5; }
  if (t > 64.0) { z = 1 + .08 * ramp(t, 64.0, 5); }
  c.save(); c.translate(fx, fy); c.scale(z, z); c.translate(-fx, -fy);
  // sky
  const g = c.createLinearGradient(0, 0, 0, H * .52); g.addColorStop(0, '#3E83B0'); g.addColorStop(1, '#B8D3E4'); c.fillStyle = g; c.fillRect(-200, -200, W + 400, H + 400);
  const SEA = H * .46;                                // sea level y
  const sub = 70 * ss(ramp(t, 54.7, 2.0)) + 95 * ss(ramp(t, 58.3, 2.6));   // subsidence (px)
  const G0 = SEA - 46 + sub;                          // ground surface y (city)
  // sea on the left
  c.fillStyle = '#3897C8'; c.beginPath(); c.moveTo(-200, SEA); c.lineTo(250, SEA); c.lineTo(330, H + 200); c.lineTo(-200, H + 200); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; c.beginPath(); for (let x = -200; x <= 250; x += 8) { const yy = SEA + Math.sin(x * .05 + t * 3) * 4; x === -200 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
  // ground layers (city block sinks; bowl shape)
  const bowl = x => { const u = (x - 680) / 420; return 1 - Math.min(1, u * u); };   // 1 centre .. 0 edges
  const surf = x => (x < 250 ? SEA + 30 : SEA - 46 + sub * (.35 + .65 * bowl(x)));
  const layer = (yOff, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(250, surf(250) + yOff); for (let x = 250; x <= W + 200; x += 10) c.lineTo(x, surf(x) + yOff); c.lineTo(W + 200, H + 200); c.lineTo(330, H + 200); c.closePath(); c.fill(); };
  layer(0, '#E4903D'); layer(60, '#C87232'); layer(330, '#964A18');
  // aquifer water dots
  c.fillStyle = 'rgba(120,200,255,.5)'; for (let i = 0; i < 70; i++) { const x = 340 + hash(i) * 780, y = surf(x) + 360 + hash(i + 50) * 300; c.beginPath(); c.arc(x, y, 6, 0, 2 * PI); c.fill(); }
  // layer labels
  txt(c, 'ดินเหนียวอ่อน', 860, surf(860) + 190, { font: F.pb, size: 46, col: '#fff', a: ramp(t, 53.2, .4), shadow: .5 });
  txt(c, 'ชั้นน้ำบาดาล', 860, surf(860) + 520, { font: F.pb, size: 44, col: '#D8F0FF', a: ramp(t, 56.7, .4), shadow: .5 });
  // city on top
  const cityA = 1;
  [[420, .9], [510, 1.05], [890, 1], [980, .85]].forEach(([x, s]) => spr(c, 'P11', x, surf(x) + 6, 130 * s, 1, { shadow: false }) || house(c, x, surf(x) + 2, s * 1.1));
  [[600, 70, 230], [690, 90, 330], [780, 70, 260]].forEach(([x, w, h]) => spr(c, 'P12', x, surf(x) + 8, h * 1.05, 1, { shadow: false }) || tower(c, x, surf(x) + 2, w, h));
  chibi(c, 'C06', 330, surf(330) + 4, 220, { t, pose: t > 66.1 ? 'umbrella' : 'idle', ex: t > 66.6 ? 'surprised' : 'worried', look: -.6, pop: ramp(t, 64.9, .35), shadow: false });
  // well + pumping (56.6+)
  const wp = ramp(t, 56.65, .6);
  if (wp > 0) {
    const wx = 1000, top = surf(wx) - 70, bot = surf(wx) + 400;
    c.fillStyle = '#5c6670'; c.fillRect(wx - 9, top, 18, (bot - top) * eOut(wp));
    c.fillStyle = '#2c3e50'; rrect(c, wx - 40, top - 50, 80, 60, 10); c.fill();
    if (t > 57.2) { c.fillStyle = '#9FE0FF'; for (let i = 0; i < 6; i++) { const f = ((t - 57.2) * 1.4 + i / 6) % 1; c.beginPath(); c.arc(wx, bot - (bot - top) * f, 8, 0, 2 * PI); c.fill(); } }
    txt(c, 'สูบน้ำบาดาล', wx - 130, top - 100, { font: F.pb, size: 44, a: ramp(t, 56.8, .3) });
  }
  // sea-level dashed line across
  c.save(); c.setLineDash([24, 16]); c.strokeStyle = '#FFF20E'; c.lineWidth = 6; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 6;
  c.beginPath(); c.moveTo(0, SEA); c.lineTo(W * ss(ramp(t, 53.3, .8)), SEA); c.stroke(); c.restore();
  txt(c, 'ระดับน้ำทะเล', 150, SEA - 40, { font: F.pb, size: 40, col: '#FFF20E', a: ramp(t, 53.6, .3), shadow: .7 });
  // down arrows when sinking
  const da = win(t, 54.8, 58.9, .3, .3);
  if (da > 0) [560, 820].forEach((x, i) => { const yy = surf(x) - 330 + Math.sin(t * 8 + i) * 8; c.save(); c.globalAlpha = da; c.fillStyle = '#E8322F'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.beginPath(); c.moveTo(x - 30, yy - 60); c.lineTo(x + 30, yy - 60); c.lineTo(x + 30, yy); c.lineTo(x + 55, yy); c.lineTo(x, yy + 55); c.lineTo(x - 55, yy); c.lineTo(x - 30, yy); c.closePath(); c.fill(); c.restore(); });
  // below-sea-level highlight (61+)
  const bl = ramp(t, 61.85, .5);
  if (bl > 0) {
    c.save(); c.beginPath(); c.moveTo(250, SEA); for (let x = 250; x <= W; x += 10) c.lineTo(x, Math.max(SEA, surf(x))); for (let x = W; x >= 250; x -= 10) c.lineTo(x, SEA); c.closePath();
    c.fillStyle = `rgba(232,50,47,${.45 * bl})`; c.fill(); c.restore();
    pill(c, 'ต่ำกว่าระดับน้ำทะเล', 680, SEA - 420, bl * win(t, 61.8, 64.3, .2, .3), { bg: '#E8322F', size: 48 });
  }
  // tray (bowl) + rain + water filling (64+)
  const tp = ramp(t, 64.8, .9);
  if (tp > 0) {
    const pts = []; for (let x = 260; x <= 1100; x += 10) pts.push([x, surf(x) + 18]);
    c.save(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 10; strokePart(c, pts, eOut(tp)); c.restore();
    pill(c, 'ถาดใบใหญ่', 680, SEA - 420, ramp(t, 65.7, .35), { bg: '#fff', col: '#185974', size: 54 });
  }
  if (t > 66.1) { c.save(); c.strokeStyle = 'rgba(220,240,255,.75)'; c.lineWidth = 4; for (let i = 0; i < 90; i++) { const x = hash(i) * W * 1.2 - 60, sp = 900 + hash(i + 7) * 500; const y = ((t - 66.1) * sp + hash(i + 3) * H) % (H * .55); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 10, y + 40); c.stroke(); } c.restore(); }
  const fill = ss(ramp(t, 66.6, 2.4));
  if (fill > 0) {
    const lvl = lerp(surf(680) + 20, SEA - 30, fill);
    c.save(); c.beginPath(); c.moveTo(250, lvl); for (let x = 250; x <= 1100; x += 10) c.lineTo(x, Math.max(lvl, surf(x))); c.lineTo(1100, lvl); c.closePath();
    c.fillStyle = 'rgba(56,151,200,.78)'; c.fill(); c.restore();
  }
  // title
  const tt = ramp(t, 53.0, .4);
  txt(c, 'กรุงเทพฯ', W / 2, H * .13, { font: F.bold, size: 92, col: '#185974', a: tt, shadow: 0 });
  c.save(); c.globalAlpha = tt; c.setLineDash([16, 12]); c.strokeStyle = '#185974'; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2 - 190, H * .13 + 60); c.lineTo(W / 2 + 190, H * .13 + 60); c.stroke(); c.restore();
  c.restore();
  // counter (screen space)
  const cp = ramp(t, 59.0, .9);
  if (cp > 0 && t < 61.2) {
    const n = Math.round(10 * eOut(cp));
    txt(c, (cp >= 1 ? '>' : '') + n + ' ซม./ปี', W / 2, H * .22, { font: F.bold, size: 120, col: '#FFF20E', a: Math.min(clamp(cp * 4), clamp((61.2 - t) / .2)), shadow: .8, blur: 14, stroke: '#185974', sw: 12 });
  }
  grain(c, t, .06);
}
// dyke ring around the city (approx. along the Bangkok boundary, inset)
function shDefence(c, t) {
  setCam([[69.0, 100.62, 13.76, 10.55], [74.6, 100.62, 13.76, 10.9]], t, { cy: .55 });
  drawSat(c);
  drawProvMap(c, t, { sat: true, a: 1 - ramp(t, 72.2, .5) });
  polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 68.0, { a: .7, hatch: false, col: '255,255,255', edge: 'rgba(255,255,255,0)' });
  provLabels(c, t, [['นนทบุรี', { d: [-150, -120] }], ['ปทุมธานี', { d: [120, -170] }], ['สมุทรปราการ', { d: [120, 160] }]], 69.2, { stagger: .1, size: 30 });
  // dyke line (white with pink edge) drawn around the boundary
  const ring = (GEO.bkk.t === 'MultiPolygon' ? GEO.bkk.g.reduce((a, b) => b[0].length > a[0].length ? b : a)[0] : GEO.bkk.g[0]);
  const dp = ramp(t, 70.4, 1.1);
  if (dp > 0) { const s = toS(ring); c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#E08F8C'; c.lineWidth = 20; strokePart(c, s, eIO(dp)); c.strokeStyle = '#fff'; c.lineWidth = 9; strokePart(c, s, eIO(dp)); c.restore(); }
  const [lx, ly] = P(100.48, 13.95);
  pill(c, 'คันกั้นน้ำ', lx, ly - 40, ramp(t, 70.6, .35), { bg: '#fff', col: '#B23B38', size: 50 });
  coinIcon(c, W * .2, H * .2, 1.6, ramp(t, 69.5, .3)); coinIcon(c, W * .28, H * .18, 1.4, ramp(t, 69.65, .3)); coinIcon(c, W * .24, H * .23, 1.5, ramp(t, 69.8, .3));
  [[100.47, 13.93], [100.86, 13.88], [100.42, 13.66], [100.75, 13.58]].forEach((p, i) => { const [sx, sy] = P(...p); spr(c, 'P08', sx, sy, 90, ramp(t, 70.55 + i * .1, .3)); });
  // giant drainage tunnel: dashed glowing route under the city + tunnel ring icon
  const TUN = [[100.52, 13.86], [100.56, 13.81], [100.6, 13.76], [100.62, 13.70], [100.6, 13.64]];
  glowLine(c, catmull(TUN), ramp(t, 71.4, .8), { col: '#3FE0FF', w: 14, glow: 24, dash: [30, 18], dashOff: -t * 80 });
  const tq = ramp(t, 71.45, .35);
  if (tq > 0 && hasF('P10')) { const [ux, uy] = P(100.6, 13.76); spr(c, 'P10', ux, uy + 60, 170, tq); const [lx2, ly2] = P(100.66, 13.76); pill(c, 'อุโมงค์ยักษ์', lx2 - 60, ly2 + 110, tq, { bg: '#0B79B8', size: 50 }); }
  else if (tq > 0) { const [ux, uy] = P(100.6, 13.76); c.save(); c.translate(ux, uy); const k = eBack(tq); c.scale(k, k); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.fillStyle = '#123'; c.beginPath(); c.arc(0, 0, 48, 0, 2 * PI); c.fill(); c.strokeStyle = '#3FE0FF'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#3FE0FF'; c.beginPath(); c.moveTo(-18, -16); c.lineTo(20, 0); c.lineTo(-18, 16); c.closePath(); c.fill(); c.restore();
    const [lx2, ly2] = P(100.66, 13.76); pill(c, 'อุโมงค์ยักษ์', lx2 - 60, ly2 + 100, tq, { bg: '#0B79B8', size: 50 }); }
  framedPhoto(c, img(M.tunnel), W * .68, H * .21, 440, -.04, ramp(t, 72.4, .4) * win(t, 72.3, 74.7, .1, .3), { caption: 'ประตูระบายน้ำ', credit: M.cr.tunnel });
  // pumps pop in, staggered
  [[100.45, 13.80], [100.53, 13.90], [100.72, 13.88], [100.82, 13.80], [100.78, 13.70], [100.50, 13.69], [100.88, 13.86], [100.40, 13.72]].forEach((p, i) => {
    const q = ramp(t, 72.45 + i * .14, .3); if (q <= 0) return; const [x, y] = P(...p); if (spr(c, 'P09', x, y + 30, 85, q)) return; const k = eBack(q);
    c.save(); c.translate(x, y); c.scale(k, k); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.fillStyle = '#1E88E5'; c.beginPath(); c.arc(0, 0, 30, 0, 2 * PI); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
    c.rotate(t * 6); c.fillStyle = '#fff'; for (let j = 0; j < 3; j++) { c.rotate(2 * PI / 3); c.beginPath(); c.ellipse(0, -12, 7, 13, 0, 0, 2 * PI); c.fill(); } c.restore();
  });
  chibi(c, 'C07', 200, 1830, 380, { t, pose: t < 71.4 ? 'idle' : t < 72.4 ? 'point' : 'thumb', look: .5, pop: ramp(t, 69.2, .35) });
  creditTag(c, M.cr.sat);
  vignette(c, .35);
}
function shIrony(c, t) {
  const lt = t - 74.6;
  const v = vframe('boats', lt * .9);
  fitDraw(c, v, lt * .02, 1.25, .45);
  creditTag(c, M.cr.boats);
  vignette(c, .4);
}
function warnTri(c, x, y, s, p, t) {
  if (p <= 0) return; const k = eBack(p) * s * (1 + .05 * Math.sin(t * 8));
  c.save(); c.translate(x, y); c.scale(k, k); c.shadowColor = '#DB373C'; c.shadowBlur = 30; c.fillStyle = '#DB373C';
  c.beginPath(); c.moveTo(0, -50); c.lineTo(48, 34); c.lineTo(-48, 34); c.closePath(); c.fill(); c.shadowBlur = 0; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-5, -22, 10, 34); c.beginPath(); c.arc(0, 22, 6, 0, 2 * PI); c.fill(); c.restore();
}
function shOutro(c, t) {
  setCam([[78.2, 100.55, 13.72, 11.0], [79.4, 100.55, 13.6, 9.0], [81.5, 100.7, 13.5, 7.35], [END, 100.8, 13.6, 7.1]], t, { cy: .45 });
  drawSat(c);
  polyFill(c, GEO.bkk.g, GEO.bkk.t, t, 77.5, { a: 1 - ramp(t, 79.6, .8), hatch: false });
  const [x, y] = P(...BKK);
  glowDot(c, x, y, 12, '#FF3B30', ramp(t, 79.3, .3), t);
  warnTri(c, x, y - 90, 1.3, ramp(t, 80.2, .4), t);
  vignette(c, .4);
}

// ---------- frame composer ----------
const TD = { xfade: .5, zoom: .5, dip: .5, wipe: .35, cut: 0 };
function shotAt(t) { let i = SHOTS.findIndex(s => t >= s.t0 && t < s.t1); return i < 0 ? SHOTS.length - 1 : i; }
function renderShot(cv2, s, t) { const c = cv2.getContext('2d'); c.save(); c.clearRect(0, 0, W, H); s.draw(c, t); c.restore(); }
function compose(t) {
  const i = shotAt(t), S = SHOTS[i], N = SHOTS[i + 1];
  // overlap windows for transitions into the NEXT shot (pre-boundary half) or from previous (post-boundary half)
  let A = S, B = null, f = 0, type = 'cut';
  if (N && TD[N.trans] && t > N.t0 - TD[N.trans] / 2) { B = N; type = N.trans; f = (t - (N.t0 - TD[type] / 2)) / TD[type]; }
  else if (i > 0 && TD[S.trans] && t < S.t0 + TD[S.trans] / 2) { A = SHOTS[i - 1]; B = S; type = S.trans; f = (t - (S.t0 - TD[type] / 2)) / TD[type]; }
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (!B) { renderShot(CA, A, t); ctx.drawImage(CA, 0, 0); }
  else if (type === 'xfade') { renderShot(CA, A, t); renderShot(CB, B, t); ctx.drawImage(CA, 0, 0); ctx.globalAlpha = ss(f); ctx.drawImage(CB, 0, 0); ctx.globalAlpha = 1; }
  else if (type === 'zoom') {
    if (f < .5) { renderShot(CA, A, t); ctx.drawImage(CA, 0, 0); punch(ctx, 1 + eIn(f * 2) * .35); zoomBlur(ctx, eIn(f * 2) * 2.2); }
    else { renderShot(CB, B, t); ctx.drawImage(CB, 0, 0); punch(ctx, 1 + eIn((1 - f) * 2) * .25); zoomBlur(ctx, eIn((1 - f) * 2) * 1.8); }
  }
  else if (type === 'dip') { const s = f < .5 ? A : B; renderShot(CA, s, t); ctx.drawImage(CA, 0, 0); ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(f - .5) * 2})`; ctx.fillRect(0, 0, W, H); }
  else if (type === 'wipe') { // vertical white line sweeps left -> right revealing B
    renderShot(CA, A, t); renderShot(CB, B, t); const x = W * eIO(f); ctx.drawImage(CA, 0, 0); ctx.drawImage(CB, 0, 0, x, H, 0, 0, x, H);
    ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 30; ctx.fillRect(x - 5, 0, 10, H); ctx.shadowBlur = 0;
  }
  ctx.restore();
  captions(ctx, t);
}

function drawCover(c) {
  setCam([[0, 100.6, 13.7, 10.35]], 0, { cy: .55 });
  drawSat(c);
  polyFill(c, GEO.bkk.g, GEO.bkk.t, 5, 0);
  const g = c.createLinearGradient(0, 0, 0, H * .5); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * .5);
  txt(c, 'กรุงเทพฯ', W / 2, H * .17, { font: F.bold, size: 190, rot: -.05, shadow: .9, blur: 20 });
  txt(c, 'กำลังจม?', W / 2, H * .29, { font: F.bold, size: 210, rot: -.05, glow: 'rgba(214,75,25,.95)', shadow: .9, blur: 20 });
  pill(c, 'ฝันร้ายทางภูมิศาสตร์', W / 2, H * .39, 1, { bg: '#FEFA10', col: '#1b1b1b', size: 62 });
  const [x, y] = P(...BKK); warnTri(c, x + 220, y - 60, 1.6, 1, 0);
  chibi(c, 'C06', 800, 1820, 560, { t: .5, pose: 'umbrella', ex: 'worried', look: -.4, blink: false });
  chibi(c, 'C01', 260, 1800, 470, { t: 1.2, pose: 'scroll', ex: 'surprised', look: .5, blink: false });
  vignette(c, .45);
}
