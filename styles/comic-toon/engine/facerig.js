// Universal 2D Cartoon Face Rig for comic-toon (organs, tools, and blank-face humans).
// Features: seeded auto-blink, world-space eye-tracking (lookAt), expressive eyebrows,
// audio-amplitude lip-sync (4 mouth states), > < pain eyes, shock mouth, surgical-mask mode,
// plus optional hand_inked dip-pen strokes & dot-eye mode (2B TED-Ed Ink identity).
import { clamp, hash } from '/lib.js';

function isBlinking(t, seed = 1) {
  const period = 3.1 + hash(seed * 17.3) * 1.4;
  const offset = hash(seed * 9.1) * period;
  const ph = (t + offset) % period;
  return ph > period - 0.12;
}

function strokeShape(ctx, drawPathFn, ink, lw, inkStyle, seed = 1) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  drawPathFn();
  ctx.stroke();

  if (inkStyle === 'hand_inked') {
    const ox = (((seed * 37) % 10) - 5) * 0.09;
    const oy = (((seed * 53) % 10) - 5) * 0.09;
    ctx.translate(ox, oy);
    ctx.globalAlpha *= 0.36;
    ctx.lineWidth = lw * 0.72;
    drawPathFn();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEye(ctx, cx, cy, rx, ry, lookLocalX, lookLocalY, {
  expr = 'neutral',
  blink = false,
  side = -1,
  ink = '#1A1A1E',
  lw = 4.2,
  mode = 'organ',
  pupilScale = 1.0,
  inkStyle = 'clean',
  eyeStyle = 'sclera',
  scleraColor = '#FFFFFF',
  lidColor = 'rgba(31,28,26,0.18)',
}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expr === 'pain') {
    const s = Math.min(rx, ry) * (inkStyle === 'hand_inked' ? 0.85 : 0.78);
    strokeShape(ctx, () => {
      ctx.beginPath();
      if (side < 0) {
        ctx.moveTo(-s * 0.76, -s * 0.68);
        ctx.lineTo(s * 0.70, 0);
        ctx.lineTo(-s * 0.76, s * 0.68);
      } else {
        ctx.moveTo(s * 0.76, -s * 0.68);
        ctx.lineTo(-s * 0.70, 0);
        ctx.lineTo(s * 0.76, s * 0.68);
      }
    }, ink, lw * (inkStyle === 'hand_inked' ? 1.15 : 1.0), inkStyle, side + 5);
    ctx.restore();
    return;
  }

  // Slight enlargement for shock
  const erx = expr === 'shock' ? rx * 1.12 : rx;
  const ery = expr === 'shock' ? ry * 1.14 : (expr === 'smirk' ? ry * 0.88 : (expr === 'angry' ? ry * 0.86 : ry));

  if (blink) {
    strokeShape(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(-erx * 0.85, 2);
      ctx.quadraticCurveTo(0, ery * 0.35, erx * 0.85, 2);
    }, ink, lw * (eyeStyle === 'dot' ? 1.1 : 1.0), inkStyle, side + 7);
    ctx.restore();
    return;
  }

  // Solid-ink storybook dot/oval eyes (switches to wide white sclera ONLY on shock!)
  if (eyeStyle === 'dot' && expr !== 'shock') {
    const bx = erx * 0.62;
    const by = ery * (expr === 'smirk' ? 0.62 : (expr === 'angry' ? 0.60 : (expr === 'resigned' ? 0.50 : 0.72)));
    const maxShiftX = Math.max(3, rx * 0.36);
    const maxShiftY = Math.max(2, ry * 0.24);
    const ox = clamp(lookLocalX, -1, 1) * maxShiftX;
    const oy = clamp(lookLocalY, -1, 1) * maxShiftY + (expr === 'resigned' ? ery * 0.14 : 0);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ox, oy, bx * pupilScale, by * pupilScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm glint dot
    ctx.fillStyle = scleraColor;
    ctx.beginPath();
    ctx.arc(ox - bx * 0.30, oy - by * 0.30, Math.max(2.4, bx * 0.32), 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper eyelid slant on angry/resigned
    if (expr === 'angry') {
      strokeShape(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(-bx * 1.15, side < 0 ? -by * 1.05 : -by * 0.45);
        ctx.lineTo(bx * 1.15, side < 0 ? -by * 0.45 : -by * 1.05);
      }, ink, lw * 0.9, inkStyle, side + 13);
    } else if (expr === 'resigned') {
      strokeShape(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(-bx * 1.25, -by * 0.72);
        ctx.lineTo(bx * 1.25, -by * 0.62);
      }, ink, lw * 0.95, inkStyle, side + 15);
    }
    ctx.restore();
    return;
  }

  // Full sclera eye (organs, classic clean mode, or human 'shock' reaction)
  ctx.fillStyle = scleraColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, erx, ery, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupil clamped inside sclera
  const maxPx = Math.max(2, erx - (inkStyle === 'hand_inked' ? 6 : 8));
  const maxPy = Math.max(2, ery - (inkStyle === 'hand_inked' ? 6 : 8));
  const px = clamp(lookLocalX, -1, 1) * maxPx * 0.74;
  const py = expr === 'resigned'
    ? Math.max(ery * 0.16, clamp(lookLocalY, -0.4, 1) * maxPy * 0.72)
    : clamp(lookLocalY, -1, 1) * maxPy * 0.74;
  const basePr = mode === 'organ'
    ? Math.min(erx, ery) * (inkStyle === 'hand_inked' ? 0.35 : 0.28)
    : Math.min(erx, ery) * (inkStyle === 'hand_inked' ? 0.38 : 0.30);
  const pr = basePr * (expr === 'shock' ? (eyeStyle === 'dot' ? 0.56 : 0.72) : 1.0) * pupilScale;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, erx, ery, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(2.6, pr), 0, Math.PI * 2);
  ctx.fill();

  if (pr >= 3.2 && (mode === 'human' || inkStyle === 'hand_inked')) {
    ctx.fillStyle = scleraColor;
    ctx.beginPath();
    ctx.arc(px - pr * 0.32, py - pr * 0.32, Math.max(1.4, pr * 0.29), 0, Math.PI * 2);
    ctx.fill();
  }

  // Half-lidded tired "หน้าปลง" upper eyelid covering top 46%
  if (expr === 'resigned') {
    const lidY = -ery * 0.08;
    ctx.fillStyle = lidColor;
    ctx.fillRect(-erx - 2, -ery - 2, erx * 2 + 4, (lidY + ery) + 2);
    strokeShape(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(-erx * 1.08, lidY + (side < 0 ? -1.5 : 1.5));
      ctx.quadraticCurveTo(0, lidY + 2.5, erx * 1.08, lidY + (side < 0 ? 1.5 : -1.5));
    }, ink, lw * 1.05, inkStyle, side + 17);
  }
  ctx.restore();

  strokeShape(ctx, () => {
    ctx.beginPath();
    ctx.ellipse(0, 0, erx, ery, 0, 0, Math.PI * 2);
  }, ink, lw, inkStyle, side + 11);

  ctx.restore();
}

