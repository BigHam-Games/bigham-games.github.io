// ============================================================================
// BIGHAM GAMES — PHOTOREALISTIC HEAVY-METAL STUDIO INTRO (Shared Across All Games!)
// Multi-layered 3D-extruded brushed-metal B & G spin in with studio spotlights,
// slam together with thunderous metallic audio, billowing smoke & 200+ bouncing
// welding sparks on a reflective steel floor, then reveal "BigHam Games" below!
// ============================================================================
(function (global) {
  'use strict';

  if (global.__BIGHAM_INTRO_PLAYED__) return;
  global.__BIGHAM_INTRO_PLAYED__ = true;

  function runBigHamIntro() {
    if (!document.body) return;

    const TOTAL_DURATION = 5.85; // Longer cinematic pacing (~5.85 seconds)
    const IMPACT_TIME = 1.85;    // Exact second B & G slam together!
    const TEXT_TIME = 2.18;      // "BigHam Games" emerges cleanly beneath B & G
    const FADE_START = 4.95;     // Smooth cinematic fade into the game

    // ---- Full-Screen Studio Overlay ----
    const overlay = document.createElement('div');
    overlay.id = 'bighamStudioIntro';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483647',
      'background:#04070d',
      'overflow:hidden',
      'user-select:none',
      'opacity:1',
    ].join(';');

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    overlay.appendChild(canvas);

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.textContent = 'Skip Intro ▸';
    skipBtn.style.cssText = [
      'position:absolute',
      'right:18px',
      'bottom:16px',
      'background:rgba(12,18,28,0.84)',
      'border:1px solid rgba(148,163,184,0.45)',
      'color:#cbd5e1',
      'font:700 12px "Segoe UI",Roboto,Ubuntu,sans-serif',
      'padding:6px 13px',
      'border-radius:999px',
      'cursor:pointer',
      'letter-spacing:0.4px',
    ].join(';');
    overlay.appendChild(skipBtn);

    const soundHint = document.createElement('div');
    soundHint.style.cssText = [
      'position:absolute',
      'left:18px',
      'bottom:18px',
      'color:rgba(203,213,225,0.88)',
      'font:700 11.5px "Segoe UI",Roboto,Ubuntu,sans-serif',
      'letter-spacing:0.3px',
      'pointer-events:none',
      'display:none',
    ].join(';');
    soundHint.textContent = '🔊 Click anywhere to enable intro music';
    overlay.appendChild(soundHint);

    document.body.appendChild(overlay);

    const ctx = canvas.getContext('2d');
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // ---- Pre-Baked Photorealistic 3D Extruded Brushed-Metal Letter Sprites ----
    let spriteB = null;
    let spriteG = null;
    let bakedSize = 0;

    function bakeRealisticMetalLetter(letter, fontSize, style) {
      const pad = Math.ceil(fontSize * 0.45);
      const cw = Math.ceil(fontSize * 1.15 + pad * 2);
      const ch = Math.ceil(fontSize * 1.15 + pad * 2);
      const S = 2; // 2x supersampling for razor-sharp brushed metal!
      const c = document.createElement('canvas');
      c.width = cw * S;
      c.height = ch * S;
      const g = c.getContext('2d');
      g.scale(S, S);
      g.translate(cw * 0.5, ch * 0.5);

      const font = `900 ${fontSize}px "Arial Black", "Impact", "Segoe UI", sans-serif`;
      g.font = font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';

      const isSteel = style === 'steel';

      // 1) Soft deep contact ambient occlusion shadow behind the 3D slab
      g.save();
      g.shadowColor = 'rgba(0, 0, 0, 0.85)';
      g.shadowBlur = 24;
      g.shadowOffsetX = 12;
      g.shadowOffsetY = 18;
      g.fillStyle = '#05080f';
      g.fillText(letter, 0, 0);
      g.restore();

      // 2) True 16-Layer 3D Solid Extruded Forged-Steel Depth Block!
      const depthSteps = 16;
      for (let d = depthSteps; d >= 1; d--) {
        const frac = d / depthSteps;
        const ox = d * 0.82;
        const oy = d * 1.05;
        // Side-wall realistic metallic shading (brighter near front lip, darker deeper back)
        const shade = Math.round(14 + (1 - frac) * 58);
        const rimCol = isSteel
          ? `rgb(${Math.round(shade * 0.72)}, ${Math.round(shade * 0.92)}, ${Math.min(255, Math.round(shade * 1.18))})`
          : `rgb(${Math.min(255, Math.round(shade * 1.32))}, ${Math.round(shade * 0.92)}, ${Math.round(shade * 0.48)})`;
        g.lineWidth = Math.max(7, fontSize * 0.052);
        g.strokeStyle = d === depthSteps ? '#04060b' : rimCol;
        g.strokeText(letter, ox, oy);
        g.fillStyle = rimCol;
        g.fillText(letter, ox, oy);
      }

      // 3) Dark Forged Outer Chamfer Bevel Frame
      g.lineWidth = Math.max(7.5, fontSize * 0.056);
      g.strokeStyle = '#0a0f18';
      g.strokeText(letter, 0, 0);

      // 4) Machined 45-degree Metallic Bevel Rim (lit top-left, shaded bottom-right)
      const bevelGrad = g.createLinearGradient(-fontSize * 0.45, -fontSize * 0.55, fontSize * 0.45, fontSize * 0.55);
      if (isSteel) {
        bevelGrad.addColorStop(0.0, '#ffffff');
        bevelGrad.addColorStop(0.28, '#93e5ff');
        bevelGrad.addColorStop(0.52, '#334155');
        bevelGrad.addColorStop(0.76, '#94a3b8');
        bevelGrad.addColorStop(1.0, '#0f172a');
      } else {
        bevelGrad.addColorStop(0.0, '#fffbeb');
        bevelGrad.addColorStop(0.28, '#fde047');
        bevelGrad.addColorStop(0.52, '#5c330c');
        bevelGrad.addColorStop(0.76, '#f59e0b');
        bevelGrad.addColorStop(1.0, '#271204');
      }
      g.lineWidth = Math.max(4.5, fontSize * 0.036);
      g.strokeStyle = bevelGrad;
      g.strokeText(letter, 0, 0);

      // 5) Realistic Horizon-Reflected Brushed Chrome/Titanium Face (masked to letter!)
      const faceCanvas = document.createElement('canvas');
      faceCanvas.width = cw * S;
      faceCanvas.height = ch * S;
      const fg = faceCanvas.getContext('2d');
      fg.scale(S, S);
      fg.translate(cw * 0.5, ch * 0.5);
      fg.font = font;
      fg.textAlign = 'center';
      fg.textBaseline = 'middle';

      // Complex realistic chrome horizon-band reflection gradient!
      const faceGrad = fg.createLinearGradient(0, -fontSize * 0.52, 0, fontSize * 0.52);
      if (isSteel) {
        faceGrad.addColorStop(0.00, '#f8fafc'); // Top sky catchlight
        faceGrad.addColorStop(0.18, '#cbd5e1');
        faceGrad.addColorStop(0.36, '#64748b');
        faceGrad.addColorStop(0.47, '#182232'); // Sharp dark studio horizon reflection!
        faceGrad.addColorStop(0.51, '#38bdf8'); // Electric cyan horizon rim!
        faceGrad.addColorStop(0.58, '#94a3b8');
        faceGrad.addColorStop(0.78, '#334155');
        faceGrad.addColorStop(0.92, '#7dd3fc'); // Floor bounce highlight
        faceGrad.addColorStop(1.00, '#1e293b');
      } else {
        faceGrad.addColorStop(0.00, '#fffdf0'); // Bright hot specular top
        faceGrad.addColorStop(0.18, '#fde68a');
        faceGrad.addColorStop(0.36, '#b45309');
        faceGrad.addColorStop(0.47, '#291506'); // Dark metallic horizon line!
        faceGrad.addColorStop(0.52, '#facc15'); // Bright molten gold horizon gleam!
        faceGrad.addColorStop(0.60, '#d97706');
        faceGrad.addColorStop(0.78, '#78350f');
        faceGrad.addColorStop(0.92, '#fcd34d'); // Floor bounce reflection
        faceGrad.addColorStop(1.00, '#451a03');
      }
      fg.fillStyle = faceGrad;
      fg.fillText(letter, 0, 0);

      // Clip brushed-metal hairline grain & micro-scratches strictly inside the letter!
      fg.globalCompositeOperation = 'source-atop';

      // Fine anisotropic brushed-titanium directional grain
      for (let y = -fontSize * 0.6; y <= fontSize * 0.6; y += 1.7) {
        const bright = ((Math.sin(y * 12.7) * 43758.5) % 1 + 1) % 1;
        fg.strokeStyle = bright > 0.52
          ? `rgba(255, 255, 255, ${(0.05 + bright * 0.09).toFixed(3)})`
          : `rgba(4, 8, 16, ${(0.07 + (1 - bright) * 0.11).toFixed(3)})`;
        fg.lineWidth = 0.85;
        fg.beginPath();
        fg.moveTo(-fontSize * 0.7, y);
        fg.lineTo(fontSize * 0.7, y + (isSteel ? -4 : 4));
        fg.stroke();
      }

      // Subtle diagonal machined specular studio softbox reflection
      const softbox = fg.createLinearGradient(-fontSize * 0.5, -fontSize * 0.5, fontSize * 0.3, fontSize * 0.45);
      softbox.addColorStop(0.0, 'rgba(255,255,255,0.22)');
      softbox.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      softbox.addColorStop(0.55, 'rgba(0,0,0,0.16)');
      softbox.addColorStop(1.0, 'rgba(255,255,255,0.08)');
      fg.fillStyle = softbox;
      fg.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);

      // Subtle battle-forged micro-scratches for raw industrial realism
      fg.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      fg.lineWidth = 0.7;
      for (let i = 0; i < 18; i++) {
        const sx = (Math.sin(i * 47.3) * 0.36) * fontSize;
        const sy = (Math.cos(i * 31.7) * 0.42) * fontSize;
        const ang = (i * 0.7) % Math.PI;
        const len = 8 + (i % 5) * 4;
        fg.beginPath();
        fg.moveTo(sx, sy);
        fg.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        fg.stroke();
      }

      // Composite brushed-metal face onto main extruded letter sprite
      g.drawImage(faceCanvas, -cw * 0.5, -ch * 0.5, cw, ch);

      // 6) Crisp Inner Machined Specular Edge Highlight (top-left catchlight!)
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.lineWidth = 1.6;
      g.strokeStyle = isSteel ? 'rgba(224, 248, 255, 0.55)' : 'rgba(255, 248, 200, 0.55)';
      g.strokeText(letter, -1.2, -1.2);
      g.restore();

      return { canvas: c, w: cw, h: ch };
    }

    function ensureBakedSprites(letterSize) {
      const target = Math.round(letterSize / 4) * 4;
      if (spriteB && spriteG && Math.abs(target - bakedSize) < 8) return;
      bakedSize = target;
      spriteB = bakeRealisticMetalLetter('B', target, 'steel');
      spriteG = bakeRealisticMetalLetter('G', target, 'gold');
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    // ---- Upgraded Longer Cinematic Heavy-Metal WebAudio Score & Impact SFX ----
    const AC = global.AudioContext || global.webkitAudioContext;
    let ac = null;
    let musicScheduled = false;
    let impactAudioPlayed = false;

    function createAudio() {
      if (!AC || ac) return ac;
      try { ac = new AC(); } catch (_) { ac = null; }
      return ac;
    }

    function playTone(freq, startOffset, dur, type, vol, endFreq, attack) {
      if (!ac || ac.state !== 'running') return;
      const now = ac.currentTime + Math.max(0, startOffset);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      const atk = attack !== undefined ? attack : Math.min(0.025, dur * 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    function playNoise(startOffset, dur, vol, filterFreq, qVal, filterType) {
      if (!ac || ac.state !== 'running') return;
      const now = ac.currentTime + Math.max(0, startOffset);
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.42));
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = filterType || 'bandpass';
      flt.frequency.setValueAtTime(filterFreq || 1200, now);
      flt.Q.setValueAtTime(qVal || 1.2, now);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    }

    function scheduleSpinMusic(currentT) {
      if (!ac || ac.state !== 'running' || musicScheduled) return;
      musicScheduled = true;
      soundHint.style.display = 'none';

      // Deep cinematic studio tension drone rising into the collision
      if (currentT < IMPACT_TIME - 0.1) {
        const rem = IMPACT_TIME - currentT;
        playTone(55.0, 0, rem, 'triangle', 0.085, 73.42, 0.18);
        playTone(110.0, 0, rem, 'sawtooth', 0.028, 146.83, 0.25);
      }

      // Driving cinematic synth arpeggio building speed as B & G spiral inward!
      const arpNotes = [
        [0.08, 146.83], [0.24, 220.00], [0.40, 293.66], [0.56, 349.23],
        [0.72, 440.00], [0.88, 523.25], [1.04, 587.33], [1.19, 698.46],
        [1.33, 880.00], [1.46, 1046.50], [1.58, 1174.66], [1.70, 1396.91],
      ];
      for (const [at, hz] of arpNotes) {
        const dt = at - currentT;
        if (dt >= -0.05) {
          playTone(hz, Math.max(0, dt), 0.24, 'sawtooth', 0.048, hz * 1.01);
          playTone(hz * 0.5, Math.max(0, dt), 0.20, 'triangle', 0.042, hz * 0.5);
        }
      }

      // Heavy industrial bass pulse hits
      for (const bt of [0.10, 0.45, 0.80, 1.12, 1.40, 1.62]) {
        const dt = bt - currentT;
        if (dt >= -0.05) {
          playTone(82.4, Math.max(0, dt), 0.24, 'triangle', 0.115, 48);
          playNoise(Math.max(0, dt), 0.06, 0.05, 1800, 1.8);
        }
      }

      // Rising turbine / forged-metal spinning air whoosh!
      if (currentT < IMPACT_TIME - 0.15) {
        const ws = Math.max(0, 0.35 - currentT);
        playNoise(ws, Math.max(0.25, IMPACT_TIME - Math.max(0.35, currentT)), 0.11, 780, 1.0);
      }
    }

    function playImpactBangAndTheme() {
      if (!ac || ac.state !== 'running' || impactAudioPlayed) return;
      impactAudioPlayed = true;
      soundHint.style.display = 'none';

      // 1) THUNDEROUS CINEMATIC SUB-BASS DROP!
      playTone(148, 0, 1.05, 'sine', 0.26, 26, 0.005);
      playTone(98, 0, 0.65, 'triangle', 0.17, 28, 0.005);

      // 2) HEAVY FORGED TITANIUM ANVIL CLANG (6 metallic inharmonic partials + crisp transient!)
      playTone(485, 0, 0.58, 'square', 0.072, 410, 0.003);
      playTone(842, 0, 0.48, 'sawtooth', 0.060, 790, 0.003);
      playTone(1390, 0, 0.38, 'triangle', 0.058, 1280, 0.002);
      playTone(2180, 0, 0.28, 'sine', 0.050, 2050, 0.002);
      playTone(3120, 0, 0.20, 'triangle', 0.036, 2940, 0.002);
      playNoise(0, 0.32, 0.22, 1950, 0.7);

      // 3) REALISTIC WELDING SPARK SIZZLE & FLOOR BOUNCE CRACKLES!
      for (let i = 0; i < 10; i++) {
        playNoise(0.05 + i * 0.075, 0.085, 0.055 * (1 - i * 0.07), 3600 + i * 380, 2.4, 'highpass');
      }

      // 4) MASSIVE HEROIC STUDIO ANTHEM CHORD (Rich warm D-Major brass/synth pad!)
      const chord = [73.42, 146.83, 220.00, 293.66, 369.99, 440.00, 587.33];
      for (const hz of chord) {
        playTone(hz, 0.07, 3.15, 'sawtooth', 0.026, hz, 0.14);
        playTone(hz, 0.07, 3.30, 'triangle', 0.032, hz, 0.18);
      }

      // 5) SOARING REVEAL MELODY AS "BigHam Games" LOCKS IN!
      playTone(440.00, 0.30, 0.45, 'triangle', 0.058, 440.00, 0.02); // A4
      playTone(587.33, 0.52, 0.48, 'triangle', 0.064, 587.33, 0.02); // D5
      playTone(659.25, 0.76, 0.48, 'triangle', 0.064, 659.25, 0.02); // E5
      playTone(739.99, 1.00, 1.45, 'triangle', 0.072, 739.99, 0.03); // F#5
      playTone(1174.66, 1.04, 1.65, 'sine', 0.042, 1174.66, 0.06);   // D6 shimmer
      playTone(1479.98, 1.32, 1.50, 'sine', 0.028, 1479.98, 0.08);   // F#6 sparkle
    }

    function tryStartAudio(currentT) {
      createAudio();
      if (!ac) return;
      if (ac.state === 'suspended') {
        soundHint.style.display = 'block';
        Promise.resolve(ac.resume()).then(() => {
          if (ac && ac.state === 'running') {
            soundHint.style.display = 'none';
            if (currentT < IMPACT_TIME) scheduleSpinMusic(currentT);
            else if (!impactAudioPlayed) playImpactBangAndTheme();
          }
        }).catch(() => {});
      } else if (ac.state === 'running') {
        if (currentT < IMPACT_TIME) scheduleSpinMusic(currentT);
        else if (!impactAudioPlayed) playImpactBangAndTheme();
      }
    }

    // ---- Photorealistic Welding Sparks, Volumetric Smoke, Shockwaves & Dust ----
    const sparks = [];
    const smokePlumes = [];
    const shockwaves = [];
    const trailB = [];
    const trailG = [];
    const dustMotes = [];

    for (let i = 0; i < 65; i++) {
      dustMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.9 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.015,
        vy: -0.012 - Math.random() * 0.028,
        col: i % 3 === 0 ? '#7dd3fc' : i % 3 === 1 ? '#fde68a' : '#cbd5e1',
        a: 0.12 + Math.random() * 0.34,
      });
    }

    let impactTriggered = false;
    let camShake = 0;
    let flashAlpha = 0;

    function triggerImpact(cx, cy, letterSize) {
      impactTriggered = true;
      camShake = Math.min(30, letterSize * 0.16);
      flashAlpha = 0.96;
      playImpactBangAndTheme();

      // 3 crisp realistic heat/plasma shockwaves
      shockwaves.push({ x: cx, y: cy, r: 10, maxR: letterSize * 2.7, col: '#ffffff', lw: 11, life: 0.52, maxLife: 0.52 });
      shockwaves.push({ x: cx, y: cy, r: 14, maxR: letterSize * 3.5, col: '#38f2ff', lw: 6.5, life: 0.78, maxLife: 0.78 });
      shockwaves.push({ x: cx, y: cy, r: 8, maxR: letterSize * 4.1, col: '#fbbf24', lw: 5, life: 0.95, maxLife: 0.95 });

      // Billowing dark metallic impact smoke illuminated by orange/cyan inner fire!
      for (let i = 0; i < 26; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 195;
        const life = 1.4 + Math.random() * 1.4;
        smokePlumes.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * letterSize * 0.45,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          r: 18 + Math.random() * 28,
          grow: 24 + Math.random() * 28,
          life,
          maxLife: life,
          tint: i % 2 === 0 ? 'rgba(56, 189, 248,' : 'rgba(251, 146, 60,',
        });
      }

      // 210 PHOTOREALISTIC WELDING/FORGE SPARKS (with gravity + floor bounce physics!)
      const sparkPalette = ['#ffffff', '#fffbeb', '#fef08a', '#facc15', '#fb923c', '#f97316', '#7dd3fc'];
      for (let i = 0; i < 210; i++) {
        const seamJet = i < 80;
        const ang = seamJet
          ? (Math.random() < 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5) + (Math.random() - 0.5) * 0.95
          : Math.random() * Math.PI * 2;
        const spd = (seamJet ? 360 : 180) + Math.random() * 760;
        const life = 0.85 + Math.random() * 1.95;
        sparks.push({
          x: cx + (Math.random() - 0.5) * 10,
          y: cy + (Math.random() - 0.5) * letterSize * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          life,
          maxLife: life,
          size: 1.4 + Math.random() * 2.8,
          col: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
          bounces: 0,
        });
      }
    }

    // ---- Draw Pre-Baked Metallic Letter + Dynamic Studio Sheen Sweep ----
    function drawMetalSprite(spr, x, y, rot, scale, sheenPhase, isCyan) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);

      ctx.drawImage(spr.canvas, -spr.w * 0.5, -spr.h * 0.5, spr.w, spr.h);

      // Dynamic animated specular studio reflection sweeping across the metal!
      if (sheenPhase > 0 && sheenPhase < 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sx = (sheenPhase * 2.4 - 1.2) * bakedSize;
        const sg = ctx.createRadialGradient(sx, -bakedSize * 0.12, 4, sx, -bakedSize * 0.12, bakedSize * 0.44);
        sg.addColorStop(0, isCyan ? 'rgba(224, 248, 255, 0.52)' : 'rgba(255, 250, 210, 0.52)');
        sg.addColorStop(0.5, isCyan ? 'rgba(56, 242, 255, 0.16)' : 'rgba(250, 204, 21, 0.16)');
        sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, -bakedSize * 0.12, bakedSize * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    // ---- Lifecycle & Controls ----
    let finished = false;
    let rafId = 0;
    const startTs = performance.now();
    let lastTs = startTs;

    function cleanup() {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (ac) {
        try { ac.close(); } catch (_) {}
        ac = null;
      }
    }

    function onKeyDown(e) {
      if (finished) return;
      const t = (performance.now() - startTs) / 1000;
      tryStartAudio(t);
      if ((e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && t > 0.35) {
        e.preventDefault();
        e.stopPropagation();
        cleanup();
      }
    }

    skipBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      cleanup();
    });

    overlay.addEventListener('pointerdown', (e) => {
      if (e.target === skipBtn) return;
      e.stopPropagation();
      tryStartAudio((performance.now() - startTs) / 1000);
    });

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown, true);
    tryStartAudio(0);

    // ---- Main 60 FPS Cinema Render Loop ----
    function frame(now) {
      if (finished) return;
      const t = (now - startTs) / 1000;
      const dt = Math.min(0.045, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (t >= TOTAL_DURATION) {
        cleanup();
        return;
      }

      const cx = vw * 0.5;
      const cy = vh * 0.42;
      const letterSize = Math.max(108, Math.min(228, Math.min(vw * 0.23, vh * 0.31)));
      const halfGap = letterSize * 0.40;
      const floorY = cy + letterSize * 0.88;

      ensureBakedSprites(letterSize);

      if (!impactTriggered && t >= IMPACT_TIME) {
        triggerImpact(cx, cy, letterSize);
      }

      camShake *= Math.exp(-8.2 * dt);
      flashAlpha = Math.max(0, flashAlpha - dt * 2.4);

      // Update sparks with realistic gravity + bouncing off the brushed-steel floor!
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 680 * dt;
        sp.vx *= Math.exp(-0.95 * dt);
        if (sp.y >= floorY && sp.vy > 0 && sp.bounces < 3) {
          sp.y = floorY;
          sp.vy = -sp.vy * (0.36 + Math.random() * 0.22);
          sp.vx *= 0.76;
          sp.bounces++;
        }
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      // Update billowing smoke plumes
      for (let i = smokePlumes.length - 1; i >= 0; i--) {
        const sm = smokePlumes[i];
        sm.x += sm.vx * dt;
        sm.y += sm.vy * dt;
        sm.vx *= Math.exp(-2.2 * dt);
        sm.vy *= Math.exp(-2.0 * dt);
        sm.r += sm.grow * dt;
        sm.life -= dt;
        if (sm.life <= 0) smokePlumes.splice(i, 1);
      }

      // Update shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        const p = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.r = 12 + (sw.maxR - 12) * (1 - Math.pow(1 - p, 3));
        if (sw.life <= 0) shockwaves.splice(i, 1);
      }

      // =====================================================================
      // 1) STUDIO BACKDROP + VOLUMETRIC OVERHEAD SPOTLIGHTS + REFLECTIVE FLOOR
      // =====================================================================
      const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(vw, vh) * 0.78);
      bg.addColorStop(0.0, '#121d2e');
      bg.addColorStop(0.45, '#09101c');
      bg.addColorStop(1.0, '#020408');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Sweeping Volumetric Studio God-Ray Spotlights (Cyan left beam + Gold right beam!)
      const spotFade = Math.min(1, t / 0.55);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sway = Math.sin(t * 0.85) * vw * 0.04;

      const beamL = ctx.createLinearGradient(cx - vw * 0.28, 0, cx + sway, floorY + 90);
      beamL.addColorStop(0, `rgba(56, 242, 255, ${(0.14 * spotFade).toFixed(3)})`);
      beamL.addColorStop(0.65, `rgba(56, 189, 248, ${(0.04 * spotFade).toFixed(3)})`);
      beamL.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamL;
      ctx.beginPath();
      ctx.moveTo(cx - vw * 0.34, 0);
      ctx.lineTo(cx - vw * 0.14, 0);
      ctx.lineTo(cx + vw * 0.12 + sway, floorY + 120);
      ctx.lineTo(cx - vw * 0.24 + sway, floorY + 120);
      ctx.closePath();
      ctx.fill();

      const beamR = ctx.createLinearGradient(cx + vw * 0.28, 0, cx - sway, floorY + 90);
      beamR.addColorStop(0, `rgba(250, 204, 21, ${(0.13 * spotFade).toFixed(3)})`);
      beamR.addColorStop(0.65, `rgba(249, 115, 22, ${(0.04 * spotFade).toFixed(3)})`);
      beamR.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamR;
      ctx.beginPath();
      ctx.moveTo(cx + vw * 0.14, 0);
      ctx.lineTo(cx + vw * 0.34, 0);
      ctx.lineTo(cx + vw * 0.24 - sway, floorY + 120);
      ctx.lineTo(cx - vw * 0.12 - sway, floorY + 120);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Dark Brushed-Steel Studio Floor Plane below floorY
      const floorGrad = ctx.createLinearGradient(0, floorY - 12, 0, vh);
      floorGrad.addColorStop(0.0, 'rgba(18, 28, 44, 0.92)');
      floorGrad.addColorStop(0.18, 'rgba(9, 14, 24, 0.96)');
      floorGrad.addColorStop(1.0, '#020408');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY - 12, vw, vh - floorY + 12);

      // Subtle horizon specular line on the steel floor
      const hLine = ctx.createLinearGradient(cx - vw * 0.42, floorY - 12, cx + vw * 0.42, floorY - 12);
      hLine.addColorStop(0, 'rgba(56,242,255,0)');
      hLine.addColorStop(0.5, 'rgba(148,163,184,0.22)');
      hLine.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = hLine;
      ctx.fillRect(cx - vw * 0.42, floorY - 12, vw * 0.84, 1.5);

      // Floating illuminated studio dust motes
      for (const m of dustMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
        ctx.globalAlpha = m.a;
        ctx.fillStyle = m.col;
        ctx.beginPath();
        ctx.arc(m.x * vw, m.y * vh, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const shakeX = camShake > 0.3 ? (Math.random() - 0.5) * camShake * 2 : 0;
      const shakeY = camShake > 0.3 ? (Math.random() - 0.5) * camShake * 2 : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // =====================================================================
      // 2) COMPUTE B & G 3D-LIKE SPINNING ORBIT -> HIGH-VELOCITY COLLISION!
      // =====================================================================
      let bx, by, brot, bscale;
      let gx, gy, grot, gscale;

      if (t < IMPACT_TIME) {
        const u = t / IMPACT_TIME;
        if (u < 0.84) {
          const p = u / 0.84;
          const ease = 1 - Math.pow(1 - p, 2.0);
          const orbitR = (1 - ease * 0.58) * Math.min(vw * 0.36, letterSize * 2.25);
          const orbitAng = Math.PI + p * Math.PI * 3.6; // Smooth multi-rotation spin around each other!
          bx = cx + Math.cos(orbitAng) * orbitR;
          by = cy + Math.sin(orbitAng) * orbitR * 0.52;
          gx = cx + Math.cos(orbitAng + Math.PI) * orbitR;
          gy = cy + Math.sin(orbitAng + Math.PI) * orbitR * 0.52;

          // Realistic depth scale modulation as each letter passes front/back of orbit!
          const depthB = 1 + Math.sin(orbitAng) * 0.14;
          const depthG = 1 + Math.sin(orbitAng + Math.PI) * 0.14;

          brot = (1 - p) * Math.PI * 5.0;
          grot = -(1 - p) * Math.PI * 5.0;
          bscale = (0.48 + p * 0.54) * depthB;
          gscale = (0.48 + p * 0.54) * depthG;

          // Shed subtle pre-collision hot friction sparks during fast spin!
          if (p > 0.35 && Math.random() < 0.55) {
            const srcX = Math.random() < 0.5 ? bx : gx;
            const srcY = Math.random() < 0.5 ? by : gy;
            sparks.push({
              x: srcX, y: srcY,
              vx: (Math.random() - 0.5) * 260,
              vy: (Math.random() - 0.5) * 220 - 40,
              life: 0.35 + Math.random() * 0.35, maxLife: 0.7,
              size: 1.5, col: Math.random() < 0.5 ? '#7dd3fc' : '#fde047', bounces: 2,
            });
          }
        } else {
          // Final explosive whip-slam into the exact collision point!
          const slam = (u - 0.84) / 0.16;
          const slamEase = Math.pow(slam, 2.5);
          const pullR = Math.min(vw * 0.36, letterSize * 2.25) * 0.42;
          const startAng = Math.PI + Math.PI * 3.6;
          const bStartX = cx + Math.cos(startAng) * pullR;
          const bStartY = cy + Math.sin(startAng) * pullR * 0.52;
          const gStartX = cx + Math.cos(startAng + Math.PI) * pullR;
          const gStartY = cy + Math.sin(startAng + Math.PI) * pullR * 0.52;

          bx = bStartX + (cx - halfGap - bStartX) * slamEase;
          by = bStartY + (cy - bStartY) * slamEase;
          gx = gStartX + (cx + halfGap - gStartX) * slamEase;
          gy = gStartY + (cy - gStartY) * slamEase;

          brot = (1 - slamEase) * 0.38;
          grot = -(1 - slamEase) * 0.38;
          bscale = 1.02 + slam * 0.08;
          gscale = 1.02 + slam * 0.08;
        }

        trailB.push({ x: bx, y: by });
        trailG.push({ x: gx, y: gy });
        if (trailB.length > 20) trailB.shift();
        if (trailG.length > 20) trailG.shift();

        // Glowing metallic energy motion trails
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [trail, col] of [[trailB, '#38f2ff'], [trailG, '#f59e0b']]) {
          for (let i = 1; i < trail.length; i++) {
            const frac = i / trail.length;
            ctx.strokeStyle = col;
            ctx.globalAlpha = frac * 0.42;
            ctx.lineWidth = frac * letterSize * 0.15;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
            ctx.lineTo(trail[i].x, trail[i].y);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else {
        // Post-impact: heavy forged-metal recoil + locked solid stance!
        const post = t - IMPACT_TIME;
        const bounce = Math.sin(post * 22) * Math.exp(-post * 7.5) * letterSize * 0.075;
        const popScale = 1 + Math.exp(-post * 9.5) * 0.12;
        bx = cx - halfGap - Math.max(0, bounce);
        by = cy;
        gx = cx + halfGap + Math.max(0, bounce);
        gy = cy;
        brot = -bounce * 0.0032;
        grot = bounce * 0.0032;
        bscale = popScale;
        gscale = popScale;
      }

      // =====================================================================
      // 3) REALISTIC FLOOR REFLECTIONS OF GIANT B & G ON BRUSHED STEEL!
      // =====================================================================
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, floorY - 12, vw, vh - floorY + 12);
      ctx.clip();
      ctx.globalAlpha = 0.24;
      const refYB = floorY + (floorY - by) * 0.56;
      const refYG = floorY + (floorY - gy) * 0.56;
      for (const [spr, rx, ry, rot, sc] of [
        [spriteB, bx, refYB, -brot, bscale],
        [spriteG, gx, refYG, -grot, gscale],
      ]) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.scale(sc, -sc * 0.54);
        ctx.rotate(rot);
        ctx.drawImage(spr.canvas, -spr.w * 0.5, -spr.h * 0.5, spr.w, spr.h);
        ctx.restore();
      }
      // Floor reflection fade mask
      const refFade = ctx.createLinearGradient(0, floorY - 12, 0, floorY + letterSize * 0.9);
      refFade.addColorStop(0, 'rgba(6, 10, 18, 0.15)');
      refFade.addColorStop(1, 'rgba(2, 4, 8, 1)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = refFade;
      ctx.fillRect(0, floorY - 12, vw, letterSize);
      ctx.restore();

      // =====================================================================
      // 4) BILLOWING VOLUMETRIC IMPACT SMOKE + SHOCKWAVES!
      // =====================================================================
      for (const sm of smokePlumes) {
        const a = Math.max(0, sm.life / sm.maxLife);
        const sg = ctx.createRadialGradient(sm.x, sm.y, 2, sm.x, sm.y, sm.r);
        sg.addColorStop(0, `${sm.tint} ${(a * 0.22).toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(18, 24, 34, ${(a * 0.36).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(6, 10, 16, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sw of shockwaves) {
        const a = Math.max(0, sw.life / sw.maxLife);
        ctx.globalAlpha = a * 0.82;
        ctx.strokeStyle = sw.col;
        ctx.lineWidth = sw.lw * a;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // =====================================================================
      // 5) GIANT 3D-EXTRUDED BRUSHED-METAL B & G + MOLTEN SEAM GLOW!
      // =====================================================================
      const sheen1 = t >= 2.25 && t <= 3.35 ? (t - 2.25) / 1.1 : 0;
      const sheen2 = t >= 3.70 && t <= 4.70 ? (t - 3.70) / 1.0 : 0;
      const sheen = sheen1 || sheen2;

      // Subtle hot molten weld-line glow along the collision seam right after impact!
      if (t >= IMPACT_TIME) {
        const seamHeat = Math.exp(-(t - IMPACT_TIME) * 1.45);
        if (seamHeat > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hg = ctx.createRadialGradient(cx, cy, 2, cx, cy, letterSize * 0.62);
          hg.addColorStop(0, `rgba(255, 255, 255, ${(seamHeat * 0.85).toFixed(3)})`);
          hg.addColorStop(0.35, `rgba(251, 146, 60, ${(seamHeat * 0.55).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(56, 242, 255, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(cx, cy, letterSize * 0.62, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw back letter first during orbit for true 3D depth sorting!
      if (t < IMPACT_TIME && bscale < gscale) {
        drawMetalSprite(spriteB, bx, by, brot, bscale, sheen, true);
        drawMetalSprite(spriteG, gx, gy, grot, gscale, sheen, false);
      } else {
        drawMetalSprite(spriteG, gx, gy, grot, gscale, sheen, false);
        drawMetalSprite(spriteB, bx, by, brot, bscale, sheen, true);
      }

      // =====================================================================
      // 6) 210 PHOTOREALISTIC WELDING SPARKS + FLOOR SPARK REFLECTIONS!
      // =====================================================================
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sp of sparks) {
        const a = Math.max(0, sp.life / sp.maxLife);
        // Core hot streak
        ctx.globalAlpha = a;
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = sp.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.028, sp.y - sp.vy * 0.028);
        ctx.stroke();

        // Bright white-hot spark head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Subtle spark bounce glint on the steel floor when near floorY
        if (sp.y > floorY - 55) {
          ctx.globalAlpha = a * 0.25;
          ctx.fillStyle = sp.col;
          ctx.beginPath();
          ctx.ellipse(sp.x, floorY + 2, sp.size * 3.2, sp.size * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // =====================================================================
      // 7) METALLIC "BigHam Games" REVEAL DIRECTLY UNDERNEATH B & G!
      // =====================================================================
      if (t >= TEXT_TIME) {
        const tr = Math.min(1, (t - TEXT_TIME) / 0.55);
        const easeOut = 1 - Math.pow(1 - tr, 3);
        const barY = cy + letterSize * 0.62;
        const barW = Math.min(vw * 0.68, letterSize * 2.7) * easeOut;

        // Forged steel + plasma light divider bar
        const lineGrad = ctx.createLinearGradient(cx - barW * 0.5, barY, cx + barW * 0.5, barY);
        lineGrad.addColorStop(0, 'rgba(56,242,255,0)');
        lineGrad.addColorStop(0.22, '#38f2ff');
        lineGrad.addColorStop(0.5, '#ffffff');
        lineGrad.addColorStop(0.78, '#facc15');
        lineGrad.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = lineGrad;
        ctx.fillRect(cx - barW * 0.5, barY - 2, barW, 3.5);

        const titleSize = Math.max(30, Math.min(68, letterSize * 0.35));
        const titleY = barY + titleSize * 0.92 + (1 - easeOut) * 28;

        ctx.save();
        ctx.globalAlpha = easeOut;
        ctx.font = `900 ${titleSize}px "Segoe UI", Roboto, Ubuntu, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';

        // 3D metallic depth under "BigHam Games"
        ctx.fillStyle = '#03060c';
        ctx.fillText('BigHam Games', cx + 3, titleY + 5);
        ctx.lineWidth = Math.max(3.5, titleSize * 0.08);
        ctx.strokeStyle = '#090e18';
        ctx.strokeText('BigHam Games', cx, titleY);

        // Multi-stop brushed-chrome & gold metallic title fill!
        const tg = ctx.createLinearGradient(0, titleY - titleSize * 0.45, 0, titleY + titleSize * 0.45);
        tg.addColorStop(0.0, '#ffffff');
        tg.addColorStop(0.32, '#e2e8f0');
        tg.addColorStop(0.49, '#64748b');
        tg.addColorStop(0.54, '#f8fafc');
        tg.addColorStop(0.82, '#fde68a');
        tg.addColorStop(1.0, '#b45309');

        ctx.shadowColor = 'rgba(56, 242, 255, 0.36)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = tg;
        ctx.fillText('BigHam Games', cx, titleY);

        // Sweeping chrome shine glint across "BigHam Games"
        if (sheen > 0 && sheen < 1) {
          ctx.shadowBlur = 0;
          const tx = cx + (sheen * 2 - 1) * titleSize * 4.5;
          const sg = ctx.createLinearGradient(tx - 60, titleY - 30, tx + 60, titleY + 30);
          sg.addColorStop(0, 'rgba(255,255,255,0)');
          sg.addColorStop(0.5, 'rgba(255,255,255,0.72)');
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg;
          ctx.fillText('BigHam Games', cx, titleY);
        }

        // Crisp "STUDIOS • PRESENTS" micro-tagline
        if (t >= TEXT_TIME + 0.38) {
          const sa = Math.min(1, (t - (TEXT_TIME + 0.38)) / 0.45);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = sa * 0.80;
          ctx.font = `800 ${Math.max(11, Math.round(titleSize * 0.24))}px "Segoe UI", sans-serif`;
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('PRESENTS', cx, titleY + titleSize * 0.74);
        }
        ctx.restore();
      }

      ctx.restore();

      // Cinematic Anamorphic Horizontal Lens Flare + White-Gold Flash on Impact!
      if (flashAlpha > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(vw, vh) * 0.68);
        fg.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`);
        fg.addColorStop(0.35, `rgba(254, 240, 138, ${(flashAlpha * 0.58).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(56, 242, 255, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, vw, vh);

        // Sleek horizontal anamorphic lens flare streak across the impact seam!
        const flareH = Math.max(6, letterSize * 0.14 * flashAlpha);
        const ag = ctx.createLinearGradient(0, cy, vw, cy);
        ag.addColorStop(0, 'rgba(56, 242, 255, 0)');
        ag.addColorStop(0.35, `rgba(56, 242, 255, ${(flashAlpha * 0.55).toFixed(3)})`);
        ag.addColorStop(0.5, `rgba(255, 255, 255, ${(flashAlpha * 0.92).toFixed(3)})`);
        ag.addColorStop(0.65, `rgba(250, 204, 21, ${(flashAlpha * 0.55).toFixed(3)})`);
        ag.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = ag;
        ctx.fillRect(0, cy - flareH * 0.5, vw, flareH);
        ctx.restore();
      }

      // Subtle cinema vignette around edges
      const vig = ctx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.35, cx, cy, Math.max(vw, vh) * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);

      // Smooth Cinematic Fade-Out into the Game!
      if (t >= FADE_START) {
        const fadeU = Math.min(1, (t - FADE_START) / (TOTAL_DURATION - FADE_START));
        overlay.style.opacity = String(Math.max(0, 1 - fadeU));
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runBigHamIntro, { once: true });
  } else {
    runBigHamIntro();
  }
})(window);
