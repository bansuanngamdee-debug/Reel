// ---------- self-drawn flat 2D paper chibi characters (peg-doll, big head, ink outline, paper edge) ----------
// units: total height = 100, origin at bottom centre, y up is negative
const INK = '#2B1B10', SKIN = '#F4D7B5', SKIN_SH = '#E2BB93';
function shp(c, fill, w = 2.4, sh = null) { // fill + ink stroke current path
  c.fillStyle = fill; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
function pinPath(c, top, bot, wt, wb, belly = 1.08) { // bowling-pin body from y=top (shoulders) to y=bot
  const mid = (top + bot) / 2;
  c.beginPath(); c.moveTo(-wt / 2, top);
  c.bezierCurveTo(-wt / 2 - 6, top + 4, -wb / 2 * belly, mid - 6, -wb / 2, bot - 6);
  c.quadraticCurveTo(-wb / 2, bot, -wb / 2 + 6, bot); c.lineTo(wb / 2 - 6, bot); c.quadraticCurveTo(wb / 2, bot, wb / 2, bot - 6);
  c.bezierCurveTo(wb / 2 * belly, mid - 6, wt / 2 + 6, top + 4, wt / 2, top);
  c.quadraticCurveTo(0, top - 4, -wt / 2, top); c.closePath();
}
function clipBody(c, spec, fn) { c.save(); pinPath(c, -58, 0, 30, 46); c.clip(); fn(); c.restore(); }
// arm: from shoulder (sx,sy) at angle a (0 = straight down, + = forward/outward), length L
function arm(c, sx, sy, a, L, col, side) {
  const ex = sx + Math.sin(a) * L * side, ey = sy + Math.cos(a) * L;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = INK; c.lineWidth = 9.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
  c.strokeStyle = col; c.lineWidth = 6.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
  c.beginPath(); c.arc(ex, ey, 3.6, 0, 2 * PI); shp(c, SKIN, 2.2);
  c.restore(); return [ex, ey];
}
// face: expression keys: idle, happy, worried, stern, surprised, proud
function face(c, cx, cy, ex, blink, look = 0) {
  const e = { idle: [0, 0, 'line'], happy: [-.15, 0, 'smile'], worried: [.45, -1, 'frown'], stern: [-.5, 1, 'line'], surprised: [-.2, -2, 'o'], proud: [-.25, 0, 'grin'] }[ex] || [0, 0, 'line'];
  const ey = cy + 1, dx = 7.2, lx = look * 2;
  c.fillStyle = INK;
  if (blink) { c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(cx - dx - 2 + lx, ey); c.lineTo(cx - dx + 2 + lx, ey); c.moveTo(cx + dx - 2 + lx, ey); c.lineTo(cx + dx + 2 + lx, ey); c.stroke(); }
  else { c.beginPath(); c.ellipse(cx - dx + lx, ey, 1.7, 2.3, 0, 0, 2 * PI); c.ellipse(cx + dx + lx, ey, 1.7, 2.3, 0, 0, 2 * PI); c.fill(); }
  // brows (inner end raised for worried, lowered for stern)
  c.strokeStyle = INK; c.lineWidth = 1.7; c.lineCap = 'round';
  const bt = e[0] * 3, by = ey - 6 + e[1];
  c.beginPath(); c.moveTo(cx - dx - 3 + lx, by + bt * .2); c.lineTo(cx - dx + 3 + lx, by - bt); c.moveTo(cx + dx + 3 + lx, by + bt * .2); c.lineTo(cx + dx - 3 + lx, by - bt); c.stroke();
  const my = ey + 7; c.beginPath();
  if (e[2] === 'line') { c.moveTo(cx - 2.6 + lx, my); c.lineTo(cx + 2.6 + lx, my); c.stroke(); }
  else if (e[2] === 'smile') { c.arc(cx + lx, my - 2, 3.2, .25 * PI, .75 * PI); c.stroke(); }
  else if (e[2] === 'grin') { c.moveTo(cx - 3.6 + lx, my - 1); c.quadraticCurveTo(cx + lx, my + 4, cx + 3.6 + lx, my - 1); c.closePath(); c.fillStyle = '#7A2A22'; c.fill(); c.stroke(); }
  else if (e[2] === 'frown') { c.arc(cx + lx, my + 2.6, 2.8, 1.2 * PI, 1.8 * PI); c.stroke(); }
  else if (e[2] === 'o') { c.ellipse(cx + lx, my, 1.8, 2.4, 0, 0, 2 * PI); c.fillStyle = '#5A2018'; c.fill(); }
  // cheeks
  c.fillStyle = 'rgba(232,120,100,.28)'; c.beginPath(); c.ellipse(cx - 12 + lx, ey + 5, 3, 1.8, 0, 0, 2 * PI); c.ellipse(cx + 12 + lx, ey + 5, 3, 1.8, 0, 0, 2 * PI); c.fill();
}
function head(c, hx, hy, R) { c.beginPath(); c.ellipse(hx, hy, R, R * .96, 0, 0, 2 * PI); shp(c, SKIN, 2.6); c.save(); c.beginPath(); c.ellipse(hx, hy, R, R * .96, 0, 0, 2 * PI); c.clip(); c.fillStyle = SKIN_SH; c.beginPath(); c.ellipse(hx + R * .55, hy + R * .3, R * .7, R, 0, 0, 2 * PI); c.globalAlpha = .45; c.fill(); c.restore(); }

// ---------- character specs ----------
// st: {pose, ex, t, look, tilt, arms:[aL,aR]} ; returns nothing. Each spec draws in unit space.
const CH = {
  C01: { name: 'ขุนนาง', draw(c, st) { // court official: cream lace coat, red wrap, gold sash, flat-top hair
    const R = 23, hx = 0, hy = -77;
    pinPath(c, -58, 0, 30, 46); shp(c, '#A3302A');                               // red chong kraben base
    clipBody(c, this, () => { c.fillStyle = '#8A2622'; c.fillRect(8, -40, 30, 40); c.strokeStyle = 'rgba(43,27,16,.5)'; c.lineWidth = 1.4; for (let i = -12; i <= 12; i += 8) { c.beginPath(); c.moveTo(i, -30); c.quadraticCurveTo(i + 2, -16, i - 1, 0); c.stroke(); } });
    c.beginPath(); c.moveTo(-16, -58); c.bezierCurveTo(-24, -50, -25, -38, -23, -27); c.quadraticCurveTo(0, -22, 23, -27); c.bezierCurveTo(25, -38, 24, -50, 16, -58); c.closePath(); shp(c, '#F3EAD6'); // coat
    c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -25); c.stroke();
    c.fillStyle = '#FFFFFF'; for (let i = -21; i <= 21; i += 3.5) { c.beginPath(); c.arc(i, -26.5 + Math.abs(i) * .1, 1.7, 0, PI); c.fill(); }                 // lace hem
    c.beginPath(); c.moveTo(-15, -55); c.lineTo(20, -30); c.lineTo(17, -27); c.lineTo(-18, -52); c.closePath(); shp(c, '#E3B341', 1.6);                  // gold sash
    const [aL, aR] = st.arms || [.25, .25];
    const hl = arm(c, -15, -50, aL, 17, '#F3EAD6', -1), hr = arm(c, 15, -50, aR, 17, '#F3EAD6', 1);
    if (st.pose === 'point') { c.save(); c.strokeStyle = INK; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(hr[0] - 4, hr[1] + 4); const a = st.stick ?? -1.0; c.lineTo(hr[0] + Math.cos(a) * 46, hr[1] + Math.sin(a) * 46); c.stroke(); c.strokeStyle = '#9B6A3A'; c.lineWidth = 1.8; c.stroke(); c.restore(); arm(c, 15, -50, aR, 17, '#F3EAD6', 1); }
    if (st.pose === 'scroll') { c.save(); c.translate(0, -36); c.beginPath(); c.roundRect(-14, -4, 28, 8, 4); shp(c, '#EFE2BE', 2); c.beginPath(); c.ellipse(-14, 0, 2.4, 4, 0, 0, 2 * PI); c.ellipse(14, 0, 2.4, 4, 0, 0, 2 * PI); shp(c, '#C9A86A', 1.6); c.restore(); }
    head(c, hx, hy, R);
    // ma-hat-thai: flat top hair block + shaved sides
    c.beginPath(); c.moveTo(-19, -86); c.quadraticCurveTo(-20, -99, -10, -100.5); c.lineTo(10, -100.5); c.quadraticCurveTo(20, -99, 19, -86); c.quadraticCurveTo(0, -91, -19, -86); c.closePath(); shp(c, '#2A211C', 2.2);
    c.fillStyle = 'rgba(70,60,55,.35)'; c.beginPath(); c.ellipse(-20, -80, 3, 7, .2, 0, 2 * PI); c.ellipse(20, -80, 3, 7, -.2, 0, 2 * PI); c.fill();
    face(c, hx, hy + 2, st.ex || 'idle', st.blink, st.look);
  } },
  C02: { name: 'อาลักษณ์', draw(c, st) { // young scribe: indigo jacket, olive wrap, palm-leaf papers
    const R = 24, hy = -76;
    pinPath(c, -57, 0, 30, 45); shp(c, '#6E7339');
    clipBody(c, this, () => { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(10, -40, 30, 40); });
    c.beginPath(); c.moveTo(-15, -57); c.bezierCurveTo(-23, -50, -24, -38, -22, -30); c.quadraticCurveTo(0, -26, 22, -30); c.bezierCurveTo(24, -38, 23, -50, 15, -57); c.closePath(); shp(c, '#2F3B6E');
    c.strokeStyle = '#C9B37A'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-4, -56); c.lineTo(0, -30); c.lineTo(4, -56); c.stroke();
    const [aL, aR] = st.arms || [.9, .9];
    arm(c, -14, -50, aL, 16, '#2F3B6E', -1); arm(c, 14, -50, aR, 16, '#2F3B6E', 1);
    c.save(); c.translate(0, -40); c.rotate(-.05); for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(-16, -i * 2.4, 32, 5, 2); shp(c, i % 2 ? '#E7D29A' : '#DCC283', 1.5); } c.restore();
    arm(c, -14, -50, aL, 16, '#2F3B6E', -1); arm(c, 14, -50, aR, 16, '#2F3B6E', 1);
    head(c, 0, hy, R);
    c.beginPath(); c.moveTo(-21, -82); c.quadraticCurveTo(-18, -100, 0, -100); c.quadraticCurveTo(18, -100, 21, -82); c.quadraticCurveTo(10, -90, 0, -88); c.quadraticCurveTo(-10, -90, -21, -82); c.closePath(); shp(c, '#3A2B22', 2.2);
    face(c, 0, hy + 3, st.ex || 'worried', st.blink, st.look);
  } },
  C03: { name: 'ทหารด่าน', draw(c, st) { // customs officer: red jacket gold buttons, black wrap, red cone cap, spear
    const R = 23, hy = -77;
    if (st.pose !== 'cross') { c.save(); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(22, -2); c.lineTo(22, -112); c.stroke(); c.strokeStyle = '#8A5A2E'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(22, -124); c.lineTo(26, -112); c.lineTo(18, -112); c.closePath(); shp(c, '#C9CDD2', 1.8); c.restore(); }
    pinPath(c, -58, 0, 30, 46); shp(c, '#26211F');
    c.beginPath(); c.moveTo(-16, -58); c.bezierCurveTo(-24, -50, -25, -36, -23, -26); c.quadraticCurveTo(0, -21, 23, -26); c.bezierCurveTo(25, -36, 24, -50, 16, -58); c.closePath(); shp(c, '#B5352C');
    c.fillStyle = '#E8C04A'; [-52, -45, -38, -31].forEach(y => { c.beginPath(); c.arc(0, y, 1.6, 0, 2 * PI); c.fill(); });
    c.beginPath(); c.rect(-23, -30, 46, 3.4); shp(c, '#E8C04A', 1.4);
    if (st.pose === 'cross') { c.beginPath(); c.roundRect(-18, -46, 36, 8, 4); shp(c, '#B5352C', 2.2); c.beginPath(); c.arc(-15, -42, 3.4, 0, 2 * PI); c.arc(15, -42, 3.4, 0, 2 * PI); shp(c, SKIN, 2); }
    else if (st.pose === 'stop') { arm(c, -15, -50, .2, 17, '#B5352C', -1); const h = arm(c, 15, -50, 2.3, 16, '#B5352C', 1); c.beginPath(); c.ellipse(h[0] + 1, h[1] - 3, 4.4, 5.6, 0, 0, 2 * PI); shp(c, SKIN, 2); }
    else { arm(c, -15, -50, .2, 17, '#B5352C', -1); arm(c, 15, -50, .45, 15, '#B5352C', 1); }
    head(c, 0, hy, R);
    c.beginPath(); c.moveTo(-20, -86); c.quadraticCurveTo(0, -92, 20, -86); c.lineTo(3, -112); c.quadraticCurveTo(0, -114, -3, -112); c.closePath(); shp(c, '#C23A2F', 2.2); // cone cap
    c.beginPath(); c.ellipse(0, -86.5, 20, 3.6, 0, 0, 2 * PI); shp(c, '#E8C04A', 1.6);
    face(c, 0, hy + 3, st.ex || 'stern', st.blink, st.look);
  } },
  C04: { name: 'พ่อค้าจีน', draw(c, st) { // junk merchant: light-blue changshan, black skullcap, queue
    const R = 23, hy = -77;
    c.save(); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, -82); c.quadraticCurveTo(-26, -60, -20, -36); c.stroke(); c.strokeStyle = '#2A211C'; c.lineWidth = 3.2; c.stroke(); c.restore(); // queue
    pinPath(c, -58, 0, 30, 48); shp(c, '#93BCDB');
    clipBody(c, this, () => { c.fillStyle = 'rgba(40,70,110,.18)'; c.fillRect(10, -58, 30, 58); });
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, -57); c.quadraticCurveTo(8, -54, 10, -44); c.stroke();
    c.fillStyle = INK; [[3, -55], [8, -50], [10, -44]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.1, 0, 2 * PI); c.fill(); });
    if (st.pose === 'offer') { arm(c, -14, -50, -.55, 15, '#93BCDB', -1); arm(c, 14, -50, -.55, 15, '#93BCDB', 1); c.save(); c.translate(0, -36); c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-8, -6, -2, -7); c.lineTo(2, -7); c.quadraticCurveTo(8, -6, 6, 4); c.closePath(); shp(c, '#B4834B', 1.8); c.strokeStyle = '#E8C04A'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-3, -6); c.lineTo(3, -6); c.stroke(); c.restore(); }
    else { // abacus held in front
      arm(c, -14, -50, .8, 15, '#93BCDB', -1); arm(c, 14, -50, .8, 15, '#93BCDB', 1);
      c.save(); c.translate(0, -40); c.beginPath(); c.rect(-15, -7, 30, 14); shp(c, '#7A4A22', 2); c.strokeStyle = '#3A2414'; c.lineWidth = .8; for (let i = -11; i <= 11; i += 4.4) { c.beginPath(); c.moveTo(i, -6); c.lineTo(i, 6); c.stroke(); for (let j = 0; j < 3; j++) { c.fillStyle = '#C9873A'; c.beginPath(); c.ellipse(i, -4 + j * 3.6 + (j > 0 ? 1.4 : 0), 1.8, 1.2, 0, 0, 2 * PI); c.fill(); } } c.restore();
      arm(c, -14, -50, .8, 15, '#93BCDB', -1); arm(c, 14, -50, .8, 15, '#93BCDB', 1);
    }
    head(c, 0, hy, R);
    c.beginPath(); c.moveTo(-20, -84); c.quadraticCurveTo(-20, -100, 0, -100.5); c.quadraticCurveTo(20, -100, 20, -84); c.quadraticCurveTo(0, -89, -20, -84); c.closePath(); shp(c, '#1E1A18', 2.2);
    c.beginPath(); c.arc(0, -101, 2.6, 0, 2 * PI); shp(c, '#B5352C', 1.4);
    face(c, 0, hy + 3, st.ex || 'happy', st.blink, st.look);
  } },
  C05: { name: 'ชาวนา', draw(c, st) { // rice farmer: indigo mor-hom, ngob hat, rice sheaf
    const R = 23, hy = -76;
    if (st.pose !== 'wave') { c.save(); c.translate(18, -62); c.rotate(.5); for (let i = -3; i <= 3; i++) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 26); c.quadraticCurveTo(i * 2, 0, i * 4, -18); c.stroke(); c.strokeStyle = '#D9A93A'; c.lineWidth = 1.6; c.stroke(); } for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(i * 4.4, -20, 2.6, 5, i * .15, 0, 2 * PI); shp(c, '#F2C230', 1.2); } c.restore(); }
    pinPath(c, -57, 0, 30, 45); shp(c, '#28325A');
    clipBody(c, this, () => { c.fillStyle = SKIN; c.fillRect(-30, -5, 60, 6); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-30, -5); c.lineTo(30, -5); c.stroke(); c.fillStyle = '#3A4775'; c.fillRect(-30, -13, 60, 8); });
    c.beginPath(); c.moveTo(-15, -57); c.bezierCurveTo(-23, -50, -24, -38, -22, -28); c.quadraticCurveTo(0, -24, 22, -28); c.bezierCurveTo(24, -38, 23, -50, 15, -57); c.closePath(); shp(c, '#33427A');
    c.strokeStyle = '#B5352C'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-22, -30); c.quadraticCurveTo(0, -26, 22, -30); c.stroke();
    if (st.pose === 'wave') { arm(c, -14, -50, .25, 16, '#33427A', -1); const w = Math.sin((st.t || 0) * 9) * .35; arm(c, 14, -50, 2.6 + w, 16, '#33427A', 1); }
    else { arm(c, -14, -50, .25, 16, '#33427A', -1); arm(c, 14, -50, 2.4, 13, '#33427A', 1); }
    head(c, 0, hy, R);
    face(c, 0, hy + 4, st.ex || 'happy', st.blink, st.look);
    c.beginPath(); c.moveTo(-40, -88); c.quadraticCurveTo(0, -96, 40, -88); c.lineTo(4, -112); c.quadraticCurveTo(0, -114, -4, -112); c.closePath(); shp(c, '#D9B26A', 2.4); // ngob hat
    c.strokeStyle = 'rgba(43,27,16,.45)'; c.lineWidth = 1; for (let i = -30; i <= 30; i += 10) { c.beginPath(); c.moveTo(i, -90 + Math.abs(i) * .05); c.lineTo(i * .12, -110); c.stroke(); }
  } },
  C06: { name: 'สาวออฟฟิศ', draw(c, st) { // modern office worker: yellow raincoat, black bob, blue umbrella
    const R = 23, hy = -76;
    pinPath(c, -57, 0, 30, 44); shp(c, '#F4C431');
    clipBody(c, this, () => { c.fillStyle = 'rgba(160,100,0,.18)'; c.fillRect(9, -58, 30, 58); c.fillStyle = '#2C3E66'; c.fillRect(-30, -6, 60, 8); });
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -6); c.stroke();
    c.fillStyle = INK; [-46, -36, -26, -16].forEach(y => { c.beginPath(); c.arc(3, y, 1.1, 0, 2 * PI); c.fill(); });
    if (st.pose === 'umbrella') {
      const h = arm(c, 14, -50, 2.7, 13, '#F4C431', 1); arm(c, -14, -50, .25, 16, '#F4C431', -1);
      c.save(); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(h[0], h[1] + 4); c.lineTo(h[0] - 6, -128); c.stroke();
      c.translate(h[0] - 6, -128); c.beginPath(); c.moveTo(-42, 10); c.quadraticCurveTo(-36, -18, 0, -20); c.quadraticCurveTo(36, -18, 42, 10);
      for (let i = 0; i < 4; i++) { const x0 = 42 - i * 21; c.quadraticCurveTo(x0 - 10.5, 4, x0 - 21, 10); } c.closePath(); shp(c, '#2F7FD0', 2.4);
      c.strokeStyle = 'rgba(43,27,16,.5)'; c.lineWidth = 1.2; [-21, 0, 21].forEach(x => { c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(x * .7, -6, x, 8); c.stroke(); }); c.restore();
    } else { arm(c, -14, -50, .25, 16, '#F4C431', -1); const h = arm(c, 14, -50, .3, 16, '#F4C431', 1); c.save(); c.strokeStyle = INK; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(h[0] + 1, h[1] - 6); c.lineTo(h[0] + 6, h[1] + 26); c.stroke(); c.strokeStyle = '#2F7FD0'; c.lineWidth = 2.6; c.stroke(); c.restore(); }
    head(c, 0, hy, R);
    // black bob
    c.beginPath(); c.moveTo(-24, -66); c.quadraticCurveTo(-28, -101, 0, -101); c.quadraticCurveTo(28, -101, 24, -66); c.lineTo(17, -66); c.quadraticCurveTo(18, -84, 4, -88); c.quadraticCurveTo(-12, -86, -17, -76); c.lineTo(-17, -66); c.closePath(); shp(c, '#1D1A1C', 2.2);
    face(c, 0, hy + 5, st.ex || 'worried', st.blink, st.look);
  } },
  C07: { name: 'วิศวกร', draw(c, st) { // drainage engineer: white hard hat, orange vest, blueprint
    const R = 23, hy = -76;
    pinPath(c, -57, 0, 30, 45); shp(c, '#3B4A5E');
    c.beginPath(); c.moveTo(-15, -57); c.bezierCurveTo(-23, -50, -24, -38, -22, -24); c.quadraticCurveTo(0, -20, 22, -24); c.bezierCurveTo(24, -38, 23, -50, 15, -57); c.closePath(); shp(c, '#9CC7EA');
    c.beginPath(); c.moveTo(-14, -56); c.bezierCurveTo(-21, -48, -22, -38, -20, -26); c.lineTo(-6, -25); c.lineTo(-6, -55); c.closePath(); shp(c, '#F57C1F', 1.8);
    c.beginPath(); c.moveTo(14, -56); c.bezierCurveTo(21, -48, 22, -38, 20, -26); c.lineTo(6, -25); c.lineTo(6, -55); c.closePath(); shp(c, '#F57C1F', 1.8);
    c.fillStyle = '#E9F0F2'; c.fillRect(-20.5, -36, 14.5, 3); c.fillRect(6, -36, 14.5, 3);
    if (st.pose === 'thumb') { arm(c, -14, -50, .25, 16, '#9CC7EA', -1); const h = arm(c, 14, -50, 1.7, 14, '#9CC7EA', 1); c.beginPath(); c.roundRect(h[0] - 1.6, h[1] - 9, 3.4, 7, 1.7); shp(c, SKIN, 1.6); }
    else if (st.pose === 'point') { arm(c, -14, -50, .9, 15, '#9CC7EA', -1); const h = arm(c, 14, -50, 1.75, 17, '#9CC7EA', 1); c.beginPath(); c.roundRect(h[0], h[1] - 1.6, 8, 3.2, 1.6); shp(c, SKIN, 1.6);
      c.save(); c.translate(-14, -40); c.rotate(.5); c.beginPath(); c.roundRect(-3.4, -12, 6.8, 24, 3); shp(c, '#4F8FD8', 1.8); c.restore(); }
    else { arm(c, -14, -50, .9, 15, '#9CC7EA', -1); arm(c, 14, -50, .9, 15, '#9CC7EA', 1); c.save(); c.translate(0, -40); c.beginPath(); c.roundRect(-18, -7, 36, 14, 2); shp(c, '#4F8FD8', 2); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .9; c.strokeRect(-14, -4, 12, 8); c.beginPath(); c.moveTo(2, -3); c.lineTo(14, -3); c.moveTo(2, 1); c.lineTo(12, 1); c.stroke(); c.restore(); }
    head(c, 0, hy, R);
    face(c, 0, hy + 5, st.ex || 'proud', st.blink, st.look);
    c.beginPath(); c.moveTo(-23, -84); c.quadraticCurveTo(-22, -103, 0, -103); c.quadraticCurveTo(22, -103, 23, -84); c.closePath(); shp(c, '#F7F7F2', 2.4);
    c.beginPath(); c.roundRect(-27, -86, 54, 5, 2.5); shp(c, '#F7F7F2', 2.2); c.beginPath(); c.roundRect(-3, -103, 6, 18, 3); shp(c, '#E4E4DC', 1.4);
  } },
};

