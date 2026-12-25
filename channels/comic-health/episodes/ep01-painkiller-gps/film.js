// Episode #1 (Style 2B — TED-Ed / Indie Comedy Ink): "ทำไมยาแก้ปวดถึงรู้ว่าเราปวดตรงไหน?"
import {
  W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash, seededRand,
  loadFonts, loadAssets, loadJson,
  getMouthLevel, getActiveLine,
  drawSprite, drawBgCover, withCamera,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption,
} from '/engine.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash, samplePolyline,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = '#1F1C1A';
const PAPER = '#F5EFE4';
const CREAM = '#FFFDF7';
const SAGE = '#C4D7C5';
const EMERALD = '#4D8B68';
const OCHRE = '#E9CF97';
const CORAL = '#E8A695';
const RED_ALERT = '#E25546';
const GOLD = '#F2BD4B';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  stomachBg: '/episode/assets/stomach_cutaway.png',
  vesselBg: '/episode/assets/blood_vessel_cutaway.png',
  kneeBg: '/episode/assets/knee_joint_cutaway.png',
  capsule: '/episode/assets/capsule.png',
  drugOrb: '/episode/assets/drug_orb.png',
  clinicBg: '/style-assets/cast/clinic_desk.png',
  clinicFg: '/style-assets/cast/clinic_desk_fg.png',
  doctor: '/style-assets/cast/doctor.png',
  mainGuy: '/style-assets/cast/main_guy.png',
});

const DUR = Number(timing.dur || 60);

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
const L15 = lineById('L15');
const L16 = lineById('L16');

// Dynamic scene & beat cutpoints derived strictly from dialogue_timing.json
const T_S2 = (L04.t1 + L05.t0) * 0.5;
const T_S3 = (L07.t1 + L08.t0) * 0.5;
const T_S4 = (L11.t1 + L12.t0) * 0.5;
const T_DISSOLVE0 = L03.t1 + 0.02;
const T_DISSOLVE1 = Math.max(T_DISSOLVE0 + 0.65, L04.t0 + 0.35);
const T_DISSOLVE_MID = (T_DISSOLVE0 + T_DISSOLVE1) * 0.5;
const T_BLOCK0 = L09.t1 + 0.04;
const T_BLOCK1 = Math.max(T_BLOCK0 + 0.58, L10.t0 - 0.06);
const T_BLOCK_MID = (T_BLOCK0 + T_BLOCK1) * 0.5;

// Map normalized (u, v) of a 756x1344 background image rendered with drawBgCover(..., { scale })
function bgPoint(u, v, scale = 1.05, dx = 0, dy = 0) {
  const s = scale;
  const dw = W * s;
  const dh = H * s;
  const ox = (W - dw) * 0.5 + dx;
  const oy = (H - dh) * 0.5 + dy;
  return [ox + u * dw, oy + v * dh];
}

// ---------- Hand-inked Canvas 2D helper shapes (ZERO emoji fonts!) ----------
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
  // Face sits on clean coral upper half (calibrated red_mid_y=0.344, seam_y=0.505)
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
    // Badge top starts at v=0.737 -> place face centered at v=0.445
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
  // Anchor pop-up spring transform at bottom base of wooden pole
  ctx.translate(x, y + poleH);
  ctx.scale(sX, sY);
  ctx.rotate(wobRot);

  // Small rounded ground collar / socket mound at pole base
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#A88255';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Vertical wooden signpost pole extending past signboard to rounded cap finial
  const pTop = -poleH - 58;
  ctx.beginPath();
  ctx.roundRect(-9, pTop, 18, poleH + 60, [9, 9, 4, 4]);
  ctx.fillStyle = '#C99A63';
  ctx.fill();
  // Right-side matte shadow strip on pole
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#AE7F4B';
  ctx.fillRect(1, pTop, 9, poleH + 62);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Rounded finial knob at very top of pole
  ctx.beginPath();
  ctx.arc(0, pTop - 2, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#D9B17A';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Directional arrow signboard centered at (0, -poleH)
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

  // Offset drop shadow
  ctx.save();
  ctx.translate(5, 7);
  boardPath();
  ctx.fillStyle = 'rgba(31, 28, 26, 0.22)';
  ctx.fill();
  ctx.restore();

  // Base cream board + colored accent tip/band clipped inside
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

  // Cute plus/cross shield bar inside
  ctx.fillStyle = CREAM;
  const w = r * 0.34, h = r * 1.15;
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

  // Badge circle behind bell
  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.fillStyle = isOff ? SAGE : '#FADAD4';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Bell dome vector icon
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

  // Clapper
  ctx.beginPath();
  ctx.arc(0, 29, 10, 0, Math.PI);
  ctx.fillStyle = OCHRE;
  ctx.fill();
  ctx.stroke();

  if (isOff) {
    // Diagonal slash + golden OFF badge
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
    // Sound ripple arcs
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

  // Crisp Thai tag pill below bell (generous padding so 'ปิดสัญญาณแล้ว!' fits cleanly)
  drawInkRoundedRect(ctx, -122, 60, 244, 52, 26, isOff ? GOLD : RED_ALERT, 4.5);
  ctx.fillStyle = isOff ? INK : '#FFFDF7';
  ctx.font = '700 28px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isOff ? 'ปิดสัญญาณแล้ว!' : 'สัญญาณปวด!', 0, 86);
  ctx.restore();
}

// Vector icons for Act 3 info card (zero emoji fallback bugs)
function drawIconPill(ctx, cx, cy, r = 28) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.45);
  const w = r * 1.1, h = r * 2.1;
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
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();
  ctx.restore();
}

