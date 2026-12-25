// ---------- Flow sprites (keyed by key.py into flow/), anchored at bottom-centre ----------
let FLOW = {};
function hasF(id) { return !!FLOW[id]; }
// soft contact shadow (ellipse under the feet)
function footShadow(c, x, y, w, a = 1) { c.save(); c.globalAlpha = .35 * a; c.fillStyle = '#1a0f05'; c.filter = 'blur(6px)'; c.beginPath(); c.ellipse(x, y, w * .42, w * .11, 0, 0, 2 * PI); c.fill(); c.filter = 'none'; c.restore(); }
// draw image sprite: h = on-screen height px, p = pop-in progress (eBack), o: {flip, rot, a, bob, shadow, sq}
function spr(c, id, x, y, h, p = 1, o = {}) {
  const m = FLOW[id]; if (!m || p <= 0) return false;
  const im = m.type === 'vspr' ? img(`flow/${id}/${String(Math.min(m.n - 1, Math.max(0, Math.floor((o.lt || 0) * m.fps) % (o.loop === false ? 1e9 : m.n)))).padStart(4, '0')}.png`) : img(`flow/${id}.png`);
  if (!im) return true;
  const k = eBack(p), w = h * m.w / m.h, a = (o.a ?? 1) * clamp(p * 3);
  if (o.shadow !== false) footShadow(c, x, y, w, a);
  const bob = o.bob ? Math.sin((o.t || 0) * o.bob * 2 * PI) * h * .012 : 0;
  c.save(); c.globalAlpha = a; c.translate(x, y + bob); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1));
  c.drawImage(im, -w / 2, -h, w, h); c.restore();
  return true;
}
// full-frame video (V01 hall) as cover
function vbg(c, id, lt) { const m = FLOW[id]; if (!m) return false; const im = img(`flow/${id}/${String(clamp(Math.floor(lt * m.fps), 0, m.n - 1)).padStart(4, '0')}.jpg`); if (im) coverDraw(c, im, 0); return true; }
