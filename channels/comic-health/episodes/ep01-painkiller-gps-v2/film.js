// Episode #1 v2 (Director-Grade Revision — Real Pharmacy Interior, Motivated Camera, Local Shiver, Synced Giant Progressive Cards, Locked Tripod Act 3, Loop)
// "ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน?"
import {
  W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash,
  loadFonts, loadAssets, loadJson, getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import { HEALTH_PALETTE, HEALTH_HOOK_STYLE } from '/channel/channel.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash, samplePolyline,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = HEALTH_PALETTE.INK;
const PAPER = HEALTH_PALETTE.PAPER;
const CREAM = '#FFFDF7';
const SAGE = HEALTH_PALETTE.SAGE;
const EMERALD = HEALTH_PALETTE.EMERALD;
const OCHRE = HEALTH_PALETTE.OCHRE;
const CORAL = HEALTH_PALETTE.CORAL;
const RED_ALERT = HEALTH_PALETTE.ALERT;
const GOLD = HEALTH_PALETTE.GOLD;

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  pharmacyStandBg: '/channel-assets/pharmacy_interior_standing.png',
  pharmacyBg: '/channel-assets/pharmacy_counter.png',
  pharmacyFg: '/channel-assets/pharmacy_counter_fg.png',
  guyKneePain: '/episode/assets/guy_knee_pain.png',
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  vesselBg: '/style-assets/organs/blood_vessel_cutaway.png',
  kneeCutout: '/style-assets/organs/knee_joint_cutout.png',
  capsule: '/episode/assets/capsule.png',
  drugOrb: '/episode/assets/drug_orb.png',
  doctor: '/style-assets/cast/doctor.png',
  mainGuy: '/style-assets/cast/main_guy.png',
});

const DUR = Number(timing.dur || 53);

function lineById(id) {
  const found = (timing.lines || []).find((l) => l.id === id);
  if (found) return found;
  return { id, t0: 0, t1: 0, dur: 0, speaker: '' };
}

function inLine(t, id) {
  const l = lineById(id);
  return t >= l.t0 - 0.04 && t <= l.t1 + 0.04;
}

const L01 = lineById('L01');
const L02 = lineById('L02');
const L03 = lineById('L03');
const L04 = lineById('L04');
const L05 = lineById('L05');
const L06 = lineById('L06');
const L07 = lineById('L07');
const L08 = lineById('L08');
const L09 = lineById('L09');
const L10 = lineById('L10');
const L11 = lineById('L11');
const L12 = lineById('L12');
const L13 = lineById('L13');
const L14 = lineById('L14');

// Scene & beat cutpoints derived strictly from dialogue_timing.json
const T_DIVE0 = L01.t1 + 0.04;
const T_S1 = Math.max(T_DIVE0 + 0.36, L02.t0 - 0.04);
const T_S2 = (L04.t1 + L05.t0) * 0.5;
const T_S3 = (L07.t1 + L08.t0) * 0.5;
const T_S4 = (L11.t1 + L12.t0) * 0.5;

const T_DISSOLVE0 = L04.t1 - 0.20;
const T_DISSOLVE1 = Math.max(T_DISSOLVE0 + 0.44, T_S2 - 0.02);
const T_DISSOLVE_MID = (T_DISSOLVE0 + T_DISSOLVE1) * 0.5;

const T_BLOCK0 = L09.t1 - 0.08;
const T_BLOCK1 = Math.min(L10.t0 - 0.02, T_BLOCK0 + 0.40);
const T_BLOCK_MID = (T_BLOCK0 + T_BLOCK1) * 0.5;

// Exact faster-whisper word timestamps inside L12 & L13 for progressive 1-by-1 card sync
const T_GPS = L12.t0 + 1.12;
const T_BLOOD = L12.t0 + 2.58;
const T_SWITCH = L12.t0 + 4.06;

const T_OVERDOSE = L13.t0 + 1.40;
const T_MEAL = L13.t0 + 3.06;
const T_ORGANS = L13.t0 + 4.02;

// Calibrated anchor for orange-tee guy_knee_pain.png (864x1152) — mouth centered cleanly inside peach cheek skin
const GUY_KNEE_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.436,
  eyeMidV: 0.206,
  eyeGapU: 0.076,
  eyeRxU: 0.0155,
  eyeRyU: 0.0145,
  browYU: -0.029,
  browWU: 0.020,
  browThick: 1.32,
  mouthXU: 0.008,
  mouthYU: 0.064,
  mouthScale: 0.64,
  lwU: 0.0042,
};

function bgPoint(u, v, scale = 1.05, dx = 0, dy = 0) {
  const dw = W * scale;
  const dh = H * scale;
  const ox = (W - dw) * 0.5 + dx;
  const oy = (H - dh) * 0.5 + dy;
  return [ox + u * dw, oy + v * dh];
}

// ---------- Hand-inked Canvas 2D helpers (ZERO emojis!) ----------
function drawInkRoundedRect(ctx, x, y, w, h, r, fill, lw = 5, stroke = INK) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.translate(1.5, 1.0);
  ctx.globalAlpha *= 0.25;
  ctx.lineWidth = lw * 0.68;
  ctx.stroke();
  ctx.restore();
}

