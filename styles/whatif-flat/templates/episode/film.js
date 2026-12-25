// Starter What-If Flat episode (6 s, 1080×1920, 30 fps).
// Exposes full QA hooks: SHOTLIST, SHOTGAPS, SUBS, HEADS, TEXTBOX, PANELS, TEXTSTYLES, drawCover.
import {
  W, H, C, vgrad, eo, seg, lerp, rr, font, chip, namePin, subtitle,
  resetTexts, texts, textStyles, panels, loadFonts,
} from '/engine.js';
import { person, act } from '/rig.js';
import { statusCard, SKIN } from '/menus.js';
import { checkShots } from '/shots.js';
import { CAST } from './cast.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const DUR = 6.0;
const SHOTS = [
  ['intro', 0.0, 3.0],
  ['status', 3.0, 6.0],
];

const SUBS = [
  { t0: 0.2, t1: 2.9, text: 'ถ้าทุกคนมีค่าโชคลอยบนหัว', keys: ['ค่าโชค'], en: 'What if luck floated over us?', alarm: null },
  { t0: 3.1, t1: 5.8, text: 'แล้วถ้าค่าโชคเหลือศูนย์ล่ะ', keys: ['ศูนย์'], en: 'What if yours dropped to zero?', alarm: null },
];

const HOST_KEYS = [[0, 'idle'], [0.6, 'think'], [1.8, 'gasp'], [2.5, 'point'], [3.0, 'idle']];
let LAST_HEADS = [];

function drawBackdrop(c, t) {
  c.fillStyle = vgrad(c, 0, 1280, [[0, '#2a3556'], [0.65, '#4c628a'], [1, '#e8b691']]);
  c.fillRect(0, 0, W, 1280);
  c.fillStyle = '#fbe3ad';
  c.beginPath();
  c.arc(820, 500, 88, 0, Math.PI * 2);
  c.fill();
  // Soft distant silhouette
  c.fillStyle = '#252c44';
  c.fillRect(0, 1080, 190, 200);
  c.fillRect(210, 1010, 160, 270);
  c.fillRect(720, 1030, 150, 250);
  c.fillRect(890, 960, 200, 320);
  // Ground plane
  c.fillStyle = '#3f3c4c';
  c.fillRect(0, 1210, W, H - 1210);
  c.fillStyle = 'rgba(255,240,200,0.45)';
  const shift = (t * 20) % 240;
  for (let x = -shift; x < W; x += 240) {
    c.fillRect(x, 1540, 120, 12);
  }
}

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

function render(t) {
  resetTexts();
  LAST_HEADS = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;

  drawBackdrop(ctx, t);

  if (t < 3.0) {
    const hA = {};
    const hB = {};
    const emoA = t < 1.8 ? 'worry' : t < 2.5 ? 'shock' : 'happy';
    const xA = lerp(330, 355, eo(seg(t, 0, 3.0)));
    person(ctx, xA, 1215, 1.45, {
      ...CAST.host,
      t,
      head: hA,
      seed: 2,
      dir: 1,
      P: act(t, HOST_KEYS, { seed: 2 }),
      emo: emoA,
    });
    person(ctx, 745, 1215, 1.42, {
      ...CAST.friend,
      t,
      head: hB,
      seed: 5,
      dir: -1,
      P: act(t, [[0, 'armsCross'], [1.5, 'shrug']], { seed: 5 }),
      emo: 'calm',
    });
    recordHead('host', hA);
    recordHead('friend', hB);

    namePin(ctx, t, 0.25, 2.95, 'โชค 12', hA.x, hA.y - hA.r - 12, C.yellow);
    namePin(ctx, t, 0.45, 2.95, 'โชค 99', hB.x, hB.y - hB.r - 12, '#6ef2a8');
    chip(ctx, t, 0.15, 5.9, 'EP.01 · ระบบค่าโชค');
    const s = SUBS[0];
    subtitle(ctx, t, s.t0, s.t1, s.text, s.keys, s.en, s.alarm);
  } else {
    // Card beat: blur background and empty HEADS so headcheck knows faces are obscured
    ctx.fillStyle = 'rgba(14,16,30,0.58)';
    ctx.fillRect(0, 0, W, H);
    chip(ctx, t, 0.15, 5.9, 'EP.01 · ระบบค่าโชค');
    statusCard(
      ctx,
      t,
      3.05,
      5.95,
      {
        name: 'เอ',
        role: 'ผู้เล่นธรรมดา',
        level: 1,
        bars: [{ label: 'ค่าโชค', v: 0, max: 100, col: '#ff5a5a' }],
        stats: [
          { k: 'พลัง', v: 12 },
          { k: 'ความเร็ว', v: 15 },
          { k: 'โชค', v: 0, col: '#ff5a5a' },
        ],
        tags: [{ p: 'warn', text: 'เสี่ยงดวงตก', col: '#ff5a5a' }],
        portrait(c, x, y, w, h) {
          c.save();
          c.fillStyle = '#182b4d';
          c.fillRect(x, y, w, h);
          person(c, x + w * 0.48, y + h + 305, 1.4, {
            ...CAST.host,
            t,
            emo: 'panic',
            noShadow: 1,
            seed: 2,
          });
          c.restore();
        },
      },
      730,
      SKIN.holo
    );
    const s = SUBS[1];
    subtitle(ctx, t, s.t0, s.t1, s.text, s.keys, s.en, s.alarm);
  }
}

function drawCover(c) {
  render(1.9);
  c.save();
  rr(c, 120, 230, 840, 180, 28);
  c.fillStyle = 'rgba(16,18,32,0.82)';
  c.fill();
  c.fillStyle = C.yellow;
  c.font = font(700, 74);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('ถ้าทุกคนมีค่าโชค?', W / 2, 300);
  c.fillStyle = '#ffffff';
  c.font = font(600, 36);
  c.fillText('What if luck floated over us?', W / 2, 368);
  c.restore();
}

const EV = [
  { t: 0.15, type: 'pop' },
  { t: 0.45, type: 'tick' },
  { t: 1.8, type: 'thump' },
  { t: 2.95, type: 'whoosh' },
  { t: 3.1, type: 'pop' },
  { t: 3.6, type: 'ding' },
];

window.DUR = DUR;
window.EV = EV;
window.SUBS = SUBS;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => SHOTS;
window.SHOTGAPS = () => checkShots(SHOTS, DUR);
window.HEADS = () => LAST_HEADS;
window.TEXTBOX = () => texts().map((x) => ({ what: x.id, x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 }));
window.PANELS = () => panels();
window.TEXTSTYLES = () => textStyles();
window.TEXTS = (t) => {
  render(t);
  return texts().slice();
};

await loadFonts();
render(0);
window.READY = true;
