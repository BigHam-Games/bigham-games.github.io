// Skyward Forge 2D - Procedural Web Audio Engine
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (e) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, endFreq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    noise(dur, filterFreq, gainVal = 0.06, q = 1.4) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gainVal, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
    }

    swordSlash(combo = 0) {
      const base = 520 + combo * 110;
      this.noise(0.11, base * 2.2, 0.08, 1.2);
      this.tone(base, base * 0.42, 0.1, 'triangle', 0.06);
    }

    spinAttack() {
      this.noise(0.28, 1100, 0.11, 0.9);
      this.tone(330, 880, 0.18, 'triangle', 0.08);
      this.tone(660, 440, 0.22, 'sine', 0.06, 0.08);
    }

    hitEnemy() {
      this.tone(240, 95, 0.09, 'sawtooth', 0.07);
      this.noise(0.08, 700, 0.07);
    }

    enemyDefeat() {
      this.noise(0.18, 420, 0.09);
      this.tone(380, 180, 0.15, 'triangle', 0.06);
    }

    dodge() {
      this.noise(0.12, 650, 0.05, 0.8);
      this.tone(280, 190, 0.09, 'sine', 0.045);
    }

    gravhandGrab() {
      this.tone(392, 587, 0.14, 'sine', 0.07);
      this.tone(784, 988, 0.16, 'triangle', 0.045, 0.03);
    }

    gravhandFuse() {
      // Iconic glowing magical snap chime!
      this.tone(523.25, 523.25, 0.14, 'sine', 0.08, 0);
      this.tone(659.25, 659.25, 0.16, 'sine', 0.08, 0.055);
      this.tone(1046.5, 1046.5, 0.28, 'triangle', 0.08, 0.11);
    }

    gravhandUnfuse() {
      this.tone(620, 310, 0.12, 'triangle', 0.07);
    }

    aetherToggle(on) {
      if (on) {
        this.tone(260, 520, 0.12, 'triangle', 0.08);
        this.tone(520, 780, 0.16, 'sine', 0.07, 0.06);
      } else {
        this.tone(520, 210, 0.14, 'triangle', 0.07);
      }
    }

    springBounce() {
      this.tone(180, 680, 0.22, 'sine', 0.1);
      this.tone(320, 960, 0.18, 'triangle', 0.06, 0.03);
    }

    gleam() {
      this.tone(987.77, 987.77, 0.09, 'sine', 0.07, 0);
      this.tone(1318.5, 1318.5, 0.18, 'sine', 0.07, 0.065);
    }

    shrineChime() {
      // Lush discovery arpeggio (D major 9th)
      const notes = [293.66, 369.99, 440.0, 587.33, 659.25, 880.0];
      notes.forEach((n, idx) => {
        this.tone(n, n * 1.005, 0.45, 'triangle', 0.075, idx * 0.075);
      });
    }

    quickbuild() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        this.tone(n, n, 0.22, 'sine', 0.07, idx * 0.05);
      });
    }

    hurt() {
      this.tone(190, 110, 0.16, 'sawtooth', 0.08);
    }
  }

  global.SkyreachAudio = { SoundEngine };
})(window);
