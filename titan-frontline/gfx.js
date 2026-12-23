// Aegis Titan: Frontline 2240 - Photo-Real 2D Topographic Terrain, 1:1 Micro-Grain Texture, Nature Sprites & Bloom
(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hash2(x, y) {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967296;
  }

  function makeGlowSprite(r, g, b, size = 128) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.78)`);
    grad.addColorStop(0.52, `rgba(${r}, ${g}, ${b}, 0.26)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  function createGlowAtlas() {
    return {
      cyan: makeGlowSprite(56, 242, 255, 128),
      blue: makeGlowSprite(56, 150, 255, 128),
      red: makeGlowSprite(255, 58, 88, 128),
      orange: makeGlowSprite(255, 148, 42, 128),
      gold: makeGlowSprite(255, 214, 74, 128),
      purple: makeGlowSprite(192, 108, 255, 128),
      green: makeGlowSprite(52, 226, 158, 128),
    };
  }

  function drawBloom(ctx, sprite, x, y, radius, alpha = 0.7) {
    if (!sprite || alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  // ---- Seamless 256x256 1:1 Crisp Ground Micro-Detail Texture (eliminates blurry zoomed-in noise!) ----
  // Renders crisp soil grain, tiny pebbles, grass fiber flecks & fine rock fractures at razor-sharp 1:1 scale!
  function createMicroDetailPattern(targetCtx) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;

    // 1. Fine natural earth grain
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const r = hash2(x, y);
        const r2 = hash2(x >> 1, y >> 1);
        const v = r * 0.65 + r2 * 0.35;
        const o = (y * size + x) * 4;
        if (v > 0.62) {
          // Sunlit micro-fleck
          d[o] = 255;
          d[o + 1] = 248;
          d[o + 2] = 230;
          d[o + 3] = Math.round((v - 0.62) * 85);
        } else if (v < 0.38) {
          // Dark soil pore / crevice
          d[o] = 10;
          d[o + 1] = 14;
          d[o + 2] = 12;
          d[o + 3] = Math.round((0.38 - v) * 95);
        } else {
          d[o + 3] = 0;
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // 2. Tiny realistic scattered pebbles & short directional grass/soil streaks (wrapped seamlessly!)
    for (let i = 0; i < 220; i++) {
      const px = hash2(i, 17) * size;
      const py = hash2(i, 53) * size;
      const bright = hash2(i, 91) > 0.45;
      const rad = 1 + hash2(i, 131) * 1.8;
      ctx.fillStyle = bright ? 'rgba(225, 218, 195, 0.16)' : 'rgba(12, 16, 14, 0.22)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          if (px + ox < -4 || px + ox > size + 4 || py + oy < -4 || py + oy > size + 4) continue;
          ctx.beginPath();
          ctx.ellipse(px + ox, py + oy, rad * 1.3, rad * 0.85, hash2(i, 7) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Subtle hairline ground cracks / fine grass fibers
    ctx.lineWidth = 1;
    for (let i = 0; i < 140; i++) {
      const x0 = hash2(i + 400, 11) * size;
      const y0 = hash2(i + 400, 29) * size;
      const len = 4 + hash2(i + 400, 73) * 6;
      const ang = -1.2 + hash2(i + 400, 97) * 0.8;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 28, 18, 0.18)' : 'rgba(210, 225, 180, 0.11)';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
      ctx.stroke();
    }

    return targetCtx.createPattern(c, 'repeat');
  }

  // ---- Realistic Botanical Tree, Boulder & Fallen Log Sprites ----
  function makeTreeSprite(kind) {
    const size = 160;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    // Realistic angled sun cast shadow (sun from NW -> shadow extends SE)
    const sh = ctx.createRadialGradient(cx + 18, cy + 19, 10, cx + 18, cy + 19, 60);
    sh.addColorStop(0, 'rgba(6, 11, 9, 0.52)');
    sh.addColorStop(0.65, 'rgba(6, 11, 9, 0.24)');
    sh.addColorStop(1, 'rgba(6, 11, 9, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy + 19, 60, 48, 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Bark trunk visible near base
    ctx.fillStyle = '#362519';
    ctx.beginPath();
    ctx.arc(cx + 3, cy + 4, 11, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'pine' || kind === 'snow_pine') {
      const layers =
        kind === 'snow_pine'
          ? [
              { r: 50, col: '#1f363e', ox: 4, oy: 5 },
              { r: 41, col: '#2f4f5a', ox: 1, oy: 2 },
              { r: 32, col: '#5a8091', ox: -3, oy: -3 },
              { r: 23, col: '#b3d2e2', ox: -5, oy: -6 },
              { r: 13, col: '#edf7ff', ox: -7, oy: -8 },
            ]
          : [
              { r: 50, col: '#14291a', ox: 4, oy: 5 },
              { r: 41, col: '#1e3e26', ox: 1, oy: 2 },
              { r: 32, col: '#2d5a34', ox: -2, oy: -3 },
              { r: 23, col: '#437b42', ox: -5, oy: -6 },
              { r: 12, col: '#69a659', ox: -7, oy: -8 },
            ];

      layers.forEach((L, li) => {
        const spikes = 15 + (li % 2) * 2;
        ctx.fillStyle = L.col;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
          const a = (i / (spikes * 2)) * Math.PI * 2 + li * 0.4;
          const jitter = Math.sin(i * 4.1 + li * 2.3) * 3.5;
          const rad = (i % 2 === 0 ? L.r : L.r * 0.62) + jitter;
          const px = cx + L.ox + Math.cos(a) * rad;
          const py = cy + L.oy + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      });
    } else if (kind === 'cypress') {
      const clusters = [
        { ox: 12, oy: 12, r: 27, c: '#182e19' },
        { ox: -15, oy: 13, r: 25, c: '#1f3a1f' },
        { ox: 18, oy: -8, r: 24, c: '#264725' },
        { ox: -16, oy: -11, r: 27, c: '#33602f' },
        { ox: 1, oy: 0, r: 29, c: '#3d7036' },
        { ox: -8, oy: -13, r: 21, c: '#579145' },
        { ox: -12, oy: -16, r: 12, c: '#7ab55e' },
      ];
      for (const cl of clusters) {
        ctx.fillStyle = cl.c;
        ctx.beginPath();
        ctx.arc(cx + cl.ox, cy + cl.oy, cl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle leaf speckle highlights on sunlit NW side
      ctx.fillStyle = 'rgba(165, 215, 115, 0.24)';
      for (let i = 0; i < 18; i++) {
        const lx = cx - 24 + hash2(i, 3) * 34;
        const ly = cy - 26 + hash2(i, 9) * 34;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.5 + hash2(i, 21) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const clusters = [
        { ox: 11, oy: 9, r: 23, c: '#423622' },
        { ox: -13, oy: 10, r: 22, c: '#594a2d' },
        { ox: 10, oy: -10, r: 21, c: '#6e5f36' },
        { ox: -11, oy: -11, r: 23, c: '#867844' },
        { ox: -6, oy: -14, r: 14, c: '#ab9c58' },
      ];
      for (const cl of clusters) {
        ctx.fillStyle = cl.c;
        ctx.beginPath();
        ctx.arc(cx + cl.ox, cy + cl.oy, cl.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return c;
  }

  function makeBoulderSprite(biome, variant) {
    const size = 112;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    const pal =
      biome === 'canyon'
        ? ['#ab6144', '#82432c', '#4a2317']
        : biome === 'volcanic'
          ? ['#524e57', '#302c36', '#17151c']
          : biome === 'tundra'
            ? ['#b4cfdf', '#6c899e', '#354857']
            : ['#858e88', '#58605c', '#2a302d'];

    // Scattered scree pebbles around boulder base (makes rocks look naturally embedded in soil!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + variant;
      const dist = 33 + hash2(i + variant * 11, 5) * 12;
      ctx.fillStyle = i % 2 === 0 ? pal[1] : pal[2];
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 4.5, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cast shadow SE
    ctx.fillStyle = 'rgba(6, 10, 14, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + 10, cy + 11, 36, 28, variant * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Multi-faceted craggy rock body
    const pts = [];
    const sides = 9 + variant;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rad = 28 + Math.sin(i * 3.1 + variant * 4.2) * 8;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    const grad = ctx.createLinearGradient(cx - 32, cy - 32, cx + 32, cy + 32);
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.55, pal[1]);
    grad.addColorStop(1, pal[2]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    // Sunlit ridge planes + dark crack lines
    ctx.fillStyle = 'rgba(255, 252, 240, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 18);
    ctx.lineTo(cx + 8, cy - 12);
    ctx.lineTo(cx - 3, cy + 5);
    ctx.lineTo(cx - 23, cy - 1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(10, 12, 16, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 16);
    ctx.lineTo(cx + 2, cy - 2);
    ctx.lineTo(cx + 14, cy + 12);
    ctx.stroke();

    if (biome === 'highlands' || biome === 'ruins') {
      ctx.fillStyle = 'rgba(68, 124, 58, 0.6)';
      ctx.beginPath();
      ctx.arc(cx - 10, cy - 9, 9.5, 0, Math.PI * 2);
      ctx.arc(cx - 2, cy - 13, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  function createNatureSprites() {
    const trees = {
      pine: makeTreeSprite('pine'),
      cypress: makeTreeSprite('cypress'),
      snow_pine: makeTreeSprite('snow_pine'),
      arid_tree: makeTreeSprite('arid_tree'),
    };
    const boulders = {};
    for (const b of ['highlands', 'canyon', 'volcanic', 'tundra', 'ruins', 'citadel']) {
      boulders[b] = [makeBoulderSprite(b, 0), makeBoulderSprite(b, 1), makeBoulderSprite(b, 2)];
    }
    return { trees, boulders };
  }

  // ---- Topographic Elevation Relief + Natural Biome World Baker (fast ~180ms!) ----
  function bakeHighDetailTerrain(world) {
    const scale = 0.2; // 1600 x 1280 crisp topographic map + 1:1 micro-grain overlay on top!
    const cw = Math.ceil(world.w * scale);
    const ch = Math.ceil(world.h * scale);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(cw, ch);
    const data = img.data;

    const invScale = 1 / scale;
    const n1Fn = world.noise;
    const n2Fn = world.noise2;
    const n3Fn = world.noise3;

    const smoothstep = (e0, e1, v) => {
      const t = clamp((v - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };

    for (let py = 0; py < ch; py++) {
      const wy = py * invScale;
      for (let px = 0; px < cw; px++) {
        const wx = px * invScale;
        const n0 = n1Fn(wx * 0.00065, wy * 0.00065);
        const n1 = n1Fn(wx * 0.0018, wy * 0.0018);
        const n2 = n2Fn(wx * 0.0068, wy * 0.0068);
        const n3 = n3Fn(wx * 0.022, wy * 0.022);

        // Multi-octave topographic elevation height (0..1)
        const elev = n1 * 0.54 + n2 * 0.31 + n3 * 0.15;
        // Directional NW->SE sunlit normal hillshading + subtle cliff terrace shelf!
        const eSE = n1Fn((wx + 36) * 0.0018, (wy + 36) * 0.0018) * 0.65 + n2Fn((wx + 36) * 0.0068, (wy + 36) * 0.0068) * 0.35;
        const slope = elev - eSE;
        const terraceBand = Math.abs((elev * 5.0) % 1 - 0.5);
        const cliffShadow = terraceBand > 0.458 && Math.abs(slope) > 0.022 ? 0.80 : 1.0;
        const shade = clamp((1 + slope * 3.0) * cliffShadow, 0.64, 1.32);

        // Wide multi-octave domain-warped biome coordinates (seamless 1400px organic feather zones!)
        const warpX = wx + (n0 - 0.5) * 1150 + (n1 - 0.5) * 420 + (n2 - 0.5) * 150;
        const warpY = wy + (n1 - 0.5) * 1150 + (n0 - 0.5) * 420 + (n2 - 0.5) * 150;

        // Smoothstep normalized weights for all 5 biomes!
        let wVolc = smoothstep(2450, 1050, warpY);
        let wTund = smoothstep(3950, 5350, warpY);
        let wCan = smoothstep(3150, 1650, warpX) * (1 - wVolc * 0.6) * (1 - wTund * 0.6);
        let wRuin = smoothstep(4850, 6350, warpX) * (1 - wVolc * 0.6) * (1 - wTund * 0.6);
        const others = Math.min(1, wVolc + wTund + wCan + wRuin);
        let wHigh = Math.max(0, 1 - others);
        const invSum = 1 / (wVolc + wTund + wCan + wRuin + wHigh || 1);
        wVolc *= invSum;
        wTund *= invSum;
        wCan *= invSum;
        wRuin *= invSum;
        wHigh *= invSum;

        // Compute each biome's natural earth color and blend smoothly by weights!
        // 1. Alpine Highlands
        const dryPatch = clamp((n2 - 0.46) * 3.0, 0, 1);
        const rockPatch = clamp((elev - 0.68) * 4.2, 0, 1);
        let hr = lerp(52 + elev * 34, 96 + n3 * 22, dryPatch * 0.44);
        let hg = lerp(82 + elev * 42, 96 + n3 * 22, dryPatch * 0.36);
        let hb = lerp(42 + elev * 18, 56 + n3 * 16, dryPatch * 0.44);
        if (rockPatch > 0) {
          hr = lerp(hr, 104 + n3 * 24, rockPatch * 0.68);
          hg = lerp(hg, 106 + n3 * 22, rockPatch * 0.68);
          hb = lerp(hb, 98 + n3 * 20, rockPatch * 0.68);
        }

        // 2. Volcanic Caldera (North)
        const fissure = wVolc > 0.52 && Math.abs(n2 - 0.5) < 0.014 && n1 > 0.50;
        const vr = fissure ? 248 : 42 + elev * 28 + (n3 > 0.6 ? 12 : 0);
        const vg = fissure ? 104 : 36 + elev * 22 + (n3 > 0.6 ? 10 : 0);
        const vb = fissure ? 26 : 38 + elev * 22 + (n3 > 0.6 ? 10 : 0);

        // 3. Glacial Tundra (South — patchy frost grass transitioning into deep snow!)
        const snowMask = clamp((elev - (0.58 - wTund * 0.34)) * 3.8, 0, 1);
        const tr = lerp(68 + n3 * 22, 178 + n3 * 34, snowMask);
        const tg = lerp(82 + n3 * 24, 192 + n3 * 30, snowMask);
        const tb = lerp(88 + n3 * 24, 204 + n3 * 26, snowMask);

        // 4. Red-Rock Canyon Badlands (West)
        const strata = Math.sin(elev * 24 + wy * 0.008) * 12;
        const cr = 132 + elev * 40 + strata;
        const cg = 82 + elev * 30 + strata * 0.45;
        const cb = 54 + elev * 18 + strata * 0.2;

        // 5. Overgrown Frontier Ruins (East)
        const moss = smoothstep(0.42, 0.58, n2);
        const rr = lerp(66 + elev * 24, 52 + elev * 26, moss);
        const rg = lerp(72 + elev * 24, 82 + elev * 34, moss);
        const rb = lerp(76 + elev * 26, 48 + elev * 20, moss);

        // Weighted smooth blend of all 5 biomes!
        const br = hr * wHigh + vr * wVolc + tr * wTund + cr * wCan + rr * wRuin;
        const bg = hg * wHigh + vg * wVolc + tg * wTund + cg * wCan + rg * wRuin;
        const bb = hb * wHigh + vb * wVolc + tb * wTund + cb * wCan + rb * wRuin;

        const o = (py * cw + px) * 4;
        data[o] = clamp(Math.round(br * shade), 0, 255);
        data[o + 1] = clamp(Math.round(bg * shade), 0, 255);
        data[o + 2] = clamp(Math.round(bb * shade), 0, 255);
        data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Vector-painted natural water, volcanic calderas, gravel roads, ancient ruin slabs & weathered base!
    ctx.save();
    ctx.scale(scale, scale);

    // 1. Volcanic Magma Caldera Pools & Glacial Ice Lakes
    for (const h of world.hazards) {
      // Dark rocky basin rim
      ctx.fillStyle = h.kind === 'lava' ? 'rgba(28, 16, 16, 0.72)' : 'rgba(54, 78, 96, 0.55)';
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.rx + 26, h.ry + 22, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(h.x - h.rx * 0.15, h.y - h.ry * 0.15, h.ry * 0.1, h.x, h.y, h.rx);
      if (h.kind === 'lava') {
        grad.addColorStop(0, '#ffe066');
        grad.addColorStop(0.35, '#f97316');
        grad.addColorStop(0.75, '#b91c1c');
        grad.addColorStop(1, '#3b1514');
      } else {
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(0.45, '#7dd3fc');
        grad.addColorStop(0.82, '#0284c7');
        grad.addColorStop(1, '#1e3a5f');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.rx, h.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Natural Meandering River with wet dark mud bank, pebble beach, translucent shallows & deep channel!
    const traceRiver = () => {
      ctx.beginPath();
      for (let x = -40; x <= world.w + 40; x += 55) {
        const y = world.riverCenterY(x);
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Outer grassy-mud transition bank
    traceRiver();
    ctx.strokeStyle = 'rgba(72, 68, 48, 0.55)';
    ctx.lineWidth = 215;
    ctx.stroke();
    // Sunlit sandy pebble shoreline
    traceRiver();
    ctx.strokeStyle = '#a89a78';
    ctx.lineWidth = 176;
    ctx.stroke();
    // Wet darker shoreline edge
    traceRiver();
    ctx.strokeStyle = '#6c6852';
    ctx.lineWidth = 142;
    ctx.stroke();
    // Clear shallow turquoise water
    traceRiver();
    ctx.strokeStyle = '#2d8299';
    ctx.lineWidth = 122;
    ctx.stroke();
    // Deep sapphire-teal river core
    traceRiver();
    ctx.strokeStyle = '#154e66';
    ctx.lineWidth = 74;
    ctx.stroke();

    // 3. Natural Worn Dirt & Gravel Frontier Roads + Soft Dust Shoulders + Dual Tire Ruts
    for (const poly of world.roadPolylines) {
      ctx.beginPath();
      poly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = 'rgba(108, 96, 74, 0.45)';
      ctx.lineWidth = 104;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(94, 84, 68, 0.78)';
      ctx.lineWidth = 68;
      ctx.stroke();
      // Subtle weathered vehicle tracks
      ctx.strokeStyle = 'rgba(54, 46, 36, 0.32)';
      ctx.lineWidth = 10;
      ctx.stroke();
    }

    // Weathered steel-and-concrete river bridge crossing on the South Road
    const fordY = world.riverCenterY(3920);
    ctx.fillStyle = 'rgba(8, 14, 18, 0.45)';
    ctx.fillRect(3832, fordY - 94, 194, 200);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(3824, fordY - 100, 192, 200);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 6;
    ctx.strokeRect(3824, fordY - 100, 192, 200);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(3832, fordY - 94, 10, 188);
    ctx.fillRect(3998, fordY - 94, 10, 188);

    // 4. Shaded natural impact craters
    for (const cr of world.craters) {
      const cg = ctx.createRadialGradient(cr.x - cr.r * 0.2, cr.y - cr.r * 0.2, cr.r * 0.15, cr.x, cr.y, cr.r);
      cg.addColorStop(0, 'rgba(8, 10, 12, 0.56)');
      cg.addColorStop(0.72, 'rgba(18, 22, 24, 0.26)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Central AEGIS Command Pad (weathered poured concrete + alloy deck seams)
    const bx = world.baseX;
    const by = world.baseY;
    ctx.fillStyle = 'rgba(6, 10, 14, 0.42)';
    ctx.beginPath();
    ctx.arc(bx + 8, by + 10, 244, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#27313d';
    ctx.beginPath();
    ctx.arc(bx, by, 238, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#586574';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 242, 255, 0.6)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(bx, by, 220, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([24, 18]);
    ctx.beginPath();
    ctx.arc(bx, by, 194, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.26)';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AEGIS FRONTIER BASE // 01', bx, by + 168);

    ctx.restore();
    return c;
  }

  global.TitanGFX = {
    createGlowAtlas,
    drawBloom,
    createMicroDetailPattern,
    createNatureSprites,
    bakeHighDetailTerrain,
  };
})(window);
