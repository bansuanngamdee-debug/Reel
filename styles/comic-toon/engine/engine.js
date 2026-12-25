// Core Canvas 2D runtime for comic-toon (1080x1920, 30 fps)
import { clamp, back, eo, seededRand } from '/lib.js';
import { drawCartoonFace } from '/facerig.js';
export { clamp, lerp, seg, ss, eo, ei, eio, back, elastic, hash, seededRand } from '/lib.js';

export const W = 1080;
export const H = 1920;

const THAI = 'U+0E01-0E5B, U+200C-200D, U+25CC';

export async function loadFonts(base = '/fonts/') {
  const faces = [];
  for (const w of [400, 600, 700]) {
    faces.push(new FontFace('Kanit', `url(${base}kanit-thai-${w}-normal.woff2)`, { weight: String(w), unicodeRange: THAI }));
    faces.push(new FontFace('Kanit', `url(${base}kanit-latin-${w}-normal.woff2)`, { weight: String(w), unicodeRange: 'U+0000-00FF, U+2000-206F' }));
  }
  await Promise.all(faces.map(async (f) => {
    const loaded = await f.load();
    document.fonts.add(loaded);
  }));
}

export async function loadAssets(manifest) {
  const out = {};
  const entries = Object.entries(manifest);
  await Promise.all(entries.map(async ([key, url]) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load asset: ${url}`));
    });
    if (typeof img.decode === 'function') {
      try { await img.decode(); } catch (_) {}
    }
    out[key] = img;
  }));
  return out;
}

export async function loadJson(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

export function getMouthLevel(lipsync, speaker, t) {
  if (!lipsync || !lipsync.speakers) return 0;
  const arr = lipsync.speakers[speaker];
  if (!arr || !arr.length) return 0;
  const fps = lipsync.fps || 30;
  const idx = t * fps;
  const i0 = Math.floor(idx);
  if (i0 < 0 || i0 >= arr.length) return 0;
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const f = idx - i0;
  return clamp(arr[i0] * (1 - f) + arr[i1] * f, 0, 1);
}

export function getActiveLine(timing, t) {
  if (!timing || !timing.lines) return null;
  for (const line of timing.lines) {
    if (t >= line.t0 && t <= line.t1) return line;
  }
  return null;
}

/**
 * Draw an image with normalized pivot (pivotX, pivotY in 0..1), rotation, scale, alpha, flip.
 * cx, cy is the world coordinate where the pivot sits.
 */
export function drawSprite(ctx, img, cx, cy, w, h, opts = {}) {
  if (!img) return;
  const {
    rot = 0,
    sx = 1,
    sy = 1,
    alpha = 1,
    pivotX = 0.5,
    pivotY = 0.5,
    flipX = false,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  ctx.scale(flipX ? -sx : sx, sy);
  ctx.drawImage(img, -w * pivotX, -h * pivotY, w, h);
  ctx.restore();
}

/**
 * Compute world screen coordinates for a normalized point (u, v) on a sprite drawn with top-left (x, y, w, h).
 */
export function anchorOnBox(x, y, w, h, u, v) {
  return [x + u * w, y + v * h];
}

/**
 * Draw full-bleed cover image filling (0,0,W,H) while preserving aspect ratio.
 */
export function drawBgCover(ctx, img, opts = {}) {
  if (!img) return;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = Math.max(W / iw, H / ih) * (opts.scale || 1);
  const dw = iw * s;
  const dh = ih * s;
  const ox = (W - dw) * (opts.alignX ?? 0.5) + (opts.dx || 0);
  const oy = (H - dh) * (opts.alignY ?? 0.5) + (opts.dy || 0);
  ctx.drawImage(img, ox, oy, dw, dh);
}

/**
 * Draw image fitted inside box (bx, by, bw, bh) preserving aspect ratio.
 * Returns actual drawn rect { x, y, w, h }.
 */
export function drawContainRect(img, bx, by, bw, bh, alignY = 0.5) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = Math.min(bw / iw, bh / ih);
  const w = iw * s;
  const h = ih * s;
  return { x: bx + (bw - w) * 0.5, y: by + (bh - h) * alignY, w, h };
}

/**
 * Deterministic camera transform with zoom, pan target, and optional high-frequency shake.
 */
export function withCamera(ctx, { zoom = 1, x = W * 0.5, y = H * 0.5, shakeAmp = 0, shakeFreq = 55, t = 0 } = {}, fn) {
  const sx = shakeAmp > 0 ? Math.sin(t * shakeFreq * 1.13) * shakeAmp + Math.cos(t * shakeFreq * 0.71) * shakeAmp * 0.4 : 0;
  const sy = shakeAmp > 0 ? Math.cos(t * shakeFreq * 1.37) * shakeAmp + Math.sin(t * shakeFreq * 0.53) * shakeAmp * 0.4 : 0;
  ctx.save();
  ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

/**
 * Bold Thai single-word / short-phrase pop caption inside universal 9:16 Safe Zone
 * (YouTube Shorts / Facebook & IG Reels / TikTok): leaves ~480px bottom UI clearance
 * and ~220px right-side action-button clearance, with smart 2-line Thai auto-wrap.
 */
export function drawPopCaption(ctx, timing, t, opts = {}) {
  if (!timing || !timing.captions) return;
  let active = null;
  for (const cap of timing.captions) {
    if (t >= cap.t0 && t < cap.t1) {
      active = cap;
      break;
    }
  }
  if (!active || !active.text) return;

  const y = opts.y ?? H * 0.748;   // ~1436px: safely above bottom description/audio bar
  const cx = opts.x ?? 490;        // slight left bias away from right-side button rail
  const maxW = opts.maxW ?? 740;   // span x in [120..860], keeping 220px right safe margin
  const baseSize = opts.size ?? 80;
  const age = t - active.t0;
  const popP = clamp(age / 0.095, 0, 1);
  const scale = 0.76 + 0.24 * back(popP, 2.3);
  const alpha = eo(clamp(age / 0.045, 0, 1));

  // Color rules: highlight alert words (red/yellow) or default clean white
  let fill = opts.fill ?? '#FFFFFF';
  if (active.color) fill = active.color;
  else if (/[!！?？]/.test(active.text)) fill = '#FFE14D';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, y);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = baseSize;
  ctx.font = `700 ${fontSize}px Kanit`;
  const text = active.text.trim();
  let lines = [text];

  if (ctx.measureText(text).width > maxW) {
    // Prefer splitting cleanly at the space closest to the midpoint into 2 lines
    const spaces = [];
    for (let i = 0; i < text.length; i++) {
      if (text[i] === ' ') spaces.push(i);
    }
    if (spaces.length > 0) {
      const mid = text.length * 0.5;
      let best = spaces[0];
      for (const s of spaces) {
        if (Math.abs(s - mid) < Math.abs(best - mid)) best = s;
      }
      const l1 = text.slice(0, best).trim();
      const l2 = text.slice(best + 1).trim();
      if (l1 && l2) lines = [l1, l2];
    }
    const widest = Math.max(...lines.map((ln) => ctx.measureText(ln).width));
    if (widest > maxW) {
      const minFont = lines.length > 1 ? 52 : 48;
      fontSize = Math.max(minFont, Math.floor(fontSize * (maxW / widest)));
      ctx.font = `700 ${fontSize}px Kanit`;
    }
  }

  const lineH = fontSize * 1.16;
  const startY = -((lines.length - 1) * lineH) * 0.5;

  // Soft drop shadow for extra separation over bright/busy frames
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.miterLimit = 2;

  for (let i = 0; i < lines.length; i++) {
    const ly = startY + i * lineH;
    ctx.save();
    ctx.translate(0, 7);
    ctx.strokeStyle = 'rgba(0,0,0,0.40)';
    ctx.lineWidth = Math.max(16, Math.round(fontSize * 0.24));
    ctx.strokeText(lines[i], 0, ly);
    ctx.restore();

    ctx.strokeStyle = opts.stroke ?? '#1F1C1A';
    ctx.lineWidth = Math.max(14, Math.round(fontSize * 0.22));
    ctx.strokeText(lines[i], 0, ly);

    ctx.fillStyle = fill;
    ctx.fillText(lines[i], 0, ly);
  }
  ctx.restore();
}

// ---------- 2B TED-Ed / Indie Comedy Ink helpers ----------
const _paperCache = new Map();

function getPaperCanvas(w, h, seed = 42) {
  const key = `${w}x${h}:${seed}`;
  if (_paperCache.has(key)) return _paperCache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const rand = seededRand(seed);

  x.fillStyle = '#F7F1E4';
  x.fillRect(0, 0, w, h);

  // Soft watercolor paper cloud mottling
  for (let i = 0; i < 46; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = (0.09 + rand() * 0.22) * Math.max(w, h);
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const tone = rand() > 0.5 ? 'rgba(204,186,154,0.13)' : 'rgba(255,250,238,0.15)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(247,241,228,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(px, py, rad, 0, Math.PI * 2);
    x.fill();
  }

  // Fine organic grain speckles
  const img = x.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 16;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i + 1] = clamp(d[i + 1] + n * 0.96, 0, 255);
    d[i + 2] = clamp(d[i + 2] + n * 0.88, 0, 255);
  }
  x.putImageData(img, 0, 0);

  // Tiny subtle paper fibers
  x.strokeStyle = 'rgba(128, 106, 80, 0.075)';
  x.lineWidth = 1;
  for (let i = 0; i < 220; i++) {
    const fx = rand() * w;
    const fy = rand() * h;
    const ang = rand() * Math.PI * 2;
    const len = 5 + rand() * 16;
    x.beginPath();
    x.moveTo(fx, fy);
    x.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    x.stroke();
  }

  _paperCache.set(key, c);
  return c;
}

/**
 * Draw warm textured paper base with an organic 4-layer hand-painted watercolor wash circle.
 */
export function drawWatercolorWash(ctx, opts = {}) {
  const {
    bg = '#F5EFE4',
    cx = W * 0.5,
    cy = H * 0.46,
    r = 430,
    color = 'rgba(182, 206, 185, 0.52)',
    seed = 901,
    x = 0,
    y = 0,
    w = W,
    h = H,
  } = opts;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  const rand = seededRand(seed);
  for (let layer = 0; layer < 4; layer++) {
    ctx.save();
    ctx.translate(cx + (rand() - 0.5) * 14, cy + (rand() - 0.5) * 14);
    ctx.fillStyle = color;
    ctx.globalAlpha = layer === 0 ? 0.55 : 0.24;
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + layer * 1.4) * 0.035 + Math.cos(a * 5 - layer) * 0.025 + (rand() - 0.5) * 0.02;
      const rad = r * (0.94 + layer * 0.04) * wobble;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Composite cached procedural watercolor paper grain over the entire frame via multiply blend,
 * unifying AI sprites, backdrops, and Canvas 2D Face Rig strokes into one physical sheet.
 */
export function drawPaperOverlay(ctx, opts = {}) {
  const { alpha = 0.22, seed = 42, x = 0, y = 0, w = W, h = H } = opts;
  const paper = getPaperCanvas(W, H, seed);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = alpha;
  ctx.drawImage(paper, x, y, w, h);
  ctx.restore();
}

/**
 * Draw a Face Rig anchored to a sprite rect { x, y, w, h } using normalized coordinates from anchors.json.
 * Supports flipX cleanly (mirrors mouthXU and rot).
 */
export function drawAnchoredFace(ctx, rect, anchor, opts = {}) {
  if (!rect || !anchor) return;
  const flip = opts.flipX ? -1 : 1;
  const u = opts.flipX ? (1 - anchor.eyeMidU) : anchor.eyeMidU;
  const fx = rect.x + u * rect.w;
  const fy = rect.y + anchor.eyeMidV * rect.h;
  const mScaleBase = anchor.mouthScale ?? 1.0;

  drawCartoonFace(ctx, {
    mode: anchor.mode ?? 'human',
    ink: anchor.ink ?? '#1F1C1A',
    inkStyle: anchor.inkStyle ?? 'hand_inked',
    eyeStyle: anchor.eyeStyle ?? 'dot',
    blush: anchor.blush ?? true,
    browThick: anchor.browThick ?? 1.35,
    ...opts,
    x: fx,
    y: fy,
    rot: (opts.rot ?? anchor.rot ?? 0) * flip,
    eyeGap: anchor.eyeGapU * rect.w,
    eyeRx: anchor.eyeRxU * rect.w,
    eyeRy: anchor.eyeRyU * rect.h,
    browY: (anchor.browYU ?? -0.055) * rect.h,
    browW: (anchor.browWU ?? 0.032) * rect.w,
    mouthX: ((anchor.mouthXU ?? 0) * flip) * rect.w,
    mouthY: anchor.mouthYU * rect.h,
    mouthScale: mScaleBase * (rect.w / 864) * (opts.mouthScaleMul ?? 1.0),
    lw: (anchor.lwU ?? 0.0044) * rect.w * (opts.lwMul ?? 1.0),
  });
}
