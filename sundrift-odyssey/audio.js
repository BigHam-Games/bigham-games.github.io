// Sundrift Odyssey — Procedural Maritime & Adventure Web Audio Synthesizer
(function (global) {
  'use strict';

  class SeaAudio {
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

    tone(f0, f1, dur, type = 'triangle', vol = 0.06, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    noise(dur, freq, vol = 0.07, q = 1.0, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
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

    cannon() {
      this.noise(0.32, 180, 0.14, 0.7);
      this.tone(135, 34, 0.28, 'sawtooth', 0.11);
    }
    mortar() {
      this.noise(0.28, 320, 0.10, 0.8);
      this.tone(210, 75, 0.24, 'triangle', 0.08);
    }
    splash() {
      this.noise(0.24, 920 + Math.random() * 280, 0.065, 1.1);
    }
    sword() {
      this.noise(0.11, 1650 + Math.random() * 350, 0.07, 1.4);
      this.tone(420, 180, 0.09, 'triangle', 0.05);
    }
    bow() {
      this.tone(580, 260, 0.11, 'sine', 0.055);
      this.noise(0.08, 1900, 0.04, 1.2);
    }
    hit() {
      this.noise(0.14, 420, 0.09, 0.9);
      this.tone(180, 70, 0.11, 'square', 0.05);
    }
    harvest() {
      this.tone(240 + Math.random() * 80, 140, 0.08, 'triangle', 0.06);
      this.noise(0.07, 680, 0.05, 1.0);
    }
    coin() {
      this.tone(740, 1110, 0.11, 'sine', 0.06, 0);
      this.tone(1110, 1480, 0.15, 'sine', 0.055, 0.06);
    }
    build() {
      this.tone(300, 440, 0.09, 'triangle', 0.065, 0);
      this.tone(440, 620, 0.13, 'sine', 0.055, 0.06);
    }
    sail() {
      this.noise(0.22, 540, 0.07, 0.9);
      this.tone(220, 320, 0.14, 'triangle', 0.045);
    }
    lighthouse() {
      [293.66, 369.99, 440.0, 587.33, 739.99].forEach((n, i) => {
        this.tone(n, n * 1.01, 0.55, 'triangle', 0.075, i * 0.08);
      });
    }
    bossRoar() {
      this.tone(92, 38, 0.72, 'sawtooth', 0.12);
      this.noise(0.65, 220, 0.12, 0.65);
    }
    explosion() {
      this.noise(0.52, 200, 0.15, 0.7);
      this.tone(125, 28, 0.45, 'sawtooth', 0.11);
    }
  }

  global.SundriftAudio = { SeaAudio };
})(window);
