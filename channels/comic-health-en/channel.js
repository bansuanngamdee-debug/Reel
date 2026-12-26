// Channel-specific 20% overrides for 'comic-health-en' (Comic Health - Eng).
// Import inside episode film.js with:
//   import { CHANNEL_ID, EN_PALETTE, EN_FORMATS, EN_HOOK_STYLE, drawMinimalCard, drawMinimalPill } from '/channel/channel.js';
export const CHANNEL_ID = 'comic-health-en';

export const EN_PALETTE = {
  INK: '#1F1C1A',
  PAPER: '#F6F2EA',
  CREAM: '#FFFDF8',
  SAGE: '#C8DBC9',
  OCHRE: '#E9CF97',
  CORAL: '#E8A695',
  GOLD: '#FFD84D',
  ALERT: '#E64833',
  EMERALD: '#2F8F6B',
  COBALT: '#3D72A4',
  SLATE: '#2B303A',
};

export const EN_FORMATS = {
  ORGAN_DRAMA: 'organ_drama',
  TIMELINE: 'timeline',
  SPLIT_TEST: 'split_test',
  ORGAN_COURT: 'organ_court',
  BODY_RPG: 'body_rpg',
  MYTH_BUSTER: 'myth_buster',
  BODY_MYSTERY: 'body_mystery',
  POV_24H: 'pov_24h',
  SURVIVAL_COUNTDOWN: 'survival_countdown',
};

export const SURVIVAL_TONES = {
  EMERGENCY: 'tone_a_emergency',
  EVERYDAY: 'tone_b_everyday',
};

export const EN_HOOK_STYLE = {
  y: 348,
  maxW: 860,
  size: 54,
  tagSize: 38,
  ink: EN_PALETTE.INK,
  bg: EN_PALETTE.CREAM,
  textColor: EN_PALETTE.INK,
  tagBg: EN_PALETTE.ALERT,
  tagColor: EN_PALETTE.CREAM,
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
 * Clean minimalist Western editorial card: single-weight ink border, flat offset shadow, generous radius.
 */
export function drawMinimalCard(ctx, x, y, w, h, r = 24, opts = {}) {
  const {
    fill = EN_PALETTE.CREAM,
    stroke = EN_PALETTE.INK,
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
 * Clean minimalist Western pill badge with centered uppercase/label typography.
 */
export function drawMinimalPill(ctx, cx, cy, label, opts = {}) {
  const {
    w = null,
    h = 68,
    fill = EN_PALETTE.INK,
    textColor = EN_PALETTE.CREAM,
    stroke = EN_PALETTE.INK,
    lw = 4,
    font = '700 38px Kanit',
    padX = 36,
    shadowOffset = 4,
    shadowColor = 'rgba(31, 28, 26, 0.14)',
  } = opts;

  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  const pw = w ?? Math.max(h * 1.8, tw + padX * 2);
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
