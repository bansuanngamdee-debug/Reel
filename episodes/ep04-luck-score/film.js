// ep04-luck-score: "ถ้าทุกคนมีค่าโชคลอยบนหัว" (47.1 s, 1080×1920, 30 fps)
// Showcases: Puppet Rig v3, Thai soi + grill cart + dog set, status pins, statusCard (holo),
// frozenFrame stopped-time VFX, rankBoard (phone) + achievement badge, choiceCards (parch).
import {
  W, H, C, eo, seg, lerp, rr, poly, shade, font, chip, hazard, namePin,
  subtitle, speedLines, vignette, resetTexts, texts, textStyles, panels, loadFonts,
} from '/engine.js';
import { person, act } from '/rig.js';
import { statusCard, rankBoard, achievement, choiceCards, SKIN } from '/menus.js';
import { homeSoi, grillCart } from '/sets.js';
import { dog } from '/fauna.js';
import { frozenFrame, freezeRamp } from '/timefx.js';
import { checkShots } from '/shots.js';
import { CAST } from './cast.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const DUR = 47.1;
const SHOTS = [
  ['soi_hook', 0.0, 14.1],
  ['status_hud', 14.1, 18.4],
  ['time_freeze', 18.4, 25.05],
  ['rank_board', 25.05, 31.1],
  ['choice_vote', 31.1, DUR],
];

// Subtitles locked to islands.json (Gemini 3.8 TTS + faster-whisper).
// Keys are whole Thai words matching Intl.Segmenter('th', { granularity: 'word' }).
const SUBS = [
  { t0: 0.0, t1: 1.15, text: 'ถ้าตื่นมาวันนี้', keys: ['วันนี้'], en: 'If you woke up today', alarm: null },
  { t0: 1.25, t1: 3.9, text: 'ทุกคนมีเลขค่าโชคลอยบนหัว', keys: ['ค่าโชค'], en: 'and luck floated over everyone', alarm: null },
  { t0: 4.18, t1: 6.75, text: 'ลุงขายหมูปิ้งหน้าซอย โชค 88', keys: ['88'], en: 'Uncle grill cart: Luck 88', alarm: null },
  { t0: 6.95, t1: 9.25, text: 'เมย์เพื่อนสนิท โชค 95', keys: ['95'], en: 'Best friend May: Luck 95', alarm: null },
  { t0: 9.65, t1: 11.6, text: 'แต่พอเอเงยหน้ามองหัวตัวเอง', keys: ['เงยหน้า'], en: 'When Ae looked up at his own', alarm: null },
  { t0: 11.72, t1: 14.05, text: 'ค่าโชคเหลือ ศูนย์ ครับ!', keys: [], en: 'His luck was ZERO!', alarm: ['ศูนย์', 12.95] },
  { t0: 14.25, t1: 15.8, text: 'ระบบเด้งเตือนทันที', keys: ['ระบบ'], en: 'System alert popped up fast', alarm: null },
  { t0: 15.95, t1: 18.3, text: 'เอคือคนดวงซวยระดับวิกฤต', keys: [], en: 'Critically unlucky player!', alarm: ['วิกฤต', 17.35] },
  { t0: 18.6, t1: 20.0, text: 'ก้าวขาออกจากบ้าน', keys: ['ออกจากบ้าน'], en: 'One step out the door', alarm: null },
  { t0: 20.05, t1: 22.15, text: 'กระถางต้นไม้ร่วงเฉียดหัว!', keys: ['กระถาง'], en: 'A flower pot dropped right above!', alarm: null },
  { t0: 22.25, t1: 24.95, text: 'โชคดีที่เวลาหยุดนิ่งทันเวลา', keys: ['หยุดนิ่ง'], en: 'Luckily, time froze just in time', alarm: null },
  { t0: 25.25, t1: 27.1, text: 'พอเปิดตารางอันดับประจำซอย', keys: ['อันดับ'], en: 'Checking the soi leaderboard', alarm: null },
  { t0: 27.2, t1: 29.65, text: 'หมาปากซอยยังมีโชค 77', keys: ['77'], en: 'Even the street dog has Luck 77', alarm: null },
  { t0: 29.75, t1: 31.0, text: 'เยอะกว่าเออีก!', keys: ['เยอะ'], en: 'Way luckier than Ae!', alarm: null },
  { t0: 31.3, t1: 34.25, text: 'แต่ระบบยื่นข้อเสนอเปลี่ยนชะตา', keys: ['เปลี่ยน'], en: 'The system offered a deal', alarm: null },
  { t0: 34.55, t1: 38.65, text: '1 แลกความจำหนึ่งปี รับโชค 99', keys: ['99'], en: '1. Trade 1 yr memory for Luck 99', alarm: null },
  { t0: 38.85, t1: 42.55, text: '2 อยู่โชคศูนย์ แล้วแฮ็กระบบ', keys: ['ศูนย์'], en: '2. Keep Luck 0 & hack the system', alarm: null },
  { t0: 42.9, t1: 46.85, text: 'ถ้าเป็นคุณ จะเลือกข้อไหน?', keys: ['เลือก'], en: 'Which one would you pick?', alarm: null },
];

