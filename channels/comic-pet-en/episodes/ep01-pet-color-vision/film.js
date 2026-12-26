// EP 01 — comic-pet-en ("Comic Pet Lab") — Group B Ultra-Clean Full-Frame Cartoon starter template.
// Mirrors comic-pet (TH) ep01-pet-color-vision v2 (NO boxed Hook Banner, NO cards, <= 0.5s glanceable icons ONLY).
// Before full render:
//   1. Generate Dr. Clara once:
//        python styles\comic-toon\tools\gen_assets.py channels\comic-pet-en\episodes\ep01-pet-color-vision --out-dir channels\comic-pet-en\assets
//      and calibrate vet_standing_en anchors (vet_anchors.json).
//   2. Run English TTS + prep:
//        python shared\tools\reel.py tts channels\comic-pet-en\episodes\ep01-pet-color-vision
//        python shared\tools\reel.py prep channels\comic-pet-en\episodes\ep01-pet-color-vision
//   3. Expand scenes 2–4 mirroring G:\Reel\channels\comic-pet\episodes\ep01-pet-color-vision\film.js (v2 Clean).
import {
  W, H, clamp, lerp,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover,
  drawPaperOverlay, drawAnchoredFace, drawPopCaption,
} from '/engine.js';
import {
  EN_PET_PALETTE, CLEAN_EN_PET_RULES,
  drawCornerBadge, drawCleanSplitDivider,
  drawHumanEyeIcon, drawPetPawIcon,
} from '/channel/channel.js';
import { drawSpeechSquash } from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json').catch(() => ({ dur: 4, lines: [], captions: [] }));
const lipsync = await loadJson('/episode/build/lipsync.json').catch(() => ({ fps: 30, dur: 4, speakers: {} }));
const castAnchors = await loadJson('/channel-assets/cast/anchors.json');
const petAnchors = await loadJson('/style-assets/pets/anchors.json');

const imgs = await loadAssets({
  bg: '/style-assets/pets/sunny_backyard_lawn_bg.png',
  guy: '/channel-assets/cast/main_guy.png',
  dog: '/style-assets/pets/golden_dog_front.png',
  cat: '/style-assets/pets/orange_cat_front.png',
  ballRed: '/style-assets/pets/toy_ball_red.png',
});

const BALL_RED_RATIO = 0.503;
const DUR = Math.max(3, Number(timing.dur || 4));
const EV = [{ t: 0.2, type: 'pop', gain: 0.6 }];

function mouthAt(speaker, t) {
  return clamp(getMouthLevel(lipsync, speaker, t) || 0, 0, 1);
}

function drawGroundShadow(c, cx, cy, rx, ry = 14, alpha = 0.22) {
  c.save();
  c.fillStyle = `rgba(31, 28, 26, ${alpha})`;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawPetGrounded(c, img, anchor, footX, footY, drawSize, opts = {}) {
  const mouth = opts.mouth ?? 0;
  const sq = drawSpeechSquash(mouth, 0.042);
  const footV = anchor.footV ?? 0.925;
  drawGroundShadow(c, footX, footY - 4, drawSize * 0.26, Math.max(12, drawSize * 0.042), 0.22);

  c.save();
  c.translate(footX, footY);
  c.scale(sq.sx, sq.sy);
  const oy = -drawSize * footV;
  const rect = { x: -drawSize * 0.5, y: oy, w: drawSize, h: drawSize };
  drawSprite(c, img, 0, oy + drawSize * 0.5, drawSize, drawSize, { flipX: opts.flipX });
  drawAnchoredFace(c, rect, anchor, {
    mouth,
    expr: opts.expr ?? 'neutral',
    lookAt: opts.lookAt ? [opts.lookAt[0] - footX, opts.lookAt[1] - footY] : null,
    flipX: opts.flipX,
    t: opts.t ?? 0,
    seed: opts.seed ?? 1,
    nose: false,
    blush: false,
    eyeStyle: 'sclera',
    inkStyle: 'hand_inked',
  });
  c.restore();
}

function render(t) {
  t = clamp(t, 0, DUR);
  ctx.fillStyle = '#DCEEF5';
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.bg, { scale: 1.04 });

  // Western pet dad Max (self-contained /channel-assets/cast/main_guy.png)
  const guyH = 1340;
  const guyW = guyH * (imgs.guy.naturalWidth / imgs.guy.naturalHeight);
  const guyCx = 235;
  const guyBottom = H + 40;
  const guyMouth = mouthAt('owner_guy', t);
  const guySq = drawSpeechSquash(guyMouth, 0.026);
  ctx.save();
  ctx.translate(guyCx, guyBottom);
  ctx.scale(guySq.sx, guySq.sy);
  const guyRect = { x: -guyW * 0.5, y: -guyH, w: guyW, h: guyH };
  drawSprite(ctx, imgs.guy, 0, -guyH * 0.5, guyW, guyH);
  drawAnchoredFace(ctx, guyRect, castAnchors.main_guy, {
    mouth: guyMouth,
    expr: 'confused',
    lookAt: [700 - guyCx, 1020 - guyBottom],
    t,
    seed: 2,
    eyeStyle: 'sclera',
    blush: false,
  });
  ctx.restore();

  // Big full-frame pets (shared /style-assets/pets/) strictly above safe-zone captions (y < 1340)
  drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, 645, 1315, 430, {
    mouth: mouthAt('golden_dog', t),
    expr: 'confused',
    lookAt: [460, 960],
    t,
    seed: 5,
  });
  drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, 895, 1320, 375, {
    mouth: mouthAt('orange_cat', t),
    expr: 'resigned',
    lookAt: [1080, 1000],
    t,
    seed: 9,
  });

  // Hero red ball arc strictly above captions (y < 1340)
  const u = clamp(t / Math.max(1.5, DUR * 0.45), 0, 1);
  const bx = lerp(380, 745, u);
  const by = lerp(980, 1190, u) - Math.sin(u * Math.PI) * 260;
  const ballDraw = 108 / BALL_RED_RATIO;
  drawSprite(ctx, imgs.ballRed, bx, by, ballDraw, ballDraw, { rot: u * Math.PI * 2 });

  // Clean paper grain + always-on safe-zone captions (NO Hook Banner in Group B!)
  drawPaperOverlay(ctx, { alpha: 0.16 });
  drawPopCaption(ctx, timing, t, {
    y: H * CLEAN_EN_PET_RULES.captionSafeY,
    x: CLEAN_EN_PET_RULES.captionX,
    maxW: CLEAN_EN_PET_RULES.captionMaxW,
  });
}

function drawCover(c) {
  c.save();
  c.fillStyle = EN_PET_PALETTE.PAPER;
  c.fillRect(0, 0, W, H);
  render(0.9);
  drawCleanSplitDivider(c, 880, { badgeBg: EN_PET_PALETTE.HONEY });
  drawCornerBadge(c, 128, 455, 66, drawHumanEyeIcon, { ringColor: EN_PET_PALETTE.MEADOW });
  drawCornerBadge(c, 128, 1005, 66, drawPetPawIcon, { ringColor: EN_PET_PALETTE.SKY_TOY });
  c.restore();
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.SHOTLIST = () => [{ name: 'clean_starter_en', t0: 0, t1: DUR }];
window.drawCover = drawCover;
window.READY = true;
render(0);
