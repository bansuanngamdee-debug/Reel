// Channel-specific 20% overrides for 'comic-pet-en' (Comic Pet Lab — Pet Science & Animal POV).
// Group B Ultra-Clean Full-Frame Cartoon (EP 01+):
//   import { CHANNEL_ID, EN_PET_PALETTE, PET_FORMATS, DANGER_TONES, CLEAN_EN_PET_RULES, PET_FACE_PRESETS, shiverEnv, drawCornerBadge, drawCleanSplitDivider, drawGlanceStamp, drawHumanEyeIcon, drawPetPawIcon } from '/channel/channel.js';
// Legacy exports (EN_PET_HOOK_STYLE, drawMinimalCard, drawMinimalPill, drawVisionSplitDivider) are kept for backward compatibility only.
export const CHANNEL_ID = 'comic-pet-en';

// Clean Sunny Minimalist Western Editorial palette (distinct from comic-health-en & comic-pet TH)
export const EN_PET_PALETTE = {
  INK: '#1F1C1A',
  PAPER: '#F7F3EB',
  CREAM: '#FFFDF8',
  HONEY: '#FFCE54',
  APRICOT: '#EE9B52',
  CORAL_PAW: '#E85D4A',
  MEADOW: '#C1E2C9',
  SKY_TOY: '#63B3E3',
  BERRY: '#D9433D',
  TEAL_VET: '#2E8583',
  SLATE: '#2D313B',
};

export const PET_FORMATS = {
  PET_POV_DRAMA: 'pet_pov_drama',
  SPLIT_VISION: 'split_vision',
  PET_COURT: 'pet_court',
  MYTH_BUSTER: 'myth_buster',
  PET_24H_POV: 'pet_24h_pov',
  DANGER_ALERT: 'danger_alert',
};

export const DANGER_TONES = {
  EMERGENCY: 'tone_a_emergency',
  EVERYDAY: 'tone_b_everyday',
};

/**
 * @deprecated Kept for legacy compatibility only. Avoid boxed Act-1 hook banners in Group B Ultra-Clean episodes.
 */
export const EN_PET_HOOK_STYLE = {
  y: 348,
  maxW: 860,
  size: 54,
  tagSize: 38,
  ink: EN_PET_PALETTE.INK,
  bg: EN_PET_PALETTE.CREAM,
  textColor: EN_PET_PALETTE.INK,
  tagBg: EN_PET_PALETTE.CORAL_PAW,
  tagColor: EN_PET_PALETTE.CREAM,
};

// Group B Ultra-Clean Full-Frame Cartoon default rules (matches comic-health-en EP 09+ standard)
export const CLEAN_EN_PET_RULES = {
  mode: 'group_b_clean',
  allowHookBanner: false,
  allowAct3Card: false,
  maxGlanceSec: 0.5,
  cornerBadgeR: 72,
  captionSafeY: 0.748,
  captionX: 490,
  captionMaxW: 740,
};

// Shared geometry presets matching /style-assets/pets/ blank-eye/mouth cutouts
// (pet nose & muzzle silhouette are baked into each sprite; re-calibrate exact u/v with PIL per asset).
export const PET_FACE_PRESETS = {
  cat_front: {
    u: 0.50,
    v: 0.34,
    eyeGap: 48,
    eyeRx: 21,
    eyeRy: 23,
    mouthY: 50,
    browY: -36,
    browThick: 1.0,
    mouthScale: 0.92,
    eyeStyle: 'sclera',
    inkStyle: 'hand_inked',
    blush: false,
    nose: false,
    ink: EN_PET_PALETTE.INK,
  },
  dog_front: {
    u: 0.50,
    v: 0.32,
    eyeGap: 52,
    eyeRx: 22,
    eyeRy: 24,
    mouthY: 58,
    browY: -38,
    browThick: 1.1,
    mouthScale: 1.0,
    eyeStyle: 'sclera',
    inkStyle: 'hand_inked',
    blush: false,
    nose: false,
    ink: EN_PET_PALETTE.INK,
  },
  dog_tilt: {
    u: 0.50,
    v: 0.33,
    rot: 0.34,
    eyeGap: 50,
    eyeRx: 22,
    eyeRy: 24,
    mouthY: 56,
    browY: -38,
    browThick: 1.1,
    mouthScale: 0.96,
    eyeStyle: 'sclera',
    inkStyle: 'hand_inked',
    blush: false,
    nose: false,
    ink: EN_PET_PALETTE.INK,
  },
};

function traceRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * @deprecated Kept for legacy compatibility only. Avoid boxed cards in Group B Ultra-Clean episodes.
 * Clean minimalist Western editorial card: single-weight ink border, flat offset shadow, generous radius.
 */