const AE_HOOK_KEYS = [
  [0, 'idle'],
  [1.4, 'think'],
  [4.3, 'point'],
  [7.0, 'idle'],
  [9.7, 'lookup'],
  [11.9, 'gasp'],
  [13.0, 'recoil'],
];

const UNCLE_HOOK_KEYS = [
  [0, 'idle'],
  [4.2, 'cheer'],
  [6.6, 'idle'],
  [12.8, 'gasp'],
];

const MAY_HOOK_KEYS = [
  [0, 'armsCross'],
  [7.0, 'raise'],
  [9.3, 'armsCross'],
  [12.8, 'gasp'],
];

const AE_FREEZE_KEYS = [
  [18.4, 'walk', { ph: 5.5 }],
  [20.2, 'lookup'],
  [21.6, 'recoil'],
  [22.35, 'jog', { ph: 9.0 }],
  [23.75, 'cheer'],
];

let LAST_HEADS = [];

function recordHead(who, head) {
  if (!head || !head.r) return;
  LAST_HEADS.push({
    who,
    x0: Math.round(head.x - head.r),
    y0: Math.round(head.y - head.r),
    x1: Math.round(head.x + head.r),
    y1: Math.round(head.y + head.r),
  });
}

function drawSub(c, t) {
  for (const s of SUBS) {
    if (t >= s.t0 && t <= s.t1) {
      subtitle(c, t, s.t0, s.t1, s.text, s.keys, s.en, s.alarm);
      break;
    }
  }
}

