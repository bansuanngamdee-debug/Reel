// ---------- core engine: 9:16 geography short (globe-explainer map look) ----------
const W = 1080, H = 1920, FPS = 30, PI = Math.PI;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
function mkC() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
const CA = mkC(), CB = mkC(), CT = mkC();

// ---------- math / easing ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, f) => a + (b - a) * f;
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
const eIn = x => Math.pow(clamp(x), 3);
const eIO = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eBack = x => { x = clamp(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const ramp = (t, a, d) => clamp((t - a) / d);
// visible window with fades
const win = (t, a, b, fi = .25, fo = .25) => Math.min(clamp((t - a) / fi), clamp((b - t) / fo));
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// ---------- assets ----------
const IMG = {}, LOADING = {};
function loadImg(src) {
  if (IMG[src]) return Promise.resolve(IMG[src]);
  if (LOADING[src]) return LOADING[src];
  return LOADING[src] = new Promise(res => { const im = new Image(); im.onload = () => { IMG[src] = im; res(im); }; im.onerror = () => { IMG[src] = null; res(null); }; im.src = src; });
}
const NEED = new Set();
function img(src) { if (!(src in IMG)) NEED.add(src); return IMG[src] || null; }

// ---------- mercator camera ----------
const mx = lon => (lon + 180) / 360;
const my = lat => { const s = Math.sin(lat * PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * PI); };
let CAM = { lon: 100.5, lat: 13.75, z: 6, cy: .45, rot: 0 };
function scale() { return 256 * Math.pow(2, CAM.z); }
function P(lon, lat) {
  const s = scale();
  let x = (mx(lon) - mx(CAM.lon)) * s, y = (my(lat) - my(CAM.lat)) * s;
  if (CAM.rot) { const c = Math.cos(CAM.rot), si = Math.sin(CAM.rot); [x, y] = [x * c - y * si, x * si + y * c]; }
  return [W / 2 + x, H * CAM.cy + y];
}
// keyframes [[t, lon, lat, z], ...] -> camera (eased per segment)
function camAt(keys, t, ease = eIO) {
  if (t <= keys[0][0]) return { lon: keys[0][1], lat: keys[0][2], z: keys[0][3] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const f = (b[4] || ease)((t - a[0]) / (b[0] - a[0])); return { lon: lerp(a[1], b[1], f), lat: lerp(a[2], b[2], f), z: lerp(a[3], b[3], f) }; }
  }
  const k = keys[keys.length - 1]; return { lon: k[1], lat: k[2], z: k[3] };
}
function setCam(keys, t, extra = {}) { Object.assign(CAM, { cy: .45, rot: 0 }, camAt(keys, t), extra); }

// draw a georeferenced image (bbox lon0,lat0,lon1,lat1)
function drawGeoImg(c, im, bb, alpha = 1, filter = 'none', feather = false) {
  if (!im || alpha <= 0) return;
  const [x0, y0] = P(bb[0], bb[3]), [x1, y1] = P(bb[2], bb[1]);
  if (x1 < -50 || y1 < -50 || x0 > W + 50 || y0 > H + 50) return;
  const sw = im.width / (x1 - x0), sh = im.height / (y1 - y0);
  const vx0 = Math.max(0, x0), vy0 = Math.max(0, y0), vx1 = Math.min(W, x1), vy1 = Math.min(H, y1);
  if (!(vx1 > vx0 && vy1 > vy0)) return;
  const fm = feather && img('img/feather.png');
  const dst = fm ? CT.getContext('2d') : c;
  if (fm) dst.clearRect(0, 0, W, H);
  dst.save(); if (!fm) dst.globalAlpha = alpha; dst.filter = filter;
  dst.drawImage(im, (vx0 - x0) * sw, (vy0 - y0) * sh, (vx1 - vx0) * sw, (vy1 - vy0) * sh, vx0, vy0, vx1 - vx0, vy1 - vy0);
  dst.restore();
  if (fm) { dst.save(); dst.globalCompositeOperation = 'destination-in'; dst.drawImage(fm, x0, y0, x1 - x0, y1 - y0); dst.restore(); c.save(); c.globalAlpha = alpha; c.drawImage(CT, 0, 0); c.restore(); }
}
// satellite pyramid: SAT = [{src, bb, z}] from low to high zoom
let SAT = [];
const SATF = 'brightness(0.86) saturate(1.12) contrast(1.06)';
function drawSat(c) {
  c.fillStyle = '#0d1a22'; c.fillRect(0, 0, W, H);
  SAT.forEach((L, i) => {
    const a = i === 0 ? 1 : clamp((CAM.z - (L.z - 2.0)) / 0.9);
    drawGeoImg(c, img(L.src), L.bb, a, SATF, i > 0);
  });
}
let PARCH = null, PARCHW = [80, -8, 122, 34];
function drawParch(c) { c.fillStyle = '#5d8689'; c.fillRect(0, 0, W, H); drawGeoImg(c, img('img/parch_wide.jpg'), PARCHW); drawGeoImg(c, img('img/parch.jpg'), PARCH); }

// ---------- geo paths ----------
function ringPath(c, ring) { ring.forEach((p, i) => { const [x, y] = P(p[0], p[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); }
function polyPath(c, geom, type) {
  c.beginPath();
  const polys = type === 'MultiPolygon' ? geom : [geom];
  polys.forEach(poly => poly.forEach(r => ringPath(c, r)));
}
function lineLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
// draw a polyline in screen space up to fraction f
function strokePart(c, spts, f) {
  const L = lineLen(spts) * clamp(f); let acc = 0;
  c.beginPath(); c.moveTo(spts[0][0], spts[0][1]);
  for (let i = 1; i < spts.length; i++) {
    const d = Math.hypot(spts[i][0] - spts[i - 1][0], spts[i][1] - spts[i - 1][1]);
    if (acc + d >= L) { const k = (L - acc) / d; c.lineTo(lerp(spts[i - 1][0], spts[i][0], k), lerp(spts[i - 1][1], spts[i][1], k)); break; }
    c.lineTo(spts[i][0], spts[i][1]); acc += d;
  }
  c.stroke();
}
function tipOf(spts, f) {
  const L = lineLen(spts) * clamp(f); let acc = 0;
  for (let i = 1; i < spts.length; i++) {
    const d = Math.hypot(spts[i][0] - spts[i - 1][0], spts[i][1] - spts[i - 1][1]);
    if (acc + d >= L) { const k = (L - acc) / Math.max(d, 1e-6); return [lerp(spts[i - 1][0], spts[i][0], k), lerp(spts[i - 1][1], spts[i][1], k), Math.atan2(spts[i][1] - spts[i - 1][1], spts[i][0] - spts[i - 1][0])]; }
    acc += d;
  }
  const n = spts.length - 1; return [spts[n][0], spts[n][1], Math.atan2(spts[n][1] - spts[n - 1][1], spts[n][0] - spts[n - 1][0])];
}
function catmull(pts, seg = 14) {
  if (pts.length < 3) return pts;
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  o.push(pts[pts.length - 1]); return o;
}
const toS = ll => ll.map(p => P(p[0], p[1]));

// glowing river / line from lon/lat points
function glowLine(c, ll, f, { col = '#00B1FF', w = 12, glow = 26, a = 1, cap = 'round', dash = null, dashOff = 0 } = {}) {
  if (f <= 0 || a <= 0) return;
  const s = toS(ll);
  c.save(); c.globalAlpha = a; c.lineCap = cap; c.lineJoin = 'round';
  if (dash) { c.setLineDash(dash); c.lineDashOffset = dashOff; }
  c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = glow; c.lineWidth = w; strokePart(c, s, f);
  c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = w * .35; strokePart(c, s, f);
  c.restore();
}

// ---------- marks ----------
function glowDot(c, x, y, r, col = '#FFFE1A', a = 1, t = 0) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const pr = r * (1.8 + .6 * Math.sin(t * 6));
  const g = c.createRadialGradient(x, y, 0, x, y, pr * 1.6); g.addColorStop(0, col); g.addColorStop(.35, col + 'aa'); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, pr * 1.6, 0, 2 * PI); c.fill();
  c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill();
  c.restore();
}
// thick white arrow pointing to (x,y) from direction ang (rad), pops in with back ease
function pointer(c, x, y, ang, len, p, a = 1, col = '#fff') {
  if (p <= 0 || a <= 0) return;
  const k = eBack(p), L = len * k, off = 26 + 30 * (1 - k);
  c.save(); c.globalAlpha = a * clamp(p * 3); c.translate(x, y); c.rotate(ang);
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
  c.fillStyle = col; c.beginPath();
  const hw = 34, sw = 13;
  c.moveTo(-off, 0); c.lineTo(-off - 52, -hw); c.lineTo(-off - 52, -sw); c.lineTo(-off - L, -sw); c.lineTo(-off - L, sw); c.lineTo(-off - 52, sw); c.lineTo(-off - 52, hw); c.closePath(); c.fill();
  c.restore();
}
// hand-drawn ellipse stroke
function handEllipse(c, x, y, rx, ry, p, { col = '#FFE600', w = 7, rot = -.12, a = 1 } = {}) {
  if (p <= 0 || a <= 0) return;
  const pts = []; const N = 90;
  for (let i = 0; i <= N; i++) { const th = -PI * .6 + i / N * 2.15 * PI; const wob = 1 + .03 * Math.sin(i * .5) + i / N * .06; pts.push([x + Math.cos(th) * rx * wob, y + Math.sin(th) * ry * wob]); }
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.translate(-x, -y);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8;
  strokePart(c, pts, eOut(p)); c.restore();
}
function target(c, x, y, r, p, col = '#E8322F', a = 1) {
  if (p <= 0) return;
  c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 7; c.shadowColor = col; c.shadowBlur = 16; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, -PI / 2, -PI / 2 + 2 * PI * eOut(p)); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * .55, -PI / 2, -PI / 2 + 2 * PI * eOut(p * 1.2 - .2)); c.stroke();
  c.restore();
}
// fill polygon with flash -> translucent colour + diagonal hatch
function polyFill(c, geom, type, t, t0, { col = '255,222,40', a = 1, hatch = true, edge = '#FFE84A' } = {}) {
  const k = clamp((t - t0) / .35); if (k <= 0 || a <= 0) return;
  const flash = Math.max(0, 1 - (t - t0) / .35);
  c.save(); c.globalAlpha = a;
  polyPath(c, geom, type);
  c.fillStyle = `rgba(${col},${.30 * k})`; c.fill();
  if (flash > 0) { c.fillStyle = `rgba(255,255,255,${.8 * flash})`; c.fill(); }
  if (hatch) {
    c.save(); c.clip(); c.strokeStyle = `rgba(${col},${.35 * k})`; c.lineWidth = 3;
    const off = (t * 30) % 22; c.beginPath();
    for (let x = -H; x < W + H; x += 22) { c.moveTo(x + off, 0); c.lineTo(x + off - H * .6, H); } c.stroke(); c.restore();
  }
  polyPath(c, geom, type); c.strokeStyle = edge; c.lineWidth = 5; c.shadowColor = edge; c.shadowBlur = 18; c.stroke();
  c.restore();
}

