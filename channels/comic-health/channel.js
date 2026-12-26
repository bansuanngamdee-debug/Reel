// Channel-specific 20% overrides for 'comic-health' (การ์ตูนสุขภาพ & อวัยวะ).
// Import inside episode film.js with:
//   import { CHANNEL_ID, HEALTH_PALETTE } from '/channel/channel.js';
export const CHANNEL_ID = 'comic-health';

export const HEALTH_PALETTE = {
  INK: '#1F1C1A',
  PAPER: '#F5EFE4',
  SAGE: '#C4D7C5',
  OCHRE: '#E9CF97',
  CORAL: '#E8A695',
  GOLD: '#FFE066',
  ALERT: '#E85D4A',
  EMERALD: '#4D8B68',
};

export const HEALTH_FORMATS = {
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

export const HEALTH_HOOK_STYLE = {
  y: 355,
  maxW: 860,
  size: 58,
  tagSize: 46,
  ink: HEALTH_PALETTE.INK,
  bg: HEALTH_PALETTE.GOLD,
  textColor: HEALTH_PALETTE.INK,
  tagBg: HEALTH_PALETTE.ALERT,
  tagColor: '#FFFDF8',
};
