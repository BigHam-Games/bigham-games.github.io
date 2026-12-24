// Iron Clash: Iron Clash — Procedural WebAudio Sound & HIGH-ADRENALINE WAR MUSIC Engine (100% Offline)
(function (global) {
  'use strict';

  function makeDistortionCurve(amount = 34) {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  class ArenaAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicMuted = false;
      this.musicBus = null;
      this.distBus = null;
      this.musicNoiseBuf = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicRunning = false;
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    ensure() {
      if (this.muted) return null;
      return this.ensureContext();
    }

    ensureMusicBus() {
      if (this.musicMuted) return null;
      const ctx = this.ensureContext();
      if (!ctx) return null;

      if (!this.musicBus) {
        // Master war-music compressor + warm punch bus so heavy metal riffs stay huge & clean!
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 12;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.12;

        const masterGain = ctx.createGain();
        masterGain.gain.value = 0.34;

        const cabFilter = ctx.createBiquadFilter();
        cabFilter.type = 'lowpass';
        cabFilter.frequency.value = 7400;

        masterGain.connect(cabFilter);
        cabFilter.connect(comp);
        comp.connect(ctx.destination);
        this.musicBus = masterGain;

        // Dedicated Heavy-Metal Distortion Bus (WaveShaper + Guitar Cabinet EQ!)
        const distIn = ctx.createGain();
        distIn.gain.value = 1.45;
        const shaper = ctx.createWaveShaper();
        shaper.curve = makeDistortionCurve(42);
        shaper.oversample = '2x';
        const guitarCab = ctx.createBiquadFilter();
        guitarCab.type = 'lowpass';
        guitarCab.frequency.value = 2650;
        guitarCab.Q.value = 1.1;
        const distOut = ctx.createGain();
        distOut.gain.value = 0.42;

        distIn.connect(shaper);
        shaper.connect(guitarCab);
        guitarCab.connect(distOut);
        distOut.connect(this.musicBus);
        this.distBus = distIn;
      }

      if (!this.musicNoiseBuf) {
        const len = Math.floor(ctx.sampleRate * 0.45);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.musicNoiseBuf = buf;
      }

      return { ctx, bus: this.musicBus, dist: this.distBus };
    }

    // =========================================================================
    // FULL-ADRENALINE WAR SOUNDTRACK (152 BPM Industrial Metal / Cyber-Warfare!)
    // 16-Bar 4-Phase Escalating Cycle:
    //   Phase 1 (Bars  0-3): Armored Charge (Chugging Phrygian Power-Chords + War-Horns)
    //   Phase 2 (Bars  4-7): Full-Scale Assault (Screaming Metal Lead + Double-Bass Drums)
    //   Phase 3 (Bars 8-11): OVERDRIVE FRENZY (Blistering 16th Shred Arps + Relentless Kicks)
    //   Phase 4 (Bars 12-15): Heavy Titan Stomp + Machine-Gun Snare Roll into Drop!
    // =========================================================================
    startBattleMusic() {
      if (this.musicMuted || this.musicRunning) return;
      this.musicRunning = true;
      this.musicStep = 0;
      const stepMs = 98; // ~153 BPM relentless adrenaline 16th-note pulse!
      this.playMusicStep();
      this.musicTimer = setInterval(() => this.playMusicStep(), stepMs);
    }

    stopBattleMusic() {
      this.musicRunning = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playMusicStep() {
      if (!this.musicRunning || this.musicMuted) return;
      const m = this.ensureMusicBus();
      if (!m || m.ctx.state !== 'running') return;
      const { ctx, bus, dist } = m;
      const now = ctx.currentTime + 0.015;

      const step256 = this.musicStep % 256;
      const bar = Math.floor(step256 / 16); // 0..15
      const s = step256 % 16;               // 0..15 within bar
      const phase = Math.floor(bar / 4);    // 0: Charge | 1: Assault | 2: Overdrive | 3: Stomp/Build
      this.musicStep++;

      // Aggressive D-Phrygian War Metal Progression (D2, Eb2, F2, Bb1, C2, A1)
      const roots = [
        73.42, 77.78, 73.42, 65.41, // Phase 0: D -> Eb -> D -> C (menacing war riff!)
        73.42, 58.27, 65.41, 55.00, // Phase 1: D -> Bb -> C -> A (heroic assault!)
        73.42, 87.31, 77.78, 82.41, // Phase 2: D -> F  -> Eb -> E (overdrive frenzy!)
        73.42, 58.27, 65.41, 73.42, // Phase 3: Heavy stomp -> snare climb!
      ];
      const root = roots[bar];
      const fifth = root * 1.498;
      const isBuildBar = bar === 15;
      const isFillEnd = (bar % 4 === 3) && s >= 12;

      // 1) THUNDEROUS DOUBLE-BASS WAR KICK DRUMS!
      const kickNormal = s === 0 || s === 2 || s === 6 || s === 8 || s === 10 || (s === 14 && bar % 2 === 1);
      const kickOverdrive = s === 0 || s === 1 || s === 2 || s === 6 || s === 8 || s === 9 || s === 10 || s === 14;
      const kickStomp = s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14;
      const isKick = isBuildBar ? (s % 2 === 0)
        : phase === 2 ? kickOverdrive
        : phase === 3 ? kickStomp
        : kickNormal;

      if (isKick) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
        g.gain.setValueAtTime(0.50, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g); g.connect(bus);
        osc.start(now); osc.stop(now + 0.14);

        // Crisp beater click transient so double-kicks cut through heavy guitars!
        const click = ctx.createOscillator();
        const cg = ctx.createGain();
        click.type = 'triangle';
        click.frequency.setValueAtTime(920, now);
        click.frequency.exponentialRampToValueAtTime(180, now + 0.02);
        cg.gain.setValueAtTime(0.16, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
        click.connect(cg); cg.connect(bus);
        click.start(now); click.stop(now + 0.03);
      }

      // 2) CRACKING INDUSTRIAL WAR-SNARE + MACHINE-GUN ROLLS!
      const isSnare = isBuildBar ? (s >= 8 || s === 4)
        : (s === 4 || s === 12 || (isFillEnd && (s === 13 || s === 15)));
      if (isSnare) {
        const src = ctx.createBufferSource();
        src.buffer = this.musicNoiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1900, now);
        bp.Q.value = 0.75;
        const g = ctx.createGain();
        const ramp = isBuildBar ? (0.14 + (s / 16) * 0.22) : 0.28;
        g.gain.setValueAtTime(ramp, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        src.connect(bp); bp.connect(g); g.connect(bus);
        src.start(now); src.stop(now + 0.15);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(225, now);
        body.frequency.exponentialRampToValueAtTime(95, now + 0.075);
        bg.gain.setValueAtTime(0.20, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        body.connect(bg); bg.connect(bus);
        body.start(now); body.stop(now + 0.09);
      }

      // 3) EXPLOSIVE CRASH CYMBALS ON PHASE DROPS + FAST AGGRESSIVE HI-HATS!
      if (s === 0 && (bar % 4 === 0 || (phase >= 1 && bar % 2 === 0))) {
        const src = ctx.createBufferSource();
        src.buffer = this.musicNoiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(4200, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(bar % 4 === 0 ? 0.18 : 0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        src.connect(hp); hp.connect(g); g.connect(bus);
        src.start(now); src.stop(now + 0.44);
      } else if (s % 2 === 0 || (phase === 2 && s % 2 === 1)) {
        const src = ctx.createBufferSource();
        src.buffer = this.musicNoiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(7200, now);
        const g = ctx.createGain();
        const accent = s === 2 || s === 6 || s === 10 || s === 14;
        g.gain.setValueAtTime(accent ? 0.085 : 0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (accent ? 0.065 : 0.028));
        src.connect(hp); hp.connect(g); g.connect(bus);
        src.start(now); src.stop(now + 0.07);
      }

      // 4) POUNDING TAIKO WAR-TOM FILL ON BAR 3, 7, 11!
      if ((bar === 3 || bar === 7 || bar === 11) && s >= 12) {
        const tomHz = [140, 118, 98, 78][s - 12];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(tomHz, now);
        osc.frequency.exponentialRampToValueAtTime(tomHz * 0.55, now + 0.12);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g); g.connect(bus);
        osc.start(now); osc.stop(now + 0.14);
      }

      // 5) DISTORTED HEAVY-METAL CHUGGING POWER-CHORD GUITAR RIFF (WaveShaper Driven!)
      // Tight palm-muted chug pattern with open roaring chord hits!
      const chugPat = phase === 3
        ? [2, 0, 0, 2, 0, 0, 2, 0, 2, 0, 0, 2, 1, 1, 2, 1] // Heavy Titan stomp!
        : [2, 1, 1, 2, 0, 1, 2, 1, 2, 1, 1, 2, 0, 1, 2, 1]; // Blistering war-metal chug!
      const chug = chugPat[s];
      if (chug > 0) {
        const dur = chug === 2 ? 0.16 : 0.075;
        const vol = chug === 2 ? 0.22 : 0.14;
        // Root + 5th + Slight detuned grit for huge metal guitar wall!
        for (const [hz, det] of [[root, 0], [fifth, 0], [root * 2, 5]]) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(hz, now);
          if (det) osc.detune.setValueAtTime(det, now);
          g.gain.setValueAtTime(vol, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(g); g.connect(dist);
          osc.start(now); osc.stop(now + dur + 0.01);
        }
      }

      // 6) MASSIVE CINEMATIC WAR-HORN "BRAAAM" BLASTS ON BIG DROPS!
      if (s === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12)) {
        for (const [hz, det] of [[root, -9], [root, 9], [fifth, 0], [root * 2, -5]]) {
          const osc = ctx.createOscillator();
          const flt = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(hz, now);
          osc.detune.setValueAtTime(det, now);
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(340, now);
          flt.frequency.linearRampToValueAtTime(1450, now + 0.22);
          flt.frequency.exponentialRampToValueAtTime(380, now + 1.35);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.095, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + 1.40);
          osc.connect(flt); flt.connect(g); g.connect(bus);
          osc.start(now); osc.stop(now + 1.45);
        }
      }

      // 7) SCREAMING ADRENALINE LEAD SYNTH & OVERDRIVE SHRED ARPEGGIOS!
      let leadHz = 0;
      if (phase === 0) {
        // Dark aggressive tactical war pulse motif
        const p0 = [293.66, 0, 311.13, 0, 293.66, 0, 0, 261.63, 293.66, 0, 349.23, 0, 311.13, 293.66, 0, 0];
        leadHz = p0[s];
      } else if (phase === 1) {
        // Soaring heroic war-anthem lead melody!
        const p1 = [
          [587.33, 0, 622.25, 0, 698.46, 0, 587.33, 523.25, 587.33, 0, 0, 440.00, 523.25, 0, 587.33, 0],
          [466.16, 0, 587.33, 0, 698.46, 0, 587.33, 0, 880.00, 0, 698.46, 0, 622.25, 0, 587.33, 0],
          [523.25, 0, 659.25, 0, 783.99, 0, 880.00, 0, 783.99, 0, 659.25, 0, 587.33, 0, 523.25, 0],
          [440.00, 0, 554.37, 0, 659.25, 0, 880.00, 0, 783.99, 698.46, 659.25, 0, 554.37, 0, 0, 0],
        ];
        leadHz = p1[bar - 4][s];
      } else if (phase === 2) {
        // OVERDRIVE FRENZY: Blistering non-stop 16th-note cyber-shred arpeggio!
        const arpScale = [587.33, 622.25, 698.46, 880.00, 932.33, 1174.66];
        const idx = (s + bar * 3) % arpScale.length;
        leadHz = (s % 4 === 3) ? arpScale[5] : arpScale[idx];
      } else {
        // Phase 3: Rising emergency war-siren climax into Bar 1!
        const climb = [293.66, 311.13, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33,
                       622.25, 698.46, 783.99, 880.00, 932.33, 1046.50, 1174.66, 1396.91];
        leadHz = isBuildBar ? climb[s] : (s % 4 === 0 ? root * 4 : s % 4 === 2 ? fifth * 4 : 0);
      }

      if (leadHz > 0) {
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(leadHz, now);
        osc2.frequency.setValueAtTime(leadHz, now);
        osc2.detune.setValueAtTime(8, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(phase === 2 ? 3600 : 2800, now);
        flt.frequency.exponentialRampToValueAtTime(720, now + 0.16);
        const dur = phase === 2 ? 0.095 : 0.18;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(phase === 2 ? 0.075 : 0.088, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(flt); osc2.connect(flt);
        flt.connect(g); g.connect(dist);
        osc.start(now); osc2.start(now);
        osc.stop(now + dur + 0.01); osc2.stop(now + dur + 0.01);
      }
    }

    // =========================================================================
    // COMBAT & UI SOUND EFFECTS
    // =========================================================================
    tone(freq, dur, type = 'sawtooth', vol = 0.08, endFreq = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
      }
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    }

    noise(dur, vol = 0.08, highpass = 500) {
      const ctx = this.ensure();
      if (!ctx) return;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = highpass;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start();
    }

    autocannon() {
      this.tone(175 + Math.random() * 30, 0.06, 'sawtooth', 0.055, 65);
      this.noise(0.045, 0.05, 900);
    }
    shotgun() {
      this.tone(130, 0.14, 'sawtooth', 0.10, 42);
      this.noise(0.15, 0.11, 350);
    }
    plasma() {
      this.tone(620, 0.11, 'triangle', 0.07, 190);
    }
    pulse() {
      this.tone(440 + Math.random() * 60, 0.05, 'square', 0.04, 220);
    }
    arc() {
      this.tone(920 + Math.random() * 240, 0.08, 'sawtooth', 0.06, 380);
    }
    disc() {
      this.tone(760, 0.14, 'sine', 0.075, 420);
    }
    railgun() {
      this.tone(1320, 0.24, 'sawtooth', 0.11, 130);
      this.noise(0.16, 0.09, 1200);
    }
    missile() {
      this.tone(360, 0.20, 'sawtooth', 0.075, 920);
      this.noise(0.18, 0.065, 700);
    }
    rpg() {
      this.tone(160, 0.22, 'sawtooth', 0.09, 48);
      this.noise(0.20, 0.085, 320);
    }
    hit(crit = false) {
      this.tone(crit ? 920 : 320, crit ? 0.09 : 0.05, 'triangle', crit ? 0.085 : 0.05, crit ? 420 : 120);
    }
    coin() {
      this.tone(880, 0.08, 'sine', 0.07, 1320);
    }
    shieldBlock() {
      this.tone(540, 0.09, 'sine', 0.065, 820);
    }
    ability() {
      this.tone(240, 0.26, 'sine', 0.09, 760);
    }
    dash() {
      this.tone(190, 0.24, 'sawtooth', 0.085, 540);
      this.noise(0.18, 0.07, 600);
    }
    emp() {
      this.tone(860, 0.32, 'sawtooth', 0.105, 80);
    }
    capture() {
      this.tone(440, 0.14, 'triangle', 0.08, 660);
      setTimeout(() => this.tone(660, 0.22, 'triangle', 0.08, 880), 95);
    }
    kill() {
      this.tone(520, 0.11, 'triangle', 0.085, 780);
      setTimeout(() => this.tone(780, 0.18, 'triangle', 0.085, 1080), 85);
    }
    explosion() {
      this.tone(110, 0.36, 'sawtooth', 0.125, 28);
      this.noise(0.34, 0.13, 180);
    }
    barrelBoom() {
      this.tone(145, 0.44, 'sawtooth', 0.15, 24);
      this.tone(72, 0.48, 'sine', 0.16, 22);
      this.noise(0.42, 0.15, 140);
    }
    footstep(weight = 'light') {
      if (weight === 'hover') {
        this.tone(190 + Math.random() * 25, 0.09, 'sine', 0.018, 240);
      } else if (weight === 'heavy') {
        this.tone(74 + Math.random() * 10, 0.11, 'sine', 0.055, 32);
        this.noise(0.055, 0.032, 260);
      } else if (weight === 'medium') {
        this.tone(108 + Math.random() * 14, 0.075, 'triangle', 0.038, 48);
        this.noise(0.04, 0.024, 480);
      } else {
        this.tone(165 + Math.random() * 22, 0.048, 'triangle', 0.026, 82);
        this.noise(0.028, 0.018, 820);
      }
    }
    reflect() {
      this.tone(1180, 0.09, 'sine', 0.065, 1840);
      this.tone(740, 0.08, 'triangle', 0.045, 1320);
    }
    teleport() {
      this.tone(260, 0.20, 'sine', 0.08, 1280);
      this.noise(0.14, 0.055, 1600);
    }
    hitMarker(kind = 'hit') {
      if (kind === 'kill') {
        this.tone(720, 0.07, 'triangle', 0.075, 1180);
        setTimeout(() => this.tone(1180, 0.11, 'sine', 0.07, 1520), 45);
      } else if (kind === 'crit') {
        this.tone(1040, 0.07, 'triangle', 0.075, 1460);
      } else {
        this.tone(620 + Math.random() * 60, 0.035, 'triangle', 0.042, 420);
      }
    }
    uiClick() {
      this.tone(540, 0.05, 'sine', 0.05, 680);
    }
    countdown(step) {
      if (step === 0) {
        this.tone(660, 0.14, 'triangle', 0.10, 990);
        setTimeout(() => this.tone(990, 0.28, 'sawtooth', 0.085, 1320), 65);
      } else {
        const freq = step === 3 ? 440 : step === 2 ? 523 : 659;
        this.tone(freq, 0.14, 'triangle', 0.09, freq * 1.06);
      }
    }
    rankUp() {
      this.tone(523, 0.14, 'triangle', 0.095, 659);
      setTimeout(() => this.tone(659, 0.15, 'triangle', 0.095, 784), 95);
      setTimeout(() => this.tone(784, 0.28, 'triangle', 0.105, 1046), 195);
    }
    rankDown() {
      this.tone(330, 0.16, 'sawtooth', 0.07, 250);
      setTimeout(() => this.tone(240, 0.24, 'sawtooth', 0.075, 170), 130);
    }
  }

  global.MechArenaAudio = { ArenaAudio };
})(window);