function drawIconBlood(ctx, cx, cy, r = 24) {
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
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,253,247,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, r * 0.15, r * 0.15, r * 0.30, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIconBellOn(ctx, cx, cy, r = 34) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = RED_ALERT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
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
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.stroke();
  // Alert wave arcs
  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.35, -r * 0.12, r * 0.98, s > 0 ? -0.58 : Math.PI - 0.55, s > 0 ? 0.55 : Math.PI + 0.58);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIconBellOff(ctx, cx, cy, r = 24) {
  const sw = Math.max(4, r * 0.14);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = SAGE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = sw;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, -4, r * 0.72, Math.PI, 0, false);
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
  ctx.lineWidth = Math.max(5.5, r * 0.19);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, -r * 0.72);
  ctx.lineTo(r * 0.85, r * 0.72);
  ctx.stroke();
  ctx.restore();
}

function drawIconNoOverdose(ctx, cx, cy, r = 46) {
  ctx.save();
  ctx.translate(cx, cy);
  // Tilted two-tone pill behind prohibition symbol
  ctx.save();
  ctx.rotate(-0.55);
  const w = r * 0.62, h = r * 1.18;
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
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();
  ctx.restore();

  // Bold red prohibition circle + diagonal slash with crisp ink rim
  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.60, -r * 0.60);
  ctx.lineTo(r * 0.60, r * 0.60);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88 + 4.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawIconAfterMeal(ctx, cx, cy, r = 46) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Two angled wooden chopsticks resting above rice bowl
  ctx.strokeStyle = '#C99A63';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.36);
  ctx.lineTo(r * 0.78, -r * 0.84);
  ctx.moveTo(-r * 0.05, -r * 0.26);
  ctx.lineTo(r * 0.84, -r * 0.56);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.36);
  ctx.lineTo(r * 0.78, -r * 0.84);
  ctx.moveTo(-r * 0.05, -r * 0.26);
  ctx.lineTo(r * 0.84, -r * 0.56);
  ctx.stroke();

  // Fluffy steamed rice dome
  ctx.fillStyle = CREAM;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, 0);
  ctx.bezierCurveTo(-r * 0.66, -r * 0.62, r * 0.66, -r * 0.62, r * 0.74, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bowl foot base
  ctx.fillStyle = SAGE;
  ctx.beginPath();
  ctx.roundRect(-r * 0.34, r * 0.52, r * 0.68, r * 0.20, 6);
  ctx.fill();
  ctx.stroke();

  // Warm cream bowl body + sage rim stripe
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

  // Small emerald check badge at bottom-right
  const bx = r * 0.58, by = r * 0.44, br = r * 0.36;
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fillStyle = EMERALD;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(bx - br * 0.42, by + br * 0.04);
  ctx.lineTo(bx - br * 0.08, by + br * 0.36);
  ctx.lineTo(bx + br * 0.46, by - br * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawIconOrganShield(ctx, cx, cy, r = 46) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = SAGE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.90);
  ctx.lineTo(r * 0.78, -r * 0.56);
  ctx.quadraticCurveTo(r * 0.74, r * 0.34, 0, r * 0.92);
  ctx.quadraticCurveTo(-r * 0.74, r * 0.34, -r * 0.78, -r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp red medical cross centered inside shield
  const cw = r * 0.30, ch = r * 0.86;
  ctx.fillStyle = RED_ALERT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, 4);
  ctx.roundRect(-ch * 0.5, -cw * 0.5, ch, cw, 4);
  ctx.fill();
  // Clean outer cross stroke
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

// ---------- SCENE 1: STOMACH (Cold Open + Dissolve) ----------
function renderStomach(t) {
  const s = 1.05;
  const stomM = getMouthLevel(lipsync, 'stomach', t);
  const capM = getMouthLevel(lipsync, 'capsule', t);

  // Subtle landing shake + dissolve rumble
  const landAge = t - 0.45;
  const landShake = landAge >= 0 && landAge < 0.32 ? (1 - landAge / 0.32) * 14 : 0;
  const disShake = t >= T_DISSOLVE0 && t <= T_DISSOLVE1 ? 10 : 0;
  const zoom = t >= L03.t0 && t < T_DISSOLVE0
    ? 1 + 0.03 * ss(seg(t, L03.t0, L03.t0 + 0.4))
    : 1.0;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom, x: W * 0.5, y: H * 0.5, shakeAmp: Math.max(landShake, disShake), t }, () => {
    drawBgCover(ctx, imgs.stomachBg, { scale: s });

    // Measured esophagus opening & pool anchors
    const [esoX] = bgPoint(0.412, 0.225, s);
    const [stX, stY] = bgPoint(0.645, 0.425, s);
    const [poolX, poolY] = bgPoint(0.50, 0.615, s);

    // Capsule drops from esophagus and lands on buoyant pool
    const dropP = seg(t, 0.0, 0.45);
    let capX = lerp(esoX + 4, poolX - 55, eio(dropP));
    let capY;
    let capRot = 0;
    if (t < 0.45) {
      capY = lerp(-110, poolY - 68, ei(dropP));
      capRot = lerp(-0.18, 0.06, dropP);
    } else {
      const bt = t - 0.45;
      const bounce = Math.abs(Math.sin(bt * 11)) * Math.exp(-bt * 4.8) * 62;
      const bob = Math.sin(t * 3.1) * 10;
      capY = poolY - 68 - bounce + bob;
      capRot = Math.sin(t * 2.4) * 0.06;
    }

    // Floating splash droplets on landing
    if (t >= 0.43 && t < 1.15) {
      const u = seg(t, 0.43, 1.15);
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
        ctx.arc(capX + dir * 42 + dx, poolY + 42 + dy, 9 + (i % 3) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Acid rising bubbles during L03 panic
    if (t >= L03.t0 - 0.2 && t <= T_DISSOLVE1 + 0.5) {
      const bEnv = t < T_DISSOLVE0 ? ss(seg(t, L03.t0 - 0.2, L03.t0 + 0.25)) : 1 - seg(t, T_DISSOLVE1, T_DISSOLVE1 + 0.5);
      for (let i = 0; i < 10; i++) {
        const cyc = ((t * (0.9 + (i % 3) * 0.25) + i * 0.37) % 1);
        const bx = capX + (hash(i * 19) - 0.5) * 260;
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

    // Stomach Face Rig on smooth upper-right interior wall
    let stExpr = 'confused';
    if (t >= L02.t0 - 0.05 && t < L03.t0) stExpr = 'angry';
    else if (t >= L03.t0 && t < L04.t0) stExpr = 'smirk';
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

    // Capsule before dissolve -> 5 golden drug_orb molecules after dissolve cloud peak
    if (t < T_DISSOLVE_MID) {
      let capExpr = 'happy';
      if (t >= L02.t0 && t < L03.t0) capExpr = 'confused';
      else if (t >= L03.t0) capExpr = 'shock';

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

      if (t >= L03.t0 && t < T_DISSOLVE0) {
        drawShockLines(ctx, capX, capY - 62, t, { radius: 138, count: 10, len: 30, color: INK, lw: 5 });
      }
    } else {
      // 5 golden drug_orb mascots emerging and drifting gently downward toward absorption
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
        const isLead = i === 1;
        drawOrbHero(ctx, capX + driftX, capY + oy + driftY, sz, {
          rot: Math.sin(t * 3 + ph) * 0.14,
          expr: isLead ? 'confused' : 'happy',
          mouth: isLead ? capM : 0,
          lookAt: [stX, stY],
          t,
          seed: 40 + i,
        });
      }
    }

    // Comic transformation smoke cloud during dissolve
    drawComicSmokeCloud(ctx, t, T_DISSOLVE0, T_DISSOLVE1, capX, capY + 20, 1.08);
  });
}

// ---------- SCENE 2: BLOODSTREAM HIGHWAY ----------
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
  const s = 1.05;
  const lt = t - T_S2;
  const dur = Math.max(0.1, T_S3 - T_S2);
  const orbM = getMouthLevel(lipsync, 'capsule', t);
  const isL05 = t < L06.t0 - 0.04;
  const isL06 = t >= L06.t0 - 0.04 && t < L07.t0 - 0.04;
  const isResigned = t >= L07.t0 - 0.04;
  const shake = isL05
    ? 7.5
    : (isL06 ? 5.2 : lerp(2.2, 0.6, seg(t, L07.t0, L07.t0 + 0.8)));

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom: 1.0 + 0.02 * Math.sin(lt * 0.6), x: W * 0.5, y: H * 0.5, shakeAmp: shake, t }, () => {
    drawBgCover(ctx, imgs.vesselBg, { scale: s });

    const curvePts = MAIN_VESSEL_UV.map(([u, v]) => bgPoint(u, v, s));

    // Procedural flowing plasma speed streaks
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 253, 247, 0.55)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const u0 = ((lt * 0.85 + i * 0.13) % 1.0);
      const u1 = Math.min(1.0, u0 + 0.09);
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

    // Soft drifting translucent plasma motion orbs (blends cleanly with painted RBCs)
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

    // Staggered pop-up wooden street signposts with poles (drawn BEHIND flying orbs!)
    drawSignpost(ctx, 870, 300, 'สมอง', 'up', 0.04, seg(lt, 0.06, 0.42), SAGE);
    drawSignpost(ctx, 195, 745, 'ฟัน', 'left', -0.04, seg(lt, 0.18, 0.54), OCHRE);
    drawSignpost(ctx, 865, 1195, 'หัวเข่า', 'right', 0.04, seg(lt, 0.30, 0.66), CORAL);

    // Hero drug_orb surfing cleanly inside safe central band (x in [240..840], y in [560..1240])
    const surfU = 0.14 + 0.52 * eio(clamp(lt / dur, 0, 1));
    const [rawX, rawY] = samplePolyline(curvePts, surfU);
    const hx = clamp(rawX, 260, 820);
    const bobAmp = isL05 ? 14 : (isL06 ? 12 : 5);
    const bobFreq = isL05 ? 7.2 : (isL06 ? 6.5 : 2.2);
    const rotAmp = isL05 ? 0.16 : (isL06 ? 0.13 : 0.04);
    const rotFreq = isL05 ? 6.0 : (isL06 ? 5.2 : 1.8);
    const hy = clamp(rawY, 560, 1200) + Math.sin(t * bobFreq) * bobAmp;
    const hRot = Math.sin(t * rotFreq) * rotAmp;

    // Sibling orbs peeling off to Brain / Tooth / Knee during L06
    if (t >= L06.t0 - 0.1) {
      const sp = seg(t, L06.t0 - 0.1, T_S3);
      const branches = [
        { tx: 695, ty: 205, sz: 106, sd: 51 },  // brain up-right (clears "สมอง" signpost!)
        { tx: 145, ty: 880, sz: 102, sd: 52 },  // tooth left (below "ฟัน" board!)
        { tx: 980, ty: 1475, sz: 112, sd: 53 }, // knee branch right (clears "หัวเข่า" board!)
        { tx: 760, ty: 1620, sz: 98, sd: 54 },  // body branch bottom-right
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

    // Pain-block shield plugs lazily lobbed outward during L07 ("หว่านไปทั่ว")
    if (t >= L07.t0 + 0.25) {
      const tp = t - (L07.t0 + 0.25);
      for (let i = 0; i < 6; i++) {
        const dt = tp - i * 0.34;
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
      // Keep frantic shock expression, eyes darting rapidly between Brain & Tooth!
      orbExpr = 'shock';
      lookTarget = Math.sin(t * 7.5) > 0 ? [845, 340] : [210, 795];
    } else {
      // Emotional pivot: tired resigned "หน้าปลง"
      orbExpr = 'resigned';
      lookTarget = [hx + 18, hy + 130];
    }

    const sq = drawSpeechSquash(orbM, isResigned ? 0.032 : 0.065);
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
      // Classic comic gloom / sigh vertical stripes near upper-right rim on resigned beat
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 92, 118, 0.58)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      const stAlpha = eo(seg(t, L07.t0 - 0.04, L07.t0 + 0.25));
      ctx.globalAlpha = stAlpha;
      for (let i = 0; i < 3; i++) {
        const sx = hx + 78 + i * 22;
        const sy = hy - 122 + (i === 1 ? -10 : 0) + Math.sin(t * 3 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 42 + (i % 2) * 14);
        ctx.stroke();
      }
      // Subtle white sigh puff drifting out right-down during first 0.85s of L07
      const sighAge = t - (L07.t0 - 0.02);
      if (sighAge >= 0 && sighAge < 0.88) {
        const u = sighAge / 0.88;
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
        ctx.fillStyle = CREAM;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        const px = hx + 72 + u * 62;
        const py = hy + 38 - u * 26;
        ctx.beginPath();
        ctx.arc(px, py, 14 + u * 12, 0, Math.PI * 2);
        ctx.arc(px + 18, py - 8, 9 + u * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  });
}

// ---------- SCENE 3: KNEE JOINT ALARM & PUNCHLINE ----------
function renderKnee(t) {
  const s = 1.05;
  const kneeM = getMouthLevel(lipsync, 'knee', t);
  const capM = getMouthLevel(lipsync, 'capsule', t);
  const isOff = t >= T_BLOCK_MID;

  const painShake = !isOff && inLine(t, 'L08') ? 9.5 : 0;
  const popZoom = t >= T_BLOCK0 && t <= T_BLOCK1 ? 1.04 : 1.0;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom: popZoom, x: W * 0.5, y: H * 0.5, shakeAmp: painShake, t }, () => {
    drawBgCover(ctx, imgs.kneeBg, { scale: s });

    // Measured smooth coral-peach knee cushion center (u=0.50, v=0.475)
    const [kx, ky] = bgPoint(0.50, 0.475, s);

    // Inflammation glow BEFORE block -> calm sage relief glow AFTER block
    ctx.save();
    const g = ctx.createRadialGradient(kx, ky, 45, kx, ky, 290);
    if (!isOff) {
      const pulse = 0.24 + 0.14 * Math.sin(t * 14);
      g.addColorStop(0, `rgba(226, 85, 70, ${pulse})`);
      g.addColorStop(1, 'rgba(226, 85, 70, 0)');
    } else {
      const rp = seg(t, T_BLOCK_MID, T_BLOCK_MID + 0.5);
      g.addColorStop(0, `rgba(140, 194, 152, ${0.34 * rp})`);
      g.addColorStop(1, 'rgba(140, 194, 152, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(kx, ky, 290, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Jagged comic pain lightning arcs rising to alarm bell BEFORE block
    const bellX = 795, bellY = 530;
    if (!isOff) {
      ctx.save();
      ctx.strokeStyle = RED_ALERT;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const aOff of [-0.55, 0.0, 0.55]) {
        const bx0 = kx + 115 + aOff * 60;
        const by0 = ky - 110;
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
      // Gentle relief sparkle stars around cushion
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

    // Hero drug_orb swoops in from upper-left during L09 (safe inside frame)
    let orbX = 245, orbY = 585;
    if (t >= L09.t0 - 0.35) {
      const enterP = back(seg(t, L09.t0 - 0.35, L09.t0 + 0.35), 1.6);
      orbX = lerp(-150, 245, clamp(enterP, 0, 1.05));
      orbY = 585 + Math.sin(t * 3.4) * 14;
    } else {
      orbX = -200;
    }

    // Knee Face Rig pinned squarely on smooth coral cushion
    let kneeExpr = 'pain';
    if (t >= T_BLOCK_MID && t < L11.t0) kneeExpr = 'happy';
    else if (t >= L11.t0) kneeExpr = 'shock';

    drawCartoonFace(ctx, {
      x: kx,
      y: ky - 14,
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

    // Draw hero drug_orb if entered
    if (orbX > -120) {
      let orbExpr = 'happy';
      if (t >= L11.t0) orbExpr = 'smirk';
      else if (inLine(t, 'L09')) orbExpr = 'happy';
      const sq = drawSpeechSquash(capM, 0.06);
      drawOrbHero(ctx, orbX, orbY, 245, {
        rot: Math.sin(t * 2.8) * 0.08,
        sx: sq.sx,
        sy: sq.sy,
        expr: orbExpr,
        mouth: capM,
        lookAt: [kx, ky],
        t,
        seed: 71,
      });
    }

    // Alarm bell badge + golden shield switch-off smoke cloud
    const bellPop = t >= T_BLOCK_MID && t < T_BLOCK_MID + 0.25
      ? 0.8 + 0.2 * back((t - T_BLOCK_MID) / 0.25, 2.2)
      : 1.0;
    drawAlarmBell(ctx, bellX, bellY, isOff, t, bellPop);

    drawComicSmokeCloud(ctx, t, T_BLOCK0, T_BLOCK1, bellX, bellY, 0.72);
  });
}

// ---------- SCENE 4: ACT 3 — DOCTOR Q&A AT CLINIC DESK (QA Gate #8 exact coords!) ----------
function renderClinic(t) {
  const docM = getMouthLevel(lipsync, 'doctor', t);
  const guyM = getMouthLevel(lipsync, 'main_guy', t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.clinicBg, { scale: 1.0 });

  // Verified Act-3 Clinic Desk Framing (do NOT alter without full-res re-check!)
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

  let docExpr = 'happy';
  if (inLine(t, 'L13') || inLine(t, 'L14')) docExpr = 'neutral';
  if (inLine(t, 'L16')) docExpr = 'happy';

  let guyExpr = 'neutral';
  if (inLine(t, 'L12')) guyExpr = 'worried';
  else if (inLine(t, 'L15')) guyExpr = 'confused';
  else if (t >= L16.t0) guyExpr = 'happy';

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

  // Oak wooden foreground desk cleanly hides both torso bottom edges
  drawBgCover(ctx, imgs.clinicFg, { scale: 1.0, dy: 30 });

  // Dual-Layer Act-3 Top Visual Infographics:
  // Airy floating big icons + ultra-short 1–2 word / numeric memory stamps (NO heavy outer card box!)
  // Bottom Safe-Zone pop captions stay ON continuously from 0:00 -> end so muted viewers never lose focus!
  const drawFloatTile = (tx, ty, tw, th, rad, fill) => {
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.14)';
    ctx.beginPath();
    ctx.roundRect(tx + 5, ty + 8, tw, th, rad);
    ctx.fill();
    ctx.restore();
    drawInkRoundedRect(ctx, tx, ty, tw, th, rad, fill, 5.5);
  };

  const drawGoldArrowBadge = (ax, ay) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, 36, 0, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.8;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax - 15, ay); ctx.lineTo(ax + 15, ay);
    ctx.moveTo(ax + 3, ay - 13); ctx.lineTo(ax + 16, ay); ctx.lineTo(ax + 3, ay + 13);
    ctx.stroke();
    ctx.restore();
  };

  if (t >= L13.t0 + 0.08 && t < L14.t0 - 0.05) {
    // Beat A — Floating 2-Tile Mechanism (ละลาย → ไหลทั่วตัว)
    const sc = back(seg(t, L13.t0 + 0.08, L13.t0 + 0.38), 1.5) * (1 - ss(seg(t, L14.t0 - 0.22, L14.t0 - 0.05)));
    if (sc > 0.02) {
      ctx.save();
      ctx.translate(W * 0.5, 340);
      ctx.scale(sc, sc);
      ctx.translate(-W * 0.5, -340);

      // Small floating top pill
      drawInkRoundedRect(ctx, W * 0.5 - 195, 162, 390, 64, 32, RED_ALERT, 5);
      ctx.fillStyle = CREAM;
      ctx.font = '700 38px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ยาไม่มี GPS!', W * 0.5, 196);

      drawFloatTile(92, 246, 386, 240, 30, '#FAF3E3');
      drawFloatTile(602, 246, 386, 240, 30, '#FCECE7');
      drawGoldArrowBadge(540, 366);

      drawIconPill(ctx, 285, 330, 44);
      drawIconBlood(ctx, 795, 330, 42);
      ctx.fillStyle = INK;
      ctx.font = '700 48px Kanit';
      ctx.fillText('ละลาย', 285, 434);
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 46px Kanit';
      ctx.fillText('ไหลทั่วตัว', 795, 434);
      ctx.restore();
    }
  } else if (t >= L14.t0 - 0.05 && t < L15.t0 - 0.08) {
    // Beat B — Floating 2-Tile Switch (สัญญาณปวด → ปิดสวิตช์ ✓)
    const sc = back(seg(t, L14.t0 - 0.05, L14.t0 + 0.25), 1.5) * (1 - ss(seg(t, L15.t0 - 0.28, L15.t0 - 0.08)));
    if (sc > 0.02) {
      ctx.save();
      ctx.translate(W * 0.5, 350);
      ctx.scale(sc, sc);
      ctx.translate(-W * 0.5, -350);

      drawFloatTile(92, 225, 386, 250, 30, '#FCECE7');
      drawFloatTile(602, 225, 386, 250, 30, '#E7F2E8');
      drawGoldArrowBadge(540, 350);

      drawIconBellOn(ctx, 285, 314, 48);
      drawIconBellOff(ctx, 795, 314, 48);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 44px Kanit';
      ctx.fillText('สัญญาณปวด', 285, 424);
      ctx.fillStyle = EMERALD;
      ctx.font = '700 46px Kanit';
      ctx.fillText('ปิดสวิตช์ ✓', 795, 424);
      ctx.restore();
    }
  } else if (t >= L16.t0 + 0.08) {
    // Beat C — 3-Column Progressive Floating Icon Stamps (L16, synced to existing EV cues!)
    const hp = back(seg(t, L16.t0 + 0.08, L16.t0 + 0.36), 1.5);
    ctx.save();
    ctx.translate(W * 0.5, 194);
    ctx.scale(hp, hp);
    ctx.translate(-W * 0.5, -194);
    drawInkRoundedRect(ctx, W * 0.5 - 205, 162, 410, 64, 32, GOLD, 5);
    ctx.fillStyle = INK;
    ctx.font = '700 38px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ข้อควรระวัง', W * 0.5, 196);
    ctx.restore();

    const stamps = [
      {
        t0: L16.t0 + 0.30, x: 67, bg: '#FCECE7',
        drawIcon: () => drawIconNoOverdose(ctx, 216, 326, 46),
        title: 'ห้ามเกินขนาด', tColor: RED_ALERT, tSize: 40, sub: 'กินตามฉลาก',
      },
      {
        t0: L16.t0 + 1.85, x: 391, bg: '#FAF3E3',
        drawIcon: () => drawIconAfterMeal(ctx, 540, 326, 46),
        title: 'เลี่ยงท้องว่าง', tColor: RED_ALERT, tSize: 40, sub: 'กินหลังอาหาร',
      },
      {
        t0: L16.t0 + 3.45, x: 715, bg: '#EEF5EE',
        drawIcon: () => drawIconOrganShield(ctx, 864, 326, 46),
        title: 'ตับ-ไต-กระเพาะ', tColor: EMERALD, tSize: 36, sub: 'ระวังทำงานหนัก',
      },
    ];

    for (const st of stamps) {
      const p = seg(t, st.t0, st.t0 + 0.30);
      if (p <= 0.01) continue;
      const sc = back(p, 1.65);
      const tcx = st.x + 149;
      const tcy = 380;
      ctx.save();
      ctx.translate(tcx, tcy);
      ctx.scale(sc, sc);
      ctx.translate(-tcx, -tcy);

      drawFloatTile(st.x, 248, 298, 264, 28, st.bg);
      st.drawIcon();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.tColor;
      ctx.font = `700 ${st.tSize}px Kanit`;
      ctx.fillText(st.title, tcx, 422);
      ctx.fillStyle = INK;
      ctx.font = '700 30px Kanit';
      ctx.fillText(st.sub, tcx, 472);
      ctx.restore();
    }
  }
}

