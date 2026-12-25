// Reusable 2D Comic VFX & Physics helpers for comic-toon
import { clamp, lerp, eo, back, hash } from '/lib.js';

/**
 * Translucent winter wind streaks + tumbling cartoon autumn leaf crossing screen.
 */
export function drawWindLeaf(ctx, t, t0, t1, W = 1080, H = 1920) {
  if (t < t0 || t > t1) return;
  const u = clamp((t - t0) / (t1 - t0), 0, 1);
  const alpha = Math.sin(u * Math.PI);

  // Cubic Bezier sweeping from right -> across chest/scarf -> left
  const p0 = [W + 80, H * 0.36];
  const p1 = [W * 0.68, H * 0.42];
  const p2 = [W * 0.38, H * 0.32];
  const p3 = [-120, H * 0.40];
  const bz = (p) => {
    const m = 1 - p;
    return [
      m * m * m * p0[0] + 3 * m * m * p * p1[0] + 3 * m * p * p * p2[0] + p * p * p * p3[0],
      m * m * m * p0[1] + 3 * m * m * p * p1[1] + 3 * m * p * p * p2[1] + p * p * p * p3[1],
    ];
  };

  // Wind streaks
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * alpha})`;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let s = 0; s < 2; s++) {
    const yOff = s === 0 ? -42 : 34;
    ctx.beginPath();
    const u0 = Math.max(0, u - 0.24 - s * 0.05);
    const u1 = Math.min(1, u + 0.08 - s * 0.04);
    for (let i = 0; i <= 14; i++) {
      const [px, py] = bz(lerp(u0, u1, i / 14));
      if (i === 0) ctx.moveTo(px, py + yOff + Math.sin(i * 0.7) * 6);
      else ctx.lineTo(px, py + yOff + Math.sin(i * 0.7) * 6);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Tumbling autumn leaf
  const [lx, ly] = bz(u);
  const rot = u * Math.PI * 3.8 + Math.sin(u * 14) * 0.4;
  const flutter = 0.75 + 0.25 * Math.cos(u * 18);
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(rot);
  ctx.scale(1, flutter);
  ctx.fillStyle = '#C99649';
  ctx.strokeStyle = '#2A2018';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.quadraticCurveTo(-8, -28, 38, -2);
  ctx.quadraticCurveTo(-6, 26, -42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Mid vein
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(28, -2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Projectile physics for detached prop (e.g., frostbitten ear falling off into snow bush).
 */
export function drawParabolicProp(ctx, img, t, t0, cfg) {
  if (!img || t < t0) return null;
  const {
    x0, y0,
    vx = 180,
    vy = -260,
    g = 2100,
    spinRate = 8.5,
    endY = 1400,
    w = 96,
    h = 96,
    rot0 = 0,
    restRot = 1.15,
  } = cfg;

  const dt = t - t0;
  // Solve exact landing time when y0 + vy*T + 0.5*g*T^2 = endY
  const disc = vy * vy - 2 * g * (y0 - endY);
  const tLand = disc >= 0 ? (-vy + Math.sqrt(disc)) / g : 0.6;

  let x, y, rot, sx = 1, sy = 1;
  if (dt <= tLand) {
    x = x0 + vx * dt;
    y = y0 + vy * dt + 0.5 * g * dt * dt;
    rot = rot0 + spinRate * dt;
  } else {
    const bt = dt - tLand;
    const bounceEnv = Math.exp(-bt * 12);
    const bounceY = Math.abs(Math.sin(bt * 24)) * 22 * bounceEnv;
    x = x0 + vx * tLand + Math.min(18, bt * 25) * (vx >= 0 ? 1 : -1);
    y = endY - bounceY;
    rot = lerp(rot0 + spinRate * tLand, restRot, clamp(bt / 0.12, 0, 1));
    // Squash on impact
    const sq = Math.sin(clamp(bt / 0.14, 0, 1) * Math.PI) * 0.22 * bounceEnv;
    sx = 1 + sq;
    sy = 1 - sq;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
  ctx.restore();
  return { x, y, landed: dt > tLand };
}

/**
 * Sample a point along a polyline curve at normalized progress u (0..1).
 */
export function samplePolyline(pts, u) {
  if (!pts || pts.length < 2) return pts ? pts[0] : [0, 0];
  let total = 0;
  const lens = [];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(d);
    total += d;
  }
  const target = clamp(u, 0, 1) * total;
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] >= target || i === lens.length - 1) {
      const f = lens[i] > 0 ? (target - acc) / lens[i] : 0;
      return [
        lerp(pts[i][0], pts[i + 1][0], f),
        lerp(pts[i][1], pts[i + 1][1], f),
      ];
    }
    acc += lens[i];
  }
  return pts[pts.length - 1];
}

/**
 * Progressive crimson surgical incision line following scalpel blade tip.
 */
export function drawIncisionCut(ctx, pts, progress, opts = {}) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.005 || !pts || pts.length < 2) return;
  const lw = opts.lw ?? 9;
  const col = opts.color ?? '#B8252A';
  const steps = 40;
  const maxIdx = Math.max(1, Math.floor(p * steps));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle dark outer edge for crisp cartoon read
  ctx.strokeStyle = '#5B1116';
  ctx.lineWidth = lw + 4;
  ctx.beginPath();
  for (let i = 0; i <= maxIdx; i++) {
    const [px, py] = samplePolyline(pts, (i / steps));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Inner bright crimson cut
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

/**
 * Iconic 2D comic transformation smoke cloud (icy-blue/white puffs + cel shadow + dark ink outline).
 * Expands quickly, jitters/puffs dynamically during transformation, then shrinks away cleanly.
 */
export function drawComicSmokeCloud(ctx, t, t0, t1, cx, cy, scale = 1) {
  if (t < t0 || t > t1) return;
  const dur = t1 - t0;
  const age = t - t0;
  const u = age / dur;

  // Envelope: fast pop-in -> bouncy hold -> snappy pop-out
  let env;
  if (u < 0.16) env = back(u / 0.16, 1.8);
  else if (u > 0.80) env = Math.max(0, 1 - eo((u - 0.80) / 0.20));
  else env = 1.0 + Math.sin(age * 28) * 0.055;

  const jitterX = Math.sin(age * 41) * 14 * (u > 0.12 && u < 0.85 ? 1 : 0);
  const jitterY = Math.cos(age * 37) * 10 * (u > 0.12 && u < 0.85 ? 1 : 0);

  const puffs = [
    { x: -165, y: 20, r: 105 },
    { x: -95, y: -70, r: 120 },
    { x: 10, y: -95, r: 132 },
    { x: 125, y: -55, r: 112 },
    { x: 185, y: 30, r: 102 },
    { x: 85, y: 95, r: 115 },
    { x: -45, y: 95, r: 118 },
    { x: -145, y: 80, r: 92 },
    { x: 0, y: 12, r: 155 },
  ];

  // Satellite mini puffs popping off
  const sats = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35 + Math.floor(age * 6) * 0.22;
    const dist = 250 + 55 * Math.sin(age * 16 + i * 2.1);
    const rr = 22 + 16 * hash(i * 11 + Math.floor(age * 9));
    sats.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist * 0.68, r: rr });
  }

  ctx.save();
  ctx.translate(cx + jitterX, cy + jitterY);
  ctx.scale(scale * env, scale * env);

  // Layer 1: Dark comic ink outline silhouette behind all puffs
  ctx.fillStyle = '#251D1E';
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of sats) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 2: Soft icy cel shadow base
  ctx.fillStyle = '#C9E7F4';
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of sats) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 3: Bright cloud body shifted slightly up-left for 1-step cel highlight
  ctx.fillStyle = '#EFF9FE';
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.x - 10, p.y - 12, p.r * 0.90, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of sats) {
    ctx.beginPath();
    ctx.arc(s.x - 3, s.y - 3, s.r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 4: Inner comic swirl C-arcs for hand-drawn energy
  ctx.strokeStyle = '#251D1E';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  const arcs = [
    { x: -75, y: 10, r: 58, a0: -0.7, a1: 1.5 },
    { x: 65, y: -25, r: 52, a0: 1.8, a1: 4.1 },
    { x: 15, y: 65, r: 44, a0: 3.1, a1: 5.4 },
  ];
  for (const ar of arcs) {
    const wob = Math.sin(age * 20 + ar.x) * 0.25;
    ctx.beginPath();
    ctx.arc(ar.x, ar.y, ar.r, ar.a0 + wob, ar.a1 + wob);
    ctx.stroke();
  }

  // Comic impact star bursts during peak fight beat
  if (u > 0.2 && u < 0.78) {
    const flash = Math.sin(age * 38);
    if (flash > 0.2) {
      ctx.fillStyle = '#FFE14D';
      ctx.strokeStyle = '#251D1E';
      ctx.lineWidth = 4;
      const bx = (Math.floor(age * 8) % 2 === 0 ? -155 : 155);
      const by = (Math.floor(age * 5) % 2 === 0 ? -125 : -90);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 === 0 ? 34 : 13;
        const aa = (i / 8) * Math.PI * 2 + age * 2;
        if (i === 0) ctx.moveTo(bx + Math.cos(aa) * rr, by + Math.sin(aa) * rr);
        else ctx.lineTo(bx + Math.cos(aa) * rr, by + Math.sin(aa) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Short radial comic shock lines around a startled face or organ.
 */
export function drawShockLines(ctx, cx, cy, t, opts = {}) {
  const { radius = 155, count = 10, len = 34, color = '#1A1A1E', lw = 6, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  const pulse = 1 + Math.sin(t * 32) * 0.08;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.18;
    const r0 = radius * pulse;
    const r1 = r0 + len * (0.75 + 0.4 * hash(i * 5 + Math.floor(t * 15)));
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Subtle voice-energy squash & stretch factor for lively talking organs.
 */
export function drawSpeechSquash(mouthLevel, amp = 0.045) {
  const m = clamp(mouthLevel, 0, 1);
  return { sx: 1 - m * amp * 0.65, sy: 1 + m * amp };
}
