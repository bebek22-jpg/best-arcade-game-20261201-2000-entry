// Comet Catcher — the game loop and screen flow.
// Owns the animation frame, the title → play → game-over state machine,
// and the ?shot= screenshot mode. The rules live in world.js, the drawing
// in render.js; this file only connects them to the player and the clock.
import { FIELD } from './config.js';
import { CatcherWorld, EVENT_CAUGHT_COMET, EVENT_CAUGHT_ROCK, EVENT_CAUGHT_SHARD, EVENT_MISSED_SHARD, EVENT_OVER, EVENT_WAVE_UP } from './world.js';
import { GameRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { InputPad } from './input.js';
import { SoundBank } from './audio.js';
import { ParticleField } from './particles.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : 20261201;

const world = new CatcherWorld(seed);
const renderer = new GameRenderer();
const input = new InputPad(canvas);
const sounds = new SoundBank();
const particles = new ParticleField();
world.particles = particles;

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('comet-catcher-best')) || 0;
} catch {
  best = 0;
}

/** Turn one step's events into sound, sparks, text and shake. */
function applyEvents(events) {
  if (events & EVENT_CAUGHT_SHARD) {
    const caught = world.lastCaught;
    sounds.catchBlip(world.combo);
    if (caught) {
      particles.burst(caught.x, caught.y, '#5ef2ff', world.lastCatchPerfect ? 22 : 12, 200);
      particles.floatText(caught.x, caught.y - 24, `+${world.lastPoints}${world.lastCatchPerfect ? ' PERFECT' : ''}`, world.lastCatchPerfect ? '#ffd23e' : '#e8feff', world.lastCatchPerfect);
    }
  }
  if (events & EVENT_CAUGHT_COMET) {
    const caught = world.lastCaught;
    sounds.cometChime();
    if (caught) {
      particles.burst(caught.x, caught.y, '#ffd23e', 30, 280);
      particles.floatText(caught.x, caught.y - 24, `GOLDEN +${world.lastPoints}`, '#ffd23e', true);
    }
  }
  if (events & EVENT_CAUGHT_ROCK) {
    sounds.rockThud();
    particles.shake(10, 0.4);
    particles.burst(world.netCenterX, world.netCatchY - 8, '#ff5d5d', 26, 250);
    particles.floatText(world.netCenterX, world.netCatchY - 60, 'ROCK! −1 LIFE', '#ff5d5d', true);
  }
  if (events & EVENT_MISSED_SHARD) {
    sounds.shardMissed();
    particles.floatText(world.netCenterX, world.netCatchY - 60, 'COMBO LOST', '#aab3d6', false);
  }
  if (events & EVENT_WAVE_UP) {
    sounds.waveFanfare();
  }
  if (events & EVENT_OVER) {
    sounds.gameOverJingle();
    screen = SCREEN_OVER;
    if (world.score > best) {
      best = world.score;
      try {
        window.localStorage.setItem('comet-catcher-best', String(best));
      } catch {
        // Best score is a nicety; a blocked store never stops the game.
      }
    }
  }
}

function startGame() {
  world.reset();
  world.particles = particles;
  particles.sparks.length = 0;
  particles.texts.length = 0;
  screen = SCREEN_PLAY;
  sounds.unlock();
  sounds.waveFanfare();
}

let lastTime = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const actions = input.takeActions();
  if (actions.mute) sounds.muted = !sounds.muted;
  if (actions.start || actions.restart) sounds.unlock();

  if (screen === SCREEN_TITLE && actions.start) {
    startGame();
  } else if (screen === SCREEN_OVER && (actions.start || actions.restart)) {
    startGame();
  }

  if (screen === SCREEN_PLAY) {
    const direction = input.steerDirection();
    const mouseX = input.mouseActive ? input.mouseX : null;
    const events = world.step(dt, direction, mouseX, false);
    particles.update(dt);
    applyEvents(events);
  } else {
    // The title screen keeps the sky alive behind the menu.
    world.step(dt, 0, null, true);
    particles.update(dt);
  }

  renderer.draw(ctx, world, screen, now / 1000, best);
  window.requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: jump straight to a scripted scene, draw one frame,
  // and stop. No loop, no input, no sound — the frame is the deliverable.
  const staged = stageShot(shotName, world, seed);
  renderer.draw(ctx, world, staged.screen, 6.5, staged.best);
  window.__shotReady = true;
  document.title = `Comet Catcher — shot ${shotName}`;
} else {
  window.requestAnimationFrame(frame);
}