// ---------- Main deterministic render loop ----------
function render(t) {
  if (t < T_S2) renderStomach(t);
  else if (t < T_S3) renderBloodstream(t);
  else if (t < T_S4) renderKnee(t);
  else renderClinic(t);

  // Unified global watercolor paper grain unifying AI art + Canvas Face Rig strokes
  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Universal 9:16 Safe-Zone Kanit Thai pop captions ALWAYS ON (continuous eye focus for muted viewers!)
  drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: INK });
}

// ---------- Synced rich comic SFX map (v2 full emotional sound design) ----------
const EV = [
  // Scene 1: Stomach
  { t: 0.06, type: 'whoosh', d: 0.34, gain: 0.68 },
  { t: 0.44, type: 'splash', gain: 0.82 },
  { t: 0.48, type: 'boing', gain: 0.52 },
  { t: L02.t0, type: 'stomach_rumble', d: 1.0, gain: 0.45 },
  { t: Math.max(0.1, L03.t0 - 0.1), type: 'bubbles', d: Number(Math.max(0.8, T_DISSOLVE0 - L03.t0 + 0.15).toFixed(2)), gain: 0.58 },
  { t: L03.t0 + 0.02, type: 'gasp_sting', gain: 0.40 },
  { t: T_DISSOLVE0, type: 'smoke_fight', d: Number((T_DISSOLVE1 - T_DISSOLVE0).toFixed(2)), gain: 0.85 },
  { t: T_DISSOLVE1 - 0.06, type: 'sparkle', gain: 0.46 },

  // Scene 2: Bloodstream Highway (rushing bed across L05+L06 -> slide-whistle drop at L07!)
  { t: T_S2, type: 'whoosh', d: 0.38, gain: 0.80 },
  { t: T_S2 + 0.05, type: 'blood_rush', d: Number(Math.max(1.0, L07.t0 - T_S2 - 0.05).toFixed(2)), gain: 0.34 },
  { t: T_S2 + 0.08, type: 'pop', gain: 0.36 },
  { t: T_S2 + 0.20, type: 'pop', gain: 0.36 },
  { t: T_S2 + 0.32, type: 'pop', gain: 0.36 },
  { t: L06.t0 + 0.12, type: 'boing', gain: 0.46 },
  { t: L06.t0 + 0.55, type: 'pop', gain: 0.42 },
  { t: L06.t0 + 0.95, type: 'pop', gain: 0.42 },
  { t: Math.max(T_S2, L07.t0 - 0.08), type: 'slide_whistle_down', d: 0.40, gain: 0.55 },
  { t: L07.t0 + 0.25, type: 'pop', gain: 0.45 },
  { t: L07.t0 + 0.59, type: 'pop', gain: 0.45 },
  { t: L07.t0 + 0.93, type: 'pop', gain: 0.45 },
  { t: L07.t0 + 1.27, type: 'pop', gain: 0.45 },

  // Scene 3: Knee Joint Alarm + Switch ON / OFF!
  { t: T_S3, type: 'whoosh', d: 0.36, gain: 0.78 },
  { t: T_S3 + 0.06, type: 'switch_on', gain: 0.76 },
  { t: T_S3 + 0.12, type: 'alarm_pulse', d: Number(Math.max(0.5, T_BLOCK_MID - (T_S3 + 0.12)).toFixed(2)), gain: 0.30 },
  { t: L09.t0 - 0.18, type: 'whoosh', d: 0.30, gain: 0.62 },
  { t: T_BLOCK0, type: 'smoke_fight', d: Number((T_BLOCK1 - T_BLOCK0).toFixed(2)), gain: 0.72 },
  { t: T_BLOCK_MID, type: 'switch_off', gain: 0.96 },
  { t: T_BLOCK_MID + 0.14, type: 'sparkle', gain: 0.62 },
  { t: T_BLOCK_MID + 0.14, type: 'ding', gain: 0.48 },
  { t: L11.t0 + 0.08, type: 'record_scratch', gain: 0.58 },
  { t: L11.t0 + 0.22, type: 'gasp_sting', gain: 0.56 },

  // Scene 4: Act 3 Clinic Desk
  { t: T_S4, type: 'whoosh', d: 0.38, gain: 0.72 },
  { t: L13.t0 + 0.12, type: 'page_pop', gain: 0.58 },
  { t: L14.t0, type: 'page_pop', gain: 0.56 },
  { t: L15.t0 + 0.05, type: 'pop', gain: 0.38 },
  { t: L16.t0 + 0.12, type: 'page_pop', gain: 0.58 },
  { t: L16.t0 + 1.85, type: 'pop', gain: 0.35 },
  { t: L16.t0 + 3.45, type: 'pop', gain: 0.35 },
  { t: Math.max(T_S4, DUR - 0.65), type: 'sparkle', gain: 0.38 },
];

