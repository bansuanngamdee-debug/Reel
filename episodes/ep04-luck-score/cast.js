// Cast for ep04-luck-score ("ถ้าทุกคนมีค่าโชคลอยบนหัว")
// Flat skin tones only (verified by facecheck.mjs). Avoid 'spike' hair so brows remain sharp.
import { C } from '/engine.js';

export const CAST = {
  ae: {
    age: 'teen',
    build: 'normal',
    shirt: C.red,
    pants: C.navy,
    hair: '#24212b',
    hairStyle: 'side',
    skin: '#eab280',
    face: { shape: 'oval', eyes: 'round', brow: 'normal', iris: '#3d2a20' },
  },
  may: {
    age: 'teen',
    build: 'thin',
    shirt: '#f0b94a',
    pants: '#34425c',
    hair: '#3b2824',
    hairStyle: 'bob',
    skin: '#f0c4a0',
    face: { shape: 'heart', eyes: 'big', brow: 'thin', lashes: 1, iris: '#4a3228' },
  },
  uncle: {
    age: 'adult',
    build: 'fat',
    shirt: '#5b8a72',
    pants: '#35343f',
    hair: '#3b363c',
    hairStyle: 'swept',
    skin: '#d49a6e',
    face: { shape: 'square', eyes: 'narrow', brow: 'thick', beard: 'mustache', iris: '#2d221e' },
  },
};