function drawEyebrow(ctx, cx, cy, halfW, side, expr, ink, lw, inkStyle, browThick = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);

  let x0 = -halfW, y0 = 0, cxq = 0, cyq = -5, x1 = halfW, y1 = 0;

  if (expr === 'worried' || expr === 'pain') {
    y0 = side < 0 ? 7 : -9;
    y1 = side < 0 ? -9 : 7;
    cyq = -6;
  } else if (expr === 'shock') {
    y0 = -10;
    y1 = -10;
    cyq = -22;
  } else if (expr === 'angry') {
    y0 = side < 0 ? -10 : 8;
    y1 = side < 0 ? 8 : -10;
    cyq = -1;
  } else if (expr === 'confused') {
    if (side < 0) {
      y0 = -4; y1 = -14; cyq = -18;
    } else {
      y0 = -2; y1 = 5; cyq = 1;
    }
  } else if (expr === 'smirk') {
    if (side < 0) {
      y0 = -4; y1 = 3; cyq = -4;
    } else {
      y0 = -4; y1 = -11; cyq = -14;
    }
  } else if (expr === 'happy') {
    y0 = 0; y1 = 0; cyq = -10;
  } else if (expr === 'resigned') {
    y0 = 4; y1 = 2; cyq = 1;
  }

  strokeShape(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cxq, cyq, x1, y1);
  }, ink, lw * (inkStyle === 'hand_inked' ? 1.32 : 1.05) * browThick, inkStyle, side + 21);
  ctx.restore();
}