export function drawMinimalCard(ctx, x, y, w, h, r = 24, opts = {}) {
  const {
    fill = EN_PET_PALETTE.CREAM,
    stroke = EN_PET_PALETTE.INK,
    lw = 4,
    shadowOffset = 6,
    shadowColor = 'rgba(31, 28, 26, 0.14)',
  } = opts;

  ctx.save();
  if (shadowOffset > 0) {
    traceRect(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fillStyle = shadowColor;
    ctx.fill();
  }
  traceRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * @deprecated Kept for legacy compatibility only. Avoid text-pill clutter in Group B Ultra-Clean episodes.
 * Clean minimalist Western pill badge with centered uppercase/label typography.
 */
export function drawMinimalPill(ctx, cx, cy, label, opts = {}) {
  const {
    w = null,
    h = 66,
    fill = EN_PET_PALETTE.SLATE,
    textColor = EN_PET_PALETTE.CREAM,
    stroke = EN_PET_PALETTE.INK,
    lw = 4,
    font = '700 36px Kanit',
    padX = 34,
    shadowOffset = 4,
    shadowColor = 'rgba(31, 28, 26, 0.14)',
  } = opts;

  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  const pw = w ?? Math.max(h * 1.75, tw + padX * 2);
  const px = cx - pw * 0.5;
  const py = cy - h * 0.5;
  const r = h * 0.5;

  if (shadowOffset > 0) {
    traceRect(ctx, px + shadowOffset, py + shadowOffset, pw, h, r);
    ctx.fillStyle = shadowColor;
    ctx.fill();
  }
  traceRect(ctx, px, py, pw, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 2);
  ctx.restore();
}

/**
 * @deprecated Kept for legacy compatibility only. Prefer drawCleanSplitDivider() in Group B Ultra-Clean episodes.
 * Crisp horizontal divider bar for SPLIT_VISION comparisons (e.g., HUMAN VIEW vs DOG VIEW).
 */
export function drawVisionSplitDivider(ctx, y, opts = {}) {
  const {
    w = 1080,
    label = 'VS',
    barColor = EN_PET_PALETTE.INK,
    barHeight = 8,
    badgeBg = EN_PET_PALETTE.HONEY,
    badgeColor = EN_PET_PALETTE.INK,
    font = '700 34px Kanit',
    topTag = null,
    bottomTag = null,
  } = opts;

  ctx.save();
  ctx.fillStyle = barColor;
  ctx.fillRect(0, y - barHeight * 0.5, w, barHeight);

  if (topTag) {
    drawMinimalPill(ctx, 200, y - 54, topTag.text, {
      h: 52,
      fill: topTag.fill ?? EN_PET_PALETTE.CREAM,
      textColor: topTag.color ?? EN_PET_PALETTE.INK,
      font: '700 28px Kanit',
      padX: 24,
      shadowOffset: 3,
    });
  }
  if (bottomTag) {
    drawMinimalPill(ctx, 200, y + 54, bottomTag.text, {
      h: 52,
      fill: bottomTag.fill ?? EN_PET_PALETTE.SKY_TOY,
      textColor: bottomTag.color ?? EN_PET_PALETTE.INK,
      font: '700 28px Kanit',
      padX: 24,
      shadowOffset: 3,
    });
  }

  if (label) {
    drawMinimalPill(ctx, w * 0.5, y, label, {
      h: 58,
      fill: badgeBg,
      textColor: badgeColor,
      font,
      padX: 28,
      lw: 4,
      shadowOffset: 4,
    });
  }
  ctx.restore();
}

// =========================================================================
// Group B Ultra-Clean Full-Frame Cartoon Helpers (<= 0.5s glanceable)
// =========================================================================

/**
 * Rhythmic pulsed burst envelope (0..1) with smooth ramp in/out so trembling/shivering
 * characters pulse naturally instead of vibrating nonstop (qa_gates.md #37).
 */
export function shiverEnv(t, period = 1.25, duty = 0.40) {
  const safeP = Math.max(0.05, period);
  const ph = (((t / safeP) % 1) + 1) % 1;
  if (ph >= duty) return 0;
  const edge = Math.min(0.08, duty * 0.35);
  if (ph < edge) return ph / edge;
  if (ph > duty - edge) return Math.max(0, (duty - ph) / edge);
  return 1;
}

/**
 * Crisp circular icon-only corner badge (zero text, <= 0.5s glanceable).
 * Optional top-right sub-badge via opts.status: 'ok' (green ✓) | 'bad' (red ✗) | null.
 */
export function drawCornerBadge(ctx, cx, cy, r = CLEAN_EN_PET_RULES.cornerBadgeR, drawIconFn = null, opts = {}) {
  const {
    fill = EN_PET_PALETTE.CREAM,
    ringColor = EN_PET_PALETTE.MEADOW,
    stroke = EN_PET_PALETTE.INK,
    lw = 4.5,
    ringW = 8.5,
    shadowOffset = 4,
    shadowColor = 'rgba(31, 28, 26, 0.16)',
    status = null,
    scale = 1,
    alpha = 1,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (shadowOffset > 0) {
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.arc(shadowOffset, shadowOffset, r + ringW * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  if (ringW > 0) {
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = ringW;
    ctx.beginPath();
    ctx.arc(0, 0, r - ringW * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, r + ringW * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (typeof drawIconFn === 'function') {
    drawIconFn(ctx, r * 0.62, { ink: stroke });
  }

  if (status === 'ok' || status === 'bad') {
    const sr = Math.max(18, r * 0.32);
    const sx = r * 0.68;
    const sy = -r * 0.66;
    ctx.fillStyle = status === 'ok' ? '#2F8F6B' : EN_PET_PALETTE.BERRY;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = EN_PET_PALETTE.CREAM;
    ctx.lineWidth = Math.max(4.5, sr * 0.25);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (status === 'ok') {
      ctx.moveTo(sx - sr * 0.40, sy + sr * 0.05);
      ctx.lineTo(sx - sr * 0.10, sy + sr * 0.35);
      ctx.lineTo(sx + sr * 0.44, sy - sr * 0.28);
    } else {
      ctx.moveTo(sx - sr * 0.32, sy - sr * 0.32);
      ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32);
      ctx.moveTo(sx + sr * 0.32, sy - sr * 0.32);
      ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Clean Group B horizontal divider for SPLIT_VISION comparisons:
 * crisp bar + compact center VS medallion ONLY (no verbose topTag/bottomTag text pills).
 */
export function drawCleanSplitDivider(ctx, y, opts = {}) {
  const {
    w = 1080,
    label = 'VS',
    barColor = EN_PET_PALETTE.INK,
    barHeight = 8,
    badgeBg = EN_PET_PALETTE.HONEY,
    badgeColor = EN_PET_PALETTE.INK,
    badgeR = 38,
    font = '700 32px Kanit',
    lw = 4.5,
  } = opts;

  ctx.save();
  ctx.fillStyle = barColor;
  ctx.fillRect(0, y - barHeight * 0.5, w, barHeight);

  if (label) {
    ctx.fillStyle = 'rgba(31, 28, 26, 0.18)';
    ctx.beginPath();
    ctx.arc(w * 0.5 + 3, y + 3, badgeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = badgeBg;
    ctx.strokeStyle = barColor;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(w * 0.5, y, badgeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = font;
    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w * 0.5, y + 2);
  }
  ctx.restore();
}

/**
 * <= 0.5s glanceable floating stamp (e.g. 'STOP', '✗', '✓', 'NO!') — bold inked text, zero bulky card box.
 */
export function drawGlanceStamp(ctx, cx, cy, text, opts = {}) {
  const {
    rot = -0.08,
    scale = 1,
    alpha = 1,
    font = '700 66px Kanit',
    fill = EN_PET_PALETTE.BERRY,
    stroke = EN_PET_PALETTE.CREAM,
    outerStroke = EN_PET_PALETTE.INK,
    lw = 13,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (outerStroke && lw > 0) {
    ctx.strokeStyle = outerStroke;
    ctx.lineWidth = lw + 8;
    ctx.strokeText(text, 0, 0);
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/**
 * Pure Canvas 2D vector icon: stylized human eye (centered at 0,0; fits within radius r).
 */
export function drawHumanEyeIcon(ctx, r = 44, opts = {}) {
  const {
    ink = EN_PET_PALETTE.INK,
    irisColor = EN_PET_PALETTE.TEAL_VET,
    sclera = '#FFFFFF',
    lw = Math.max(3.5, r * 0.10),
  } = opts;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-r * 0.96, 0);
  ctx.quadraticCurveTo(0, -r * 0.96, r * 0.96, 0);
  ctx.quadraticCurveTo(0, r * 0.96, -r * 0.96, 0);
  ctx.closePath();
  ctx.fillStyle = sclera;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.72;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.14, -r * 0.14, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Pure Canvas 2D vector icon: stylized paw print (centered at 0,0; fits within radius r).
 */
export function drawPetPawIcon(ctx, r = 44, opts = {}) {
  const {
    ink = EN_PET_PALETTE.INK,
    fill = EN_PET_PALETTE.APRICOT,
    lw = Math.max(3.2, r * 0.085),
  } = opts;

  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.ellipse(0, r * 0.26, r * 0.48, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const toes = [
    [-0.56, -0.14, 0.18, 0.23, -0.35],
    [-0.22, -0.46, 0.19, 0.25, -0.12],
    [0.22, -0.46, 0.19, 0.25, 0.12],
    [0.56, -0.14, 0.18, 0.23, 0.35],
  ];
  for (const [tx, ty, rx, ry, rot] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx * r, ty * r, rx * r, ry * r, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
