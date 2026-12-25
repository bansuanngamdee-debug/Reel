// ---------- self-painted early-Bangkok audience hall with a map board ----------
const HALL = { bx0: 250, bx1: 830, by0: 400, by1: 835, wall: [150, 260, 930, 1010], vp: [540, 700] };
let _HALLBG = null;
function hallStatic() {
  if (_HALLBG) return _HALLBG;
  const cv2 = mkC(), c = cv2.getContext('2d'); const [wx0, wy0, wx1, wy1] = HALL.wall, [vx, vy] = HALL.vp;
  // ceiling
  let g = c.createLinearGradient(0, 0, 0, wy0); g.addColorStop(0, '#2A120C'); g.addColorStop(1, '#4A1F14'); c.fillStyle = g; c.fillRect(0, 0, W, wy0 + 2);
  c.strokeStyle = 'rgba(214,170,80,.55)'; c.lineWidth = 3; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(vx + i * 60, wy0); c.lineTo(vx + i * 260, 0); c.stroke(); }
  for (let k = 1; k < 5; k++) { const y = wy0 * (1 - k / 5); c.fillStyle = 'rgba(150,40,25,.5)'; c.fillRect(0, y - 6, W, 12); c.fillStyle = 'rgba(220,175,80,.6)'; c.fillRect(0, y - 1, W, 2); }
  // side walls (trapezoids)
  const side = (x0, x1, sgn) => { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, wy0); c.lineTo(x1, wy1); c.lineTo(x0, H * .74); c.closePath(); const gg = c.createLinearGradient(x0, 0, x1, 0); gg.addColorStop(0, '#5A1A12'); gg.addColorStop(1, '#8E2A1C'); c.fillStyle = gg; c.fill(); };
  side(0, wx0, -1); side(W, wx1, 1);
  // tall windows with warm light on side walls
  for (const [sx, dir] of [[wx0, -1], [wx1, 1]]) for (const f of [.35, .7]) {
    const x0 = sx + dir * (sx === wx0 ? sx : W - sx) * f, x1 = sx + dir * (sx === wx0 ? sx : W - sx) * (f + .14);
    const yy = (x) => { const u = Math.abs(x - sx) / (sx === wx0 ? sx : W - sx); return [wy0 * (1 - u) + 0 * u + 60 * (1 - u) + 120 * u, wy1 + (H * .74 - wy1) * u - 220 - 140 * u]; };
    const [a0, b0] = yy(x0), [a1, b1] = yy(x1);
    c.beginPath(); c.moveTo(x0, a0); c.lineTo(x1, a1); c.lineTo(x1, b1); c.lineTo(x0, b0); c.closePath(); c.fillStyle = '#F6D58E'; c.fill(); c.strokeStyle = '#3A160D'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.moveTo((x0 + x1) / 2, (a0 + a1) / 2); c.lineTo((x0 + x1) / 2, (b0 + b1) / 2); c.stroke();
  }
  // back wall: red lacquer with gold mural lattice
  g = c.createLinearGradient(0, wy0, 0, wy1); g.addColorStop(0, '#6E1E14'); g.addColorStop(1, '#9A3020'); c.fillStyle = g; c.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  c.save(); c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();
  for (let y = wy0 + 30; y < wy1; y += 64) for (let x = wx0 + ((y / 64) % 2 ? 32 : 0); x < wx1; x += 64) {
    c.fillStyle = 'rgba(222,178,84,.55)'; c.beginPath(); c.moveTo(x, y - 14); c.quadraticCurveTo(x + 6, y - 4, x + 14, y); c.quadraticCurveTo(x + 6, y + 4, x, y + 14); c.quadraticCurveTo(x - 6, y + 4, x - 14, y); c.quadraticCurveTo(x - 6, y - 4, x, y - 14); c.fill();
    c.fillStyle = 'rgba(240,210,120,.6)'; c.beginPath(); c.arc(x, y, 3, 0, 2 * PI); c.fill();
  }
  c.restore();
  c.fillStyle = '#C9993E'; c.fillRect(wx0, wy0, wx1 - wx0, 14); c.fillRect(wx0, wy1 - 50, wx1 - wx0, 50); c.fillStyle = '#5A1A10'; c.fillRect(wx0, wy1 - 44, wx1 - wx0, 4);
  // floor: teak planks converging to the vanishing point
  g = c.createLinearGradient(0, wy1, 0, H); g.addColorStop(0, '#4A2A16'); g.addColorStop(1, '#7A4825'); c.fillStyle = g;
  c.beginPath(); c.moveTo(wx0, wy1); c.lineTo(wx1, wy1); c.lineTo(W, H * .74); c.lineTo(W, H); c.lineTo(0, H); c.lineTo(0, H * .74); c.closePath(); c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(30,14,6,.55)'; c.lineWidth = 2.5;
  for (let i = -24; i <= 24; i++) { const x = vx + i * 34; c.beginPath(); c.moveTo(vx + (x - vx) * (wy1 - vy) / (wy1 - vy), wy1); const xb = vx + (x - vx) * (H - vy) / (wy1 - vy) * 1.0; c.moveTo(x, wy1); c.lineTo(vx + (x - vx) * (H - vy) / (wy1 - vy), H); c.stroke(); }
  for (let k = 0; k < 40; k++) { const u = k / 40, y = wy1 + (H - wy1) * u * u; c.strokeStyle = `rgba(30,14,6,${.12 + .2 * u})`; c.beginPath(); for (let x = 0; x < W; x += 90 + 40 * hash(k)) { const o = 30 * hash(k * 7 + x); c.moveTo(x + o, y); c.lineTo(x + o, y + 6 + 30 * u); } c.stroke(); }
  // warm glow pool in the centre
  const rg = c.createRadialGradient(vx, H * .78, 50, vx, H * .78, 700); rg.addColorStop(0, 'rgba(255,190,110,.28)'); rg.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = rg; c.fillRect(0, wy1, W, H - wy1);
  c.restore();
  // columns: red with gold capitals + lotus bands
  const column = (x, w, y0, y1) => { const gg = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gg.addColorStop(0, '#5E150D'); gg.addColorStop(.35, '#B8361F'); gg.addColorStop(1, '#6E1A10'); c.fillStyle = gg; c.fillRect(x - w / 2, y0, w, y1 - y0);
    c.fillStyle = '#D9A944'; for (const yy of [y0 + (y1 - y0) * .12, y1 - (y1 - y0) * .08]) { c.fillRect(x - w / 2 - 6, yy - 10, w + 12, 20); c.fillStyle = '#B98428'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - w / 2 + i * w / 5, yy + 10); c.lineTo(x - w / 2 + (i + .5) * w / 5, yy + 30); c.lineTo(x - w / 2 + (i + 1) * w / 5, yy + 10); c.fill(); } c.fillStyle = '#D9A944'; }
    c.strokeStyle = 'rgba(20,6,2,.6)'; c.lineWidth = 3; c.strokeRect(x - w / 2, y0, w, y1 - y0); };
  column(wx0 + 34, 46, wy0, wy1); column(wx1 - 34, 46, wy0, wy1); column(70, 120, 0, H * .86); column(W - 70, 120, 0, H * .86);
  // board frame (content drawn live)
  c.fillStyle = 'rgba(0,0,0,.45)'; c.filter = 'blur(10px)'; c.fillRect(HALL.bx0 - 10, HALL.by0 + 6, HALL.bx1 - HALL.bx0 + 30, HALL.by1 - HALL.by0 + 30); c.filter = 'none';
  // easel legs + low table with scrolls
  c.fillStyle = '#3A1F10'; c.fillRect(HALL.bx0 + 40, HALL.by1, 16, wy1 - HALL.by1 + 40); c.fillRect(HALL.bx1 - 56, HALL.by1, 16, wy1 - HALL.by1 + 40);
  const tx = 540, ty = 1040; c.fillStyle = '#4E2A14'; c.fillRect(tx - 220, ty, 440, 26); c.fillStyle = '#3A1F10'; c.fillRect(tx - 200, ty + 26, 18, 60); c.fillRect(tx + 182, ty + 26, 18, 60);
  for (const [x, r] of [[-120, .1], [-60, -.05], [40, .08], [120, -.1]]) { c.save(); c.translate(tx + x, ty - 9); c.rotate(r); c.fillStyle = '#EAD9B0'; c.fillRect(-36, -9, 72, 18); c.fillStyle = '#B8935A'; c.beginPath(); c.ellipse(-36, 0, 5, 10, 0, 0, 2 * PI); c.ellipse(36, 0, 5, 10, 0, 0, 2 * PI); c.fill(); c.restore(); }
  // candles
  for (const x of [wx0 + 90, wx1 - 90]) { c.fillStyle = '#C9993E'; c.fillRect(x - 6, 760, 12, 230); c.fillRect(x - 30, 985, 60, 12); c.fillStyle = '#F4E6C8'; c.fillRect(x - 8, 728, 16, 34); }
  return _HALLBG = cv2;
}
// map content inside the board: draws a map camera into the board rect
const _BOARD = mkC();
function drawHall(c, t, { push = 0, mapCam, mapDraw } = {}) {
  // camera push towards the board centre
  const bcx = (HALL.bx0 + HALL.bx1) / 2, bcy = (HALL.by0 + HALL.by1) / 2, s = 1 + push;
  c.save(); c.translate(bcx, bcy); c.scale(s, s); c.translate(-bcx, -bcy);
  c.drawImage(hallStatic(), 0, 0);
  // board map: render map at full frame, crop to board aspect
  const bw = HALL.bx1 - HALL.bx0, bh = HALL.by1 - HALL.by0;
  if (mapDraw) { const bc = _BOARD.getContext('2d'); bc.save(); bc.clearRect(0, 0, W, H); const keep = Object.assign({}, CAM); mapDraw(bc, t); Object.assign(CAM, keep); bc.restore();
    const sh = W * bh / bw; c.drawImage(_BOARD, 0, (H - sh) / 2, W, sh, HALL.bx0, HALL.by0, bw, bh); }
  c.strokeStyle = '#4A2814'; c.lineWidth = 22; c.strokeRect(HALL.bx0 - 6, HALL.by0 - 6, bw + 12, bh + 12); c.strokeStyle = '#C9993E'; c.lineWidth = 4; c.strokeRect(HALL.bx0 - 15, HALL.by0 - 15, bw + 30, bh + 30);
  // candle flames flicker
  for (const x of [HALL.wall[0] + 90, HALL.wall[2] - 90]) { const f = 1 + .12 * Math.sin(t * 17 + x) + .06 * Math.sin(t * 31); c.save(); c.translate(x, 722); c.scale(f, f); const rg = c.createRadialGradient(0, 0, 2, 0, 0, 90); rg.addColorStop(0, 'rgba(255,220,140,.55)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, 90, 0, 2 * PI); c.fill(); c.fillStyle = '#FFE9A8'; c.beginPath(); c.ellipse(0, 0, 6, 14, 0, 0, 2 * PI); c.fill(); c.restore(); }
  c.restore();
  return { s, map: (x, y) => [bcx + (x - bcx) * s, bcy + (y - bcy) * s] };
}
