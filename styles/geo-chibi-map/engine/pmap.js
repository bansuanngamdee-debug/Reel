// ---------- province map: political fills, borders, smart labels, paper pop-ups ----------
const PCOL = ['#C9493F', '#4363AD', '#4FA7A6', '#E38B3D', '#73A85C', '#D8B348', '#9068AB'];
const PCOL_SAT = 'rgba(255,255,255,.85)';
let PROV = null, PBY = {};
function prepProv() { PROV = GEO.prov; PROV.forEach(p => PBY[p.th] = p); }
function prov(n) { return PBY[n]; }
function provPath(c, p, dx = 0, dy = 0) {
  c.beginPath();
  for (const poly of p.g) { const r = poly[0]; for (let i = 0; i < r.length; i++) { const [x, y] = P(r[i][0], r[i][1]); i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy); } c.closePath(); }
}
function provOnScreen(p, m = 200) { const [x0, y0] = P(p.bb[0], p.bb[3]), [x1, y1] = P(p.bb[2], p.bb[1]); return !(x1 < -m || x0 > W + m || y1 < -m || y0 > H + m); }
function provSize(p) { const [x0, y0] = P(p.bb[0], p.bb[3]), [x1, y1] = P(p.bb[2], p.bb[1]); return [x1 - x0, y1 - y0]; }

// reveal factor for a province: by time (t0 + order*stagger) or by a moving latitude front (river tip)
function revealOf(p, o, t) {
  if (o.front != null) return clamp((p.c[1] - o.front) / 0.35 + 1, 0, 1) * (o.a ?? 1);   // front = current tip lat, provinces north of it are revealed
  return o.a ?? 1;
}

// political map: flat colour fills + borders. o: {a, fillA, focus:[names] (others dimmed), front, borderCol, sat:true (borders only, white)}
function drawProvMap(c, t, o = {}) {
  const fillA = o.fillA ?? .82, focus = o.focus ? new Set(o.focus) : null;
  c.save(); c.lineJoin = 'round';
  for (const p of PROV) {
    if (!provOnScreen(p)) continue;
    const r = revealOf(p, o, t); if (r <= 0) continue;
    const dim = focus && !focus.has(p.th);
    if (!o.sat) {
      provPath(c, p);
      c.globalAlpha = r * fillA * (dim ? (o.dimA ?? .45) : 1); c.fillStyle = PCOL[p.col]; c.fill();
    }
  }
  // borders on top (single pass so shared edges look even)
  const bw = o.bw ?? clamp((CAM.z - 6) * 1.1, 1.4, 5);
  for (const p of PROV) {
    if (!provOnScreen(p)) continue;
    const r = revealOf(p, o, t); if (r <= 0) continue;
    provPath(c, p); c.globalAlpha = r * (o.borderA ?? 1);
    if (o.sat) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = bw + 3; c.stroke(); c.strokeStyle = PCOL_SAT; c.lineWidth = bw; c.setLineDash([bw * 4, bw * 2.5]); c.stroke(); c.setLineDash([]); }
    else { c.strokeStyle = o.borderCol || 'rgba(52,32,18,.75)'; c.lineWidth = bw; c.stroke(); c.strokeStyle = 'rgba(255,248,230,.25)'; c.lineWidth = bw * .4; c.stroke(); }
  }
  c.restore();
}
// highlight one province (yellow wash + glowing edge), like polyFill but for any province
function provGlow(c, n, p, { col = '255,222,40', a = .55, edge = '#FFE84A' } = {}) {
  const pr = prov(n); if (!pr || p <= 0) return;
  c.save(); provPath(c, pr); c.globalAlpha = p; c.fillStyle = `rgba(${col},${a})`; c.fill();
  c.shadowColor = edge; c.shadowBlur = 22; c.strokeStyle = edge; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); c.restore();
}
// paper cut-out province that lifts off the map: white paper edge + drop shadow + bounce
function paperProv(c, n, p, { lift = 18, col = null, rot = 0 } = {}) {
  const pr = prov(n); if (!pr || p <= 0) return;
  const k = eBack(p), [cx, cy] = P(pr.c[0], pr.c[1]);
  const L = lift * eOut(p);
  c.save();
  c.translate(cx, cy); c.rotate(rot * eOut(p)); c.scale(k, k); c.translate(-cx, -cy);
  c.lineJoin = 'round';
  // shadow on the map
  provPath(c, pr, L * .35, L * .55); c.fillStyle = `rgba(20,12,5,${.35 * clamp(p * 2)})`; c.filter = 'blur(6px)'; c.fill(); c.filter = 'none';
  // paper body
  provPath(c, pr, -L * .2, -L);
  c.strokeStyle = '#FFFDF6'; c.lineWidth = 12; c.stroke();
  c.fillStyle = col || PCOL[pr.col]; c.fill();
  c.strokeStyle = 'rgba(52,32,18,.55)'; c.lineWidth = 2; c.stroke();
  c.restore();
}

