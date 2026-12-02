// Comet Catcher — the world: falling objects, waves, patterns, scoring.
// This file owns the rules and nothing visual: it steps the simulation,
// decides catches and misses, and reports events the loop turns into
// sound, particles and screen shake.
import {
  FIELD, NET, LIVES_START, SHARDS_PER_WAVE, COMBO_PER_MULTIPLIER, MULTIPLIER_MAX,
  SCORE, SPAWN, WIND, clamp, makeSeededRandom,
} from './config.js';

export const KIND_SHARD = 'shard';
export const KIND_COMET = 'comet';
export const KIND_ROCK = 'rock';

export const EVENT_NONE = 0;
export const EVENT_CAUGHT_SHARD = 1;
export const EVENT_CAUGHT_COMET = 2;
export const EVENT_CAUGHT_ROCK = 4;
export const EVENT_MISSED_SHARD = 8;
export const EVENT_WAVE_UP = 16;
export const EVENT_OVER = 32;

// Spawn patterns: a readable shape the player can learn to read.
export const PATTERN_RAIN = 'rain';
export const PATTERN_STREAM = 'stream';
export const PATTERN_ZIGZAG = 'zigzag';
export const PATTERN_GUST = 'gust';

/** The multiplier from a combo: +1 every COMBO_PER_MULTIPLIER catches, capped. */
export function multiplierFor(combo) {
  return Math.min(MULTIPLIER_MAX, 1 + Math.floor(combo / COMBO_PER_MULTIPLIER));
}

/** Points for a catch, before the perfect bonus. */
export function basePoints(kind, combo) {
  const base = kind === KIND_COMET ? SCORE.comet : SCORE.shard;
  return base * multiplierFor(combo);
}

export class CatcherWorld {
  constructor(seed) {
    this.random = makeSeededRandom(seed ?? (Math.random() * 1e9) | 0);
    this.particles = null;
    this.sounds = null;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = LIVES_START;
    this.wave = 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.shardsCaught = 0;
    this.shardsCaughtThisWave = 0;
    this.cometsCaught = 0;
    this.rocksCaught = 0;
    this.perfectCatches = 0;
    this.objects = [];
    this.spawnTimer = 0.6;
    this.elapsed = 0;
    this.over = false;
    this.wind = 0;
    this.windTime = 0;
    this.windDirection = 1;
    this.gustBannerTime = 0;
    this.waveBannerTime = 0;
    this.waveBannerText = '';
    this.lastPoints = 0;
    this.lastCatchPerfect = false;
    this.lastCaught = null;
    this.netX = FIELD.width / 2 - NET.width / 2;
    this.netTargetX = null;
    this.streamQueue = 0;
    this.streamX = 0;
    this.zigzagPhase = 0;
  }

  get multiplier() {
    return multiplierFor(this.combo);
  }

  get netCenterX() {
    return this.netX + NET.width / 2;
  }

  get netCatchY() {
    return NET.floorY;
  }

  spawnInterval() {
    return Math.max(
      SPAWN.minInterval,
      SPAWN.baseInterval - (this.wave - 1) * SPAWN.intervalPerWave,
    );
  }

  fallSpeed() {
    return Math.min(SPAWN.fallMax, SPAWN.baseFall + (this.wave - 1) * SPAWN.fallPerWave);
  }

  /** Pick the next spawn pattern, weighted toward variety as waves rise. */
  pickPattern() {
    const roll = this.random();
    if (this.wave >= 3 && roll < 0.14) return PATTERN_STREAM;
    if (this.wave >= 2 && roll < 0.26) return PATTERN_ZIGZAG;
    if (this.wave >= WIND.firstWave && roll < 0.36) return PATTERN_GUST;
    return PATTERN_RAIN;
  }

  /** Roll one object's kind: mostly shards, some rocks, rare golden comets. */
  pickKind() {
    const roll = this.random();
    const rockChance = Math.min(0.3, SPAWN.rockChance + this.wave * 0.008);
    if (roll < rockChance) return KIND_ROCK;
    if (roll < rockChance + SPAWN.cometChance) return KIND_COMET;
    return KIND_SHARD;
  }

  makeObject(kind, x, y, speed, drift) {
    const radius = kind === KIND_ROCK ? 17 : kind === KIND_COMET ? 15 : 13;
    return {
      kind,
      x,
      y,
      vx: drift ?? 0,
      vy: speed * (kind === KIND_COMET ? 1.55 : kind === KIND_ROCK ? 0.85 : 1),
      radius,
      spin: this.random() * Math.PI * 2,
      spinSpeed: (this.random() - 0.5) * 3,
      sway: kind === KIND_SHARD && this.random() < 0.35 ? 26 + this.random() * 30 : 0,
      swayPhase: this.random() * Math.PI * 2,
      active: true,
    };
  }

