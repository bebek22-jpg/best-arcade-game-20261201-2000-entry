// Comet Catcher — everything the player sees.
// Canvas 2D, drawn fresh every frame: the night sky, the glowing net,
// the falling shards, comets and rocks, the HUD, and the title and
// game-over screens. No images anywhere — every sprite is drawn code.
import { FIELD, NET, PALETTE, makeSeededRandom } from './config.js';
import { KIND_COMET, KIND_ROCK, KIND_SHARD, multiplierFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

/** Background stars, fixed by a seed so the sky never flickers between frames. */
function buildSkyStars(seed, count) {
  const random = makeSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * (FIELD.height - 120),
      radius: 0.6 + random() * 1.6,
      phase: random() * Math.PI * 2,
      speed: 0.6 + random() * 1.8,
    });
  }
  return stars;
}

export class SkyRenderer {
  constructor() {
    this.stars = buildSkyStars(20261201, 130);
    this.moonX = FIELD.width - 150;
    this.moonY = 92;
  }

  drawSky(ctx, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // The moon: a soft halo and a cratered disc.
    const halo = ctx.createRadialGradient(this.moonX, this.moonY, 8, this.moonX, this.moonY, 90);
    halo.addColorStop(0, 'rgba(255, 244, 200, 0.28)');
    halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(this.moonX - 90, this.moonY - 90, 180, 180);
    ctx.fillStyle = '#f7efc8';
    ctx.beginPath();
    ctx.arc(this.moonX, this.moonY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 175, 120, 0.5)';
    ctx.beginPath();
    ctx.arc(this.moonX - 12, this.moonY - 8, 7, 0, Math.PI * 2);
    ctx.arc(this.moonX + 10, this.moonY + 10, 5, 0, Math.PI * 2);
    ctx.arc(this.moonX + 14, this.moonY - 14, 4, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars.
    for (const star of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Faint aurora ribbons low on the horizon.
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#2ee6a8';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.bezierCurveTo(240, 420, 480, 500, 720, 440);
    ctx.bezierCurveTo(820, 420, 900, 460, FIELD.width, 440);
    ctx.lineTo(FIELD.width, 520);
    ctx.lineTo(0, 520);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Draw a four-point star shard: a glowing diamond with a bright core. */
export function drawShard(ctx, x, y, radius, spin, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin * 0.4);
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = glow ? 18 : 10;
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(radius * 0.28, -radius * 0.28, radius, 0);
  ctx.quadraticCurveTo(radius * 0.28, radius * 0.28, 0, radius);
  ctx.quadraticCurveTo(-radius * 0.28, radius * 0.28, -radius, 0);
  ctx.quadraticCurveTo(-radius * 0.28, -radius * 0.28, 0, -radius);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a golden comet: a bright head with a fading tail streak. */
export function drawComet(ctx, x, y, radius, spin) {
  ctx.save();
  ctx.translate(x, y);
  const tail = ctx.createLinearGradient(0, -radius * 4.2, 0, 0);
  tail.addColorStop(0, 'rgba(255, 210, 62, 0)');
  tail.addColorStop(1, 'rgba(255, 210, 62, 0.85)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = radius * 0.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 3.6);
  ctx.lineTo(0, -radius * 0.4);
  ctx.stroke();
  ctx.shadowColor = PALETTE.comet;
  ctx.shadowBlur = 20;
  ctx.fillStyle = PALETTE.comet;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.cometCore;
  ctx.beginPath();
  ctx.arc(-radius * 0.2, -radius * 0.2, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a dead rock: a jagged dark polygon with a red danger rim. */
export function drawRock(ctx, x, y, radius, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.shadowColor = PALETTE.rockRim;
  ctx.shadowBlur = 8;
  ctx.fillStyle = PALETTE.rock;
  ctx.strokeStyle = PALETTE.rockRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i += 1) {
    const angle = (i / points) * Math.PI * 2;
    const r = radius * (0.72 + ((i * 37) % 10) / 28);
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 93, 93, 0.85)';
  ctx.beginPath();
  ctx.arc(-radius * 0.25, -radius * 0.2, 2.6, 0, Math.PI * 2);
  ctx.arc(radius * 0.3, radius * 0.15, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a heart at (x, y) with the given size and fill. */
function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff5d7a';
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(244, 246, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export class GameRenderer {
  constructor() {
    this.sky = new SkyRenderer();
  }

  drawNet(ctx, world, time) {
    const x = world.netX;
    const y = NET.floorY;
    const width = NET.width;
    const bob = Math.sin(time * 3) * 1.5;
    ctx.save();
    ctx.translate(0, bob);
    ctx.shadowColor = PALETTE.netGlow;
    ctx.shadowBlur = 16;
    // The scoop: a wide crescent bowl.
    ctx.fillStyle = 'rgba(46, 230, 168, 0.28)';
    ctx.strokeStyle = PALETTE.net;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.quadraticCurveTo(x + width / 2, y + NET.height, x + width, y - 6);
    ctx.quadraticCurveTo(x + width / 2, y + 8, x, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Mesh lines across the bowl.
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(142, 247, 193, 0.55)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 5; i += 1) {
      const fx = x + (width / 5) * i;
      ctx.beginPath();
      ctx.moveTo(fx, y - 2);
      ctx.quadraticCurveTo(fx, y + NET.height * 0.62, x + width / 2, y + NET.height * 0.82);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.quadraticCurveTo(x + width / 2, y + NET.height * 0.72, x + width - 8, y + 8);
    ctx.stroke();
    // The glowing centre sweet spot.
    const perfectHalf = (width / 2) * 0.22;
    ctx.fillStyle = 'rgba(255, 244, 200, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + 4, perfectHalf, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Combo badge floating just above the net.
    if (world.combo >= 2) {
      const mult = multiplierFor(world.combo);
      ctx.save();
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(5, 8, 24, 0.85)';
      const label = `COMBO ${world.combo}  ·  x${mult}`;
      ctx.strokeText(label, x + width / 2, y - 14);
      ctx.fillStyle = mult >= 3 ? PALETTE.gold : PALETTE.shard;
      ctx.fillText(label, x + width / 2, y - 14);
      ctx.restore();
    }
  }

  drawObjects(ctx, world) {
    for (const object of world.objects) {
      if (object.kind === KIND_SHARD) drawShard(ctx, object.x, object.y, object.radius, object.spin, true);
      else if (object.kind === KIND_COMET) drawComet(ctx, object.x, object.y, object.radius, object.spin);
      else if (object.kind === KIND_ROCK) drawRock(ctx, object.x, object.y, object.radius, object.spin);
    }
  }

  drawHud(ctx, world) {
    // Score, top centre, big and unmistakable.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('SCORE', FIELD.width / 2, 12);
    ctx.font = `bold 40px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(5, 8, 24, 0.8)';
    ctx.strokeText(String(world.score), FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(world.score), FIELD.width / 2, 30);
    ctx.restore();

    // Lives, top-left corner, as hearts.
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('LIVES', 18, 12);
    for (let i = 0; i < 3; i += 1) {
      drawHeart(ctx, 30 + i * 30, 52, 15, i < world.lives);
    }
    ctx.restore();

    // Wave, top-right corner.
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('WAVE', FIELD.width - 18, 12);
    ctx.font = `bold 40px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(5, 8, 24, 0.8)';
    ctx.strokeText(String(world.wave), FIELD.width - 18, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(world.wave), FIELD.width - 18, 30);
    // Shards to the next wave, small under the number.
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText(`${world.shardsCaughtThisWave}/25 shards`, FIELD.width - 18, 76);
    ctx.restore();

    // Crosswind banner.
    if (world.gustBannerTime > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `bold 22px ${FONT}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(5, 8, 24, 0.85)';
      const arrow = world.windDirection < 0 ? '◀◀◀' : '▶▶▶';
      const label = `CROSSWIND ${arrow}`;
      ctx.strokeText(label, FIELD.width / 2, 96);
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText(label, FIELD.width / 2, 96);
      ctx.restore();
    }

    // Wave-up banner.
    if (world.waveBannerTime > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, world.waveBannerTime);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 34px ${FONT}`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(5, 8, 24, 0.85)';
      ctx.strokeText(world.waveBannerText, FIELD.width / 2, 210);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(world.waveBannerText, FIELD.width / 2, 210);
      ctx.restore();
    }
  }

  drawTitle(ctx, world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 64px ${FONT}`;
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(5, 8, 24, 0.9)';
    ctx.strokeText('COMET', FIELD.width / 2, 168);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillText('COMET', FIELD.width / 2, 168);
    ctx.strokeText('CATCHER', FIELD.width / 2, 232);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('CATCHER', FIELD.width / 2, 232);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Catch the falling star shards. Dodge the dead rocks.', FIELD.width / 2, 300);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('★  Cyan shard  +10      ☄  Golden comet  +50 (5× value)', FIELD.width / 2, 344);
    ctx.fillText('✖  Dead rock  −1 life      ◎  Centre catch  PERFECT +50%', FIELD.width / 2, 372);
    ctx.fillText('Chain catches to raise your combo — x5 at a 20-catch streak.', FIELD.width / 2, 400);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('← →  or  A / D  to slide the net  ·  mouse works too', FIELD.width / 2, 452);
    const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 280);
    ctx.globalAlpha = pulse;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = PALETTE.net;
    ctx.fillText('CLICK OR PRESS SPACE TO START', FIELD.width / 2, 512);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillStyle = PALETTE.dimText;
      ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 556);
    }
    ctx.restore();
  }

  drawGameOver(ctx, world) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 24, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 58px ${FONT}`;
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(5, 8, 24, 0.9)';
    ctx.strokeText('GAME OVER', FIELD.width / 2, 158);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('GAME OVER', FIELD.width / 2, 158);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('THE SKY HAS CLAIMED YOUR NET', FIELD.width / 2, 210);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 268);
    ctx.font = `bold 64px ${FONT}`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(5, 8, 24, 0.9)';
    ctx.strokeText(String(world.score), FIELD.width / 2, 322);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(String(world.score), FIELD.width / 2, 322);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`BEST WAVE  ${world.wave}      MAX COMBO  x${world.maxCombo}`, FIELD.width / 2, 396);
    ctx.fillText(`SHARDS CAUGHT  ${world.shardsCaught}      GOLDEN COMETS  ${world.cometsCaught}`, FIELD.width / 2, 428);
    ctx.fillText(`PERFECT CATCHES  ${world.perfectCatches}`, FIELD.width / 2, 460);
    const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 280);
    ctx.globalAlpha = pulse;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = PALETTE.net;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 528);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /** Draw one full frame for the given screen over the given world. */
  draw(ctx, world, screen, time, best) {
    ctx.save();
    const offset = world.particles ? world.particles.shakeOffset() : { x: 0, y: 0 };
    ctx.translate(offset.x, offset.y);
    this.sky.drawSky(ctx, time);
    this.drawObjects(ctx, world);
    this.drawNet(ctx, world, time);
    if (world.particles) world.particles.draw(ctx);
    ctx.restore();
    if (screen === SCREEN_TITLE) {
      this.drawTitle(ctx, world, best);
    } else if (screen === SCREEN_OVER) {
      this.drawHud(ctx, world);
      this.drawGameOver(ctx, world);
    } else {
      this.drawHud(ctx, world);
    }
  }
}