// ---------- High-impact 9:16 Cover Frame ----------
function drawCover(c) {
  const prevCtx = ctx;
  drawWatercolorWash(c, { bg: PAPER, cx: W * 0.5, cy: H * 0.515, r: 470, color: 'rgba(196, 215, 197, 0.58)', seed: 77 });
  drawCapsuleHero(c, W * 0.5, H * 0.525, 740, {
    rot: -0.06,
    expr: 'smirk',
    mouth: 0.25,
    lookAt: [W * 0.72, H * 0.44],
    t: 0.5,
    seed: 99,
  });

  // Top question ribbon badge
  drawInkRoundedRect(c, 84, 152, W - 168, 252, 34, CREAM, 8);
  drawInkRoundedRect(c, W * 0.5 - 190, 114, 380, 68, 34, GOLD, 6);
  c.fillStyle = INK;
  c.font = '700 36px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('คำถามใกล้ตัว!', W * 0.5, 149);

  c.font = '700 72px Kanit';
  c.fillStyle = INK;
  c.fillText('ทำไมยาแก้ปวด', W * 0.5, 252);
  c.fillStyle = RED_ALERT;
  c.fillText('รู้ว่าเราปวดตรงไหน?', W * 0.5, 340);

  // Cute mini GPS crossed badge (raised inside 9:16 cover safe zone y <= 1385)
  drawInkRoundedRect(c, W * 0.5 - 180, 1385, 360, 88, 44, RED_ALERT, 6);
  c.fillStyle = CREAM;
  c.font = '700 44px Kanit';
  c.fillText('ไม่มี GPS จริงๆ!', W * 0.5, 1431);

  drawPaperOverlay(c, { alpha: 0.20, seed: 42 });
  void prevCtx;
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => [
  { name: 'stomach', t0: 0, t1: T_S2 },
  { name: 'bloodstream', t0: T_S2, t1: T_S3 },
  { name: 'knee', t0: T_S3, t1: T_S4 },
  { name: 'clinic', t0: T_S4, t1: DUR },
];
window.READY = true;
render(0);