function drawMouth(ctx, mx, my, mouthLevel, expr, ink, lw, inkStyle, scleraColor, mouthScale = 1.0) {
  ctx.save();
  ctx.translate(mx, my);
  const finalScale = mouthScale * (expr === 'resigned' ? 0.78 : 1.0);
  if (finalScale !== 1.0) ctx.scale(finalScale, finalScale);

  const m = clamp(mouthLevel, 0, 1);
  const mouthFill = inkStyle === 'hand_inked' ? '#6B2A2B' : '#5E1A22';
  const tongueFill = inkStyle === 'hand_inked' ? '#DF7B72' : '#E8767E';

  // Shock wide screaming mouth
  if ((expr === 'shock' && m > 0.14) || m >= 0.72) {
    const w = 22 + m * 10;
    const h = 30 + m * 22;
    const pFn = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.85, -h * 0.42);
      ctx.quadraticCurveTo(0, -h * 0.58, w * 0.85, -h * 0.42);
      ctx.bezierCurveTo(w * 1.05, h * 0.1, w * 0.78, h * 0.68, 0, h * 0.64);
      ctx.bezierCurveTo(-w * 0.78, h * 0.68, -w * 1.05, h * 0.1, -w * 0.85, -h * 0.42);
      ctx.closePath();
    };
    pFn();
    ctx.fillStyle = mouthFill;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = scleraColor;
    ctx.fillRect(-w, -h * 0.62, w * 2, h * 0.34);
    ctx.fillStyle = tongueFill;
    ctx.beginPath();
    ctx.ellipse(w * 0.08, h * 0.54, w * 0.72, h * 0.36, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.0, lw * 0.6);
    ctx.stroke();
    ctx.restore();

    strokeShape(ctx, pFn, ink, lw, inkStyle, 31);
    ctx.restore();
    return;
  }

  // Medium open talking mouth
  if (m >= 0.42) {
    const w = 21 + (m - 0.42) * 18;
    const h = 15 + (m - 0.42) * 32;
    const pFn = () => {
      ctx.beginPath();
      if (inkStyle === 'hand_inked') {
        ctx.moveTo(-w, -h * 0.25);
        ctx.quadraticCurveTo(0, -h * 0.52, w, -h * 0.25);
        ctx.quadraticCurveTo(w * 0.88, h * 0.92, 0, h * 0.95);
        ctx.quadraticCurveTo(-w * 0.88, h * 0.92, -w, -h * 0.25);
        ctx.closePath();
      } else {
        ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      }
    };
    pFn();
    ctx.fillStyle = mouthFill;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = scleraColor;
    ctx.fillRect(-w, -h, w * 2, h * 0.45);
    ctx.fillStyle = tongueFill;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.78, w * 0.68, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    strokeShape(ctx, pFn, ink, lw, inkStyle, 33);
    ctx.restore();
    return;
  }

  // Small open D/oval mouth
  if (m >= 0.12) {
    const isHappyHand = (inkStyle === 'hand_inked' && expr === 'happy');
    const w = (isHappyHand ? 26 : 13) + (m - 0.12) * 26;
    const h = (isHappyHand ? 12 : 6) + (m - 0.12) * 28;
    const pFn = () => {
      ctx.beginPath();
      if (isHappyHand) {
        ctx.moveTo(-w, -h * 0.35);
        ctx.quadraticCurveTo(0, -h * 0.14, w, -h * 0.35);
        ctx.quadraticCurveTo(w * 0.80, h * 1.02, 0, h * 1.04);
        ctx.quadraticCurveTo(-w * 0.80, h * 1.02, -w, -h * 0.35);
      } else {
        ctx.moveTo(-w, -h * 0.3);
        ctx.quadraticCurveTo(0, -h * 0.55, w, -h * 0.3);
        ctx.quadraticCurveTo(w * 0.85, h * 0.9, 0, h * 0.92);
        ctx.quadraticCurveTo(-w * 0.85, h * 0.9, -w, -h * 0.3);
      }
      ctx.closePath();
    };
    pFn();
    ctx.fillStyle = mouthFill;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = tongueFill;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.88, w * 0.62, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    strokeShape(ctx, pFn, ink, lw, inkStyle, 37);
    ctx.restore();
    return;
  }

  // Closed expression lines
  strokeShape(ctx, () => {
    ctx.beginPath();
    if (expr === 'worried' || expr === 'pain') {
      const w = 26;
      ctx.moveTo(-w, 2);
      ctx.lineTo(-w * 0.5, -4);
      ctx.lineTo(0, 3);
      ctx.lineTo(w * 0.5, -4);
      ctx.lineTo(w, 2);
    } else if (expr === 'shock') {
      ctx.ellipse(0, 2, 10, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = mouthFill;
      ctx.fill();
    } else if (expr === 'angry') {
      ctx.moveTo(-17, 5);
      ctx.quadraticCurveTo(0, -6, 17, 5);
    } else if (expr === 'confused') {
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(0, -5, 19, 4);
    } else if (expr === 'smirk') {
      ctx.moveTo(-14, 2);
      ctx.quadraticCurveTo(4, 8, 21, -6);
    } else if (expr === 'happy') {
      ctx.moveTo(-21, -2);
      ctx.quadraticCurveTo(0, 15, 21, -2);
    } else if (expr === 'resigned') {
      ctx.moveTo(-16, 3);
      ctx.quadraticCurveTo(0, 1, 16, 4);
    } else {
      ctx.moveTo(-16, 0);
      ctx.quadraticCurveTo(0, 3, 16, 0);
    }
  }, ink, lw, inkStyle, 41);
  ctx.restore();
}