// ---------- text ----------
const F = { cap: '"PromptM"', lab: '"PromptSB"', bold: '"KanitB"', serif: '"Trirong"', pb: '"PromptB"' };
function txt(c, s, x, y, { font = F.lab, size = 48, col = '#fff', align = 'center', a = 1, shadow = .6, blur = 10, glow = null, stroke = null, sw = 6, rot = 0, sc = 1, base = 'middle', italic = false, spacing = 0 } = {}) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = clamp(a); c.translate(x, y); if (rot) c.rotate(rot); if (sc !== 1) c.scale(sc, sc);
  c.font = `${italic ? 'italic ' : ''}${size}px ${font}`; c.textAlign = align; c.textBaseline = base;
  if (spacing) c.letterSpacing = spacing + 'px';
  if (glow) { c.shadowColor = glow; c.shadowBlur = 40; c.fillStyle = glow; c.fillText(s, 0, 0); }
  if (stroke) { c.shadowBlur = 0; c.lineJoin = 'round'; c.lineWidth = sw; c.strokeStyle = stroke; c.strokeText(s, 0, 0); }
  c.shadowColor = `rgba(0,0,0,${shadow})`; c.shadowBlur = blur; c.shadowOffsetY = 3;
  c.fillStyle = col; c.fillText(s, 0, 0);
  c.restore();
}
// typed map label (characters appear one by one, grapheme-safe)
const SEG = new Intl.Segmenter('th', { granularity: 'grapheme' });
function typed(s, p) { const g = [...SEG.segment(s)].map(x => x.segment); return g.slice(0, Math.round(g.length * clamp(p))).join(''); }
function mapLabel(c, s, x, y, t, t0, o = {}) {
  const p = clamp((t - t0) / (o.dur || .45)); if (p <= 0) return;
  txt(c, typed(s, p), x, y, Object.assign({ font: F.pb, size: 46, shadow: .8, blur: 12 }, o));
}
// rounded pill label
function pill(c, s, x, y, p, { bg = '#185974', col = '#fff', size = 46, font = F.pb, a = 1, padX = 30, h = 0 } = {}) {
  if (p <= 0 || a <= 0) return;
  c.save(); c.font = `${size}px ${font}`; const w = c.measureText(s).width + padX * 2, hh = h || size * 1.55;
  const k = eBack(p); c.globalAlpha = a * clamp(p * 3); c.translate(x, y); c.scale(k, k);
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 5;
  c.fillStyle = bg; rrect(c, -w / 2, -hh / 2, w, hh, hh / 2); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 2);
  c.restore();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---------- photos / media ----------