// smart labels: names inside big provinces (serif white), leader-line tags for small ones.
// items: [name] or [name, {dx,dy,size,hl}]; p = appear progress per item handled via t0 + i*stagger
const LEAD = {
  'กรุงเทพฯ': [170, 150], 'นนทบุรี': [-210, -30], 'ปทุมธานี': [190, -80], 'สมุทรปราการ': [210, 40], 'สมุทรสาคร': [-220, 60],
  'สมุทรสงคราม': [-200, 120], 'นครปฐม': [-220, -40], 'อ่างทอง': [-200, -10], 'สิงห์บุรี': [-200, -40], 'อยุธยา': [200, 10],
  'นครนายก': [190, 10], 'ชัยนาท': [-190, -20], 'สระบุรี': [190, -20], 'ฉะเชิงเทรา': [170, -150]
};
function provLabels(c, t, items, t0, { stagger = .08, size = 34, front = null, inSize = 44, force = null } = {}) {
  const L = [];
  items.forEach((it, i) => {
    const [n, oo = {}] = Array.isArray(it) ? it : [it];
    const pr = prov(n); if (!pr || !provOnScreen(pr, 0)) return;
    let a = ramp(t, t0 + i * stagger, .3);
    if (front != null) a = Math.min(a, clamp((pr.c[1] - front) / 0.35 + 1));
    if (a <= 0) return;
    const [ax, ay] = P(pr.c[0] + (oo.lon || 0), pr.c[1] + (oo.lat || 0));
    const [pw, ph] = provSize(pr);
    c.font = `${oo.size || inSize}px ${F.serif}`; const tw = c.measureText(n).width;
    const inside = force === 'in' || (force !== 'lead' && !oo.lead && pw > tw * 1.25 && ph > (oo.size || inSize) * 2.2);
    if (inside) { L.push({ n, a, inside: true, x: ax, y: ay, hl: oo.hl, size: oo.size || inSize }); return; }
    const off = oo.d || LEAD[n] || [ax > W / 2 ? 180 : -180, 0];
    c.font = `${oo.size || size}px ${F.lab}`; const w = c.measureText(n).width + 34, h = (oo.size || size) * 1.55;
    L.push({ n, a, inside: false, ax, ay, x: ax + off[0], y: ay + off[1], w, h, hl: oo.hl, size: oo.size || size });
  });
  // de-overlap leader tags (vertical push)
  const tags = L.filter(l => !l.inside);
  for (let it = 0; it < 12; it++) for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) {
    const A = tags[i], B = tags[j]; const ox = (A.w + B.w) / 2 + 8 - Math.abs(A.x - B.x), oy = (A.h + B.h) / 2 + 6 - Math.abs(A.y - B.y);
    if (ox > 0 && oy > 0) { const s = A.y < B.y ? -1 : 1; A.y += s * oy / 2; B.y -= s * oy / 2; }
  }
  for (const l of tags) { l.x = clamp(l.x, l.w / 2 + 20, W - l.w / 2 - 20); l.y = clamp(l.y, 160, H - 120); }
  for (const l of L) {
    if (l.inside) { txt(c, l.n, l.x, l.y, { font: F.serif, size: l.size, col: l.hl ? '#FFF27A' : '#FFFFFF', stroke: 'rgba(40,24,12,.85)', sw: 7, shadow: .3, blur: 4, a: l.a, sc: lerp(.7, 1, eBack(l.a)) }); continue; }
    const k = eBack(l.a);
    c.save(); c.globalAlpha = clamp(l.a * 2);
    // leader line + anchor dot
    c.strokeStyle = 'rgba(30,20,10,.85)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(l.ax, l.ay); c.lineTo(lerp(l.ax, l.x, eOut(l.a)), lerp(l.ay, l.y, eOut(l.a))); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(l.ax, l.ay, 7, 0, 2 * PI); c.fill(); c.strokeStyle = 'rgba(30,20,10,.9)'; c.lineWidth = 3; c.stroke();
    c.restore();
    c.save(); c.globalAlpha = clamp(l.a * 2); c.translate(l.x, l.y); c.scale(k, k);
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    rrect(c, -l.w / 2, -l.h / 2, l.w, l.h, 10); c.fillStyle = l.hl ? '#FFE94A' : '#FFFDF6'; c.fill();
    c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(40,24,12,.8)'; c.lineWidth = 2.5; c.stroke();
    c.restore();
    txt(c, l.n, l.x, l.y + 1, { font: F.lab, size: l.size * k, col: '#2A1A0C', shadow: 0, a: clamp(l.a * 2) });
  }
}
const CENTRAL = ['กรุงเทพฯ', 'นนทบุรี', 'ปทุมธานี', 'สมุทรปราการ', 'สมุทรสาคร', 'นครปฐม', 'อยุธยา', 'อ่างทอง', 'สิงห์บุรี', 'ชัยนาท', 'สุพรรณบุรี', 'ลพบุรี', 'สระบุรี', 'นครนายก', 'อุทัยธานี', 'นครสวรรค์', 'ฉะเชิงเทรา', 'สมุทรสงคราม', 'ราชบุรี', 'กาญจนบุรี', 'ปราจีนบุรี', 'ชลบุรี', 'เพชรบุรี'];