function drawCapsuleHero(ctx, cx, cy, size, opts = {}) {
  const {
    rot = 0, sx = 1, sy = 1, expr = 'happy', mouth = 0, lookAt = null, t = 0, seed = 1, alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(imgs.capsule, -size * 0.5, -size * 0.5, size, size);
  const faceLocalY = (0.335 - 0.5) * size;
  drawCartoonFace(ctx, {
    x: 0,
    y: faceLocalY,
    scale: size / 560,
    rot: 0,
    mode: 'organ',
    expr,
    mouth,
    lookAt: lookAt ? [
      (lookAt[0] - cx) * Math.cos(-rot) - (lookAt[1] - cy) * Math.sin(-rot),
      ((lookAt[0] - cx) * Math.sin(-rot) + (lookAt[1] - cy) * Math.cos(-rot)) - faceLocalY,
    ] : null,
    t,
    seed,
    eyeGap: 48,
    eyeRx: 17,
    eyeRy: 20,
    mouthY: 42,
    browY: -36,
    browW: 20,
    mouthScale: 0.74,
    ink: INK,
    lw: 4.5,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: true,
  });
  ctx.restore();
}

function drawOrbHero(ctx, cx, cy, size, opts = {}) {
  const {
    rot = 0, sx = 1, sy = 1, expr = 'happy', mouth = 0, lookAt = null, t = 0, seed = 2, alpha = 1, withFace = true, lidColor = '#E7B657',
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(imgs.drugOrb, -size * 0.5, -size * 0.5, size, size);
  if (withFace) {
    const faceLocalY = (0.445 - 0.5) * size;
    drawCartoonFace(ctx, {
      x: 0,
      y: faceLocalY,
      scale: size / 360,
      rot: 0,
      mode: 'organ',
      expr,
      mouth,
      lookAt: lookAt ? [
        (lookAt[0] - cx) * Math.cos(-rot) - (lookAt[1] - cy) * Math.sin(-rot),
        ((lookAt[0] - cx) * Math.sin(-rot) + (lookAt[1] - cy) * Math.cos(-rot)) - faceLocalY,
      ] : null,
      t,
      seed,
      eyeGap: 66,
      eyeRx: 24,
      eyeRy: 28,
      mouthY: 56,
      browY: -38,
      browW: 24,
      mouthScale: 0.88,
      ink: INK,
      lw: 4.6,
      inkStyle: 'hand_inked',
      eyeStyle: 'sclera',
      blush: expr !== 'resigned',
      lidColor,
    });
  }
  ctx.restore();
}

function drawSignpost(ctx, x, y, label, dir = 'right', rot = 0, popP = 1, accentColor = SAGE) {
  const p = clamp(popP, 0, 1);
  if (p <= 0.005) return;

  const poleH = 138;
  const sY = back(p, 2.2);
  const sX = lerp(0.55, 1.0, eo(p));
  const wobRot = rot + (1 - eo(p)) * (dir === 'left' ? -0.18 : 0.18);

  ctx.save();
  ctx.translate(x, y + poleH);
  ctx.scale(sX, sY);
  ctx.rotate(wobRot);

  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#A88255';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  const pTop = -poleH - 58;
  ctx.beginPath();
  ctx.roundRect(-9, pTop, 18, poleH + 60, [9, 9, 4, 4]);
  ctx.fillStyle = '#C99A63';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#AE7F4B';
  ctx.fillRect(1, pTop, 9, poleH + 62);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, pTop - 2, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#D9B17A';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  ctx.save();
  ctx.translate(0, -poleH);
  ctx.font = '700 46px Kanit';
  const tw = ctx.measureText(label).width;
  const bw = Math.max(175, tw + 74);
  const bh = 82;

  const boardPath = () => {
    ctx.beginPath();
    if (dir === 'right') {
      ctx.moveTo(-bw * 0.5, -bh * 0.5);
      ctx.lineTo(bw * 0.5 - 26, -bh * 0.5);
      ctx.lineTo(bw * 0.5 + 22, 0);
      ctx.lineTo(bw * 0.5 - 26, bh * 0.5);
      ctx.lineTo(-bw * 0.5, bh * 0.5);
    } else if (dir === 'left') {
      ctx.moveTo(bw * 0.5, -bh * 0.5);
      ctx.lineTo(-bw * 0.5 + 26, -bh * 0.5);
      ctx.lineTo(-bw * 0.5 - 22, 0);
      ctx.lineTo(-bw * 0.5 + 26, bh * 0.5);
      ctx.lineTo(bw * 0.5, bh * 0.5);
    } else {
      ctx.moveTo(-bw * 0.5, bh * 0.5);
      ctx.lineTo(-bw * 0.5, -bh * 0.5 + 18);
      ctx.lineTo(0, -bh * 0.5 - 26);
      ctx.lineTo(bw * 0.5, -bh * 0.5 + 18);
      ctx.lineTo(bw * 0.5, bh * 0.5);
    }
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(5, 7);
  boardPath();
  ctx.fillStyle = 'rgba(31, 28, 26, 0.22)';
  ctx.fill();
  ctx.restore();

  boardPath();
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = accentColor;
  if (dir === 'right') ctx.fillRect(bw * 0.5 - 38, -bh * 0.5, 65, bh);
  else if (dir === 'left') ctx.fillRect(-bw * 0.5 - 27, -bh * 0.5, 65, bh);
  else ctx.fillRect(-bw * 0.5, -bh * 0.5 - 28, bw, 46);
  ctx.restore();

  boardPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tx = dir === 'right' ? -10 : (dir === 'left' ? 10 : 0);
  const ty = dir === 'up' ? 8 : 2;
  ctx.fillText(label, tx, ty);
  ctx.restore();

  ctx.restore();
}

function drawShieldPlug(ctx, x, y, r, rot = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = CREAM;
  const w = r * 0.34;
  const h = r * 1.15;
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  ctx.fillRect(-h * 0.5, -w * 0.5, h, w);
  ctx.restore();
}

function drawAlarmBell(ctx, x, y, isOff, t, popScale = 1) {
  ctx.save();
  ctx.translate(x, y);
  const ring = isOff ? 0 : Math.sin(t * 36) * 0.14;
  ctx.rotate(ring);
  ctx.scale(popScale, popScale);

  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.fillStyle = isOff ? SAGE : '#FADAD4';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  ctx.fillStyle = isOff ? '#88A68A' : RED_ALERT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, -10, 32, Math.PI, 0, false);
  ctx.lineTo(40, 22);
  ctx.lineTo(-40, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 29, 10, 0, Math.PI);
  ctx.fillStyle = OCHRE;
  ctx.fill();
  ctx.stroke();

  if (isOff) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -38);
    ctx.lineTo(42, 38);
    ctx.stroke();

    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-42, -38);
    ctx.lineTo(42, 38);
    ctx.stroke();
  } else {
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const pulse = (Math.sin(t * 18) + 1) * 0.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * 24, -12, 36 + pulse * 14, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.5 : Math.PI + 0.5);
      ctx.stroke();
    }
  }

  drawInkRoundedRect(ctx, -122, 60, 244, 52, 26, isOff ? GOLD : RED_ALERT, 4.5);
  ctx.fillStyle = isOff ? INK : CREAM;
  ctx.font = '700 28px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isOff ? 'ปิดสัญญาณแล้ว!' : 'สัญญาณปวด!', 0, 86);
  ctx.restore();
}

// Vector icons for Act 3 large progressive cards
function drawIconPill(ctx, cx, cy, r = 56) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.45);
  const w = r * 1.1;
  const h = r * 2.1;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, w * 0.5);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = RED_ALERT;
  ctx.fillRect(-w * 0.6, -h * 0.6, w * 1.2, h * 0.6);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();
  ctx.restore();
}

function drawIconBlood(ctx, cx, cy, r = 54) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.bezierCurveTo(r * 0.95, -r * 0.1, r * 0.95, r * 0.95, 0, r * 0.95);
  ctx.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.95, -r * 0.1, 0, -r * 1.15);
  ctx.closePath();
  ctx.fillStyle = RED_ALERT;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,253,247,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, r * 0.15, r * 0.15, r * 0.30, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIconBellOff(ctx, cx, cy, r = 58) {
  const sw = Math.max(5, r * 0.12);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = SAGE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = sw;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, -5, r * 0.72, Math.PI, 0, false);
  ctx.lineTo(r * 0.92, r * 0.56);
  ctx.lineTo(-r * 0.92, r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, r * 0.72, r * 0.25, 0, Math.PI);
  ctx.fillStyle = OCHRE;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = Math.max(7, r * 0.17);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, -r * 0.72);
  ctx.lineTo(r * 0.85, r * 0.72);
  ctx.stroke();
  ctx.restore();
}