function coverDraw(c, im, kb = 0, fx = .5, fy = .5, zoom = 1) {
  if (!im) { c.fillStyle = '#222'; c.fillRect(0, 0, W, H); return; }
  const s = Math.max(W / im.width, H / im.height) * (1 + kb) * zoom;
  const w = im.width * s, h = im.height * s;
  c.drawImage(im, (W - w) * fx, (H - h) * fy, w, h);
}
// 16:9 footage: blurred cover behind + fitted (slightly enlarged) copy
function fitDraw(c, im, kb = 0, k = 1.45, cy = .45, fx = .5) {
  if (!im) { c.fillStyle = '#222'; c.fillRect(0, 0, W, H); return; }
  c.save(); c.filter = 'blur(28px) brightness(.55) saturate(1.1)'; coverDraw(c, im, .1); c.restore();
  const s = W / im.width * k * (1 + kb), w = im.width * s, h = im.height * s;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40;
  c.drawImage(im, (W - w) * fx, H * cy - h / 2, w, h); c.restore();
}
function framedPhoto(c, im, x, y, w, rot, p, { credit = '', caption = '', a = 1 } = {}) {
  if (!im || p <= 0 || a <= 0) return;
  const k = eBack(p), h = w * im.height / im.width, b = 14;
  c.save(); c.globalAlpha = a * clamp(p * 3); c.translate(x, y); c.rotate(rot); c.scale(k, k);
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
  c.fillStyle = '#f6f1e6'; c.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b + (caption ? 56 : 0));
  c.shadowBlur = 0; c.shadowOffsetY = 0; c.drawImage(im, -w / 2, -h / 2, w, h);
  if (caption) txt(c, caption, 0, h / 2 + 32, { font: F.lab, size: 34, col: '#2a2a2a', shadow: 0 });
  if (credit) txt(c, credit, w / 2 - 6, h / 2 - 12, { font: F.cap, size: 17, col: 'rgba(255,255,255,.85)', align: 'right', shadow: .9, blur: 4 });
  c.restore();
}
function creditTag(c, s, a = 1) { if (s) txt(c, s, W - 28, 128, { font: F.cap, size: 20, col: 'rgba(255,255,255,.8)', align: 'right', shadow: .9, blur: 5, a }); }

