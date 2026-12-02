// Comet Catcher — screenshot scenes behind ?shot=start|play|wave|end.
// Each scene plays the real rules forward from a fresh seeded world for a
// fixed amount of simulated time, steered by a small autopilot that reads
// where each falling object will land, so every frame is one a short real
// game could actually produce — and the same seed always gives the same one.
import { FIELD, NET } from './config.js';
import { EVENT_OVER, KIND_ROCK } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ParticleField } from './particles.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 30;
const WAVE_TARGET_SHARDS = 52;
const WAVE_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 600;
// After the scene's goal is met, let the sky fill in for a moment so the
// frame is busy: a shot taken the instant a wave flips is nearly empty.
const SETTLE_SECONDS = 2.5;

// How far ahead, in seconds, the pilot predicts each landing.
const HORIZON_SKILLED = 0.9;
const HORIZON_CARELESS = 0.28;

/** Seconds until `object` reaches the net's catch line. */
function timeToNet(object) {
  if (object.vy <= 0) return Infinity;
  return (NET.floorY - object.y) / object.vy;
}

/** Where `object` will be horizontally when it reaches the net. */
function landingX(object, wind, seconds) {
  const drift = object.sway > 0 ? 0 : object.vx + wind;
  return object.x + drift * seconds;
}

/**
 * Pick a steering direction for this frame.
 * Skilled: chase the lowest catchable shard or comet, and swerve away from
 * any rock about to land on the net. Careless: the same, but with a short
 * horizon, so it gets caught out once the sky speeds up — as a hurried
 * player is.
 */
function autopilot(world, horizon) {
  const netCentre = world.netCenterX;
  let targetX = null;
  let lowestY = -Infinity;
  for (const object of world.objects) {
    const seconds = timeToNet(object);
    if (seconds > horizon || seconds <= 0) continue;
    const x = landingX(object, world.wind, seconds);
    if (object.kind === KIND_ROCK) {
      if (Math.abs(x - netCentre) < NET.width / 2 + object.radius + 14) {
        // A rock is coming down on us: run the other way.
        return x >= netCentre ? -1 : 1;
      }
      continue;
    }
    if (object.y > lowestY) {
      lowestY = object.y;
      targetX = x;
    }
  }
  if (targetX === null) {
    const drift = FIELD.width / 2 - netCentre;
    return Math.abs(drift) < 10 ? 0 : Math.sign(drift);
  }
  const delta = targetX - netCentre;
  return Math.abs(delta) < 12 ? 0 : Math.sign(delta);
}

/** Feed one simulated step through the world and its effects. */
function simulateStep(world, particles, sounds, horizon) {
  const direction = autopilot(world, horizon);
  const events = world.step(STEP, direction, null, true);
  applyEvents(world, particles, sounds, events);
  particles.update(STEP);
  return events;
}

/** Turn world events into the same sparks and sounds live play uses. */
function applyEvents(world, particles, sounds, events) {
  if (events & 1) {
    const object = world.lastCaught;
    if (object) particles.burst(object.x, NET.floorY - 10, '#5ef2ff', 14, 190);
  }
  if (events & 2) {
    particles.burst(world.netCenterX, NET.floorY - 10, '#ffd23e', 26, 260);
  }
  if (events & 4) {
    particles.shake(9, 0.35);
    particles.burst(world.netCenterX, NET.floorY - 10, '#ff5d5d', 24, 240);
  }
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 * The world is reset with `seed` first, so scenes are reproducible.
 */
export function stageShot(name, world, seed) {
  world.reset();
  const particles = new ParticleField();
  world.particles = particles;
  const sounds = { catchBlip() {}, cometChime() {}, rockThud() {}, shardMissed() {}, waveFanfare() {}, gameOverJingle() {} };

  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, 0, null, true);
      particles.update(STEP);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'wave') {
    for (let i = 0; i < WAVE_LIMIT_SECONDS / STEP; i += 1) {
      simulateStep(world, particles, sounds, HORIZON_SKILLED);
      if (world.shardsCaught >= WAVE_TARGET_SHARDS) break;
      if (world.over) break;
    }
    if (!world.over) {
      for (let i = 0; i < SETTLE_SECONDS / STEP; i += 1) {
        simulateStep(world, particles, sounds, HORIZON_SKILLED);
        if (world.over) break;
      }
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }

  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_CARELESS : HORIZON_SKILLED;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (simulateStep(world, particles, sounds, horizon) & EVENT_OVER) break;
  }
  if (name === 'play' && !world.over) {
    for (let i = 0; i < SETTLE_SECONDS / STEP; i += 1) {
      simulateStep(world, particles, sounds, horizon);
      if (world.over) break;
    }
  }
  const over = world.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
