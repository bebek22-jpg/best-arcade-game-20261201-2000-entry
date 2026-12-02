// Comet Catcher — sparks, floating score text and screen shake.
// The world asks for bursts and banners; this file owns their life cycle
// and their drawing, and nothing else.
export class ParticleField {
  constructor() {
    this.sparks = [];
    this.texts = [];
    this.shakeTime = 0;
    this.shakeStrength = 0;
  }

  /** A radial burst of glowing sparks at (x, y). */
  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 40,
        life: 0.55 + Math.random() * 0.35,
        age: 0,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
    if (this.sparks.length > 320) this.sparks.splice(0, this.sparks.length - 320);
  }

  /** A score popup that floats up and fades. */
  floatText(x, y, message, color, big) {
    this.texts.push({ x, y, message, color, big: Boolean(big), age: 0, life: big ? 1.15 : 0.85 });
    if (this.texts.length > 24) this.texts.shift();
  }

  /** Jolt the view; strength in pixels, duration in seconds. */
  shake(strength, duration) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const spark = this.sparks[i];
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 260 * dt;
      if (spark.age >= spark.life) this.sparks.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i -= 1) {
      const text = this.texts[i];
      text.age += dt;
      text.y -= 42 * dt;
      if (text.age >= text.life) this.texts.splice(i, 1);
    }
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeStrength = 0;
    }
  }

  /** The current shake offset, applied by the renderer before drawing. */
  shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const decay = this.shakeTime / 0.3;
    const strength = this.shakeStrength * Math.min(1, decay);
    return {
      x: (Math.random() - 0.5) * 2 * strength,
      y: (Math.random() - 0.5) * 2 * strength,
    };
  }

  draw(ctx) {
    for (const spark of this.sparks) {
      const alpha = 1 - spark.age / spark.life;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size * alpha + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const text of this.texts) {
      const alpha = 1 - text.age / text.life;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = text.big ? 'bold 26px "Trebuchet MS", Verdana, sans-serif' : 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 8, 24, 0.85)';
      ctx.strokeText(text.message, text.x, text.y);
      ctx.fillStyle = text.color;
      ctx.fillText(text.message, text.x, text.y);
    }
    ctx.globalAlpha = 1;
  }
}