// video frame sequences: VID[name] = {dir, n, fps}
let VID = {};
function vframe(name, lt, speed = 1) {
  const v = VID[name]; if (!v) return null;
  const i = clamp(Math.floor(lt * v.fps * speed), 0, v.n - 1);
  return img(`${v.dir}/${String(i + 1).padStart(4, '0')}.jpg`);
}

// ---------- post effects ----------
function zoomBlur(c, amt, cx = W / 2, cy = H / 2) {
  if (amt <= .01) return;
  const t = CT.getContext('2d'); t.clearRect(0, 0, W, H); t.drawImage(c.canvas, 0, 0);
  const N = 7;
  for (let i = 1; i <= N; i++) {
    const s = 1 + amt * .09 * i;
    c.save(); c.globalAlpha = .9 / (i + 1.2); c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); c.drawImage(CT, 0, 0); c.restore();
  }
}
function punch(c, s, cx = W / 2, cy = H / 2) { // scale whole frame
  if (Math.abs(s - 1) < .001) return;
  const t = CT.getContext('2d'); t.clearRect(0, 0, W, H); t.drawImage(c.canvas, 0, 0);
  c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); c.drawImage(CT, 0, 0); c.restore();
}
function vignette(c, k = .45) {
  const g = c.createRadialGradient(W / 2, H * .45, H * .25, W / 2, H * .5, H * .78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function grain(c, t, a = .05) {
  const n = img('img/grain.png'); if (!n) return;
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay';
  const ox = Math.floor(hash(Math.floor(t * 30)) * 256), oy = Math.floor(hash(Math.floor(t * 30) + 9) * 256);
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) c.drawImage(n, x, y);
  c.restore();
}

// ---------- captions (y 71%, white, soft shadow, 0.12 s fade) ----------
let CAPS = [];
function captions(c, t) {
  for (const [a, b, s] of CAPS) {
    if (t >= a && t < b) {
      const al = Math.min(clamp((t - a) / .1), clamp((b - t) / .08));
      txt(c, s, W / 2, H * .71, { font: F.cap, size: 62, a: al, shadow: .75, blur: 14 });
    }
  }
}
