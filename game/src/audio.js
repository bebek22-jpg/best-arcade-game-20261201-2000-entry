// Comet Catcher — synthesized sound effects.
// No audio files: every blip is a WebAudio oscillator shaped by a gain
// envelope, created lazily on the first player gesture so the page never
// needs autoplay permission up front.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Create (or resume) the audio context. Call from a user gesture. */
  unlock() {
    try {
      if (!this.context) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        this.context = new AudioContextClass();
      }
      if (this.context.state === 'suspended') void this.context.resume();
    } catch {
      this.context = null;
    }
  }

  /** One short tone: frequency slides from `fromHz` to `toHz` over `seconds`. */
  tone(fromHz, toHz, seconds, type, volume) {
    if (!this.context || this.muted) return;
    try {
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(fromHz, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(now);
      oscillator.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: a failed blip never breaks the game.
    }
  }

  /** A catch blip that climbs in pitch as the combo grows. */
  catchBlip(combo) {
    const base = 520 + Math.min(combo, 20) * 28;
    this.tone(base, base * 1.6, 0.12, 'sine', 0.16);
  }

  /** The rare golden comet: a bright two-note chime. */
  cometChime() {
    this.tone(880, 1320, 0.16, 'triangle', 0.2);
    window.setTimeout(() => this.tone(1174, 1760, 0.2, 'triangle', 0.16), 70);
  }

  /** A rock in the net: a low thud plus a harsh buzz. */
  rockThud() {
    this.tone(160, 55, 0.28, 'sawtooth', 0.22);
    this.tone(90, 40, 0.3, 'square', 0.12);
  }

  /** A shard that hit the ground: a soft, low tick. */
  shardMissed() {
    this.tone(220, 140, 0.1, 'sine', 0.08);
  }

  /** Wave up: a rising three-note arpeggio. */
  waveFanfare() {
    [523, 659, 784].forEach((hz, index) => {
      window.setTimeout(() => this.tone(hz, hz * 1.25, 0.14, 'triangle', 0.16), index * 80);
    });
  }

  /** Game over: a short descending phrase. */
  gameOverJingle() {
    [392, 330, 262, 196].forEach((hz, index) => {
      window.setTimeout(() => this.tone(hz, hz * 0.9, 0.22, 'triangle', 0.16), index * 140);
    });
  }
}
