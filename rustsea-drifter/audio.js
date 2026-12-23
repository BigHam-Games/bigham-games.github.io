// Rustsea Drifter — Procedural Mechanical, Servo, EMP & Heavy Autocannon Audio Synth
(function (global) {
  'use strict';

  class BotAudio {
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

    tone(f0, f1, dur, type = 'sawtooth', vol = 0.055, delay = 0) {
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

    plasma() {
      this.tone(820 + Math.random() * 140, 220, 0.08, 'sawtooth', 0.04);
    }
    autocannon() {
      this.noise(0.11, 460 + Math.random() * 120, 0.095, 0.9);
      this.tone(175, 58, 0.09, 'square', 0.06);
    }
    empNova() {
      this.tone(1480, 90, 0.42, 'sawtooth', 0.095);
      this.noise(0.32, 2200, 0.085, 0.8);
    }
    rocket() {
      this.noise(0.26, 760, 0.08, 0.8);
      this.tone(240, 560, 0.18, 'triangle', 0.055);
    }
    clang() {
      this.tone(460 + Math.random() * 160, 190, 0.09, 'square', 0.045);
      this.noise(0.08, 1350, 0.06, 1.9);
    }
    hit() {
      this.noise(0.12, 480, 0.08, 1.0);
      this.tone(185, 70, 0.09, 'square', 0.048);
    }
    magnetPop() {
      this.tone(620 + Math.random() * 180, 980, 0.065, 'sine', 0.04);
    }
    pickup() {
      this.tone(540, 810, 0.09, 'triangle', 0.055, 0);
      this.tone(810, 1180, 0.12, 'sine', 0.05, 0.055);
    }
    build() {
      this.tone(240, 380, 0.09, 'square', 0.05, 0);
      this.tone(380, 560, 0.12, 'triangle', 0.05, 0.06);
    }
    turbo() {
      this.noise(0.28, 420, 0.085, 0.75);
      this.tone(140, 290, 0.22, 'sawtooth', 0.055);
    }
    relay() {
      [261.63, 329.63, 392.0, 523.25, 659.25].forEach((n, i) => {
        this.tone(n, n * 1.005, 0.48, 'triangle', 0.07, i * 0.08);
      });
    }
    bossHorn() {
      this.tone(72, 34, 0.85, 'sawtooth', 0.13);
      this.noise(0.75, 180, 0.12, 0.65);
    }
    explosion() {
      this.noise(0.54, 190, 0.15, 0.7);
      this.tone(115, 26, 0.46, 'sawtooth', 0.11);
    }
  }

  global.RustseaAudio = { BotAudio };
})(window);