  spawnOne(pattern) {
    const speed = this.fallSpeed() * (0.9 + this.random() * 0.25);
    if (pattern === PATTERN_STREAM) {
      if (this.streamQueue === 0) {
        this.streamQueue = 4 + Math.floor(this.random() * 3);
        this.streamX = 60 + this.random() * (FIELD.width - 120);
      }
      this.streamQueue -= 1;
      const jitter = (this.random() - 0.5) * 36;
      this.objects.push(this.makeObject(KIND_SHARD, this.streamX + jitter, -30, speed, 0));
      return;
    }
    if (pattern === PATTERN_ZIGZAG) {
      const object = this.makeObject(this.pickKind(), 80 + this.random() * (FIELD.width - 160), -30, speed, 0);
      object.sway = 60 + this.random() * 50;
      object.swayPhase = this.random() * Math.PI * 2;
      this.objects.push(object);
      return;
    }
    if (pattern === PATTERN_GUST) {
      this.wind = WIND.push * (this.random() < 0.5 ? -1 : 1);
      this.windDirection = Math.sign(this.wind);
      this.windTime = WIND.duration;
      this.gustBannerTime = 2.2;
    }
    const kind = this.pickKind();
    this.objects.push(this.makeObject(kind, 40 + this.random() * (FIELD.width - 80), -30, speed, 0));
  }

  /** Move the net: keyboard steering, or glide toward the mouse pointer. */
  moveNet(dt, direction, mouseX) {
    if (mouseX !== null && mouseX !== undefined) {
      const target = clamp(mouseX - NET.width / 2, 0, FIELD.width - NET.width);
      const delta = target - this.netX;
      const step = NET.speed * 1.6 * dt;
      this.netX += clamp(delta, -step, step);
    } else if (direction !== 0) {
      this.netX = clamp(this.netX + direction * NET.speed * dt, 0, FIELD.width - NET.width);
    }
  }

  /** One fixed simulation step. Returns a bitmask of EVENT_* flags. */
  step(dt, direction, mouseX, autopilot) {
    if (this.over) return EVENT_NONE;
    this.elapsed += dt;
    let events = EVENT_NONE;

    if (autopilot) this.moveNet(dt, direction, null);
    else this.moveNet(dt, direction, mouseX);

    if (this.windTime > 0) {
      this.windTime -= dt;
      if (this.windTime <= 0) this.wind = 0;
    }
    if (this.gustBannerTime > 0) this.gustBannerTime -= dt;
    if (this.waveBannerTime > 0) this.waveBannerTime -= dt;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnOne(this.pickPattern());
      this.spawnTimer = this.spawnInterval() * (this.streamQueue > 0 ? 0.28 : 0.85 + this.random() * 0.4);
    }

    const catchY = this.netCatchY;
    for (const object of this.objects) {
      if (!object.active) continue;
      object.y += object.vy * dt;
      object.x += (object.vx + this.wind) * dt;
      if (object.sway > 0) {
        object.x += Math.sin(this.elapsed * 2.4 + object.swayPhase) * object.sway * dt;
      }
      object.spin += object.spinSpeed * dt;
      // Bounce softly off the side walls so zigzags stay readable.
      if (object.x < object.radius) object.x = object.radius;
      if (object.x > FIELD.width - object.radius) object.x = FIELD.width - object.radius;

      if (object.y >= catchY - object.radius && object.y <= catchY + 26) {
        const dx = Math.abs(object.x - this.netCenterX);
        if (dx <= NET.width / 2 + object.radius * 0.6) {
          object.active = false;
          events |= this.resolveCatch(object, dx);
          continue;
        }
      }
      if (object.y > FIELD.height + 30) {
        object.active = false;
        if (object.kind === KIND_SHARD) {
          events |= this.resolveMissedShard(object);
        }
      }
    }
    this.objects = this.objects.filter((object) => object.active);

    if (this.lives <= 0 && !this.over) {
      this.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  resolveCatch(object, dx) {
    this.lastCaught = object;
    if (object.kind === KIND_ROCK) {
      this.lives -= 1;
      this.rocksCaught += 1;
      this.combo = 0;
      this.lastPoints = 0;
      this.lastCatchPerfect = false;
      return EVENT_CAUGHT_ROCK;
    }
    const perfect = dx <= (NET.width / 2) * NET.perfectFraction;
    const points = basePoints(object.kind, this.combo) + (perfect ? Math.round(basePoints(object.kind, this.combo) * SCORE.perfectBonus) : 0);
    this.score += points;
    this.lastPoints = points;
    this.lastCatchPerfect = perfect;
    if (perfect) this.perfectCatches += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (object.kind === KIND_COMET) {
      this.cometsCaught += 1;
      return EVENT_CAUGHT_COMET;
    }
    this.shardsCaught += 1;
    this.shardsCaughtThisWave += 1;
    if (this.shardsCaughtThisWave >= SHARDS_PER_WAVE) {
      this.shardsCaughtThisWave = 0;
      this.wave += 1;
      this.waveBannerText = `WAVE ${this.wave} — FASTER!`;
      this.waveBannerTime = 2.4;
      return EVENT_CAUGHT_SHARD | EVENT_WAVE_UP;
    }
    return EVENT_CAUGHT_SHARD;
  }

  resolveMissedShard(object) {
    if (this.combo > 0) {
      this.combo = 0;
      return EVENT_MISSED_SHARD;
    }
    return EVENT_NONE;
  }
}
