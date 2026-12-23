// Aegis Titan 3D - Procedural Sci-Fi Web Audio Synthesizer
(function (global) {
  'use strict';

  class Audio3D {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    tone(f0, f1, dur, type = 'sawtooth', vol = 0.06, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    noise(dur, freq, vol = 0.07, q = 1.0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
    }

    plasma() {
      this.tone(940 + Math.random() * 140, 220, 0.085, 'sawtooth', 0.045);
    }
    railgun() {
      this.tone(1500, 95, 0.3, 'sawtooth', 0.09);
      this.noise(0.24, 1800, 0.085, 0.8);
    }
    turret() {
      this.tone(620 + Math.random() * 120, 175, 0.055, 'square', 0.028);
    }
    tesla() {
      this.tone(1720 + Math.random() * 400, 390, 0.085, 'sawtooth', 0.045);
    }
    missile() {
      this.noise(0.18, 960, 0.055, 0.9);
      this.tone(240, 560, 0.14, 'triangle', 0.04);
    }
    enemyLaser() {
      this.tone(410, 145, 0.1, 'sawtooth', 0.034);
    }
    jetpack() {
      this.noise(0.14, 720, 0.055, 0.8);
      this.tone(240, 460, 0.11, 'sine', 0.04);
    }
    build() {
      this.tone(360, 540, 0.09, 'triangle', 0.06);
      this.tone(540, 810, 0.12, 'sine', 0.055, 0.055);
    }
    explosion(big = false) {
      this.noise(big ? 0.58 : 0.24, big ? 210 : 420, big ? 0.15 : 0.09, 0.7);
      this.tone(big ? 120 : 180, 28, big ? 0.48 : 0.22, 'sawtooth', big ? 0.11 : 0.065);
    }
    shieldHit() {
      this.tone(960, 500, 0.09, 'sine', 0.055);
    }
    campWin() {
      [330, 440, 554.37, 659.25, 880].forEach((n, i) => this.tone(n, n, 0.4, 'triangle', 0.075, i * 0.07));
    }
    raidAlert() {
      this.tone(310, 460, 0.22, 'sawtooth', 0.07, 0);
      this.tone(310, 460, 0.22, 'sawtooth', 0.07, 0.28);
    }
  }

  global.Titan3DAudio = { Audio3D };
})(window);
