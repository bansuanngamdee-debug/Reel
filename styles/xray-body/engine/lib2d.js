// 2D overlay helpers (classic script, globals): captions, motion-blur smear, card flip, vignette
const W = 1080, H = 1920, F = 'Prompt';
const cv = document.getElementById('c'); let X = cv.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = W; TMP.height = H; const TX = TMP.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function txt(s, x, y, size, col, weight = 700, align = 'center') { X.font = `${weight} ${size}px ${F}`; X.fillStyle = col; X.textAlign = align; X.textBaseline = 'alphabetic'; X.fillText(s, x, y); }

// caption: white Prompt SemiBold with a dark outline + soft shadow (no glow), centred at y 1480 (77%)
function caption(s, lt = 1) {
  X.save(); let size = 66; X.font = `600 ${size}px ${F}`; while (X.measureText(s).width > 960 && size > 40) { size -= 2; X.font = `600 ${size}px ${F}`; }
  X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.lineJoin = 'round'; const y = 1480;
  X.shadowColor = 'rgba(0,0,0,.5)'; X.shadowBlur = 14; X.shadowOffsetY = 4; X.strokeStyle = 'rgba(8,14,28,.92)'; X.lineWidth = 11; X.strokeText(s, W / 2, y);
  X.shadowColor = 'transparent'; X.fillStyle = '#fff'; X.fillText(s, W / 2, y); X.restore();
}
// rounded pill label (navy bg, white text), k = 0..1 pop-in scale/alpha
function pill(s, x, y, o = {}) {
  const k = o.k ?? 1; if (k <= 0) return; const size = o.size || 50; X.save(); X.font = `600 ${size}px ${F}`; const tw = X.measureText(s).width; const dot = o.dot ? size * .55 : 0;
  const w = tw + size * 1.1 + dot, h = size * 1.55; const sc = .85 + .15 * Math.min(1, k * 1.15) - (k > .87 ? (k - .87) * .5 : 0);
  X.globalAlpha = Math.min(1, k * 1.6); X.translate(x, y); X.scale(sc, sc);
  X.shadowColor = 'rgba(0,0,0,.28)'; X.shadowBlur = 16; X.shadowOffsetY = 5; X.fillStyle = o.bg || 'rgba(12,22,44,.92)'; X.beginPath(); X.roundRect(-w / 2, -h / 2, w, h, h / 2); X.fill(); X.shadowColor = 'transparent';
  if (o.dot) { X.fillStyle = o.dot; X.beginPath(); X.arc(-w / 2 + size * .55 + dot * .35, 0, dot * .42, 0, 7); X.fill(); }
  X.fillStyle = o.fg || '#fff'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(s, dot / 2 + (o.dot ? size * .1 : 0), size * .06); X.restore();
}
// big title line with dark outline
function big(s, x, y, size, col = '#fff', k = 1) {
  if (k <= 0) return; X.save(); X.globalAlpha = Math.min(1, k * 1.5); X.translate(x, y); const sc = .8 + .2 * Math.min(1, k); X.scale(sc, sc);
  X.font = `700 ${size}px ${F}`; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.lineJoin = 'round';
  X.shadowColor = 'rgba(0,0,0,.45)'; X.shadowBlur = 18; X.shadowOffsetY = 5; X.strokeStyle = 'rgba(8,14,28,.95)'; X.lineWidth = size * .16; X.strokeText(s, 0, 0); X.shadowColor = 'transparent'; X.fillStyle = col; X.fillText(s, 0, 0); X.restore();
}
// directional motion blur of the whole frame: k = 0..1, dir = [dx, dy] unit, len px
function smear(k, dir, len = 150) {
  if (k <= .01) return;
  TX.clearRect(0, 0, W, H); TX.drawImage(cv, 0, 0);
  const n = 10, L = len * k;
  for (let i = 1; i < n; i++) { const o = (i / (n - 1) - .5) * L; X.globalAlpha = 1 / (i + 1); X.drawImage(TMP, dir[0] * o, dir[1] * o); }
  X.globalAlpha = 1;
}
// 3D card flip (vertical axis): s = -1..1 (0 = edge-on). negative = old frame folding away, positive = new one opening
function flip(s) {
  const c = Math.abs(s); if (c >= .999) return;
  TX.clearRect(0, 0, W, H); TX.drawImage(cv, 0, 0);
  X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  const w = W * c, x0 = (W - w) / 2, sh = (1 - c) * 120;     // fake perspective: slices shrink toward one edge
  const N = 24;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, sx = u0 * W, sw = W / N, f = s < 0 ? u0 : 1 - u0;
    const hh = H - sh * 2 * f, y0 = (H - hh) / 2;
    X.drawImage(TMP, sx, 0, sw + 1, H, x0 + u0 * w, y0, w / N + 1, hh);
  }
  X.fillStyle = `rgba(0,0,0,${(1 - c) * .5})`; X.fillRect(x0, 0, w, H);
}
function vignette(k = .28) {
  const g = X.createRadialGradient(W / 2, H * .45, H * .35, W / 2, H * .45, H * .82); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(10,20,45,${k})`);
  X.fillStyle = g; X.fillRect(0, 0, W, H);
}