function drawIconNoOverdose(ctx, cx, cy, r = 58) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.save();
  ctx.rotate(-0.55);
  const w = r * 0.62;
  const h = r * 1.18;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, w * 0.5);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = RED_ALERT;
  ctx.fillRect(-w * 0.6, -h * 0.6, w * 1.2, h * 0.6);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.60, -r * 0.60);
  ctx.lineTo(r * 0.60, r * 0.60);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88 + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawIconAfterMeal(ctx, cx, cy, r = 58) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#C99A63';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.36);
  ctx.lineTo(r * 0.78, -r * 0.84);
  ctx.moveTo(-r * 0.05, -r * 0.26);
  ctx.lineTo(r * 0.84, -r * 0.56);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.36);
  ctx.lineTo(r * 0.78, -r * 0.84);
  ctx.moveTo(-r * 0.05, -r * 0.26);
  ctx.lineTo(r * 0.84, -r * 0.56);
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, 0);
  ctx.bezierCurveTo(-r * 0.66, -r * 0.62, r * 0.66, -r * 0.62, r * 0.74, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = SAGE;
  ctx.beginPath();
  ctx.roundRect(-r * 0.34, r * 0.52, r * 0.68, r * 0.20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-r * 0.84, 0);
  ctx.lineTo(r * 0.84, 0);
  ctx.quadraticCurveTo(r * 0.78, r * 0.58, 0, r * 0.60);
  ctx.quadraticCurveTo(-r * 0.78, r * 0.58, -r * 0.84, 0);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SAGE;
  ctx.fillRect(-r * 0.90, 0, r * 1.80, r * 0.20);
  ctx.restore();
  ctx.stroke();

  const bx = r * 0.58;
  const by = r * 0.44;
  const br = r * 0.36;
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fillStyle = EMERALD;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(bx - br * 0.42, by + br * 0.04);
  ctx.lineTo(bx - br * 0.08, by + br * 0.36);
  ctx.lineTo(bx + br * 0.46, by - br * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawIconOrganShield(ctx, cx, cy, r = 58) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = SAGE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.90);
  ctx.lineTo(r * 0.78, -r * 0.56);
  ctx.quadraticCurveTo(r * 0.74, r * 0.34, 0, r * 0.92);
  ctx.quadraticCurveTo(-r * 0.74, r * 0.34, -r * 0.78, -r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const cw = r * 0.30;
  const ch = r * 0.86;
  ctx.fillStyle = RED_ALERT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-cw * 0.5, -ch * 0.5); ctx.lineTo(cw * 0.5, -ch * 0.5);
  ctx.lineTo(cw * 0.5, -cw * 0.5); ctx.lineTo(ch * 0.5, -cw * 0.5);
  ctx.lineTo(ch * 0.5, cw * 0.5); ctx.lineTo(cw * 0.5, cw * 0.5);
  ctx.lineTo(cw * 0.5, ch * 0.5); ctx.lineTo(-cw * 0.5, ch * 0.5);
  ctx.lineTo(-cw * 0.5, cw * 0.5); ctx.lineTo(-ch * 0.5, cw * 0.5);
  ctx.lineTo(-ch * 0.5, -cw * 0.5); ctx.lineTo(-cw * 0.5, -cw * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDiveSpeedLines(ctx, p, cx, cy) {
  if (p <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp(p * 0.9, 0, 0.85);
  ctx.strokeStyle = CREAM;
  ctx.lineCap = 'round';
  const count = 24;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + p * 0.12;
    const r0 = lerp(420, 150, p) + (i % 3) * 42;
    const r1 = r0 + 260 + p * 220;
    ctx.lineWidth = 4 + (i % 3) * 2.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPainSparks(ctx, cx, cy, t) {
  ctx.save();
  const pulse = (Math.sin(t * 20) + 1) * 0.5;
  for (let i = 0; i < 2; i++) {
    const ph = ((t * 2.4 + i * 0.5) % 1);
    ctx.globalAlpha = (1 - ph) * 0.65;
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 6 * (1 - ph * 0.4);
    ctx.beginPath();
    ctx.arc(cx, cy, 48 + ph * 105, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const angles = [-2.55, -2.05, 2.35, 2.85];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i] + Math.sin(t * 16 + i) * 0.08;
    const len = 58 + pulse * 24;
    const x0 = cx + Math.cos(a) * 46;
    const y0 = cy + Math.sin(a) * 46;
    const x1 = cx + Math.cos(a) * (46 + len * 0.48) + Math.sin(a) * 14;
    const y1 = cy + Math.sin(a) * (46 + len * 0.48) - Math.cos(a) * 14;
    const x2 = cx + Math.cos(a) * (46 + len);
    const y2 = cy + Math.sin(a) * (46 + len);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- SCENE 0: STANDING IN REAL PERSPECTIVE THAI PHARMACY ----------
function renderColdOpen(t) {
  const guyM = getMouthLevel(lipsync, 'main_guy', t);
  const diveP = seg(t, T_DIVE0, T_S1);

  // Camera locked steady throughout L01 -> ONE motivated Whip-Zoom Dive into stomach!
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.0, x: 540, y: 960, shakeAmp: 0 },
    { t: T_DIVE0, zoom: 1.0, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: T_S1, zoom: 2.40, x: 530, y: 940, shakeAmp: 0, ease: 'ei' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    // Real 1-point perspective standing pharmacy interior (NO fake floor, NO floating counter!)
    drawBgCover(ctx, imgs.pharmacyStandBg, { scale: 1.0 });

    // Natural human-scale placement in foreground oak floor aisle (~880px height matching shelf perspective!)
    const guyH = 880;
    const guyW = guyH * (imgs.guyKneePain.naturalWidth / imgs.guyKneePain.naturalHeight);
    const guyBaseX = 195;
    const guyBaseY = 740;

    // Grounded contact shadows: soft connecting cast shadow + TWO crisp individual shoe sole shadows!
    const lShoeX = guyBaseX + 0.438 * guyW;
    const lShoeY = guyBaseY + 0.904 * guyH;
    const rShoeX = guyBaseX + 0.656 * guyW;
    const rShoeY = guyBaseY + 0.925 * guyH;
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.14)';
    ctx.beginPath();
    ctx.ellipse((lShoeX + rShoeX) * 0.5, (lShoeY + rShoeY) * 0.5 + 4, 132, 23, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.30)';
    ctx.beginPath();
    ctx.ellipse(lShoeX, lShoeY, 60, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(rShoeX, rShoeY, 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Local pain shiver ONLY on พี่เอก (room stays 100% still!)
    const guyJitterX = t < 1.05 ? Math.sin(t * 42) * 3.0 * (1 - t / 1.05) : 0;
    const guyRect = { x: guyBaseX + guyJitterX, y: guyBaseY, w: guyW, h: guyH };

    const kneeX = guyRect.x + 0.415 * guyRect.w;
    const kneeY = guyRect.y + 0.625 * guyRect.h;
    const pillX = guyRect.x + 0.297 * guyRect.w;
    const pillY = guyRect.y + 0.281 * guyRect.h;

    drawPainSparks(ctx, kneeX, kneeY, t);

    const sq = drawSpeechSquash(guyM, 0.022);
    ctx.save();
    const pivX = guyRect.x + guyRect.w * 0.5;
    const pivY = guyRect.y + guyRect.h * 0.92;
    ctx.translate(pivX, pivY);
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-pivX, -pivY);
    ctx.drawImage(imgs.guyKneePain, guyRect.x, guyRect.y, guyRect.w, guyRect.h);

    const guyExpr = t < 1.15 ? 'pain' : 'confused';
    drawAnchoredFace(ctx, guyRect, GUY_KNEE_ANCHOR, {
      expr: guyExpr,
      mouth: guyM,
      lookAt: [pillX, pillY],
      t,
      seed: 12,
    });
    ctx.restore();

    const pPulse = 28 + Math.sin(t * 14) * 6;
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(pillX, pillY, pPulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  if (diveP > 0.01) {
    drawDiveSpeedLines(ctx, diveP, W * 0.5, H * 0.44);
    ctx.save();
    ctx.fillStyle = CORAL;
    ctx.globalAlpha = ei(clamp((diveP - 0.55) / 0.45, 0, 1)) * 0.85;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ---------- SCENE 1: STOMACH CUTAWAY (Motivated Shot-Reverse-Shot, ZERO frame shake!) ----------
function renderStomach(t) {
  const s = 1.05;
  const stomM = getMouthLevel(lipsync, 'stomach', t);
  const capM = getMouthLevel(lipsync, 'capsule', t);
  const lt = t - T_S1;

  const [esoX] = bgPoint(0.412, 0.225, s);
  const [stX, stY] = bgPoint(0.645, 0.425, s);
  const [poolX, poolY] = bgPoint(0.50, 0.615, s);

  const dropP = seg(lt, 0.0, 0.36);
  const capBaseX = lerp(esoX + 4, poolX - 55, eio(dropP));
  let capY;
  let capRot = 0;
  if (lt < 0.36) {
    capY = lerp(-120, poolY - 68, ei(dropP));
    capRot = lerp(-0.18, 0.06, dropP);
  } else {
    const bt = lt - 0.36;
    const bounce = Math.abs(Math.sin(bt * 11)) * Math.exp(-bt * 4.8) * 62;
    const bob = Math.sin(t * 3.1) * 8;
    capY = poolY - 68 - bounce + bob;
    capRot = Math.sin(t * 2.4) * 0.05;
  }

  // Local panic shiver ONLY on capsule during L04 (stomach wall stays rock-steady!)
  const capPanicX = t >= L04.t0 && t < T_DISSOLVE_MID ? Math.sin(t * 48) * 4.5 : 0;
  const capX = capBaseX + capPanicX;
  const capRestY = poolY - 68;

  // Strictly motivated Shot-Reverse-Shot: Wide -> CU Capsule -> Tighter Zoom-In CU Stomach (1.65x) -> Wide!
  const cam = evalCameraTrack([
    { t: T_S1, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: L02.t0 - 0.05, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: L02.t0 + 0.26, zoom: 1.38, x: capBaseX + 15, y: capRestY - 25, shakeAmp: 0, ease: 'eo' },
    { t: L02.t1, zoom: 1.38, x: capBaseX + 15, y: capRestY - 25, shakeAmp: 0, ease: 'linear' },
    { t: L03.t0 + 0.24, zoom: 1.65, x: stX - 10, y: stY + 15, shakeAmp: 0, ease: 'eo' },
    { t: L03.t1, zoom: 1.65, x: stX - 10, y: stY + 15, shakeAmp: 0, ease: 'linear' },
    { t: L04.t0 + 0.26, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'eo' },
    { t: T_S2, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.stomachBg, { scale: s });

    if (lt >= 0.34 && lt < 1.05) {
      const u = seg(lt, 0.34, 1.05);
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const speed = 70 + (i * 29) % 100;
        const dx = dir * speed * u;
        const dy = -120 * Math.sin(u * Math.PI) + 40 * u;
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.85;
        ctx.fillStyle = '#E5DFB8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(capBaseX + dir * 42 + dx, poolY + 42 + dy, 9 + (i % 3) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (t >= L03.t0 - 0.15 && t <= T_S2) {
      const bEnv = t < T_DISSOLVE0 ? ss(seg(t, L03.t0 - 0.15, L03.t0 + 0.2)) : 1 - seg(t, T_DISSOLVE0, T_S2);
      for (let i = 0; i < 10; i++) {
        const cyc = ((t * (0.95 + (i % 3) * 0.25) + i * 0.37) % 1);
        const bx = capBaseX + (hash(i * 19) - 0.5) * 260;
        const by = poolY + 95 - cyc * 280;
        const br = 12 + (i % 4) * 7;
        ctx.save();
        ctx.globalAlpha = bEnv * Math.sin(cyc * Math.PI) * 0.85;
        ctx.fillStyle = '#E2E9C7';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    let stExpr = 'confused';
    if (t >= L03.t0 - 0.04 && t < L04.t0) stExpr = 'angry';
    else if (t >= L04.t0) stExpr = 'smirk';

    drawCartoonFace(ctx, {
      x: stX,
      y: stY,
      scale: 1.08,
      rot: -0.05,
      mode: 'organ',
      expr: stExpr,
      mouth: stomM,
      lookAt: [capX, capY - 25],
      t,
      seed: 11,
      eyeGap: 88,
      eyeRx: 26,
      eyeRy: 30,
      mouthY: 64,
      browY: -44,
      browW: 26,
      ink: INK,
      lw: 4.8,
      inkStyle: 'hand_inked',
      eyeStyle: 'sclera',
      blush: true,
    });

    if (t < T_DISSOLVE_MID) {
      let capExpr = 'happy';
      if (t >= L03.t0 && t < L04.t0) capExpr = 'confused';
      else if (t >= L04.t0) capExpr = 'shock';

      const sq = drawSpeechSquash(capM, 0.06);
      drawCapsuleHero(ctx, capX, capY, 455, {
        rot: capRot,
        sx: sq.sx,
        sy: sq.sy,
        expr: capExpr,
        mouth: capM,
        lookAt: [stX, stY],
        t,
        seed: 21,
      });

      if (t >= L04.t0 - 0.05) {
        drawShockLines(ctx, capX, capY - 62, t, { radius: 138, count: 10, len: 30, color: INK, lw: 5 });
      }
    } else {
      const dp = seg(t, T_DISSOLVE_MID, T_S2);
      const offsets = [
        [-115, 25, 132, 0.0],
        [-30, -35, 165, 0.3],
        [75, 18, 126, 0.6],
        [-80, 95, 108, 0.9],
        [45, 108, 118, 1.2],
      ];
      for (let i = 0; i < offsets.length; i++) {
        const [ox, oy, sz, ph] = offsets[i];
        const driftY = eo(dp) * 145 + Math.sin(t * 3.8 + ph) * 12;
        const driftX = ox + Math.cos(t * 2.5 + ph) * 10;
        drawOrbHero(ctx, capBaseX + driftX, capY + oy + driftY, sz, {
          rot: Math.sin(t * 3 + ph) * 0.14,
          expr: i === 1 ? 'confused' : 'happy',
          mouth: i === 1 ? capM : 0,
          lookAt: [stX, stY],
          t,
          seed: 40 + i,
        });
      }
    }

    drawComicSmokeCloud(ctx, t, T_DISSOLVE0, T_DISSOLVE1, capBaseX, capY + 20, 1.08);
  });

  if (lt < 0.20) {
    ctx.save();
    ctx.fillStyle = CORAL;
    ctx.globalAlpha = (1 - eo(lt / 0.20)) * 0.72;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ---------- SCENE 2: BLOODSTREAM HIGHWAY (Steady Wide -> Motivated Close-Up on L07!) ----------
const MAIN_VESSEL_UV = [
  [0.34, 0.19],
  [0.54, 0.29],
  [0.64, 0.41],
  [0.60, 0.54],
  [0.45, 0.66],
  [0.29, 0.80],
  [0.20, 0.94],
];

function renderBloodstream(t) {
  const s = 1.06;
  const lt = t - T_S2;
  const dur = Math.max(0.1, T_S3 - T_S2);
  const orbM = getMouthLevel(lipsync, 'capsule', t);
  const isL05 = t < L06.t0 - 0.04;
  const isL06 = t >= L06.t0 - 0.04 && t < L07.t0 - 0.04;
  const T_PIVOT = L06.t1;
  const pivotP = ss(seg(t, T_PIVOT + 0.05, L07.t0 + 0.15));
  const isResigned = t >= T_PIVOT + 0.06;

  const curvePts = MAIN_VESSEL_UV.map(([u, v]) => bgPoint(u, v, s));
  const surfU = 0.14 + 0.52 * eio(clamp(lt / dur, 0, 1));
  const [rawX, rawY] = samplePolyline(curvePts, surfU);

  // Target hero center at L07 start so Close-Up locks steadily without drifting!
  const l07U = 0.14 + 0.52 * eio(clamp((L07.t0 + 0.45 - T_S2) / dur, 0, 1));
  const [l07RawX, l07RawY] = samplePolyline(curvePts, l07U);
  const cuX = clamp(l07RawX, 390, 690);
  const cuY = clamp(l07RawY, 760, 1140);

  // Frantic vibration strictly on hero ORB sprite during L05-L06 -> stops dead on pivot!
  const localWobX = (isL05 || isL06) ? Math.sin(t * 36) * 5.0 * (1 - pivotP) : 0;
  const hx = clamp(rawX, 260, 820) + localWobX;
  const bobAmp = lerp(10, 4, pivotP);
  const bobFreq = lerp(7.0, 2.0, pivotP);
  const rotAmp = lerp(0.13, 0.04, pivotP);
  const rotFreq = lerp(5.8, 1.8, pivotP);
  const hy = clamp(rawY, 560, 1200) + Math.sin(t * bobFreq) * bobAmp;
  const hRot = Math.sin(t * rotFreq) * rotAmp;

  // Clean Wide (L05-L06) -> motivated Close-Up starting right at pivot -> HELD STILL (zero shake, zero drift!)
  const cam = evalCameraTrack([
    { t: T_S2, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: T_PIVOT + 0.14, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: L07.t0 + 0.18, zoom: 1.36, x: cuX, y: cuY, shakeAmp: 0, ease: 'eo' },
    { t: T_S3, zoom: 1.36, x: cuX, y: cuY, shakeAmp: 0, ease: 'linear' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.vesselBg, { scale: s });

    // Plasma speed streaks smoothly decelerate from frantic (0.85) to sleepy (0.15) across pivot
    const streakSpeed = lerp(0.85, 0.15, pivotP);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 253, 247, ${lerp(0.55, 0.25, pivotP)})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const u0 = ((lt * streakSpeed + i * 0.13) % 1.0);
      const u1 = Math.min(1.0, u0 + lerp(0.09, 0.04, pivotP));
      const offX = (hash(i * 13) - 0.5) * 90;
      const offY = (hash(i * 29) - 0.5) * 40;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const [px, py] = samplePolyline(curvePts, lerp(u0, u1, k / 6));
        if (k === 0) ctx.moveTo(px + offX, py + offY);
        else ctx.lineTo(px + offX, py + offY);
      }
      ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < 3; i++) {
      const u = ((lt * 0.42 + i * 0.33) % 1.0);
      const [rx, ry] = samplePolyline(curvePts, u);
      const ox = Math.sin(i * 3.1) * 58;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.translate(rx + ox, ry);
      ctx.rotate(lt * 1.4 + i);
      ctx.fillStyle = '#D96D63';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B85049';
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSignpost(ctx, 855, 325, 'สมอง', 'up', 0.04, seg(lt, 0.06, 0.40), SAGE);
    drawSignpost(ctx, 205, 745, 'ฟัน', 'left', -0.04, seg(lt, 0.16, 0.50), OCHRE);
    drawSignpost(ctx, 855, 1185, 'หัวเข่า', 'right', 0.04, seg(lt, 0.26, 0.60), CORAL);

    if (t >= L06.t0 - 0.08) {
      const sp = seg(t, L06.t0 - 0.08, T_S3);
      const branches = [
        { tx: 695, ty: 205, sz: 106, sd: 51 },
        { tx: 145, ty: 880, sz: 102, sd: 52 },
        { tx: 980, ty: 1475, sz: 112, sd: 53 },
        { tx: 760, ty: 1620, sz: 98, sd: 54 },
      ];
      for (const b of branches) {
        const bx = lerp(hx, b.tx, eo(sp));
        const by = lerp(hy, b.ty, eo(sp)) + Math.sin(t * 5 + b.sd) * 12;
        drawOrbHero(ctx, bx, by, b.sz, {
          rot: sp * 1.4 * (b.sd % 2 === 0 ? 1 : -1),
          expr: 'happy',
          mouth: 0,
          t,
          seed: b.sd,
        });
      }
    }

    if (t >= L07.t0 + 0.18) {
      const tp = t - (L07.t0 + 0.18);
      for (let i = 0; i < 6; i++) {
        const dt = tp - i * 0.30;
        if (dt < 0 || dt > 1.45) continue;
        const ang = -2.2 + i * 0.85;
        const px = hx + Math.cos(ang) * dt * 230;
        const py = hy + Math.sin(ang) * dt * 175 + 170 * dt * dt;
        const al = clamp(1 - dt / 1.45, 0, 1);
        drawShieldPlug(ctx, px, py, 30, dt * 5, al);
      }
    }

    let orbExpr = 'shock';
    let lookTarget = [860, 1280];
    if (isL05) {
      orbExpr = 'shock';
      lookTarget = [840, 1340];
    } else if (isL06) {
      orbExpr = 'shock';
      lookTarget = Math.sin(t * 7.5) > 0 ? [845, 340] : [210, 795];
    } else {
      orbExpr = 'resigned';
      lookTarget = [hx + 18, hy + 130];
    }

    const sq = drawSpeechSquash(orbM, isResigned ? 0.032 : 0.060);
    drawOrbHero(ctx, hx, hy, 250, {
      rot: hRot,
      sx: sq.sx,
      sy: sq.sy,
      expr: orbExpr,
      mouth: orbM,
      lookAt: lookTarget,
      t,
      seed: 31,
      lidColor: '#E7B657',
    });

    if (isL05 || isL06) {
      drawShockLines(ctx, hx, hy, t, {
        radius: isL06 ? 136 : 132,
        count: 9,
        len: isL06 ? 32 : 28,
        color: INK,
        lw: 5,
      });
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 92, 118, 0.68)';
      ctx.lineWidth = 7.0;
      ctx.lineCap = 'round';
      ctx.globalAlpha = eo(pivotP);
      for (let i = 0; i < 3; i++) {
        const sx = hx + 76 + i * 22;
        const sy = hy - 124 + (i === 1 ? -10 : 0) + Math.sin(t * 3 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 44 + (i % 2) * 14);
        ctx.stroke();
      }
      // Crisp comic sigh breath puff expanding from orb's mouth on "เฮ้อ..."
      const sighAge = t - (L07.t0 - 0.04);
      if (sighAge >= 0 && sighAge < 0.98) {
        const u = sighAge / 0.98;
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.92;
        ctx.fillStyle = CREAM;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        const px = hx + 48 + u * 86;
        const py = hy + 46 - u * 22;
        ctx.beginPath();
        ctx.arc(px, py, 16 + u * 16, 0, Math.PI * 2);
        ctx.arc(px + 22, py - 9, 11 + u * 11, 0, Math.PI * 2);
        ctx.arc(px - 10, py + 7, 10 + u * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  // Cool blue-grey comic gloom wash + top/bottom vignette marking the L06 -> L07 emotional pivot!
  if (pivotP > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(58, 80, 112, ${0.22 * pivotP})`;
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, 360, W * 0.5, H * 0.5, 1120);
    vg.addColorStop(0, 'rgba(30, 44, 66, 0)');
    vg.addColorStop(1, `rgba(30, 44, 66, ${0.34 * pivotP})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ---------- SCENE 3: KNEE JOINT (True 2-Layer Separation + Pain-Tremor Arcs (( ))!) ----------
function renderKnee(t) {
  const s = 1.06;
  const kneeM = getMouthLevel(lipsync, 'knee', t);
  const capM = getMouthLevel(lipsync, 'capsule', t);
  const isOff = t >= T_BLOCK_MID;

  // Measured smooth coral-peach cushion center on knee_joint_cutout.png (0.4966, 0.4927)
  const [kx, ky] = bgPoint(0.4966, 0.4927, s);
  const bellX = 795;
  const bellY = 530;

  let orbX = -200;
  let orbY = 585;
  if (t >= L09.t0 - 0.30) {
    const enterP = back(seg(t, L09.t0 - 0.30, L09.t0 + 0.30), 1.6);
    orbX = lerp(-150, 245, clamp(enterP, 0, 1.05));
    orbY = 585 + Math.sin(t * 3.4) * 14;
  }

  // Strictly motivated Wide -> Medium CU on relieved knee (L10) -> Wide (L11), ALL HELD STILL!
  const cam = evalCameraTrack([
    { t: T_S3, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: L10.t0 - 0.05, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: L10.t0 + 0.26, zoom: 1.24, x: kx, y: ky - 20, shakeAmp: 0, ease: 'eo' },
    { t: L10.t1, zoom: 1.24, x: kx, y: ky - 20, shakeAmp: 0, ease: 'linear' },
    { t: L11.t0 + 0.24, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'eo' },
    { t: T_S4, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    // LAYER 1: ROCK-STEADY sage-green watercolor backdrop (0 px jitter EVER!)
    drawWatercolorWash(ctx, { bg: PAPER, cx: W * 0.5, cy: H * 0.48, r: 445, color: 'rgba(182, 206, 185, 0.52)', seed: 901 });

    // LAYER 2: Localized tremor strictly on transparent knee_joint_cutout.png + knee face!
    const kneeThrob = !isOff && inLine(t, 'L08');
    const kneeJitX = kneeThrob ? Math.sin(t * 46) * 3.5 : 0;
    const kneeJitY = kneeThrob ? Math.cos(t * 36) * 1.8 : 0;
    const kdx = kx + kneeJitX;
    const kdy = ky + kneeJitY;

    ctx.save();
    const g = ctx.createRadialGradient(kdx, kdy, 45, kdx, kdy, 300);
    if (!isOff) {
      const pulse = 0.26 + 0.14 * Math.sin(t * 14);
      g.addColorStop(0, `rgba(226, 85, 70, ${pulse})`);
      g.addColorStop(1, 'rgba(226, 85, 70, 0)');
    } else {
      const rp = seg(t, T_BLOCK_MID, T_BLOCK_MID + 0.45);
      g.addColorStop(0, `rgba(140, 194, 152, ${0.34 * rp})`);
      g.addColorStop(1, 'rgba(140, 194, 152, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(kdx, kdy, 300, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawBgCover(ctx, imgs.kneeCutout, { scale: s, dx: kneeJitX, dy: kneeJitY });

    // Hand-inked curved comic pain-tremor lines (( )) hugging OUTSIDE the left & right bony rim!
    if (kneeThrob) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 32);
      ctx.save();
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let ring = 0; ring < 2; ring++) {
          const rad = 368 + ring * 36 + pulse * 10;
          ctx.strokeStyle = ring === 0 ? RED_ALERT : INK;
          ctx.lineWidth = ring === 0 ? 8 : 5.5;
          ctx.globalAlpha = ring === 0 ? 0.92 : 0.68;
          ctx.beginPath();
          if (side < 0) ctx.arc(kdx, kdy, rad, Math.PI - 0.44, Math.PI + 0.44);
          else ctx.arc(kdx, kdy, rad, -0.44, 0.44);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (!isOff) {
      ctx.save();
      ctx.strokeStyle = RED_ALERT;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const aOff of [-0.55, 0.0, 0.55]) {
        const bx0 = kdx + 115 + aOff * 60;
        const by0 = kdy - 110;
        const jit = Math.sin(t * 28 + aOff * 10) * 14;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(lerp(bx0, bellX, 0.35) + jit, lerp(by0, bellY, 0.35) - 18);
        ctx.lineTo(lerp(bx0, bellX, 0.65) - jit, lerp(by0, bellY, 0.65) + 12);
        ctx.lineTo(bellX - 30, bellY + 25);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + t * 0.45;
        const dist = 215 + Math.sin(t * 3 + i) * 18;
        const sx = kx + Math.cos(ang) * dist;
        const sy = ky + Math.sin(ang) * (dist * 0.62);
        const r = 14 + Math.sin(t * 7 + i * 2) * 5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = GOLD;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rr = k % 2 === 0 ? r : r * 0.38;
          const aa = (k / 8) * Math.PI * 2;
          if (k === 0) ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          else ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    let kneeExpr = 'pain';
    if (t >= T_BLOCK_MID && t < L11.t0) kneeExpr = 'happy';
    else if (t >= L11.t0) kneeExpr = 'shock';

    drawCartoonFace(ctx, {
      x: kdx,
      y: kdy - 14,
      scale: 1.18,
      mode: 'organ',
      expr: kneeExpr,
      mouth: kneeM,
      lookAt: orbX > 0 ? [orbX, orbY] : [bellX, bellY],
      t,
      seed: 61,
      eyeGap: 102,
      eyeRx: 28,
      eyeRy: 32,
      mouthY: 64,
      browY: -46,
      browW: 28,
      ink: INK,
      lw: 5.0,
      inkStyle: 'hand_inked',
      eyeStyle: 'sclera',
      blush: true,
    });
    if (t >= L11.t0) {
      drawShockLines(ctx, kx, ky - 18, t, { radius: 195, count: 10, len: 34, color: INK, lw: 5.5 });
    }

    if (orbX > -120) {
      const orbExpr = t >= L11.t0 ? 'smirk' : 'happy';
      const sq = drawSpeechSquash(capM, 0.06);
      drawOrbHero(ctx, orbX, orbY, 245, {
        rot: Math.sin(t * 2.8) * 0.08,
        sx: sq.sx,
        sy: sq.sy,
        expr: orbExpr,
        mouth: capM,
        lookAt: [kdx, kdy],
        t,
        seed: 71,
      });
    }

    const bellPop = t >= T_BLOCK_MID && t < T_BLOCK_MID + 0.25
      ? 0.8 + 0.2 * back((t - T_BLOCK_MID) / 0.25, 2.2)
      : 1.0;
    drawAlarmBell(ctx, bellX, bellY, isOff, t, bellPop);

    drawComicSmokeCloud(ctx, t, T_BLOCK0, T_BLOCK1, bellX, bellY, 0.72);
  });
}

// ---------- SCENE 4: ACT 3 — LOCKED TRIPOD + GIANT PROGRESSIVE SYNCED CARDS ----------
function renderPharmacy(t) {
  const docM = getMouthLevel(lipsync, 'doctor', t);
  const guyM = getMouthLevel(lipsync, 'main_guy', t);

  // 100% LOCKED STATIC TRIPOD — zero zoom, zero pan, zero drift!
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.pharmacyBg, { scale: 1.0 });

  // Verified Act-3 spacing: doctor left, main_guy right (flipped)
  const docH = 1000;
  const docW = docH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const docRect = { x: -115, y: 535, w: docW, h: docH };
  drawSprite(ctx, imgs.doctor, docRect.x, docRect.y, docRect.w, docRect.h, { pivotX: 0, pivotY: 0 });

  const guyH = 1000;
  const guyW = guyH * (imgs.mainGuy.naturalWidth / imgs.mainGuy.naturalHeight);
  const guyRect = { x: 455, y: 580, w: guyW, h: guyH };
  drawSprite(ctx, imgs.mainGuy, guyRect.x + guyRect.w * 0.5, guyRect.y + guyRect.h * 0.5, guyRect.w, guyRect.h, {
    flipX: true,
  });

  const docEye = [
    docRect.x + anchors.doctor.eyeMidU * docRect.w,
    docRect.y + anchors.doctor.eyeMidV * docRect.h,
  ];
  const guyEye = [
    guyRect.x + (1 - anchors.main_guy.eyeMidU) * guyRect.w,
    guyRect.y + anchors.main_guy.eyeMidV * guyRect.h,
  ];

  const docExpr = inLine(t, 'L13') ? 'neutral' : 'happy';
  const guyExpr = t >= L13.t0 ? 'happy' : 'confused';

  drawAnchoredFace(ctx, docRect, anchors.doctor, {
    expr: docExpr,
    mouth: docM,
    lookAt: guyEye,
    t,
    seed: 3,
  });
  drawAnchoredFace(ctx, guyRect, anchors.main_guy, {
    flipX: true,
    expr: guyExpr,
    mouth: guyM,
    lookAt: docEye,
    t,
    seed: 7,
  });

  // Foreground oak pharmacy counter cleanly covers both lower torso edges
  drawBgCover(ctx, imgs.pharmacyFg, { scale: 1.0, dy: 0 });

  // Soft warm paper halo over upper wall cross so giant cards pop with zero peek clutter
  if (t >= T_GPS - 0.08) {
    ctx.save();
    const hg = ctx.createRadialGradient(W * 0.5, 360, 140, W * 0.5, 360, 490);
    hg.addColorStop(0, 'rgba(245, 239, 228, 0.97)');
    hg.addColorStop(0.68, 'rgba(245, 239, 228, 0.88)');
    hg.addColorStop(1, 'rgba(245, 239, 228, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 90, W, 560);
    ctx.restore();
  }

  // ---- Giant Progressive 1-by-1 Cards (y=138..576, well above hair at ~725px!) ----
  const drawFloatTile = (tx, ty, tw, th, rad, fill) => {
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.16)';
    ctx.beginPath();
    ctx.roundRect(tx + 5, ty + 9, tw, th, rad);
    ctx.fill();
    ctx.restore();
    drawInkRoundedRect(ctx, tx, ty, tw, th, rad, fill, 6);
  };

  const drawPopCard = (startT, x, y, w, h, bg, drawContent) => {
    const p = seg(t, startT, startT + 0.28);
    if (p <= 0.01) return;
    const sc = back(p, 1.55);
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-cx, -cy);
    drawFloatTile(x, y, w, h, 32, bg);
    drawContent(cx, cy);
    ctx.restore();
  };

  const drawPopArrow = (startT, ax, ay) => {
    const p = seg(t, startT, startT + 0.22);
    if (p <= 0.01) return;
    const sc = back(p, 1.8);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(sc, sc);
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 0); ctx.lineTo(11, 0);
    ctx.moveTo(2, -10); ctx.lineTo(12, 0); ctx.lineTo(2, 10);
    ctx.stroke();
    ctx.restore();
  };

  const drawTopPill = (startT, label, w, bg, fg) => {
    const p = seg(t, startT, startT + 0.26);
    if (p <= 0.01) return;
    const sc = back(p, 1.5);
    const y = 138;
    const h = 84;
    ctx.save();
    ctx.translate(W * 0.5, y + h * 0.5);
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -(y + h * 0.5));
    drawInkRoundedRect(ctx, W * 0.5 - w * 0.5, y, w, h, h * 0.5, bg, 6);
    ctx.fillStyle = fg;
    ctx.font = '700 50px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W * 0.5, y + h * 0.5 + 2);
    ctx.restore();
  };

  if (t >= T_GPS && t < L13.t0 - 0.04) {
    // Beat A (L12) — 1-by-1 progressive pop synced to faster-whisper!
    const exitFade = 1 - ss(seg(t, L13.t0 - 0.20, L13.t0 - 0.04));
    ctx.save();
    ctx.globalAlpha = exitFade;

    drawTopPill(T_GPS, 'ยาไม่มี GPS!', 520, RED_ALERT, CREAM);

    drawPopCard(T_GPS, 42, 244, 302, 332, '#FAF3E3', (cx) => {
      drawIconPill(ctx, cx, 360, 56);
      ctx.fillStyle = INK;
      ctx.font = '700 50px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ละลาย', cx, 502);
    });

    drawPopArrow(T_BLOOD, 366, 410);
    drawPopCard(T_BLOOD, 389, 244, 302, 332, '#FCECE7', (cx) => {
      drawIconBlood(ctx, cx, 360, 54);
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 46px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ไหลทั่วเลือด', cx, 502);
    });

    drawPopArrow(T_SWITCH, 713, 410);
    drawPopCard(T_SWITCH, 736, 244, 302, 332, '#E7F2E8', (cx) => {
      drawIconBellOff(ctx, cx, 360, 58);
      ctx.fillStyle = EMERALD;
      ctx.font = '700 46px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ปิดจุดปวด ✓', cx, 502);
    });

    ctx.restore();
  } else if (t >= L13.t0 - 0.02) {
    // Beat B (L13–L14) — Giant 3 safety tiles popping 1-by-1 synced to exact doctor words!
    drawTopPill(L13.t0, 'จำ 3 ข้อนี้!', 500, GOLD, INK);

    drawPopCard(T_OVERDOSE, 42, 244, 302, 332, '#FCECE7', (cx) => {
      drawIconNoOverdose(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 46px Kanit';
      ctx.fillText('ห้ามเกินขนาด', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('กินตามฉลาก', cx, 526);
    });

    drawPopCard(T_MEAL, 389, 244, 302, 332, '#FAF3E3', (cx) => {
      drawIconAfterMeal(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK;
      ctx.font = '700 48px Kanit';
      ctx.fillText('หลังอาหาร', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('เลี่ยงท้องว่าง', cx, 526);
    });

    drawPopCard(T_ORGANS, 736, 244, 302, 332, '#EEF5EE', (cx) => {
      drawIconOrganShield(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = EMERALD;
      ctx.font = '700 46px Kanit';
      ctx.fillText('เซฟตับ-ไต', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('ดูแลกระเพาะ', cx, 526);
    });
  }
}

// ---------- Main deterministic render loop ----------
function render(t) {
  if (t < T_S1) renderColdOpen(t);
  else if (t < T_S2) renderStomach(t);
  else if (t < T_S3) renderBloodstream(t);
  else if (t < T_S4) renderKnee(t);
  else renderPharmacy(t);

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Screen-Space Locked Top Curiosity Hook Banner (0.0 -> 2.8s)
  drawHookBanner(ctx, 'ยาแก้ปวดมี GPS จริงเหรอ?!', t, {
    ...HEALTH_HOOK_STYLE,
    tStart: 0,
    tEnd: Math.min(2.8, T_S1),
    tag: 'เคยสงสัยไหม?',
  });

  // Always-On Universal 9:16 Safe-Zone Captions (0:00 -> end)
  drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: INK });
}

// ---------- Synced rich comic SFX map (aligned with exact whisper card timings!) ----------
const EV = [
  // Scene 0: Standing Pharmacy Cold Open
  { t: 0.04, type: 'gasp_sting', gain: 0.70 },
  { t: 0.08, type: 'pop', gain: 0.42 },
  { t: 0.12, type: 'alarm_pulse', d: 0.92, gain: 0.20 },
  { t: T_DIVE0, type: 'whoosh', d: Number((T_S1 - T_DIVE0).toFixed(2)), gain: 0.88 },

  // Scene 1: Stomach Cutaway
  { t: T_S1 + 0.34, type: 'splash', gain: 0.85 },
  { t: T_S1 + 0.38, type: 'boing', gain: 0.54 },
  { t: L02.t0, type: 'stomach_rumble', d: 0.9, gain: 0.45 },
  { t: Math.max(T_S1, L03.t0 - 0.06), type: 'bubbles', d: Number(Math.max(0.8, T_DISSOLVE0 - L03.t0 + 0.1).toFixed(2)), gain: 0.58 },
  { t: L03.t0 + 0.02, type: 'gasp_sting', gain: 0.42 },
  { t: T_DISSOLVE0, type: 'smoke_fight', d: Number((T_DISSOLVE1 - T_DISSOLVE0).toFixed(2)), gain: 0.88 },
  { t: T_DISSOLVE1 - 0.06, type: 'sparkle', gain: 0.48 },

  // Scene 2: Bloodstream Highway (blood_rush cuts dead at L06.t1 -> record_scratch + slide_whistle_down pivot!)
  { t: T_S2, type: 'whoosh', d: 0.36, gain: 0.80 },
  { t: T_S2 + 0.04, type: 'blood_rush', d: Number(Math.max(1.0, L06.t1 - T_S2 - 0.04).toFixed(2)), gain: 0.32 },
  { t: T_S2 + 0.08, type: 'pop', gain: 0.36 },
  { t: T_S2 + 0.18, type: 'pop', gain: 0.36 },
  { t: T_S2 + 0.28, type: 'pop', gain: 0.36 },
  { t: L06.t0 + 0.10, type: 'boing', gain: 0.46 },
  { t: L06.t0 + 0.48, type: 'pop', gain: 0.42 },
  { t: L06.t1 + 0.04, type: 'record_scratch', gain: 0.56 },
  { t: L06.t1 + 0.16, type: 'slide_whistle_down', d: 0.44, gain: 0.62 },
  { t: L07.t0 + 0.18, type: 'pop', gain: 0.42 },
  { t: L07.t0 + 0.48, type: 'pop', gain: 0.42 },
  { t: L07.t0 + 0.78, type: 'pop', gain: 0.42 },
  { t: L07.t0 + 1.08, type: 'pop', gain: 0.42 },

  // Scene 3: Knee Joint Alarm + Switch ON / OFF
  { t: T_S3, type: 'whoosh', d: 0.34, gain: 0.78 },
  { t: T_S3 + 0.05, type: 'switch_on', gain: 0.74 },
  { t: T_S3 + 0.10, type: 'alarm_pulse', d: Number(Math.max(0.5, T_BLOCK_MID - (T_S3 + 0.10)).toFixed(2)), gain: 0.28 },
  { t: L09.t0 - 0.16, type: 'whoosh', d: 0.28, gain: 0.62 },
  { t: T_BLOCK0, type: 'smoke_fight', d: Number((T_BLOCK1 - T_BLOCK0).toFixed(2)), gain: 0.72 },
  { t: T_BLOCK_MID, type: 'switch_off', gain: 0.96 },
  { t: T_BLOCK_MID + 0.12, type: 'sparkle', gain: 0.62 },
  { t: T_BLOCK_MID + 0.12, type: 'ding', gain: 0.48 },
  { t: L11.t0 + 0.08, type: 'record_scratch', gain: 0.58 },
  { t: L11.t0 + 0.20, type: 'gasp_sting', gain: 0.54 },

  // Scene 4: Act 3 Locked Tripod Thai Pharmacy + EXACT whisper-synced card pops!
  { t: T_S4, type: 'whoosh', d: 0.36, gain: 0.70 },
  { t: T_GPS, type: 'page_pop', gain: 0.58 },
  { t: T_BLOOD, type: 'pop', gain: 0.44 },
  { t: T_SWITCH, type: 'pop', gain: 0.46 },
  { t: L13.t0, type: 'page_pop', gain: 0.54 },
  { t: T_OVERDOSE, type: 'pop', gain: 0.44 },
  { t: T_MEAL, type: 'pop', gain: 0.44 },
  { t: T_ORGANS, type: 'pop', gain: 0.46 },
  { t: L14.t0 + 0.05, type: 'sparkle', gain: 0.36 },
];

// ---------- High-CTR 9:16 Cover Frame (Real Standing Pharmacy Interior!) ----------
function drawCover(c) {
  drawBgCover(c, imgs.pharmacyStandBg, { scale: 1.0 });

  // Soft golden halo behind heroes
  c.save();
  const g = c.createRadialGradient(W * 0.5, 920, 90, W * 0.5, 920, 560);
  g.addColorStop(0, 'rgba(255, 240, 194, 0.58)');
  g.addColorStop(1, 'rgba(255, 240, 194, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();

  // พี่เอกกุมเข่า (สเกลมนุษย์สมจริงกลางทางเดินพื้นไม้ด้านหน้า + เงาแยกใต้รองเท้า 2 ข้าง!)
  const guyH = 840;
  const guyW = guyH * (imgs.guyKneePain.naturalWidth / imgs.guyKneePain.naturalHeight);
  const guyRect = { x: 140, y: 748, w: guyW, h: guyH };
  const cLShoeX = guyRect.x + 0.438 * guyRect.w;
  const cLShoeY = guyRect.y + 0.904 * guyRect.h;
  const cRShoeX = guyRect.x + 0.656 * guyRect.w;
  const cRShoeY = guyRect.y + 0.925 * guyRect.h;
  c.save();
  c.fillStyle = 'rgba(31, 28, 26, 0.14)';
  c.beginPath();
  c.ellipse((cLShoeX + cRShoeX) * 0.5, (cLShoeY + cRShoeY) * 0.5 + 4, 124, 20, 0.06, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(31, 28, 26, 0.30)';
  c.beginPath();
  c.ellipse(cLShoeX, cLShoeY, 56, 11, 0, 0, Math.PI * 2);
  c.ellipse(cRShoeX, cRShoeY, 50, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  drawPainSparks(c, guyRect.x + 0.415 * guyRect.w, guyRect.y + 0.625 * guyRect.h, 0.2);
  c.drawImage(imgs.guyKneePain, guyRect.x, guyRect.y, guyRect.w, guyRect.h);
  drawAnchoredFace(c, guyRect, GUY_KNEE_ANCHOR, {
    expr: 'pain',
    mouth: 0.4,
    lookAt: [760, 760],
    t: 0.2,
    seed: 12,
  });

  // แคปซูลยักษ์หน้ากวน (ขวากลาง)
  drawCapsuleHero(c, 775, 865, 520, {
    rot: -0.14,
    expr: 'smirk',
    mouth: 0.25,
    lookAt: [380, 720],
    t: 0.5,
    seed: 99,
  });

  // Top bold hook card
  drawInkRoundedRect(c, 72, 152, W - 144, 244, 34, CREAM, 8);
  drawInkRoundedRect(c, W * 0.5 - 190, 114, 380, 68, 34, GOLD, 6);
  c.fillStyle = INK;
  c.font = '700 36px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('ความจริงที่คนไม่รู้!', W * 0.5, 149);

  c.font = '700 72px Kanit';
  c.fillStyle = INK;
  c.fillText('ยาแก้ปวดมี GPS', W * 0.5, 250);
  c.fillStyle = RED_ALERT;
  c.fillText('จริงเหรอ?!', W * 0.5, 336);

  // Bottom safe-zone badge (y <= 1385, tucked cleanly beneath floating giant capsule)
  drawInkRoundedRect(c, 555, 1140, 440, 88, 44, RED_ALERT, 6);
  c.fillStyle = CREAM;
  c.font = '700 44px Kanit';
  c.fillText('เฉลยใน 55 วินาที!', 775, 1186);

  drawPaperOverlay(c, { alpha: 0.20, seed: 42 });
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => [
  { name: 'cold_open', t0: 0, t1: T_S1 },
  { name: 'stomach', t0: T_S1, t1: T_S2 },
  { name: 'bloodstream', t0: T_S2, t1: T_S3 },
  { name: 'knee', t0: T_S3, t1: T_S4 },
  { name: 'pharmacy', t0: T_S4, t1: DUR },
];
window.READY = true;
render(0);