function drawFallingPot(c, x, y, rot, streaks = 0) {
  c.save();
  if (streaks > 0) {
    c.strokeStyle = `rgba(255,255,255,${0.55 * streaks})`;
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (const dx of [-38, 0, 36]) {
      c.beginPath();
      c.moveTo(x + dx, y - 55);
      c.lineTo(x + dx, y - 165 - Math.abs(dx));
      c.stroke();
    }
  }
  c.translate(x, y);
  c.rotate(rot);
  // Green leaves trailing upwards
  c.fillStyle = '#5c9148';
  for (const [lx, ly, a] of [[-22, -48, -0.55], [0, -64, 0.05], [22, -48, 0.55]]) {
    c.save();
    c.translate(lx, ly);
    c.rotate(a);
    c.beginPath();
    c.ellipse(0, 0, 14, 28, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // Soil
  c.fillStyle = '#3b2820';
  c.beginPath();
  c.ellipse(0, -28, 42, 12, 0, 0, Math.PI * 2);
  c.fill();
  // Terracotta pot body
  const potPts = [[-44, -28], [44, -28], [30, 38], [-30, 38]];
  poly(c, potPts);
  c.fillStyle = '#c8603e';
  c.fill();
  shade(c, '#9a4329', () => c.rect(6, -34, 48, 80));
  // Rim
  rr(c, -50, -38, 100, 18, 6);
  c.fillStyle = '#d67350';
  c.fill();
  c.restore();
}

function renderHook(c, t) {
  homeSoi(c, t, 0.72);
  grillCart(c, 165, 1260, 0.78, t);

  if (t >= 12.75 && t <= 14.08) {
    speedLines(c, t, 565, 960, 'rgba(255,210,63,0.42)', 28);
  }

  const hUncle = {};
  const hAe = {};
  const hMay = {};

  person(c, 330, 1265, 1.04, {
    ...CAST.uncle,
    t,
    head: hUncle,
    seed: 3,
    dir: 1,
    P: act(t, UNCLE_HOOK_KEYS, { seed: 3 }),
    emo: t >= 12.7 ? 'shock' : t >= 4.2 ? 'proud' : 'smile',
  });

  person(c, 825, 1280, 1.08, {
    ...CAST.may,
    t,
    head: hMay,
    seed: 7,
    dir: -1,
    P: act(t, MAY_HOOK_KEYS, { seed: 7 }),
    emo: t >= 12.7 ? 'shock' : t >= 7.0 ? 'happy' : 'calm',
  });

  const aeEmo = t < 9.7 ? 'neutral' : t < 11.8 ? 'confused' : t < 12.8 ? 'fear' : 'panic';
  person(c, 565, 1320, 1.18, {
    ...CAST.ae,
    t,
    head: hAe,
    seed: 1,
    dir: t >= 4.2 && t < 6.8 ? -1 : 1,
    P: act(t, AE_HOOK_KEYS, { seed: 1 }),
    emo: aeEmo,
  });

  dog(c, 905, 1505, 0.96, { t, dir: -1, walk: 0 });

  recordHead('uncle', hUncle);
  recordHead('may', hMay);
  recordHead('ae', hAe);

  namePin(c, t, 4.35, 14.05, 'โชค 88', hUncle.x, hUncle.y - hUncle.r - 12, '#6ef2a8');
  namePin(c, t, 7.15, 14.05, 'โชค 95', hMay.x, hMay.y - hMay.r - 12, '#6ef2a8');
  namePin(c, t, 12.55, 14.05, 'โชค 0', hAe.x, hAe.y - hAe.r - 12, C.red);

  chip(c, t, 0.15, DUR - 0.15, 'EP.04 · ระบบค่าโชค');
  hazard(c, t, 12.75, 14.08, 'โชค 0!');
  vignette(c, 0.25);
  drawSub(c, t);
}

function renderStatusHud(c, t) {
  homeSoi(c, 14.1, 0.65);
  c.fillStyle = 'rgba(12,16,32,0.68)';
  c.fillRect(0, 0, W, H);
  chip(c, t, 0.15, DUR - 0.15, 'EP.04 · ระบบค่าโชค');
  hazard(c, t, 14.2, 18.3, 'ดวงซวยวิกฤต');

  statusCard(
    c,
    t,
    14.15,
    18.35,
    {
      name: 'เอ',
      role: 'ผู้เล่นดวงซวย',
      level: 1,
      bars: [
        { label: 'ค่าโชค', v: 0, max: 100, col: '#ff5a5a' },
        { label: 'ความมั่นใจ', v: 18, max: 100, col: '#ffd27a' },
      ],
      stats: [
        { k: 'พลัง', v: 12 },
        { k: 'ความเร็ว', v: 18 },
        { k: 'โชค', v: 0, col: '#ff5a5a' },
      ],
      tags: [{ p: 'warn', text: 'เสี่ยงดวงตกขั้นสุด', col: '#ff5a5a' }],
      portrait(pc, px, py, pw, ph) {
        pc.save();
        pc.fillStyle = '#182b4d';
        pc.fillRect(px, py, pw, ph);
        person(pc, px + pw * 0.48, py + ph + 305, 1.4, {
          ...CAST.ae,
          t,
          emo: 'panic',
          noShadow: 1,
          seed: 1,
        });
        pc.restore();
      },
    },
    680,
    SKIN.holo
  );
  drawSub(c, t);
}

function renderTimeFreeze(c, t) {
  const tFreeze = 22.15;
  const fz = freezeRamp(t, tFreeze, 24.85);
  const sceneT = t < tFreeze ? t : tFreeze;
  const potY = lerp(240, 845, eo(seg(sceneT, 20.1, tFreeze)));
  const potRot = lerp(-0.18, 0.24, seg(sceneT, 20.1, tFreeze));
  const aeX = t < 20.1
    ? lerp(420, 495, eo(seg(t, 18.4, 20.1)))
    : t < tFreeze
      ? 495
      : lerp(495, 655, eo(seg(t, 22.35, 23.65)));

  const hAe = {};
  const hUncle = {};
  const hMay = {};

  const drawLayer = (lc, layer) => {
    if (layer === 'all' || layer === 'still') {
      homeSoi(lc, sceneT, 0.85);
      grillCart(lc, 165, 1260, 0.78, sceneT);

      person(lc, 315, 1265, 1.04, {
        ...CAST.uncle,
        t: sceneT,
        head: hUncle,
        seed: 3,
        dir: 1,
        P: act(sceneT, [[18.4, 'idle'], [20.5, 'gasp']], { seed: 3 }),
        emo: sceneT > 20.5 ? 'shock' : 'neutral',
      });

      person(lc, 875, 1280, 1.08, {
        ...CAST.may,
        t: sceneT,
        head: hMay,
        seed: 7,
        dir: -1,
        P: act(sceneT, [[18.4, 'armsCross'], [20.6, 'recoil']], { seed: 7 }),
        emo: sceneT > 20.6 ? 'fear' : 'calm',
      });

      dog(lc, 905, 1505, 0.96, { t: sceneT, dir: -1, walk: 0 });

      if (sceneT >= 20.05) {
        drawFallingPot(lc, 495, potY, potRot, sceneT < tFreeze ? 1 : 0.45);
      }
    }

    if (layer === 'all' || layer === 'mover') {
      const aeEmo = t < 20.2 ? 'smile' : t < 22.1 ? 'fear' : t < 23.6 ? 'nervous' : 'happy';
      person(lc, aeX, 1320, 1.18, {
        ...CAST.ae,
        t,
        head: hAe,
        seed: 1,
        dir: 1,
        P: act(t, AE_FREEZE_KEYS, { seed: 1 }),
        emo: aeEmo,
      });
    }
  };

  frozenFrame(c, fz, drawLayer, { t, t0: tFreeze, x: 540, y: 690, r: 280 });

  recordHead('uncle', hUncle);
  recordHead('may', hMay);
  recordHead('ae', hAe);

  namePin(c, t, 18.5, 20.05, 'โชค 0', hAe.x, hAe.y - hAe.r - 12, C.red);
  namePin(c, t, 22.3, 25.0, 'โชค 0', hAe.x, hAe.y - hAe.r - 12, C.red);
  chip(c, t, 0.15, DUR - 0.15, 'EP.04 · ระบบค่าโชค');
  if (t >= tFreeze) {
    hazard(c, t, tFreeze, 24.95, 'เวลาหยุดนิ่ง!');
  }
  drawSub(c, t);
}

function renderRankBoard(c, t) {
  homeSoi(c, 25.05, 0.7);
  c.fillStyle = 'rgba(14,18,34,0.68)';
  c.fillRect(0, 0, W, H);
  chip(c, t, 0.15, DUR - 0.15, 'EP.04 · ระบบค่าโชค');

  rankBoard(
    c,
    t,
    25.15,
    31.05,
    {
      title: 'อันดับโชคประจำซอย',
      en: 'SOI RANKING',
      unit: 'pt',
      rows: [
        { name: 'เมย์', score: 95, p: 'star' },
        { name: 'ลุงหมูปิ้ง', score: 88, p: 'flame' },
        { name: 'เจ้าตูบปากซอย', score: 77, p: 'heart' },
        { name: 'เอ', score: 0, p: 'skull', you: true },
      ],
    },
    605,
    SKIN.phone
  );

  achievement(
    c,
    t,
    28.35,
    31.05,
    {
      title: 'ดวงซวยระดับตำนาน',
      desc: 'แพ้แม้กระทั่งหมาปากซอย',
      p: 'skull',
      col: '#ff5a5a',
    },
    1090,
    SKIN.holo
  );

  drawSub(c, t);
}

function renderChoiceVote(c, t) {
  homeSoi(c, 31.1, 0.95);
  c.fillStyle = 'rgba(16,14,28,0.72)';
  c.fillRect(0, 0, W, H);
  chip(c, t, 0.15, DUR - 0.15, 'EP.04 · ระบบค่าโชค');

  choiceCards(
    c,
    t,
    31.2,
    DUR - 0.15,
    {
      prompt: 'เลือกทางเปลี่ยนชะตา',
      en: 'YOUR CHOICE',
      options: [
        { n: 1, th: 'แลกความจำ 1 ปี เพื่อโชค 99', en: 'Trade 1 yr memory for Luck 99', p: 'star' },
        { n: 2, th: 'อยู่กับโชค 0 แล้วแฮ็กระบบ', en: 'Keep Luck 0 & hack the system', p: 'bolt' },
      ],
      sel(tt) {
        if (tt >= 34.6 && tt < 38.85) return 1;
        if (tt >= 38.85 && tt < 42.9) return 2;
        if (tt >= 43.2) return Math.floor((tt - 43.2) * 1.4) % 2 === 0 ? 1 : 2;
        return 0;
      },
    },
    685,
    SKIN.parch
  );

  drawSub(c, t);
}

function render(t) {
  resetTexts();
  LAST_HEADS = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;

  if (t < 14.1) renderHook(ctx, t);
  else if (t < 18.4) renderStatusHud(ctx, t);
  else if (t < 25.05) renderTimeFreeze(ctx, t);
  else if (t < 31.1) renderRankBoard(ctx, t);
  else renderChoiceVote(ctx, t);
}

function drawCover(c) {
  render(13.15);
  c.save();
  rr(c, 96, 200, 888, 210, 30);
  c.fillStyle = 'rgba(14,16,30,0.86)';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = C.yellow;
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font(700, 76);
  c.lineJoin = 'round';
  c.lineWidth = 10;
  c.strokeStyle = '#0e0a1a';
  c.strokeText('ถ้าทุกคนมีค่าโชค?', W / 2, 278);
  c.fillStyle = C.yellow;
  c.fillText('ถ้าทุกคนมีค่าโชค?', W / 2, 278);

  c.fillStyle = '#ffffff';
  c.font = font(600, 34);
  c.fillText('What if luck floated over everyone?', W / 2, 358);
  c.restore();
}

const EV = [
  { t: 0.15, type: 'pop' },
  { t: 4.35, type: 'ding', gain: 0.7 },
  { t: 7.15, type: 'ding', gain: 0.8 },
  { t: 12.55, type: 'stinger' },
  { t: 14.1, type: 'whoosh', d: 0.35 },
  { t: 14.35, type: 'pop' },
  { t: 17.35, type: 'thump' },
  { t: 18.4, type: 'whoosh', d: 0.3 },
  { t: 20.1, type: 'riser', d: 0.9 },
  { t: 22.15, type: 'freeze' },
  { t: 23.75, type: 'ding', gain: 0.65 },
  { t: 25.05, type: 'whoosh', d: 0.35 },
  { t: 28.35, type: 'stinger', gain: 0.75 },
  { t: 31.1, type: 'whoosh', d: 0.4 },
  { t: 34.6, type: 'tick' },
  { t: 38.85, type: 'tick' },
  { t: 43.2, type: 'pop', gain: 0.7 },
];

window.DUR = DUR;
window.EV = EV;
window.SUBS = SUBS;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => SHOTS;
window.SHOTGAPS = () => checkShots(SHOTS, DUR);
window.HEADS = () => LAST_HEADS;
window.TEXTBOX = () => {
  const boxes = texts().map((x) => ({ what: x.id, x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 }));
  for (const s of textStyles()) {
    if (s.what === 'sub') {
      boxes.push({ what: 'sub', x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 });
    }
  }
  return boxes;
};
window.PANELS = () => panels();
window.TEXTSTYLES = () => textStyles();
window.TEXTS = (t) => {
  render(t);
  return texts().slice();
};

await loadFonts();
render(0);
window.READY = true;
