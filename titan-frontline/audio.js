// Aegis Titan: Frontline 2240 - High-Impact Sci-Fi Web Audio Engine
(function (global) {
  'use strict';

  class TitanAudio {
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
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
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

    plasmaShot() {
      this.tone(980 + Math.random() * 140, 210, 0.085, 'sawtooth', 0.045);
      this.tone(480, 130, 0.065, 'triangle', 0.032);
    }

    railgun() {
      this.tone(1520, 95, 0.3, 'sawtooth', 0.09);
      this.tone(720, 80, 0.32, 'square', 0.06, 0.02);
      this.noise(0.26, 1900, 0.09, 0.8);
    }

    turretFire() {
      this.tone(640 + Math.random() * 110, 170, 0.055, 'square', 0.03);
    }

    missileLaunch() {
      this.noise(0.18, 980, 0.06, 0.9);
      this.tone(240, 560, 0.14, 'triangle', 0.042);
    }

    teslaZap() {
      this.tone(1750 + Math.random() * 450, 380, 0.085, 'sawtooth', 0.045);
      this.noise(0.06, 3400, 0.045, 2.4);
    }

    enemyLaser() {
      this.tone(410, 140, 0.11, 'sawtooth', 0.036);
    }

    explosion(big = false) {
      this.noise(big ? 0.6 : 0.25, big ? 210 : 420, big ? 0.15 : 0.09, 0.7);
      this.tone(big ? 120 : 180, 28, big ? 0.5 : 0.22, 'sawtooth', big ? 0.12 : 0.07);
    }

    build() {
      this.tone(360, 540, 0.09, 'triangle', 0.065);
      this.tone(540, 810, 0.12, 'sine', 0.06, 0.055);
    }

    upgrade() {
      this.tone(440, 660, 0.09, 'triangle', 0.065);
      this.tone(660, 880, 0.1, 'triangle', 0.065, 0.06);
      this.tone(880, 1320, 0.18, 'sine', 0.07, 0.12);
    }

    campLiberated() {
      // Heroic futuristic victory chord!
      const notes = [330, 440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.005, 0.42, 'triangle', 0.075, i * 0.07);
      });
    }

    dash() {
      this.noise(0.12, 1350, 0.06, 0.9);
      this.tone(340, 720, 0.1, 'sine', 0.045);
    }

    shieldHit() {
      this.tone(980, 500, 0.1, 'sine', 0.06);
    }

    scrapPickup() {
      this.tone(760, 1180, 0.08, 'sine', 0.05);
    }

    raidAlert() {
      this.tone(310, 460, 0.22, 'sawtooth', 0.075, 0);
      this.tone(310, 460, 0.22, 'sawtooth', 0.075, 0.28);
    }
  }

  global.TitanAudio = { TitanAudio };
})(window);
