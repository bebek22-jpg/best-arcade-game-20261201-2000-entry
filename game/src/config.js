// Comet Catcher — tuning knobs and shared constants.
// Every number that shapes how the game feels lives here, so a balance
// change never means hunting through the loop or the renderer.
export const FIELD = {
  width: 960,
  height: 640,
};

export const NET = {
  width: 118,
  height: 30,
  // Distance of the net's catch line from the bottom edge.
  floorY: 592,
  speed: 560,
  // A catch counts as PERFECT when the shard lands within this fraction
  // of the net's half-width of its centre.
  perfectFraction: 0.22,
};

export const LIVES_START = 3;
export const SHARDS_PER_WAVE = 25;
export const COMBO_PER_MULTIPLIER = 5;
export const MULTIPLIER_MAX = 5;

export const SCORE = {
  shard: 10,
  comet: 50,
  // Perfect catches pay this extra fraction of the base value.
  perfectBonus: 0.5,
};

export const SPAWN = {
  // Seconds between spawns at wave 1, shrinking every wave.
  baseInterval: 0.85,
  minInterval: 0.26,
  intervalPerWave: 0.05,
  // Fall speed (px/s) of a shard at wave 1, growing every wave.
  baseFall: 150,
  fallPerWave: 16,
  fallMax: 460,
  // Chance a spawn is a rock / a golden comet (before wave scaling).
  rockChance: 0.16,
  cometChance: 0.07,
};

export const WIND = {
  // A gust lasts this long and shoves everything sideways this hard.
  duration: 3.2,
  push: 130,
  // Waves from which gusts may appear.
  firstWave: 2,
};

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1a2150',
  skyBottom: '#2c1a52',
  shard: '#5ef2ff',
  shardCore: '#e8feff',
  comet: '#ffd23e',
  cometCore: '#fff6c8',
  rock: '#3a3345',
  rockRim: '#ff5d5d',
  net: '#8ef7c1',
  netGlow: '#2ee6a8',
  text: '#f4f6ff',
  dimText: '#aab3d6',
  danger: '#ff5d5d',
  gold: '#ffd23e',
};

/** A tiny deterministic generator (mulberry32) so screenshot scenes replay exactly. */
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a value into [low, high]. */
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