/**
 * Universal 2D Cartoon Face Rig.
 * x, y = world midpoint between the two eyes.
 */
export function drawCartoonFace(ctx, cfg = {}) {
  const {
    x = 0,
    y = 0,
    scale = 1,
    rot = 0,
    mode = 'organ',
    expr = 'neutral',
    mouth = 0,
    lookAt = null,
    lookOffset = [0, 0],
    t = 0,
    seed = 1,
    eyeGap = 46,
    eyeRx = 22,
    eyeRy = 27,
    mouthY = 50,
    mouthX = 0,
    mouthScale = 1.0,
    ink = '#1A1A1E',
    lw = 4.2,
    blush = false,
    nose = false,
    maskCover = false,
    pupilScale = 1.0,
    browLift = 0,
    browY = null,
    browW = null,
    browThick = 1.0,
    inkStyle = 'clean',
    eyeStyle = 'sclera',
    scleraColor = null,
    lidColor = 'rgba(31,28,26,0.18)',
  } = cfg;

  const resolvedSclera = scleraColor ?? (inkStyle === 'hand_inked' ? '#FFFDF7' : '#FFFFFF');

  // Compute local look direction (-1..1) from world lookAt
  let lx = lookOffset[0] || 0;
  let ly = lookOffset[1] || 0;
  if (lookAt && lookAt.length >= 2) {
    const dx = lookAt[0] - x;
    const dy = lookAt[1] - y;
    const c = Math.cos(-rot);
    const s = Math.sin(-rot);
    const rdx = dx * c - dy * s;
    const rdy = dx * s + dy * c;
    const dist = Math.hypot(rdx, rdy) || 1;
    const strength = clamp(dist / 90, 0.25, 1.0);
    lx = (rdx / dist) * strength;
    ly = (rdy / dist) * strength;
  }

  const blink = isBlinking(t, seed);

  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Optional rosy cheeks (radial watercolor wash in hand_inked mode)
  if (blush) {
    if (inkStyle === 'hand_inked') {
      const cheekY = mode === 'human' ? mouthY * 0.50 : eyeRy * 0.95;
      const cheekDx = mode === 'human' ? eyeGap * 0.64 : eyeGap * 0.72;
      const cr = mode === 'human' ? eyeGap * 0.22 : Math.max(12, eyeRx * 1.15);
      for (const side of [-1, 1]) {
        const g = ctx.createRadialGradient(side * cheekDx, cheekY, 2, side * cheekDx, cheekY, cr);
        g.addColorStop(0, mode === 'human' ? 'rgba(229, 128, 108, 0.34)' : 'rgba(215, 92, 82, 0.28)');
        g.addColorStop(1, 'rgba(229, 128, 108, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(side * cheekDx, cheekY, cr * 1.15, cr * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(235, 115, 115, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-eyeGap * 0.68, eyeRy * 0.95, 14, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeGap * 0.68, eyeRy * 0.95, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Left and Right eyes
  const eyeCfg = { expr, blink, ink, lw, mode, pupilScale, inkStyle, eyeStyle, scleraColor: resolvedSclera, lidColor };
  drawEye(ctx, -eyeGap * 0.5, 0, eyeRx, eyeRy, lx, ly, { ...eyeCfg, side: -1 });
  drawEye(ctx, eyeGap * 0.5, 0, eyeRx, eyeRy, lx, ly, { ...eyeCfg, side: 1 });

  // Eyebrows
  const finalBrowY = (browY !== null ? browY : -eyeRy - 11) - browLift;
  const finalBrowW = browW !== null ? browW : eyeRx * 0.85;
  drawEyebrow(ctx, -eyeGap * 0.5, finalBrowY, finalBrowW, -1, expr, ink, lw, inkStyle, browThick);
  drawEyebrow(ctx, eyeGap * 0.5, finalBrowY, finalBrowW, 1, expr, ink, lw, inkStyle, browThick);

  // Optional simple cartoon nose
  if (nose && !maskCover) {
    strokeShape(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(0, eyeRy * 0.55);
      ctx.quadraticCurveTo(9, eyeRy * 1.15, -3, eyeRy * 1.25);
    }, ink, lw * 0.85, inkStyle, 29);
  }

  // Mouth (skipped if doctor wears surgical mask)
  if (!maskCover) {
    drawMouth(ctx, mouthX, mouthY, mouth, expr, ink, lw, inkStyle, resolvedSclera, mouthScale);
  }

  ctx.restore();
}