// draw a paper chibi at (x, y bottom centre) with height h px. st: {pose, ex, t, look, rock, sx (flip), a, pop}
const _CC = document.createElement('canvas'); _CC.width = 760; _CC.height = 1060;
const _CW = document.createElement('canvas'); _CW.width = 760; _CW.height = 1060;
function chibi(c, id, x, y, h, st = {}) {
  const spec = CH[id]; if (!spec) return;
  const p = st.pop ?? 1; if (p <= 0) return;
  const t = st.t || 0, seed = id.charCodeAt(2) * 1.7;
  const blink = st.blink ?? ((t + seed) % 3.4 < .12);
  const k = 6;                              // offscreen px per unit (100 units -> 600 px)
  const cc = _CC.getContext('2d'); cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, 760, 1060);
  cc.setTransform(k, 0, 0, k, 380, 1000); spec.draw(cc, Object.assign({ blink }, st));
  // paper edge: dilate silhouette in white
  const cw = _CW.getContext('2d'); cw.setTransform(1, 0, 0, 1, 0, 0); cw.clearRect(0, 0, 760, 1060);
  const E = 11; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; cw.drawImage(_CC, Math.cos(a) * E, Math.sin(a) * E); }
  cw.globalCompositeOperation = 'source-in'; cw.fillStyle = '#FFFDF5'; cw.fillRect(0, 0, 760, 1060); cw.globalCompositeOperation = 'source-over';
  cw.drawImage(_CC, 0, 0);
  // place: paper rock (pivot at base) + pop bounce
  const s = h / 600 * eBack(p), rock = (st.rock ?? 1) * Math.sin(t * 3.1 + seed) * .035, hop = st.hop ? -Math.abs(Math.sin(t * st.hop * PI)) * h * .05 : 0;
  c.save(); c.globalAlpha = (st.a ?? 1) * clamp(p * 3);
  if (st.shadow !== false) footShadow(c, x, y, h * .42, c.globalAlpha);
  c.translate(x, y + hop); c.rotate(rock + (st.rot || 0)); c.scale(s * (st.flip ? -1 : 1), s);
  c.shadowColor = 'rgba(30,18,8,.35)'; c.shadowBlur = 16; c.shadowOffsetX = 6; c.shadowOffsetY = 8;
  c.drawImage(_CW, -380, -1000);
  c.restore();
}
