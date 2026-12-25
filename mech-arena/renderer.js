// Iron Clash: Iron Clash — PHOTO-REALISTIC 2D Tactical Arena, Mech & Hangar Renderer
// Features: Normal-shaded pixel-relief 512x512 surface materials, real soft-penumbra
// architectural bunker shadows, corrugated cargo containers, concrete blast walls,
// gritty weathered metallic articulated Mechs & Weapons, headlamp cones & reflective Hangar!
(function (global) {
  'use strict';

  const { MECH_DEFS, WEAPON_DEFS } = global.MechArenaData;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function hash2(ix, iy) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 1442695041;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function tileNoise(x, y, period) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const y0 = ((iy % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const a = hash2(x0, y0), b = hash2(x1, y0), c = hash2(x0, y1), d = hash2(x1, y1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function tileFbm(u, v, baseFreq) {
    return (
      tileNoise(u * baseFreq, v * baseFreq, baseFreq) * 0.54 +
      tileNoise(u * baseFreq * 2, v * baseFreq * 2, baseFreq * 2) * 0.28 +
      tileNoise(u * baseFreq * 4, v * baseFreq * 4, baseFreq * 4) * 0.18
    );
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  // Blend vivid mech paint with dark brushed titanium so Mechs look like REAL military war-machines!
  function militaryPaint(hex, desat = 0.26, dark = 1.0) {
    const [r, g, b] = hexToRgb(hex);
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    const rr = clamp(Math.round(lerp(r, lum, desat) * dark), 0, 255);
    const gg = clamp(Math.round(lerp(g, lum, desat) * dark), 0, 255);
    const bb = clamp(Math.round(lerp(b, lum, desat) * dark), 0, 255);
    return `rgb(${rr},${gg},${bb})`;
  }

  // =========================================================================
  // TRUE NORMAL-SHADED PIXEL RELIEF SURFACE TILE (512x512 Baked Once per Map!)
  // =========================================================================
  function createRealisticSurfaceTile(map) {
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(sz, sz);
    const d = img.data;

    const colA = hexToRgb(map.floorA);
    const colB = hexToRgb(map.floorB);
    const theme = map.theme;

    // Precompute heightfield for true NW->SE normal-map hillshade & specular!
    const hBuf = new Float32Array(sz * sz);
    for (let y = 0; y < sz; y++) {
      const v = y / sz;
      for (let x = 0; x < sz; x++) {
        const u = x / sz;
        let h = tileFbm(u, v, 6) * 0.84 + tileNoise(u * 32, v * 32, 32) * 0.16;
        if (theme === 'steel' || theme === 'cyber') {
          // Sleek large-format industrial titanium deck panels
          const gx = x % 96, gy = y % 96;
          if (gx < 2 || gy < 2) h -= 0.28;
        } else if (theme === 'desert') {
          // Smooth wind-swept canyon dunes
          h += Math.sin(u * Math.PI * 8 + tileFbm(u, v, 5) * 3.0) * 0.12;
        } else if (theme === 'ice') {
          // Clean polished glacial ice sheets with subtle hairline seams
          const cr = Math.abs(tileFbm(u, v, 6) - 0.5);
          if (cr < 0.014) h -= 0.30;
        } else if (theme === 'urban') {
          // Clean concrete plaza slabs
          const gx = x % 96, gy = y % 96;
          if (gx < 2 || gy < 2) h -= 0.24;
        } else if (theme === 'volcanic') {
          // Smooth dark basalt deck plates with subtle warm seams
          const cr = Math.abs(tileFbm(u, v, 5) - 0.5);
          if (cr < 0.016) h -= 0.36;
        } else if (theme === 'abyssal') {
          // Underwater glass dome skylight panels + subtle caustic wave ripples!
          const gx = x % 64, gy = y % 64;
          if (gx < 3 || gy < 3) h -= 0.32;
          else h += Math.sin((u + v) * Math.PI * 6 + tileFbm(u, v, 4) * 3.5) * 0.14;
        } else if (theme === 'orbital') {
          // Deep-space starport carbon deck tiles with crisp recessed docking lanes
          const gx = x % 85, gy = y % 85;
          if (gx < 2 || gy < 2) h -= 0.30;
          else if ((x % 17 === 0) && (y % 17 === 0)) h += 0.16;
        } else if (theme === 'jungle') {
          // Ancient overgrown mossy stone temple flagstones
          const gx = x % 64, gy = (y + Math.floor(x / 64) * 32) % 64;
          if (gx < 3 || gy < 3) h -= 0.34;
        }
        hBuf[y * sz + x] = h;
      }
    }

    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) % sz, yp = (y + 1) % sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz, xp = (x + 1) % sz;
        const h = hBuf[y * sz + x];
        const dx = hBuf[y * sz + xp] - hBuf[y * sz + xm];
        const dy = hBuf[yp * sz + x] - hBuf[ym * sz + x];
        // Clean, sleek architectural relief so Mechs, Beacons & Projectiles stand out clearly!
        const shade = clamp(1.0 - (dx + dy) * 0.38, 0.90, 1.10);
        const micro = (hash2(x, y) - 0.5) * 2.5;

        const mixT = clamp(h * 0.72, 0, 1);
        let r = lerp(colB[0], colA[0], mixT) * shade + micro;
        let g = lerp(colB[1], colA[1], mixT) * shade + micro;
        let b = lerp(colB[2], colA[2], mixT) * shade + micro;

        if ((theme === 'steel' || theme === 'cyber' || theme === 'ice') && shade > 1.07) {
          const spec = (shade - 1.07) * 32;
          r += spec * 0.85; g += spec * 0.92; b += spec * 1.05;
        }
        if (theme === 'volcanic' && h < 0.09) {
          const lava = clamp((0.09 - h) * 4.0, 0, 0.65);
          r = lerp(r, 235, lava); g = lerp(g, 92, lava); b = lerp(b, 24, lava);
        } else if (theme === 'abyssal' && h > 0.72) {
          const caust = clamp((h - 0.72) * 2.2, 0, 0.55);
          r = lerp(r, 90, caust); g = lerp(g, 228, caust); b = lerp(b, 250, caust);
        } else if (theme === 'orbital' && hash2(x * 3, y * 7) > 0.996) {
          r = 210; g = 185; b = 255;
        } else if (theme === 'jungle' && h < 0.20) {
          const moss = clamp((0.20 - h) * 3.0, 0, 0.65);
          r = lerp(r, 34, moss); g = lerp(g, 138, moss); b = lerp(b, 62, moss);
        }

        const idx = (y * sz + x) * 4;
        d[idx] = clamp(r, 0, 255);
        d[idx + 1] = clamp(g, 0, 255);
        d[idx + 2] = clamp(b, 0, 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // ---- Realistic Weathered Metallic Plate Primitive (Sunlit NW -> Shaded SE + Chamfer + Micro-Wear) ----
  function metalPlate(ctx, x, y, w, h, topCol, botCol, borderCol = '#090d12', bevel = true) {
    const g = ctx.createLinearGradient(x, y, x + w * 0.48, y + h);
    g.addColorStop(0, topCol);
    g.addColorStop(0.55, botCol);
    g.addColorStop(1, '#0e131a');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    if (bevel) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.min(2.0, h * 0.22));
      ctx.fillRect(x + 1, y + 1, Math.min(1.6, w * 0.14), Math.max(0, h - 2));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(x + 1, y + h - 2.2, Math.max(0, w - 2), 2.0);
      ctx.fillRect(x + w - 2, y + 1, 1.8, Math.max(0, h - 2));
    }
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function rivets(ctx, pts, r = 1.15) {
    for (let i = 0; i < pts.length; i++) {
      const [rx, ry] = pts[i];
      ctx.fillStyle = 'rgba(4, 7, 10, 0.88)';
      ctx.beginPath(); ctx.arc(rx + 0.45, ry + 0.45, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.68)';
      ctx.beginPath(); ctx.arc(rx - 0.3, ry - 0.3, r * 0.52, 0, Math.PI * 2); ctx.fill();
    }
  }

  function opticLens(ctx, x, y, r, innerCol, outerCol) {
    ctx.fillStyle = '#06090d';
    ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, innerCol);
    g.addColorStop(0.68, outerCol);
    g.addColorStop(1, '#080e16');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.32, Math.max(0.8, r * 0.30), 0, Math.PI * 2); ctx.fill();
  }

  // =========================================================================
  // PHOTO-REALISTIC BAKED 3800x2400 ARENA FLOOR & ARCHITECTURAL COVER STRUCTURES
  // =========================================================================
  function bakeArenaFloor(map) {
    const c = document.createElement('canvas');
    c.width = map.width; c.height = map.height;
    const ctx = c.getContext('2d');

    // 1) Tile Normal-Shaded Relief Surface across the entire giant arena!
    const tileCanvas = createRealisticSurfaceTile(map);
    const pat = ctx.createPattern(tileCanvas, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, map.width, map.height);

    // Subtle macro sunlight wash from NW corner across the whole battlefield
    const sunWash = ctx.createLinearGradient(0, 0, map.width, map.height);
    sunWash.addColorStop(0, 'rgba(255, 244, 224, 0.10)');
    sunWash.addColorStop(0.55, 'rgba(0, 0, 0, 0.0)');
    sunWash.addColorStop(1, 'rgba(4, 10, 18, 0.24)');
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, map.width, map.height);

    // 2) Grounded Architectural Deck Markings & Subtle Surface Depth
    const midY = map.height * 0.5;
    const midX = map.width * 0.5;
    ctx.strokeStyle = 'rgba(10, 15, 22, 0.32)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(midX, midY, 260, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(midX, midY, 260, 0, Math.PI * 2); ctx.stroke();

    // 3) Theme-Specific Realistic Architectural & Terrain Landmarks
    if (map.theme === 'urban') {
      // Realistic Asphalt Highway Intersection with Concrete Curbs & Weathered Lane Paint
      ctx.fillStyle = 'rgba(18, 22, 28, 0.62)';
      ctx.fillRect(24, midY - 156, map.width - 48, 312);
      ctx.fillRect(midX - 156, 24, 312, map.height - 48);
      // Raised concrete road curbs with subtle shadow
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 5;
      ctx.strokeRect(24, midY - 156, map.width - 48, 312);
      ctx.strokeRect(midX - 156, 24, 312, map.height - 48);
      // Weathered double-yellow highway centerlines + dashed white lane dividers
      ctx.strokeStyle = 'rgba(218, 165, 32, 0.42)';
      ctx.lineWidth = 3.2;
      for (const off of [-5, 5]) {
        ctx.beginPath();
        ctx.moveTo(40, midY + off); ctx.lineTo(midX - 165, midY + off);
        ctx.moveTo(midX + 165, midY + off); ctx.lineTo(map.width - 40, midY + off);
        ctx.moveTo(midX + off, 40); ctx.lineTo(midX + off, midY - 165);
        ctx.moveTo(midX + off, midY + 165); ctx.lineTo(midX + off, map.height - 40);
        ctx.stroke();
      }
      // Crosswalk zebra stripes at the central intersection
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      for (let z = -124; z <= 104; z += 28) {
        ctx.fillRect(midX - 188, midY + z, 28, 14);
        ctx.fillRect(midX + 160, midY + z, 28, 14);
        ctx.fillRect(midX + z, midY - 188, 14, 28);
        ctx.fillRect(midX + z, midY + 160, 14, 28);
      }
    } else if (map.theme === 'volcanic') {
      // Recessed Geothermal Lava Channels with Cooled Basalt Crust Edges
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawFissure = () => {
        ctx.beginPath();
        ctx.moveTo(map.width * 0.22, 40); ctx.lineTo(map.width * 0.38, midY); ctx.lineTo(map.width * 0.22, map.height - 40);
        ctx.moveTo(map.width * 0.78, 40); ctx.lineTo(map.width * 0.62, midY); ctx.lineTo(map.width * 0.78, map.height - 40);
      };
      ctx.strokeStyle = 'rgba(12, 8, 7, 0.78)'; ctx.lineWidth = 54; drawFissure(); ctx.stroke();
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.26)'; ctx.lineWidth = 42; drawFissure(); ctx.stroke();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.56)'; ctx.lineWidth = 14; drawFissure(); ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)'; ctx.lineWidth = 3.5; drawFissure(); ctx.stroke();
      ctx.restore();
    } else if (map.theme === 'steel' || map.theme === 'cyber') {
      // Recessed Steel Flight-Deck Expansion Seams & Industrial Reactor Grates
      ctx.strokeStyle = 'rgba(8, 12, 18, 0.26)';
      ctx.lineWidth = 2;
      for (let gx = 420; gx < map.width - 400; gx += 360) {
        ctx.beginPath(); ctx.moveTo(gx, 32); ctx.lineTo(gx, map.height - 32); ctx.stroke();
      }
      const ventRgb = map.theme === 'cyber' ? '56, 242, 255' : '249, 115, 22';
      for (const [gx, gy] of [[midX, map.height * 0.28], [midX, map.height * 0.72]]) {
        const vg = ctx.createRadialGradient(gx, gy, 8, gx, gy, 92);
        vg.addColorStop(0, `rgba(${ventRgb}, 0.24)`);
        vg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = vg;
        ctx.fillRect(gx - 92, gy - 60, 184, 120);
        metalPlate(ctx, gx - 66, gy - 34, 132, 68, '#3b4754', '#161e28', '#080c11', true);
        ctx.fillStyle = '#070b10';
        ctx.fillRect(gx - 56, gy - 25, 112, 50);
        ctx.fillStyle = `rgba(${ventRgb}, 0.16)`;
        ctx.fillRect(gx - 54, gy - 23, 108, 46);
        for (let sx = gx - 44; sx <= gx + 44; sx += 14) {
          metalPlate(ctx, sx - 2.5, gy - 24, 5, 48, '#5a6878', '#1f2937', '#070a0f', false);
        }
        rivets(ctx, [[gx - 61, gy - 29], [gx + 61, gy - 29], [gx - 61, gy + 29], [gx + 61, gy + 29]], 1.4);
      }
    } else if (map.theme === 'ice') {
      // Subtle Glacial Fracture Veins & Research Station Deck Ring
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(a) * 160, midY + Math.sin(a) * 160);
        ctx.lineTo(midX + Math.cos(a + 0.12) * 380, midY + Math.sin(a + 0.12) * 320);
        ctx.lineTo(midX + Math.cos(a - 0.06) * 620, midY + Math.sin(a - 0.06) * 480);
        ctx.stroke();
      }
    } else if (map.theme === 'desert') {
      // Weathered Proving-Grounds Range Rings & Sandstone Strata Contours
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.13)';
      ctx.lineWidth = 3.5;
      for (const r of [240, 480]) {
        ctx.beginPath(); ctx.arc(midX, midY, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(42, 22, 12, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(midX, midY, 244, 0, Math.PI * 2); ctx.stroke();
    }

    // 4) Grounded Center Transport Axis Line between Drop Bays
    ctx.strokeStyle = 'rgba(12, 18, 26, 0.44)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(392, midY); ctx.lineTo(map.width - 392, midY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([16, 22]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 5) Realistic Bolted Steel Drop Bays with Hazard Threshold Chevrons
    const drawSpawnBay = (x, y, w, h, rgb, label, isLeft) => {
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, `rgba(${rgb}, ${isLeft ? '0.20' : '0.03'})`);
      g.addColorStop(1, `rgba(${rgb}, ${isLeft ? '0.03' : '0.20'})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      // Recessed deck plating grid inside bay
      ctx.strokeStyle = 'rgba(8, 12, 18, 0.30)';
      ctx.lineWidth = 1.6;
      for (let gx = x + 60; gx < x + w; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (let gy = y + 92; gy < y + h; gy += 92) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
      // Industrial caution hazard strip along front exit edge
      const edgeX = isLeft ? x + w - 12 : x;
      ctx.fillStyle = 'rgba(15, 23, 34, 0.72)';
      ctx.fillRect(edgeX, y, 12, h);
      ctx.fillStyle = `rgba(${rgb}, 0.42)`;
      for (let sy = y + 8; sy < y + h - 16; sy += 26) {
        ctx.fillRect(edgeX + 2, sy, 8, 13);
      }
      ctx.strokeStyle = `rgba(${rgb}, 0.56)`;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = `rgba(${rgb}, 0.22)`;
      ctx.font = '900 38px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, y + h * 0.5);
    };
    const bayH = 740;
    drawSpawnBay(32, midY - bayH * 0.5, 360, bayH, '56, 189, 248', 'BLUE DROP BAY', true);
    drawSpawnBay(map.width - 392, midY - bayH * 0.5, 360, bayH, '248, 113, 113', 'RED DROP BAY', false);

    // Arena Perimeter Armored Retaining Wall with Bolted Buttresses & Inner AO Shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.66)';
    ctx.lineWidth = 36;
    ctx.strokeRect(20, 20, map.width - 40, map.height - 40);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, map.width - 40, map.height - 40);
    ctx.strokeStyle = map.accentCol;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(24, 24, map.width - 48, map.height - 48);

    // 6) REALISTIC 3D-EXTRUDED ARCHITECTURAL COVER STRUCTURES WITH CONTACT AO & WEATHERING!
    for (let i = 0; i < map.walls.length; i++) {
      const w = map.walls[i];
      if (w.destructible) continue;

      // Soft directional NW->SE cast shadow + tight dark ground ambient occlusion rim
      ctx.save();
      ctx.shadowColor = 'rgba(2, 5, 10, 0.62)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetX = 16;
      ctx.shadowOffsetY = 19;
      ctx.fillStyle = '#090d13';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.restore();
      ctx.strokeStyle = 'rgba(2, 5, 10, 0.45)';
      ctx.lineWidth = 6;
      ctx.strokeRect(w.x - 1, w.y - 1, w.w + 2, w.h + 2);

      // True 3D extruded vertical south & east wall faces (lit top deck offset NW!)
      const lift = Math.min(13, Math.max(7, Math.min(w.w, w.h) * 0.20));
      const rx = w.x + 1, ry = w.y + 1, rw = w.w - lift, rh = w.h - lift;

      // Shaded East vertical wall face
      ctx.fillStyle = '#182029';
      ctx.beginPath();
      ctx.moveTo(rx + rw, ry); ctx.lineTo(w.x + w.w, w.y + lift * 0.55);
      ctx.lineTo(w.x + w.w, w.y + w.h); ctx.lineTo(rx + rw, ry + rh);
      ctx.closePath(); ctx.fill();
      // Deeper shaded South vertical wall face
      ctx.fillStyle = '#10161d';
      ctx.beginPath();
      ctx.moveTo(rx, ry + rh); ctx.lineTo(rx + rw, ry + rh);
      ctx.lineTo(w.x + w.w, w.y + w.h); ctx.lineTo(w.x + lift * 0.45, w.y + w.h);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1.4;
      ctx.strokeRect(w.x, w.y, w.w, w.h);

      // Sunlit Architectural Roof Slab with crisp northwest highlight bevel
      metalPlate(ctx, rx, ry, rw, rh, map.wallTop, map.wallBot, '#090d13', true);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(rx + 2, ry + rh - 2); ctx.lineTo(rx + 2, ry + 2); ctx.lineTo(rx + rw - 2, ry + 2); ctx.stroke();

      if (w.kind === 'crate') {
        // Heavy Military Shipping Container: corrugated steel ribs, tie-down corner brackets & stencil strip
        const horiz = rw >= rh;
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.34)';
        ctx.lineWidth = 2.2;
        if (horiz) {
          for (let gx = rx + 18; gx < rx + rw - 14; gx += 18) {
            ctx.beginPath(); ctx.moveTo(gx, ry + 6); ctx.lineTo(gx, ry + rh - 6); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.07)';
            ctx.beginPath(); ctx.moveTo(gx + 2, ry + 6); ctx.lineTo(gx + 2, ry + rh - 6); ctx.stroke();
            ctx.strokeStyle = 'rgba(8, 12, 18, 0.34)';
          }
        } else {
          for (let gy = ry + 18; gy < ry + rh - 14; gy += 18) {
            ctx.beginPath(); ctx.moveTo(rx + 6, gy); ctx.lineTo(rx + rw - 6, gy); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.07)';
            ctx.beginPath(); ctx.moveTo(rx + 6, gy + 2); ctx.lineTo(rx + rw - 6, gy + 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(8, 12, 18, 0.34)';
          }
        }
        // Heavy reinforced corner castings
        ctx.fillStyle = 'rgba(15, 23, 34, 0.55)';
        ctx.fillRect(rx + 2, ry + 2, 10, 10);
        ctx.fillRect(rx + rw - 12, ry + 2, 10, 10);
        ctx.fillRect(rx + 2, ry + rh - 12, 10, 10);
        ctx.fillRect(rx + rw - 12, ry + rh - 12, 10, 10);
      } else if (w.kind === 'pillar' && rw > 62 && rh > 62) {
        // Armored Industrial Rooftop Tower: recessed steel machinery well + turbine cooling fan blades!
        metalPlate(ctx, rx + 12, ry + 12, rw - 24, rh - 24, '#3a4654', '#182029', '#090d13', true);
        const cx = rx + rw * 0.5, cy = ry + rh * 0.5, fr = Math.min(rw, rh) * 0.25;
        ctx.fillStyle = '#090e15';
        ctx.beginPath(); ctx.arc(cx, cy, fr, 0, Math.PI * 2); ctx.fill();
        // Realistic angled industrial turbine blades inside exhaust housing
        ctx.fillStyle = '#334155';
        for (let b = 0; b < 6; b++) {
          const ba = (b / 6) * Math.PI * 2 + 0.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, fr - 2, ba, ba + 0.38);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.arc(cx, cy, fr * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(cx, cy, fr, 0, Math.PI * 2); ctx.stroke();
      } else if (w.kind === 'bunker') {
        // Armored Blast Bunker: recessed roof service panel + bolted seam lines + subtle warning lamps
        const inset = Math.min(10, Math.min(rw, rh) * 0.20);
        if (rw > 26 && rh > 26) {
          metalPlate(ctx, rx + inset, ry + inset, rw - inset * 2, rh - inset * 2, '#475569', '#1e2733', '#0a0f16', true);
        }
        ctx.fillStyle = map.accentCol;
        ctx.globalAlpha = 0.78;
        if (rw > rh) {
          ctx.fillRect(rx + 14, ry + 4.5, rw - 28, 3.2);
          ctx.fillRect(rx + 14, ry + rh - 7.7, rw - 28, 3.2);
        } else {
          ctx.fillRect(rx + 4.5, ry + 14, 3.2, rh - 28);
          ctx.fillRect(rx + rw - 7.7, ry + 14, 3.2, rh - 28);
        }
        ctx.globalAlpha = 1;
      } else {
        // Precast Reinforced Concrete Retaining Wall with expansion joint seams
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.38)';
        ctx.lineWidth = 1.8;
        if (rw >= rh) {
          for (let sx = rx + 42; sx < rx + rw - 24; sx += 42) {
            ctx.beginPath(); ctx.moveTo(sx, ry + 2); ctx.lineTo(sx, ry + rh - 2); ctx.stroke();
          }
        } else {
          for (let sy = ry + 42; sy < ry + rh - 24; sy += 42) {
            ctx.beginPath(); ctx.moveTo(rx + 2, sy); ctx.lineTo(rx + rw - 2, sy); ctx.stroke();
          }
        }
      }

      rivets(ctx, [[rx + 7, ry + 7], [rx + rw - 7, ry + 7], [rx + 7, ry + rh - 7], [rx + rw - 7, ry + rh - 7]], 1.4);
    }

    return c;
  }

  // ---- Dynamic Destructible Cracked Cover Walls (Reinforced Concrete & Steel Rebar!) ----
  function drawDestructibleWalls(ctx, map, elapsed) {
    for (let i = 0; i < map.walls.length; i++) {
      const w = map.walls[i];
      if (!w.destructible) continue;
      if (w.destroyed) {
        // Realistic shattered concrete slabs, blast dust & bent steel rebar!
        ctx.save();
        const cx = w.x + w.w * 0.5, cy = w.y + w.h * 0.5;
        const dg = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(w.w, w.h) * 0.68);
        dg.addColorStop(0, 'rgba(15, 18, 24, 0.52)');
        dg.addColorStop(1, 'rgba(15, 18, 24, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.ellipse(cx, cy, w.w * 0.68, w.h * 0.68, 0, 0, Math.PI * 2); ctx.fill();
        // Bent rusty rebar rods sticking out of rubble
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6;
        for (let r = 0; r < 4; r++) {
          const rx0 = w.x + (w.w * (0.2 + r * 0.2));
          const ry0 = w.y + (w.h * (0.25 + (r % 2) * 0.45));
          ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx0 + (r % 2 ? 16 : -14), ry0 + (r < 2 ? 12 : -11)); ctx.stroke();
        }
        // Broken concrete chunks with subtle top highlights
        for (let k = 0; k < 7; k++) {
          const rx = w.x + ((k * 37 + 11) % Math.max(14, Math.floor(w.w - 18)));
          const ry = w.y + ((k * 29 + 9) % Math.max(14, Math.floor(w.h - 18)));
          const cw = 9 + (k % 3) * 4.5, ch = 7 + (k % 2) * 4;
          ctx.fillStyle = '#1e242c'; ctx.fillRect(rx + 2, ry + 2, cw, ch);
          ctx.fillStyle = k % 2 === 0 ? '#5c534c' : '#4a433d'; ctx.fillRect(rx, ry, cw, ch);
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(rx, ry, cw, 1.5);
        }
        ctx.restore();
        continue;
      }

      const hpPct = clamp((w.hp || 1) / (w.maxHp || 380), 0, 1);
      ctx.save();
      // Cast shadow & 3D extruded concrete base
      ctx.fillStyle = 'rgba(2, 5, 10, 0.48)';
      ctx.fillRect(w.x + 10, w.y + 12, w.w, w.h);
      const lift = Math.min(10, Math.max(6, Math.min(w.w, w.h) * 0.18));
      const rx = w.x + 1, ry = w.y + 1, rw = w.w - lift, rh = w.h - lift;
      ctx.fillStyle = '#241e1a';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      metalPlate(ctx, rx, ry, rw, rh, '#76675b', '#3e352e', '#0b0e13', true);

      // Precast concrete panel joints
      ctx.strokeStyle = 'rgba(10, 12, 16, 0.32)'; ctx.lineWidth = 1.5;
      if (rw >= rh) {
        ctx.beginPath(); ctx.moveTo(rx + rw * 0.33, ry + 2); ctx.lineTo(rx + rw * 0.33, ry + rh - 2);
        ctx.moveTo(rx + rw * 0.67, ry + 2); ctx.lineTo(rx + rw * 0.67, ry + rh - 2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(rx + 2, ry + rh * 0.33); ctx.lineTo(rx + rw - 2, ry + rh * 0.33);
        ctx.moveTo(rx + 2, ry + rh * 0.67); ctx.lineTo(rx + rw - 2, ry + rh * 0.67); ctx.stroke();
      }

      // Weathered yellow/black demolition corner markers
      ctx.fillStyle = 'rgba(234, 179, 8, 0.78)';
      ctx.fillRect(rx + 4, ry + 4, 13, 3.5);
      ctx.fillRect(rx + rw - 17, ry + rh - 7.5, 13, 3.5);

      // Progressive structural fracture cracks + exposed rebar glow under stress!
      const dmg = 1 - hpPct;
      const crackCol = dmg > 0.45 ? `rgba(251, 146, 60, ${(0.60 + 0.32 * Math.sin(elapsed * 12)).toFixed(2)})` : 'rgba(12, 16, 22, 0.82)';
      ctx.strokeStyle = crackCol;
      ctx.lineWidth = dmg > 0.45 ? 2.5 : 1.9;
      const cx = rx + rw * 0.5, cy = ry + rh * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - rw * 0.34, cy - rh * 0.26);
      ctx.lineTo(cx - rw * 0.06, cy + rh * 0.05);
      ctx.lineTo(cx + rw * 0.28, cy - rh * 0.18);
      if (dmg > 0.25) {
        ctx.moveTo(cx - rw * 0.06, cy + rh * 0.05);
        ctx.lineTo(cx + rw * 0.15, cy + rh * 0.36);
        ctx.moveTo(cx - rw * 0.19, cy + rh * 0.30);
        ctx.lineTo(cx + rw * 0.07, cy - rh * 0.34);
      }
      if (dmg > 0.60) {
        ctx.moveTo(rx + 6, cy);
        ctx.lineTo(rx + rw - 6, cy + 4);
      }
      ctx.stroke();

      if (hpPct < 0.995) {
        const bw = Math.min(64, Math.max(36, rw * 0.7));
        ctx.fillStyle = 'rgba(6, 10, 16, 0.85)';
        ctx.fillRect(cx - bw * 0.5 - 1, w.y - 12, bw + 2, 6);
        ctx.fillStyle = hpPct > 0.45 ? '#fbbf24' : '#ef4444';
        ctx.fillRect(cx - bw * 0.5, w.y - 11, bw * hpPct, 4);
      }
      ctx.restore();
    }
  }

  // ---- Realistic Industrial Map Hazards (Magma Grate / Cryo Manifold / Tesla EMP Coil!) ----
  function drawMapHazard(ctx, h, elapsed) {
    const cycle = (elapsed + (h.phase || 0)) % (h.period || 10);
    const active = cycle >= (h.period || 10) - 3.2;
    const warn = !active && cycle >= (h.period || 10) - 5.2;
    const rgb = h.kind === 'lava' ? '249, 115, 22' : h.kind === 'cryo' ? '56, 189, 248' : '192, 132, 252';
    const col = h.kind === 'lava' ? '#f97316' : h.kind === 'cryo' ? '#38bdf8' : '#c084fc';
    const label = h.kind === 'lava' ? 'LAVA VENT' : h.kind === 'cryo' ? 'CRYO ZONE' : 'EMP COIL';

    ctx.save();
    ctx.translate(h.x, h.y);

    // Recessed Heavy Steel Industrial Floor Housing + Bolted Perimeter Flange
    ctx.fillStyle = 'rgba(5, 8, 13, 0.76)';
    ctx.beginPath(); ctx.arc(0, 0, h.r + 3, 0, Math.PI * 2); ctx.fill();
    const rim = ctx.createRadialGradient(-h.r * 0.2, -h.r * 0.2, h.r * 0.65, 0, 0, h.r + 2);
    rim.addColorStop(0, '#0a0f16');
    rim.addColorStop(0.84, '#242e3b');
    rim.addColorStop(0.94, '#4b5969');
    rim.addColorStop(1, '#121821');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(0, 0, h.r + 2, 0, Math.PI * 2); ctx.fill();

    // Inner recessed hazard cavity + structural metal grate bars / copper coils
    ctx.fillStyle = '#080c12';
    ctx.beginPath(); ctx.arc(0, 0, h.r * 0.84, 0, Math.PI * 2); ctx.fill();

    if (h.kind === 'lava') {
      // Glowing molten rock bed beneath heavy industrial steel grate bars
      const lg = ctx.createRadialGradient(0, 0, 6, 0, 0, h.r * 0.82);
      lg.addColorStop(0, active ? 'rgba(254, 240, 138, 0.78)' : warn ? 'rgba(249, 115, 22, 0.55)' : 'rgba(154, 52, 18, 0.32)');
      lg.addColorStop(1, 'rgba(67, 20, 7, 0.15)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(0, 0, h.r * 0.82, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2c3540'; ctx.lineWidth = 4.2;
      for (let gx = -h.r * 0.56; gx <= h.r * 0.56; gx += h.r * 0.28) {
        const chord = Math.sqrt(Math.max(0, (h.r * 0.82) ** 2 - gx * gx));
        ctx.beginPath(); ctx.moveTo(gx, -chord); ctx.lineTo(gx, chord); ctx.stroke();
      }
    } else if (h.kind === 'cryo') {
      // Frosted cryo-coolant pipes & radial frost vents
      ctx.strokeStyle = active ? 'rgba(186, 230, 253, 0.55)' : 'rgba(100, 145, 175, 0.35)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * h.r * 0.82, Math.sin(a) * h.r * 0.82); ctx.stroke();
      }
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, h.r * 0.45, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Wound copper induction coils + 4 ceramic insulator pylons
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, h.r * 0.55, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, h.r * 0.30, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        opticLens(ctx, Math.cos(a) * h.r * 0.72, Math.sin(a) * h.r * 0.72, 4.5, '#e9d5ff', '#7c3aed');
      }
    }

    // Perimeter Steel Flange Bolts
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(Math.cos(a) * (h.r - 4), Math.sin(a) * (h.r - 4), 1.8, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = `rgba(${rgb}, ${active ? 0.95 : warn ? 0.75 : 0.28})`;
    ctx.lineWidth = active ? 3.4 : 2.0;
    ctx.setLineDash(active ? [] : [10, 8]);
    ctx.beginPath(); ctx.arc(0, 0, h.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    if (warn) {
      const p = 0.24 + 0.32 * Math.sin(elapsed * 16);
      ctx.fillStyle = `rgba(${rgb}, ${p.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(0, 0, h.r * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚠ ${label}`, 0, 4);
    } else if (active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 14);
      const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, h.r);
      rg.addColorStop(0, `rgba(255, 255, 255, ${(0.42 * pulse).toFixed(2)})`);
      rg.addColorStop(0.5, `rgba(${rgb}, ${(0.52 * pulse).toFixed(2)})`);
      rg.addColorStop(1, `rgba(${rgb}, 0.08)`);
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, h.r, 0, Math.PI * 2); ctx.fill();
      if (h.kind === 'emp') {
        ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const a = elapsed * 6 + k * 1.57;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a + 0.25) * h.r * 0.5, Math.sin(a + 0.25) * h.r * 0.5);
          ctx.lineTo(Math.cos(a) * h.r * 0.9, Math.sin(a) * h.r * 0.9);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, 4);
    } else {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.55;
      ctx.font = '800 9px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, 4);
    }
    ctx.restore();
  }

  // ---- Gigantic Multi-Phase RAID BOSS Renderer (Colossus MK-IX / Hydra-07 / Valkyrie Prime!) ----
  function drawBossMech(ctx, boss, elapsed) {
    if (!boss || !boss.alive) return;
    const hpPct = clamp(boss.hp / boss.maxHp, 0, 1);
    const phase = boss.phase || 1;
    const bType = boss.bossType || 'colossus';
    const isHydra = bType === 'hydra';
    const isValk = bType === 'valkyrie';
    const isTremor = bType === 'tremor';
    const isAeon = bType === 'aeon';
    const isHoverBoss = isHydra || isAeon;
    const pCol = isHydra
      ? (phase === 3 ? '#e879f9' : phase === 2 ? '#38bdf8' : '#22d3ee')
      : isValk
        ? (phase === 3 ? '#fde047' : phase === 2 ? '#fb7185' : '#f43f5e')
        : isTremor
          ? (phase === 3 ? '#ef4444' : phase === 2 ? '#f97316' : '#f59e0b')
          : isAeon
            ? (phase === 3 ? '#f472b6' : phase === 2 ? '#a855f7' : '#38f2ff')
            : (phase === 3 ? '#f43f5e' : phase === 2 ? '#f59e0b' : '#38f2ff');
    const [pr, pg, pb] = hexToRgb(pCol);
    const jumpLift = isValk && (boss.jumpTimer || 0) > 0 ? Math.sin(clamp(boss.jumpTimer / 0.85, 0, 1) * Math.PI) : 0;
    const hoverBob = isHoverBoss ? Math.sin(elapsed * 3.8) * 5.5 : 0;

    ctx.save();
    ctx.translate(boss.x, boss.y);

    // TREMOR-X BURROWED STATE: Churning Seismic Mound + Pulsing Eruption Danger Ring!
    if (isTremor && (boss.burrowTimer || 0) > 0) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 22);
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.14 + pulse * 0.14).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.arc(0, 0, 44 + pulse * 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 28 + pulse * 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ TREMOR-X BURROWING — MOVE!', 0, -56);
      ctx.restore();
      return;
    }

    // 1) Sweeping Thermal Laser Telegraph OR Blazing Mega-Laser Beam (Twin Parallel Beams for Aeon Carrier!)
    if (boss.laserState === 'charge' || boss.laserState === 'fire') {
      ctx.save();
      ctx.rotate(boss.laserAngle || boss.aimAngle);
      const beamOffsets = isAeon ? [-34, 34] : [0];
      for (const oy of beamOffsets) {
        if (boss.laserState === 'charge') {
          const blink = 0.35 + 0.45 * Math.sin(elapsed * 26);
          ctx.strokeStyle = `rgba(248, 113, 113, ${blink.toFixed(2)})`;
          ctx.lineWidth = 5;
          ctx.setLineDash([18, 12]);
          ctx.beginPath(); ctx.moveTo(56, oy); ctx.lineTo(1350, oy); ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, 0.45)`;
          ctx.lineWidth = isAeon ? 28 : 42;
          ctx.beginPath(); ctx.moveTo(52, oy); ctx.lineTo(1350, oy); ctx.stroke();
          ctx.strokeStyle = pCol;
          ctx.lineWidth = isAeon ? 12 : 18;
          ctx.beginPath(); ctx.moveTo(52, oy); ctx.lineTo(1350, oy); ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = isAeon ? 4.5 : 6.5;
          ctx.beginPath(); ctx.moveTo(52, oy); ctx.lineTo(1350, oy); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2) Colossal Shadow + Phase Ground Danger Ring
    const liftOff = jumpLift * 36 + (isHoverBoss ? 14 : 0);
    const sh = ctx.createRadialGradient(18 + liftOff, 22 + liftOff, 10, 18 + liftOff, 22 + liftOff, boss.radius * 1.75);
    sh.addColorStop(0, `rgba(2, 4, 8, ${(0.72 - jumpLift * 0.25).toFixed(2)})`);
    sh.addColorStop(1, 'rgba(2, 4, 8, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(18 + liftOff, 22 + liftOff, boss.radius * 1.75, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, 0.55)`;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.arc(0, 0, boss.radius + 16, elapsed * 0.9, elapsed * 0.9 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    if (isHoverBoss) {
      // Anti-Grav Downdraft Glow Ring on Arena Floor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(0, 0, 14, 0, 0, boss.radius * 1.6);
      hg.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, 0.36)`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, boss.radius * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const sc = (boss.radius / 68) * (1 + jumpLift * 0.42);
    ctx.save();
    ctx.translate(0, -hoverBob);
    ctx.scale(sc, sc);

    // 3) Lower Chassis: Hydra/Aeon Hover Pods OR Valkyrie Wings OR Tremor-X Armored Treads OR Ironclad 6 Hexapod Legs!
    if (isHydra) {
      ctx.save();
      ctx.rotate(elapsed * 0.55);
      for (let pi = 0; pi < 4; pi++) {
        const a = (pi / 4) * Math.PI * 2 + Math.PI * 0.25;
        ctx.save();
        ctx.rotate(a);
        metalPlate(ctx, 34, -14, 42, 28, '#38bdf8', '#0c4a6e', '#070a0f', true);
        opticLens(ctx, 64, 0, 9.5, '#ffffff', pCol);
        ctx.restore();
      }
      ctx.restore();
    } else if (isAeon) {
      // AEON CARRIER: Colossal Twin-Deck Hovering Mothership Flight Wings + 4 Plasma Levitation Engines!
      ctx.save();
      ctx.rotate(boss.aimAngle || 0);
      sculptPlate(ctx, [[34, -26], [10, -86], [-56, -78], [-64, -24]], '#4c1d95', '#1e1b4b', '#09071a', '#05040d', true);
      sculptPlate(ctx, [[34, 26], [10, 86], [-56, 78], [-64, 24]], '#4c1d95', '#1e1b4b', '#09071a', '#05040d', true);
      // Glowing cyan drone launch-bay runway strips on both flight decks
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(-38, -66, 46, 5);
      ctx.fillRect(-38, 61, 46, 5);
      for (const [ex, ey] of [[-48, -54], [-48, 54], [6, -68], [6, 68]]) {
        opticLens(ctx, ex, ey, 8.2, '#ffffff', pCol);
      }
      ctx.restore();
    } else if (isTremor) {
      // TREMOR-X: Heavy Armored Subterranean Seismic Caterpillar Treads + Side Stabilizer Claws!
      ctx.save();
      ctx.rotate(boss.aimAngle || 0);
      for (const side of [-1, 1]) {
        metalPlate(ctx, -56, side * 44 - 14, 96, 28, '#78350f', '#292524', '#09090b', true);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4;
        const tOff = ((elapsed * 45) % 16);
        for (let tx = -48 + tOff; tx < 34; tx += 16) {
          ctx.beginPath(); ctx.moveTo(tx, side * 44 - 12); ctx.lineTo(tx, side * 44 + 12); ctx.stroke();
        }
      }
      ctx.restore();
    } else if (isValk) {
      ctx.save();
      ctx.rotate(boss.aimAngle || 0);
      // Giant Swept Airborne Valkyrie Jump-Jet Wings!
      sculptPlate(ctx, [[12, -26], [-38, -88], [-64, -70], [-28, -20]], '#e11d48', '#881337', '#2a0612', '#070a0f', true);
      sculptPlate(ctx, [[12, 26], [-38, 88], [-64, 70], [-28, 20]], '#e11d48', '#881337', '#2a0612', '#070a0f', true);
      // Wingtip Thruster Flames
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fl = 36 + jumpLift * 54 + Math.sin(elapsed * 40) * 6;
      ctx.fillStyle = pCol;
      ctx.beginPath();
      ctx.moveTo(-48, -68); ctx.lineTo(-48 - fl, -56); ctx.lineTo(-48, -46);
      ctx.moveTo(-48, 46); ctx.lineTo(-48 - fl, 56); ctx.lineTo(-48, 68);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else {
      ctx.save();
      ctx.rotate(boss.legAngle || 0);
      const bMove = clamp(Math.hypot(boss.vx || 0, boss.vy || 0) / 70, 0, 1);
      const bLegs = [];
      for (let li = 0; li < 6; li++) {
        const a = (li / 6) * Math.PI * 2 + 0.52;
        const g = evalMechanicalStep((boss.walkPhase || 0) + (li % 2 ? Math.PI : 0));
        const lift = g.lift * bMove;
        const step = g.pos * 13 * bMove;
        const kneePull = (1 - lift) * 2.5 - lift * 3.5;
        const kx = Math.cos(a) * (58 + kneePull) + step * 0.48, ky = Math.sin(a) * (58 + kneePull);
        const fx = Math.cos(a) * (86 + lift * 4.5) + step, fy = Math.sin(a) * (86 + lift * 4.5);
        bLegs.push({ a, kx, ky, fx, fy, lift });
      }
      bLegs.sort((a, b) => a.lift - b.lift);
      for (const bl of bLegs) {
        const { a, kx, ky, fx, fy, lift } = bl;
        ctx.fillStyle = `rgba(2, 5, 10, ${(0.46 - lift * 0.20).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(fx + 3 + lift * 8, fy + 4 + lift * 9, 13 * (1 - lift * 0.14), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 14 + lift * 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.strokeStyle = lift > 0.15 ? '#94a3b8' : '#64748b'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
        opticLens(ctx, kx, ky, 5.2 + lift * 0.6, '#ffffff', pCol);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(fx, fy, 11 * (1 + lift * 0.14), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = pCol; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }

    // 4) Rotating Upper Boss Hull + Weapon Arms + Exposed Rear Weak Spot Core!
    ctx.save();
    ctx.rotate(boss.aimAngle || 0);

    for (const side of [-1, 1]) {
      metalPlate(ctx, -18, side * 46 - 13, 72, 26, isHydra ? '#0284c7' : '#475569', '#1e293b', '#070a0f', true);
      metalPlate(ctx, 48, side * 46 - 7, 30, 14, '#cbd5e1', '#334155', '#070a0f', true);
      ctx.fillStyle = pCol;
      ctx.fillRect(10, side * 46 - 3, 38, 6);
    }

    if (isHydra) {
      sculptPlate(ctx, [[62, 0], [34, 42], [-22, 54], [-56, 26], [-56, -26], [-22, -54], [34, -42]], '#38bdf8', '#0369a1', '#082f49', '#05080d', true);
      sculptPlate(ctx, [[38, 0], [16, 24], [-24, 24], [-34, 0], [-24, -24], [16, -24]], '#7dd3fc', '#0e7490', '#082f49', '#070a0f', true);
    } else if (isValk) {
      sculptPlate(ctx, [[68, 0], [28, 30], [-30, 38], [-54, 18], [-54, -18], [-30, -38], [28, -30]], '#f43f5e', '#9f1239', '#3b0718', '#05080d', true);
      sculptPlate(ctx, [[44, 0], [14, 16], [-26, 18], [-34, 0], [-26, -18], [14, -16]], '#fef08a', '#b45309', '#451a03', '#070a0f', true);
    } else if (isTremor) {
      // TREMOR-X: Segmented Drill-Worm Carapace + Spinning Golden-Titanium Helical Drill Nose Cone!
      sculptPlate(ctx, [[42, -32], [42, 32], [-48, 36], [-62, 18], [-62, -18], [-48, -36]], '#b45309', '#451a03', '#1c0a02', '#070a0f', true);
      for (const rx of [-36, -14, 8]) {
        metalPlate(ctx, rx, -28, 12, 56, '#f59e0b', '#78350f', '#070a0f', false);
      }
      // Giant Spinning Helical Drill Cone at Prow!
      sculptPlate(ctx, [[104, 0], [40, 32], [40, -32]], '#fef08a', '#d97706', '#78350f', '#070a0f', true);
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3.4;
      const dPhase = (elapsed * 42) % 18;
      for (let dx = 46 + dPhase; dx < 96; dx += 18) {
        const halfH = Math.max(4, (104 - dx) * 0.48);
        ctx.beginPath(); ctx.moveTo(dx, -halfH); ctx.lineTo(dx - 8, halfH); ctx.stroke();
      }
    } else if (isAeon) {
      // AEON CARRIER: Sleek Twin-Core Mothership Command Bridge + Dual Golden Energy Cores!
      sculptPlate(ctx, [[70, -14], [70, 14], [32, 40], [-46, 42], [-64, 20], [-64, -20], [-46, -42], [32, -40]], '#818cf8', '#312e81', '#0f0e28', '#05040d', true);
      sculptPlate(ctx, [[46, -10], [46, 10], [16, 22], [-34, 22], [-44, 0], [-34, -22], [16, -22]], '#c084fc', '#4c1d95', '#1e0b36', '#070a0f', true);
      opticLens(ctx, 10, -24, 11.5, '#ffffff', '#fde047');
      opticLens(ctx, 10, 24, 11.5, '#ffffff', '#fde047');
    } else {
      sculptPlate(ctx, [[56, -24], [56, 24], [28, 48], [-38, 48], [-58, 24], [-58, -24], [-38, -48], [28, -48]], '#525f70', '#232c38', '#0e131b', '#05080d', true);
      sculptPlate(ctx, [[34, -18], [34, 18], [-22, 26], [-34, -26]], '#7f1d1d', '#450a0a', '#1c0406', '#070a0f', true);
    }
    if (!isTremor) opticLens(ctx, 30, 0, 13, '#ffffff', pCol);

    // EXPOSED GLOWING REAR WEAK SPOT CORE (Hit from behind for 2.0× WEAK SPOT CRIT!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wg = ctx.createRadialGradient(-44, 0, 3, -44, 0, 26);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.45, '#fde047');
    wg.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(-44, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    opticLens(ctx, -44, 0, 11, '#ffffff', '#facc15');

    // Hydra Active Cryo Shield Halo
    if ((boss.shieldHp || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(56, 242, 255, 0.92)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if ((boss.hitFlash || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    // 5) Bold Colossal Overhead Boss Health & Phase Bar
    ctx.save();
    ctx.translate(0, -boss.radius - 32);
    const bw = 196;
    ctx.fillStyle = 'rgba(5, 8, 14, 0.92)';
    ctx.fillRect(-bw * 0.5 - 2, -2, bw + 4, 14);
    ctx.fillStyle = pCol;
    ctx.fillRect(-bw * 0.5, 0, bw * hpPct, 10);
    if ((boss.shieldHp || 0) > 0) {
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(-bw * 0.5, -5, bw * clamp(boss.shieldHp / 900, 0, 1), 3.5);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-bw * 0.5 - 1, -1, bw + 2, 12);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`☠ ${boss.callsign || 'IRONCLAD MK-IX'} • P${phase} (${Math.ceil(boss.hp)}/${boss.maxHp})`, 0, -9);
    ctx.restore();

    ctx.restore();
  }

  // ---- Armored Hover-Convoy & Glowing Escort Route (Payload Mode!) ----
  function drawPayloadConvoy(ctx, payload, elapsed) {
    if (!payload) return;
    const pts = payload.waypoints || [];
    if (pts.length >= 2) {
      ctx.save();
      // Recessed metallic guide rail track on the arena floor
      ctx.strokeStyle = 'rgba(10, 16, 26, 0.65)';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([20, 14]);
      ctx.lineDashOffset = -elapsed * 38;
      ctx.stroke();
      ctx.setLineDash([]);

      // Extraction Destination Gate at final waypoint!
      const end = pts[pts.length - 1];
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(end.x, end.y, 68, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
      ctx.fill();
      ctx.fillStyle = '#86efac';
      ctx.font = '900 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EXTRACTION GOAL', end.x, end.y - 76);
      ctx.restore();
    }

    // Hover-Convoy Vehicle + Proximity Escort Ring!
    ctx.save();
    ctx.translate(payload.x, payload.y);
    const stateCol = payload.status === 'pushing' ? '#38f2ff' : payload.status === 'contested' ? '#facc15' : payload.status === 'reversing' ? '#f87171' : '#94a3b8';
    const [sr, sg, sb] = hexToRgb(stateCol);

    // Proximity escort capture zone ring
    const rg = ctx.createRadialGradient(0, 0, 26, 0, 0, payload.r);
    rg.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.22)`);
    rg.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0.02)`);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, payload.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = stateCol;
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.arc(0, 0, payload.r, elapsed * 0.7, elapsed * 0.7 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Hovering shadow + gentle float bob
    const bob = Math.sin(elapsed * 4.5) * 3.5;
    ctx.fillStyle = 'rgba(2, 5, 10, 0.56)';
    ctx.beginPath(); ctx.ellipse(10, 16, 46, 30, payload.angle || 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(0, -bob);
    ctx.rotate(payload.angle || 0);
    // 4 Corner Hover Repulsor Thrusters
    for (const [tx, ty] of [[-28, -24], [28, -24], [-28, 24], [28, 24]]) {
      metalPlate(ctx, tx - 9, ty - 6, 18, 12, '#475569', '#1e293b', '#070a0f', true);
      opticLens(ctx, tx, ty, 4.2, '#ffffff', stateCol);
    }
    // Armored Hover-Convoy Hull + Glowing Reactor Cargo Pod
    sculptPlate(ctx, [[44, -14], [44, 14], [24, 26], [-34, 26], [-42, 14], [-42, -14], [-34, -26], [24, -26]], '#64748b', '#273444', '#0f172a', '#06090f', true);
    metalPlate(ctx, -20, -14, 38, 28, '#38bdf8', '#0c4a6e', '#070a0f', true);
    opticLens(ctx, 0, 0, 8.5, '#ffffff', stateCol);
    ctx.restore();

    // Overhead Convoy Progress & Status Pill
    const pct = Math.round(clamp(payload.progress || 0, 0, 1) * 100);
    const bw = 96;
    ctx.fillStyle = 'rgba(5, 8, 14, 0.90)';
    ctx.fillRect(-bw * 0.5 - 1, -54, bw + 2, 10);
    ctx.fillStyle = stateCol;
    ctx.fillRect(-bw * 0.5, -53, bw * (pct / 100), 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    const stTxt = payload.status === 'pushing' ? `PUSHING ${pct}%` : payload.status === 'contested' ? 'CONTESTED!' : payload.status === 'reversing' ? 'ROLLING BACK!' : `ESCORT ${pct}%`;
    ctx.fillText(`HOVER-CONVOY • ${stTxt}`, 0, -60);
    ctx.restore();
  }

  // ---- Dynamic Live Weather & Time-of-Day Lighting Shifts (Per Arena Theme!) ----
  function drawLiveWeather(ctx, theme, w, h, elapsed, gfxMode) {
    if (gfxMode === 'eco') return;
    const ultra = gfxMode === 'ultra';
    // Smooth periodic weather intensity swell (calm -> gust/squall -> calm over ~34s)
    const gust = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 0.19), 1.6);

    ctx.save();
    if (theme === 'desert') {
      // Passing Desert Sandstorm Gusts: warm golden dust haze + streaking windblown sand!
      ctx.fillStyle = `rgba(217, 119, 6, ${(0.04 + 0.09 * gust).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      const streaks = ultra ? 28 : 16;
      ctx.strokeStyle = `rgba(254, 215, 170, ${(0.14 + 0.22 * gust).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < streaks; i++) {
        const sx = ((i * 197 + elapsed * (320 + gust * 280)) % (w + 180)) - 90;
        const sy = ((i * 131 + elapsed * 38) % (h + 60)) - 30;
        const len = 34 + (i % 4) * 18 * gust;
        ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy + len * 0.14);
      }
      ctx.stroke();
    } else if (theme === 'ice') {
      // Arctic Snow Squalls: crisp frost tint + swirling diagonal snow flurries!
      ctx.fillStyle = `rgba(14, 116, 144, ${(0.04 + 0.06 * gust).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      const flakes = ultra ? 42 : 24;
      ctx.fillStyle = `rgba(224, 242, 254, ${(0.34 + 0.34 * gust).toFixed(3)})`;
      for (let i = 0; i < flakes; i++) {
        const fx = ((i * 173 + elapsed * (95 + gust * 135) + Math.sin(elapsed * 1.8 + i) * 28) % (w + 60) + w + 60) % (w + 60) - 30;
        const fy = ((i * 149 + elapsed * (75 + gust * 85)) % (h + 60)) - 30;
        ctx.beginPath(); ctx.arc(fx, fy, 1.5 + (i % 3) * 0.85, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === 'volcanic') {
      // Volcanic Ash & Glowing Ember Gusts!
      ctx.fillStyle = `rgba(154, 52, 18, ${(0.04 + 0.07 * gust).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      const embers = ultra ? 34 : 20;
      for (let i = 0; i < embers; i++) {
        const ex = ((i * 211 + elapsed * (45 + gust * 75) + Math.sin(elapsed * 2.4 + i) * 24) % (w + 60) + w + 60) % (w + 60) - 30;
        const ey = ((i * 163 - elapsed * (55 + gust * 90)) % (h + 60) + h + 60) % (h + 60) - 30;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.78)' : i % 3 === 1 ? 'rgba(251, 146, 60, 0.68)' : 'rgba(100, 116, 139, 0.38)';
        ctx.beginPath(); ctx.arc(ex, ey, i % 3 === 2 ? 2.4 : 1.9, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === 'urban') {
      // Moody Night-Ops Shift: Dusk->Night Lighting + Sweeping Security Searchlights + Drizzle!
      const nightAmt = 0.5 + 0.5 * Math.sin(elapsed * 0.14);
      ctx.fillStyle = `rgba(6, 12, 28, ${(0.08 + 0.16 * nightAmt).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      // Sweeping overhead night-ops floodlight cones
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 2; s++) {
        const ox = s === 0 ? 0 : w;
        const ang = (s === 0 ? 0.55 : Math.PI - 0.55) + Math.sin(elapsed * 0.42 + s * 2.1) * 0.32;
        const len = Math.max(w, h) * 0.9;
        const lg = ctx.createLinearGradient(ox, 0, ox + Math.cos(ang) * len, Math.sin(ang) * len);
        lg.addColorStop(0, `rgba(186, 230, 253, ${(0.07 + 0.08 * nightAmt).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox + Math.cos(ang - 0.10) * len, Math.sin(ang - 0.10) * len);
        ctx.lineTo(ox + Math.cos(ang + 0.10) * len, Math.sin(ang + 0.10) * len);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // Diagonal urban rain streaks
      const drops = ultra ? 36 : 20;
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.14 + 0.14 * gust).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < drops; i++) {
        const rx = ((i * 181 + elapsed * 140) % (w + 80)) - 40;
        const ry = ((i * 127 + elapsed * 420) % (h + 80)) - 40;
        ctx.moveTo(rx, ry); ctx.lineTo(rx + 6, ry + 18);
      }
      ctx.stroke();
    } else if (theme === 'abyssal') {
      // Abyssal Glass Dome: Deep-Sea Bioluminescent Bubbles + Overhead Ocean Caustic Rays!
      ctx.fillStyle = `rgba(8, 145, 178, ${(0.05 + 0.05 * gust).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      const bubs = ultra ? 28 : 16;
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.36)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < bubs; i++) {
        const bx = ((i * 193 + Math.sin(elapsed * 1.4 + i) * 26) % (w + 40) + w + 40) % (w + 40) - 20;
        const by = ((i * 151 - elapsed * (28 + (i % 4) * 12)) % (h + 40) + h + 40) % (h + 40) - 20;
        ctx.beginPath(); ctx.arc(bx, by, 2.2 + (i % 3) * 1.6, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (theme === 'orbital') {
      // Orbital Zero-G Deck: Parallax Drifting Starfield Motes + Cosmic Aurora Shimmer!
      ctx.fillStyle = `rgba(124, 58, 237, ${(0.04 + 0.05 * gust).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      const stars = ultra ? 36 : 20;
      for (let i = 0; i < stars; i++) {
        const sx = ((i * 223 - elapsed * (18 + (i % 3) * 14)) % (w + 40) + w + 40) % (w + 40) - 20;
        const sy = ((i * 179 + elapsed * 7) % (h + 40)) - 20;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(216, 180, 254, 0.58)' : 'rgba(186, 230, 253, 0.45)';
        ctx.beginPath(); ctx.arc(sx, sy, i % 4 === 0 ? 2.0 : 1.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === 'jungle') {
      // Overgrown Jungle Ruins: Heavy Tropical Monsoon Rain + Dramatic Lightning Flashes!
      const flashCycle = (elapsed * 0.22) % 1;
      if (flashCycle > 0.972) {
        ctx.fillStyle = 'rgba(220, 252, 231, 0.16)';
        ctx.fillRect(0, 0, w, h);
      }
      const drops = ultra ? 44 : 24;
      ctx.strokeStyle = `rgba(187, 247, 208, ${(0.16 + 0.18 * gust).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < drops; i++) {
        const rx = ((i * 173 + elapsed * 175) % (w + 80)) - 40;
        const ry = ((i * 127 + elapsed * 510) % (h + 80)) - 40;
        ctx.moveTo(rx, ry); ctx.lineTo(rx + 8, ry + 22);
      }
      ctx.stroke();
    } else {
      // Skybridge & Orbital Hangar: Ion Storm Mist + Occasional Distant Lightning Flash!
      const flashCycle = (elapsed * 0.25) % 1;
      if (flashCycle > 0.965) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.11)';
        ctx.fillRect(0, 0, w, h);
      }
      const motes = ultra ? 22 : 12;
      ctx.fillStyle = theme === 'cyber' ? 'rgba(56, 242, 255, 0.30)' : 'rgba(226, 232, 240, 0.22)';
      for (let i = 0; i < motes; i++) {
        const px = ((i * 211 + elapsed * (32 + gust * 45)) % (w + 40)) - 20;
        const py = ((i * 157 + elapsed * 24) % (h + 40)) - 20;
        ctx.beginPath(); ctx.arc(px, py, 1.7, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Subtle cinematic radial lens vignette for depth & crisp HUD contrast
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 8, 14, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // ---- Control Point Beacons (Grounded Armored Transponder Pylons: A / B / C) ----
  function drawBeacon(ctx, b, elapsed) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const col = b.owner === 'blue' ? '#38bdf8' : b.owner === 'red' ? '#f87171' : '#e2e8f0';
    const rgb = b.owner === 'blue' ? '56, 189, 248' : b.owner === 'red' ? '248, 113, 113' : '226, 232, 240';

    // Recessed concrete capture apron + subtle illumination field
    const rg = ctx.createRadialGradient(0, 0, 18, 0, 0, b.r);
    rg.addColorStop(0, `rgba(${rgb}, 0.22)`);
    rg.addColorStop(0.75, `rgba(${rgb}, 0.07)`);
    rg.addColorStop(1, `rgba(${rgb}, 0.01)`);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();

    // 4 Radial Floor Conduit Cables feeding the central transponder
    ctx.strokeStyle = 'rgba(15, 23, 34, 0.55)'; ctx.lineWidth = 5;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * (b.r - 4), Math.sin(a) * (b.r - 4)); ctx.stroke();
    }

    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.arc(0, 0, b.r, elapsed * 0.18, elapsed * 0.18 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    if (Math.abs(b.progress) > 0.01) {
      ctx.strokeStyle = b.progress > 0 ? '#38f2ff' : '#ef4444';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 6, -Math.PI * 0.5, -Math.PI * 0.5 + clamp(Math.abs(b.progress), 0, 1) * Math.PI * 2);
      ctx.stroke();
    }

    // Elevated Armored Octagonal Transponder Base with Cast Shadow & Bolted Clamps
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath(); ctx.arc(7, 8, 30, 0, Math.PI * 2); ctx.fill();
    const octPts = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      octPts.push([Math.cos(a) * 27, Math.sin(a) * 27]);
    }
    sculptPlate(ctx, octPts, '#64748b', '#273240', '#0f151e', '#070a0f', true);
    metalPlate(ctx, -18, -18, 36, 36, '#475569', '#1b2430', '#090d12', true);
    rivets(ctx, [[-14, -14], [14, -14], [-14, 14], [14, 14]], 1.3);
    ctx.fillStyle = col;
    ctx.font = '900 21px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.id, 0, 1);
    ctx.restore();
  }

  function drawRepairPad(ctx, pad, elapsed) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    const ready = pad.cooldown <= 0;
    // Recessed brushed steel medical nanite bay with 4 pneumatic rim clamps
    ctx.fillStyle = 'rgba(4, 8, 13, 0.58)';
    ctx.beginPath(); ctx.arc(3, 4, pad.r + 2, 0, Math.PI * 2); ctx.fill();
    const rim = ctx.createRadialGradient(-6, -6, pad.r * 0.4, 0, 0, pad.r);
    rim.addColorStop(0, '#0f1722');
    rim.addColorStop(0.78, '#283442');
    rim.addColorStop(1, '#121922');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(0, 0, pad.r, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.rotate((k / 4) * Math.PI * 2 + Math.PI * 0.25);
      metalPlate(ctx, pad.r - 8, -4.5, 9, 9, '#64748b', '#1e293b', '#090d12', false);
      ctx.restore();
    }
    const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, pad.r - 4);
    rg.addColorStop(0, ready ? 'rgba(74, 222, 128, 0.44)' : 'rgba(71, 85, 105, 0.20)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, pad.r - 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ready ? '#4ade80' : '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, pad.r - 4, 0, Math.PI * 2); ctx.stroke();
    if (ready) {
      const s = 11 + Math.sin(elapsed * 5) * 1.6;
      ctx.fillStyle = '#86efac';
      ctx.fillRect(-s, -3.5, s * 2, 7);
      ctx.fillRect(-3.5, -s, 7, s * 2);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 11px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.ceil(pad.cooldown) + 's', 0, 1);
    }
    ctx.restore();
  }

  // ---- Interactive Map Terminals (Beveled Industrial Consoles: Drone / Surge / Shield / Strike!) ----
  function drawMapTerminal(ctx, term, elapsed) {
    ctx.save();
    ctx.translate(term.x, term.y);
    const ready = term.cooldown <= 0;
    const meta = term.kind === 'drone'
      ? { col: '#38f2ff', rgb: '56, 242, 255', label: 'DRONE' }
      : term.kind === 'overcharge'
        ? { col: '#facc15', rgb: '250, 204, 21', label: 'SURGE' }
        : term.kind === 'shield'
          ? { col: '#60a5fa', rgb: '96, 165, 250', label: 'SHIELD' }
          : { col: '#fb7185', rgb: '251, 113, 133', label: 'STRIKE' };

    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5);
    const rg = ctx.createRadialGradient(0, 0, 5, 0, 0, term.r + 8);
    rg.addColorStop(0, ready ? `rgba(${meta.rgb}, ${(0.34 * pulse).toFixed(2)})` : 'rgba(51, 65, 85, 0.20)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, term.r + 8, 0, Math.PI * 2); ctx.fill();

    // Grounded cast shadow + sculpted beveled steel hexagonal console housing
    ctx.fillStyle = 'rgba(2, 6, 12, 0.56)';
    ctx.beginPath(); ctx.arc(5, 6, term.r - 1, 0, Math.PI * 2); ctx.fill();
    const hexPts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 6;
      hexPts.push([Math.cos(a) * (term.r - 2), Math.sin(a) * (term.r - 2)]);
    }
    sculptPlate(ctx, hexPts, '#526070', '#1f2936', '#0c121b', '#06090f', true);
    // Recessed dark glass tactical emitter screen
    ctx.fillStyle = '#09101a';
    ctx.beginPath(); ctx.arc(0, 0, term.r - 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ready ? meta.col : '#475569';
    ctx.lineWidth = ready ? 2.4 : 1.6;
    ctx.stroke();
    // 6 perimeter bolts on console vertices
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 6;
      ctx.fillStyle = ready ? meta.col : '#64748b';
      ctx.beginPath(); ctx.arc(Math.cos(a) * (term.r - 6), Math.sin(a) * (term.r - 6), 1.6, 0, Math.PI * 2); ctx.fill();
    }

    if (ready) {
      // Distinct terminal icon inside pad (clean & calm without busy spinning rings)
      ctx.strokeStyle = meta.col;
      ctx.fillStyle = meta.col;
      if (term.kind === 'drone') {
        // Quad-rotor drone emblem
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, -10); ctx.lineTo(10, 10);
        ctx.moveTo(10, -10); ctx.lineTo(-10, 10);
        ctx.stroke();
        for (const [rx, ry] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
          ctx.beginPath(); ctx.arc(rx, ry, 4.2, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (term.kind === 'overcharge') {
        // Lightning bolt emblem
        ctx.beginPath();
        ctx.moveTo(3, -13); ctx.lineTo(-8, 1); ctx.lineTo(-1, 1);
        ctx.lineTo(-4, 13); ctx.lineTo(8, -2); ctx.lineTo(1, -2);
        ctx.closePath(); ctx.fill();
      } else if (term.kind === 'shield') {
        // Tactical hex shield emblem
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(11, -7); ctx.lineTo(10, 4);
        ctx.lineTo(0, 13); ctx.lineTo(-10, 4); ctx.lineTo(-11, -7);
        ctx.closePath(); ctx.stroke();
        ctx.fillStyle = 'rgba(96, 165, 250, 0.35)'; ctx.fill();
      } else {
        // Orbital strike crosshair emblem
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-14, 0); ctx.lineTo(14, 0);
        ctx.moveTo(0, -14); ctx.lineTo(0, 14);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '900 11px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.ceil(term.cooldown) + 's', 0, 1);
    }

    // Crisp label pill below terminal
    ctx.fillStyle = 'rgba(7, 11, 18, 0.85)';
    ctx.fillRect(-26, term.r + 4, 52, 13);
    ctx.fillStyle = ready ? meta.col : '#64748b';
    ctx.font = '900 9px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(meta.label, 0, term.r + 10.5);
    ctx.restore();
  }

  // ---- Allied / Enemy Low-Health Flying Support Drone ----
  function drawSupportDrone(ctx, d, elapsed) {
    const isBlue = d.team === 'blue';
    const col = isBlue ? '#38f2ff' : '#fb7185';
    const hover = Math.sin(elapsed * 7 + (d.phase || 0)) * 3.5;

    ctx.save();
    ctx.translate(d.x, d.y);

    // Soft elevated ground shadow beneath flying drone
    ctx.fillStyle = 'rgba(2, 6, 12, 0.42)';
    ctx.beginPath(); ctx.ellipse(7, 13, 13, 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, hover);
    ctx.save();
    ctx.rotate(d.aimAngle || 0);

    // 4 carbon-fiber quad-rotor arms + fast spinning translucent rotor discs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.6;
    for (const [rx, ry] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rx, ry); ctx.stroke();
      ctx.fillStyle = isBlue ? 'rgba(186, 230, 253, 0.24)' : 'rgba(254, 205, 211, 0.24)';
      ctx.beginPath(); ctx.arc(rx, ry, 7.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isBlue ? 'rgba(56, 242, 255, 0.65)' : 'rgba(251, 113, 133, 0.65)';
      ctx.lineWidth = 1.2;
      const rot = elapsed * 24 + rx;
      ctx.beginPath();
      ctx.moveTo(rx + Math.cos(rot) * 6.5, ry + Math.sin(rot) * 6.5);
      ctx.lineTo(rx - Math.cos(rot) * 6.5, ry - Math.sin(rot) * 6.5);
      ctx.stroke();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.6;
    }

    // Compact armored drone fuselage + forward laser cannon barrel
    cylTube(ctx, 5, 0, 11, 1.8, '#1e293b', '#94a3b8', '#ffffff');
    sculptPlate(ctx, [[-9, -6], [6, -7], [11, -3], [11, 3], [6, 7], [-9, 6], [-11, 0]], isBlue ? '#64748b' : '#9f1239', isBlue ? '#1e293b' : '#4c0519', '#090d14', '#06090f', true);
    opticLens(ctx, 4.5, 0, 3.0, '#ffffff', col);
    ctx.restore();

    // Compact Low-Health Drone HP bar overhead
    const bw = 28;
    ctx.fillStyle = 'rgba(6, 10, 16, 0.85)';
    ctx.fillRect(-bw * 0.5, -23, bw, 4.5);
    ctx.fillStyle = isBlue ? '#38f2ff' : '#f87171';
    ctx.fillRect(-bw * 0.5 + 0.5, -22.5, Math.max(0, (bw - 1) * clamp(d.hp / d.maxHp, 0, 1)), 3.5);

    ctx.restore();
  }

  // ---- Orbital Strike Target Warning Ring ----
  function drawOrbitalStrike(ctx, st, elapsed) {
    ctx.save();
    ctx.translate(st.x, st.y);
    const col = st.team === 'blue' ? '56, 242, 255' : '248, 113, 113';
    const frac = clamp(1 - st.delay / st.maxDelay, 0, 1);
    ctx.fillStyle = `rgba(${col}, ${(0.12 + frac * 0.18).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(0, 0, st.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${col}, 0.92)`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.arc(0, 0, st.r, elapsed * 3, elapsed * 3 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Shrinking impact countdown ring
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(6, st.r * (1 - frac)), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ---- Gem Grab Mode: Glowing Energy Core Mine & Floating Plasma Gems ----
  function drawGemMine(ctx, x, y, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 68);
    g.addColorStop(0, `rgba(217, 70, 239, ${(0.52 * pulse).toFixed(2)})`);
    g.addColorStop(0.6, 'rgba(139, 92, 246, 0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fill();

    // Octagonal industrial drill-shaft collar
    ctx.fillStyle = '#090d16';
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    opticLens(ctx, 0, 0, 14, '#ffffff', '#d946ef');

    ctx.fillStyle = '#f5d0fe';
    ctx.font = '900 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHARD CORE', 0, 48);
    ctx.restore();
  }

  function drawGemItem(ctx, gm, elapsed) {
    const bob = Math.sin(elapsed * 6 + gm.phase) * 3;
    ctx.save();
    ctx.translate(gm.x, gm.y + bob);
    ctx.fillStyle = 'rgba(217, 70, 239, 0.32)';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    // Faceted glowing crystal gem
    ctx.fillStyle = '#e879f9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(9, -2); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.lineTo(-9, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(4, -1); ctx.lineTo(0, 4); ctx.lineTo(-4, -1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- Showdown Mode: Breakable Power Crates, Power Cubes & Toxic Storm Ring ----
  function drawPowerCrate(ctx, cr, elapsed) {
    ctx.save();
    ctx.translate(cr.x, cr.y);
    metalPlate(ctx, -20, -20, 40, 40, '#365314', '#14532d', '#070c08', true);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-14, -14, 28, 28);
    // Lightning bolt emblem inside crate
    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.moveTo(2, -10); ctx.lineTo(-7, 1); ctx.lineTo(-1, 1);
    ctx.lineTo(-3, 10); ctx.lineTo(7, -1); ctx.lineTo(1, -1);
    ctx.closePath(); ctx.fill();
    if (cr.hp < cr.maxHp) {
      ctx.fillStyle = 'rgba(6,10,16,0.85)';
      ctx.fillRect(-18, -28, 36, 5);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-17, -27, 34 * clamp(cr.hp / cr.maxHp, 0, 1), 3);
    }
    ctx.restore();
  }

  function drawPowerCube(ctx, pc, elapsed) {
    const bob = Math.sin(elapsed * 6 + pc.phase) * 3;
    ctx.save();
    ctx.translate(pc.x, pc.y + bob);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.34)';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    metalPlate(ctx, -9, -9, 18, 18, '#86efac', '#16a34a', '#052e16', true);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(1.5, -6); ctx.lineTo(-4.5, 0.5); ctx.lineTo(-0.5, 0.5);
    ctx.lineTo(-2, 6); ctx.lineTo(4.5, -0.5); ctx.lineTo(0.5, -0.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawStormZone(ctx, cx, cy, stormR, mapW, mapH, elapsed, vBounds = null) {
    const r = Math.max(40, stormR);
    const x0 = vBounds ? Math.max(0, vBounds.minX) : 0;
    const y0 = vBounds ? Math.max(0, vBounds.minY) : 0;
    const w0 = vBounds ? Math.min(mapW, vBounds.maxX) - x0 : mapW;
    const h0 = vBounds ? Math.min(mapH, vBounds.maxY) - y0 : mapH;
    if (w0 <= 0 || h0 <= 0) return;
    ctx.save();
    // Clip toxic storm fill strictly to the visible viewport instead of all 3000x1900 pixels!
    ctx.fillStyle = 'rgba(22, 163, 74, 0.24)';
    ctx.beginPath();
    ctx.rect(x0, y0, w0, h0);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    // Fast, crisp double-ring glowing storm border (avoids slow 400-segment setLineDash on giant arcs!)
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 5);
    ctx.strokeStyle = `rgba(74, 222, 128, ${(0.32 * pulse).toFixed(2)})`;
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ---- Heist Mode: Armored Reactor Safe (4,500 HP Vault!) ----
  function drawHeistSafe(ctx, safe, elapsed) {
    const isBlue = safe.team === 'blue';
    const col = isBlue ? '#38f2ff' : '#f87171';
    const hpPct = clamp(safe.hp / safe.maxHp, 0, 1);

    ctx.save();
    ctx.translate(safe.x, safe.y);
    // Ambient vault glow
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 62);
    g.addColorStop(0, isBlue ? 'rgba(56, 242, 255, 0.34)' : 'rgba(248, 113, 113, 0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();

    // Heavy armored vault chassis
    metalPlate(ctx, -36, -36, 72, 72, isBlue ? '#3b82f6' : '#dc2626', isBlue ? '#1e3a8a' : '#7f1d1d', '#070a0f', true);
    metalPlate(ctx, -25, -25, 50, 50, '#64748b', '#1e293b', '#070a0f', true);
    rivets(ctx, [[-29, -29], [29, -29], [-29, 29], [29, 29]], 2.1);

    // Spinning vault lock wheel + glowing core
    ctx.save();
    ctx.rotate(elapsed * 0.8 * (isBlue ? 1 : -1));
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
    }
    ctx.restore();
    opticLens(ctx, 0, 0, 7.5, '#ffffff', col);

    // Bold Overhead Vault HP Bar
    const bw = 92;
    ctx.fillStyle = 'rgba(5, 8, 14, 0.92)';
    ctx.fillRect(-bw * 0.5 - 1, -56, bw + 2, 10);
    ctx.fillStyle = col;
    ctx.fillRect(-bw * 0.5, -55, bw * hpPct, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${isBlue ? 'BLUE' : 'RED'} VAULT • ${Math.ceil(hpPct * 100)}%`, 0, -61);
    ctx.restore();
  }

  function drawStasisBarrier(ctx, bar, elapsed) {
    ctx.save();
    ctx.translate(bar.x, bar.y);
    ctx.rotate(bar.angle);
    const hw = bar.width * 0.5;
    const col = bar.reflect ? (bar.team === 'blue' ? '45, 212, 191' : '251, 146, 60') : (bar.team === 'blue' ? '56, 242, 255' : '248, 113, 113');
    const pulse = 0.72 + 0.22 * Math.sin(elapsed * (bar.reflect ? 18 : 12));
    ctx.fillStyle = `rgba(${col}, ${(0.22 * pulse).toFixed(2)})`;
    ctx.fillRect(-hw, -16, bar.width, 32);
    ctx.fillStyle = `rgba(${col}, ${(bar.reflect ? 0.58 : 0.45) * pulse})`;
    ctx.fillRect(-hw, -6, bar.width, 12);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(bar.reflect ? 0.85 : 0.55) * pulse})`;
    ctx.lineWidth = bar.reflect ? 2.0 : 1.4;
    for (let sx = -hw + 14; sx < hw - 8; sx += 18) {
      ctx.beginPath(); ctx.moveTo(sx, -5); ctx.lineTo(sx + 6, 5); ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${col}, 0.98)`; ctx.lineWidth = 2.6;
    ctx.strokeRect(-hw, -5, bar.width, 10);
    metalPlate(ctx, -hw - 9, -10, 15, 20, bar.reflect ? '#5eead4' : '#64748b', '#1e293b', '#090d12', true);
    metalPlate(ctx, hw - 6, -10, 15, 20, bar.reflect ? '#5eead4' : '#64748b', '#1e293b', '#090d12', true);
    ctx.restore();
  }

  function drawTacticalDome(ctx, dome, elapsed) {
    ctx.save();
    ctx.translate(dome.x, dome.y);
    const col = dome.team === 'blue' ? '56, 242, 255' : '248, 113, 113';
    const pulse = 0.78 + 0.16 * Math.sin(elapsed * 7);
    const rg = ctx.createRadialGradient(0, 0, dome.r * 0.42, 0, 0, dome.r);
    rg.addColorStop(0, `rgba(${col}, 0.05)`);
    rg.addColorStop(0.76, `rgba(${col}, ${(0.18 * pulse).toFixed(2)})`);
    rg.addColorStop(1, `rgba(${col}, ${(0.58 * pulse).toFixed(2)})`);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, dome.r, 0, Math.PI * 2); ctx.fill();
    // Subtle Rotating Hexagonal Lattice Ribs inside Dome!
    ctx.save();
    ctx.rotate(elapsed * 0.22);
    ctx.strokeStyle = `rgba(${col}, ${(0.24 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.lineTo(Math.cos(a) * dome.r, Math.sin(a) * dome.r); ctx.stroke();
    }
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const px = Math.cos(a) * dome.r * 0.62, py = Math.sin(a) * dome.r * 0.62;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = `rgba(${col}, 0.96)`;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, 0.45)`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([18, 14]);
    ctx.beginPath(); ctx.arc(0, 0, dome.r - 6, elapsed * 0.55, elapsed * 0.55 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Center armored dome emitter beacon
    metalPlate(ctx, -10, -10, 20, 20, '#64748b', '#1e293b', '#070a0f', true);
    opticLens(ctx, 0, 0, 5.2, '#ffffff', dome.team === 'blue' ? '#38f2ff' : '#ef4444');
    ctx.restore();
  }

  function drawMine(ctx, mn, elapsed) {
    ctx.save();
    ctx.translate(mn.x, mn.y);
    const col = mn.team === 'blue' ? '#38f2ff' : '#ef4444';
    const pulse = 0.55 + 0.45 * Math.sin(elapsed * 9 + mn.x);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.36 * pulse;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#090d12'; ctx.lineWidth = 1.6; ctx.stroke();
    opticLens(ctx, 0, 0, 4.4, '#ffffff', col);
    ctx.restore();
  }

  // =========================================================================
  // 3x SUPERSAMPLED PRE-RENDERED REALISTIC MECH & WEAPON SPRITE ENGINE
  // True 3D-shaded cylindrical barrels, soft inter-plate AO shadows, brushed
  // metallic grain, sculpted polygon armor, cables & glass optical canopies!
  // =========================================================================
  const MECH_SPRITE_CACHE = new Map();
  const WEAPON_SPRITE_CACHE = new Map();

  // Draws a genuinely 3D-round metallic cylinder (barrels, pistons, thrusters)
  function cylTube(ctx, x, y, len, r, darkCol, midCol, specCol) {
    const g = ctx.createLinearGradient(x, y - r, x, y + r);
    g.addColorStop(0, darkCol);
    g.addColorStop(0.28, specCol);
    g.addColorStop(0.54, midCol);
    g.addColorStop(0.86, darkCol);
    g.addColorStop(1, '#070a0f');
    ctx.fillStyle = g;
    ctx.fillRect(x, y - r, len, r * 2);
    ctx.strokeStyle = 'rgba(5, 8, 12, 0.72)';
    ctx.lineWidth = 0.75;
    ctx.strokeRect(x, y - r, len, r * 2);
  }

  // Draws a sculpted angled metallic armor polygon with soft AO cast shadow & specular bevel!
  function sculptPlate(ctx, pts, topCol, midCol, botCol, borderCol = '#080c12', castShadow = true) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] < minX) minX = pts[i][0];
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][0] > maxX) maxX = pts[i][0];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }

    ctx.save();
    if (castShadow) {
      ctx.shadowColor = 'rgba(2, 5, 10, 0.68)';
      ctx.shadowBlur = 4.5;
      ctx.shadowOffsetX = 1.8;
      ctx.shadowOffsetY = 2.4;
    }
    const g = ctx.createLinearGradient(minX, minY, maxX * 0.6 + minX * 0.4, maxY);
    g.addColorStop(0, topCol);
    g.addColorStop(0.48, midCol);
    g.addColorStop(1, botCol);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Brushed metallic micro-sheen & sunlit bevel edge clipped inside polygon
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.clip();

    // Fine directional brushed-titanium streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
    ctx.lineWidth = 0.7;
    for (let sy = minY; sy <= maxY; sy += 2.2) {
      ctx.beginPath(); ctx.moveTo(minX, sy); ctx.lineTo(maxX, sy + 1.5); ctx.stroke();
    }
    // Sunlit NW specular highlight along top edges
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] + 0.6);
    for (let i = 1; i <= Math.min(2, pts.length - 1); i++) ctx.lineTo(pts[i][0], pts[i][1] + 0.6);
    ctx.stroke();
    ctx.restore();

    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Map Lv 1..20 upgrades across 5 visual evolution stages (Lv 1-2, 3-6, 7-11, 12-16, 17-20 APEX!)
  function getWeaponVisualTier(level) {
    const raw = Math.max(1, Math.floor(level || 1));
    if (raw >= 17) return 5;
    if (raw >= 12) return 4;
    if (raw >= 7) return 3;
    if (raw >= 3) return 2;
    return 1;
  }

  // ---- Bake 3x Supersampled Weapon Sprite (192x96 -> 64x32 logical units) WITH LV 1->20 VISUAL EVOLUTION! ----
  function getWeaponSprite(weaponId, isBlue, level = 1) {
    const lv = getWeaponVisualTier(level);
    const key = weaponId + '_' + (isBlue ? 'B' : 'R') + '_V' + lv;
    let spr = WEAPON_SPRITE_CACHE.get(key);
    if (spr) return spr;

    const w = WEAPON_DEFS[weaponId] || WEAPON_DEFS.autocannon;
    const S = 3;
    const c = document.createElement('canvas');
    c.width = 64 * S;
    c.height = 32 * S;
    const ctx = c.getContext('2d');
    ctx.scale(S, S);
    ctx.translate(16, 16); // Local origin (0,0) = shoulder weapon pivot!

    const teamGlow = isBlue ? '#38f2ff' : '#f43f5e';
    const upGlow = lv >= 5 ? '#fde047' : lv >= 4 ? '#38f2ff' : w.color;

    // Articulated dark-steel gimbal housing + recoil rail (upgrades to dark-titanium & gilded trim at Lv 4-5!)
    const gTop = lv >= 5 ? '#f8fafc' : lv >= 4 ? '#94a3b8' : lv >= 2 ? '#6e7f91' : '#5c6b7a';
    const gMid = lv >= 5 ? '#475569' : lv >= 4 ? '#334155' : '#2b3440';
    sculptPlate(ctx, [[-12, -5.8], [8, -5.8], [10, -4], [10, 4], [8, 5.8], [-12, 5.8], [-14, 3.8], [-14, -3.8]], gTop, gMid, '#10151d', '#070a0f', true);
    rivets(ctx, [[-10, -3.6], [-10, 3.6], [5, -3.6], [5, 3.6]], 0.85);

    // Lv 4+: Forged Gold-Titanium Masterwork Shoulder Collar Plates!
    if (lv >= 4) {
      metalPlate(ctx, -11, -6.2, 6, 12.4, '#fef08a', '#b45309', '#090d12', false);
    }

    if (w.kind === 'rail' || w.kind === 'em' || w.kind === 'rail16' || w.kind === 'quantum' || w.kind === 'tetra' || w.kind === 'gauss' || w.kind === 'raillance') {
      const extra = (w.kind === 'em' || w.kind === 'tetra' || w.kind === 'raillance') ? 9 : (w.kind === 'rail16' || w.kind === 'quantum' || w.kind === 'gauss') ? 6 : 0;
      const railCol = w.kind === 'em' ? '#38f2ff' : (w.kind === 'rail16' || w.kind === 'tetra') ? '#fde047' : (w.kind === 'quantum' || w.kind === 'gauss') ? '#60a5fa' : w.kind === 'raillance' ? '#f43f5e' : teamGlow;
      sculptPlate(ctx, [[0, -5.4], [16, -5.4], [18, -3.6], [18, 3.6], [16, 5.4], [0, 5.4]], '#505e6e', '#242d38', '#0f141b', '#070a0f', true);
      cylTube(ctx, 14, -2.8, 25 + extra, 1.35, '#334155', '#94a3b8', '#f8fafc');
      cylTube(ctx, 14, 2.8, 25 + extra, 1.35, '#334155', '#94a3b8', '#f8fafc');
      ctx.fillStyle = railCol;
      ctx.fillRect(14, -1.1, 23 + extra, 2.2);
      for (let cx = 18; cx < 36 + extra; cx += (w.kind === 'tetra' ? 4.8 : 6)) {
        metalPlate(ctx, cx, -4.4, 2.2, 8.8, (w.kind === 'quantum' || w.kind === 'gauss') ? '#38bdf8' : w.kind === 'raillance' ? '#f43f5e' : (w.kind === 'rail16' || w.kind === 'tetra') ? '#f59e0b' : '#d97706', '#78350f', '#1c0f06', false);
      }
      cylTube(ctx, 3, -0.5, 11, 1.7, '#0f172a', '#334155', '#94a3b8');
      opticLens(ctx, 13.5, -0.5, 1.4, '#ffffff', railCol);
    } else if (w.kind === 'missile' || w.kind === 'cryo' || w.kind === 'mortar' || w.kind === 'helix' || w.kind === 'storm' || w.kind === 'nade' || w.kind === 'voltaic' || w.kind === 'cryo_rpg' || w.kind === 'gemini' || w.kind === 'savant' || w.kind === 'scorpion_rack' || w.kind === 'meteor') {
      const podW = (w.kind === 'mortar' || w.kind === 'storm' || w.kind === 'cryo_rpg' || w.kind === 'nade' || w.kind === 'meteor') ? 23 : 20;
      const tipCol = (w.kind === 'cryo' || w.kind === 'cryo_rpg') ? '#7dd3fc' : (w.kind === 'mortar' || w.kind === 'meteor') ? '#ef4444' : w.kind === 'helix' ? '#f43f5e' : (w.kind === 'storm' || w.kind === 'savant') ? '#38f2ff' : w.kind === 'voltaic' ? '#a855f7' : w.kind === 'gemini' ? '#ec4899' : w.kind === 'scorpion_rack' ? '#a3e635' : w.kind === 'nade' ? '#eab308' : '#f97316';
      sculptPlate(ctx, [[-4, -7.8], [podW - 3, -7.8], [podW, -5.6], [podW, 5.6], [podW - 3, 7.8], [-4, 7.8]], '#64748b', '#2b3542', '#121820', '#070a0f', true);
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(podW - 6.5, -6.2, 5.2, 12.4);
      for (const my of [-4.2, -1.4, 1.4, 4.2]) {
        const ng = ctx.createRadialGradient(podW - 3.6, my - 0.4, 0.3, podW - 3.6, my, 1.6);
        ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.5, tipCol); ng.addColorStop(1, '#331008');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(podW - 3.6, my, 1.45, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = tipCol; ctx.fillRect(2, -6.8, 3.2, 13.6);
      opticLens(ctx, 8, -4.5, 1.8, '#e0fbff', tipCol);
    } else if (w.kind === 'shotgun' || w.kind === 'frag' || w.kind === 'ember' || w.kind === 'repeater' || w.kind === 'revoker' || w.kind === 'stormbreaker' || w.kind === 'ripper') {
      const rimCol = w.kind === 'revoker' ? '#f43f5e' : (w.kind === 'repeater' || w.kind === 'stormbreaker') ? '#38f2ff' : (w.kind === 'ember' || w.kind === 'ripper') ? '#f97316' : w.kind === 'frag' ? '#fb923c' : '#64748b';
      sculptPlate(ctx, [[0, -6.2], [19, -6.2], [21, -4.2], [21, 4.2], [19, 6.2], [0, 6.2]], '#5e6b7a', '#28323e', '#11161d', '#070a0f', true);
      cylTube(ctx, 12, -2.8, 16, 2.0, '#1e293b', rimCol, '#f8fafc');
      cylTube(ctx, 12, 2.8, 16, 2.0, '#1e293b', rimCol, '#f8fafc');
      if (w.kind === 'frag' || w.kind === 'repeater' || w.kind === 'stormbreaker') cylTube(ctx, 12, 0, 15, 1.4, '#1e293b', '#94a3b8', '#f8fafc');
      if (w.kind === 'ember' || w.kind === 'revoker' || w.kind === 'stormbreaker') { ctx.fillStyle = rimCol; ctx.fillRect(6, -2.5, 10, 5); }
      if (w.kind === 'revoker' || w.kind === 'ripper') {
        sculptPlate(ctx, [[22, -6.2], [33, -2.6], [28, 0], [33, 2.6], [22, 6.2]], w.kind === 'ripper' ? '#fde047' : '#fda4af', w.kind === 'ripper' ? '#f97316' : '#e11d48', '#4c0519', '#070a0f', false);
      }
    } else if (w.kind === 'beam' || w.kind === 'plasma' || w.kind === 'stasis' || w.kind === 'graviton' || w.kind === 'podgun' || w.kind === 'fusion' || w.kind === 'disruptor') {
      const col = (w.kind === 'beam' || w.kind === 'fusion') ? '#fb923c' : w.kind === 'stasis' ? '#38bdf8' : (w.kind === 'graviton' || w.kind === 'podgun' || w.kind === 'disruptor') ? '#e879f9' : '#38f2ff';
      sculptPlate(ctx, [[0, -5.8], [24, -5.8], [27, -3.4], [27, 3.4], [24, 5.8], [0, 5.8]], '#64748b', '#26303c', '#10161e', '#070a0f', true);
      cylTube(ctx, 6, 0, 23, 2.3, '#0c1824', col, '#ffffff');
      for (const rx of [10, 16, 22]) metalPlate(ctx, rx, -5.0, 2.4, 10.0, '#94a3b8', '#334155', '#090d12', false);
      if (w.kind === 'graviton' || w.kind === 'podgun' || w.kind === 'disruptor') opticLens(ctx, 27.5, 0, w.kind === 'disruptor' ? 3.8 : 3.2, '#ffffff', col);
    } else if (w.kind === 'carbine' || w.kind === 'viper' || w.kind === 'overdriver' || w.kind === 'strikeback') {
      // Heavy tactical battle rifles (Carbine, Viper 12, Overdriver 12, Strikeback 12)
      const accCol = w.kind === 'viper' ? '#22c55e' : w.kind === 'overdriver' ? '#f97316' : w.kind === 'strikeback' ? '#fde047' : '#f59e0b';
      sculptPlate(ctx, [[-1, -5.6], [18, -5.6], [20, -3.4], [20, 3.4], [18, 5.6], [-1, 5.6]], '#78716c', '#3b3632', '#171514', '#070a0f', true);
      cylTube(ctx, 16, 0, 20, 1.9, '#1e293b', '#94a3b8', '#f8fafc');
      if (w.kind === 'viper') cylTube(ctx, 14, 3.2, 16, 1.3, '#14532d', '#22c55e', '#dcfce7');
      if (w.kind === 'overdriver' || w.kind === 'strikeback') { ctx.fillStyle = accCol; ctx.fillRect(6, -2.4, 11, 4.8); }
      metalPlate(ctx, 32, -3.2, 5.5, 6.4, accCol, '#78350f', '#070a0f', false);
      opticLens(ctx, 9, -2.2, 1.6, '#ffffff', accCol);
    } else if (w.kind === 'rpg') {
      sculptPlate(ctx, [[-2, -6.6], [23, -6.6], [25, -4.5], [25, 4.5], [23, 6.6], [-2, 6.6]], '#6b655e', '#332f2b', '#171513', '#070606', true);
      cylTube(ctx, 1, -3.2, 24, 2.2, '#1e242a', '#4b5563', '#cbd5e1');
      cylTube(ctx, 1, 3.2, 24, 2.2, '#1e242a', '#4b5563', '#cbd5e1');
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(24.5, -3.2, 1.7, 0, Math.PI * 2); ctx.arc(24.5, 3.2, 1.7, 0, Math.PI * 2); ctx.fill();
    } else if (w.kind === 'arc') {
      sculptPlate(ctx, [[-1, -5.8], [15, -5.8], [17, -3.6], [17, 3.6], [15, 5.8], [-1, 5.8]], '#6d28d9', '#3b0764', '#160528', '#090312', true);
      cylTube(ctx, 13, -3.2, 18, 1.35, '#78350f', '#d97706', '#fef08a');
      cylTube(ctx, 13, 3.2, 18, 1.35, '#78350f', '#d97706', '#fef08a');
      for (const ix of [17, 22, 27]) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(ix, -4.7, 1.6, 3.0);
        ctx.fillRect(ix, 1.7, 1.6, 3.0);
      }
      opticLens(ctx, 8, 0, 3.0, '#ffffff', '#c084fc');
    } else if (w.kind === 'disc') {
      sculptPlate(ctx, [[-2, -7.0], [22, -7.0], [25, -4.4], [25, 4.4], [22, 7.0], [-2, 7.0]], '#475569', '#1e293b', '#0d141e', '#070a0f', true);
      ctx.fillStyle = '#070d14';
      ctx.beginPath(); ctx.arc(17, 0, 5.6, 0, Math.PI * 2); ctx.fill();
      opticLens(ctx, 17, 0, 4.5, '#ffffff', '#14b8a6');
    } else if (w.kind === 'minigun' || w.kind === 'chaingun') {
      sculptPlate(ctx, [[-5, -7.4], [12, -7.4], [14, -5.4], [14, 5.4], [12, 7.4], [-5, 7.4]], '#6b7a8a', '#2a3440', '#121820', '#070a0f', true);
      for (const by of [-4.0, -2.0, 0, 2.0, 4.0]) cylTube(ctx, 12, by, 26, 0.9, '#1e293b', w.kind === 'chaingun' ? '#38bdf8' : '#94a3b8', '#f8fafc');
      metalPlate(ctx, 21, -5.4, 3.2, 10.8, '#475569', '#1e293b', '#090d12', false);
      metalPlate(ctx, 32, -5.4, 3.4, 10.8, w.kind === 'chaingun' ? '#0284c7' : '#7c4a2d', '#334155', '#090d12', false);
    } else if (w.kind === 'pulse') {
      sculptPlate(ctx, [[0, -5.6], [15, -5.6], [17, -3.8], [17, 3.8], [15, 5.6], [0, 5.6]], '#5a6878', '#222c38', '#0f151d', '#070a0f', true);
      for (const by of [-3.2, 0, 3.2]) {
        cylTube(ctx, 13, by, 20, 1.15, '#075985', '#38bdf8', '#f0f9ff');
      }
      metalPlate(ctx, 24, -4.8, 2.8, 9.6, '#64748b', '#1e293b', '#090d12', false);
    } else {
      // Autocannon 4: Heavy brushed gunmetal breech + twin 3D round steel barrels + slotted muzzle brakes
      sculptPlate(ctx, [[0, -5.2], [14, -5.2], [16, -3.5], [16, 3.5], [14, 5.2], [0, 5.2]], '#64707d', '#28313b', '#11161c', '#070a0f', true);
      cylTube(ctx, 12, -2.2, 21, 1.35, '#1e293b', '#94a3b8', '#f8fafc');
      cylTube(ctx, 12, 2.2, 21, 1.35, '#1e293b', '#94a3b8', '#f8fafc');
      metalPlate(ctx, 29, -4.0, 4.2, 3.4, '#334155', '#0f172a', '#070a0f', false);
      metalPlate(ctx, 29, 0.6, 4.2, 3.4, '#334155', '#0f172a', '#070a0f', false);
    }

    // ---- FAMILY-MATCHED VISUAL UPGRADE OVERLAYS (Lv 2 -> Lv 5 Cooler Look!) ----
    // Similar weapons share the exact same cohesive upgrade armor & silhouette evolution:
    // 1) Missile / Guided Pods (Javelin, Cryo Javelin, Rocket Mortar, Helix, Storm, Missile Rack)
    // 2) Snipers (Longarm Rail, Railgun 16, EM Rifle)
    // 3) Beam & Energy (Plasma, Thermal Lance, Stasis Beam, Graviton Beam)
    // 4) Close-Quarters Shotguns (Shotgun, Fragment Gun, Ember Gun)
    // 5) Assault & Rotary Cannons (Autocannon, Pulse Cannon, Carbine, Minigun)
    // 6) Special Exotic Tech (Arc Torrent, Disc Launcher)
    const isPodFamily = (
      w.kind === 'missile' || w.kind === 'cryo' || w.kind === 'mortar' ||
      w.kind === 'helix' || w.kind === 'storm' || w.kind === 'rpg' ||
      w.kind === 'nade' || w.kind === 'voltaic' || w.kind === 'cryo_rpg' ||
      w.kind === 'gemini' || w.kind === 'savant' || w.kind === 'scorpion_rack' || w.kind === 'meteor'
    );
    const isSniperFamily = (w.kind === 'rail' || w.kind === 'rail16' || w.kind === 'em' || w.kind === 'quantum' || w.kind === 'tetra' || w.kind === 'gauss' || w.kind === 'raillance');
    const isBeamFamily = (w.kind === 'beam' || w.kind === 'plasma' || w.kind === 'stasis' || w.kind === 'graviton' || w.kind === 'podgun' || w.kind === 'fusion' || w.kind === 'disruptor');
    const isShotgunFamily = (w.kind === 'shotgun' || w.kind === 'frag' || w.kind === 'ember' || w.kind === 'repeater' || w.kind === 'revoker' || w.kind === 'stormbreaker' || w.kind === 'ripper');
    const isExoticFamily = (w.kind === 'arc' || w.kind === 'disc');

    if (isPodFamily) {
      const podEnd = w.kind === 'rpg' ? 25 : (w.kind === 'mortar' || w.kind === 'storm' || w.kind === 'cryo_rpg' || w.kind === 'nade' || w.kind === 'meteor') ? 23 : 20;
      const podH = w.kind === 'rpg' ? 6.8 : 7.8;
      const podAccent = (w.kind === 'cryo' || w.kind === 'cryo_rpg') ? '#7dd3fc' : (w.kind === 'mortar' || w.kind === 'meteor') ? '#ef4444' : w.kind === 'helix' ? '#f43f5e' : (w.kind === 'storm' || w.kind === 'savant') ? '#38f2ff' : w.kind === 'voltaic' ? '#a855f7' : w.kind === 'gemini' ? '#ec4899' : w.kind === 'scorpion_rack' ? '#a3e635' : w.kind === 'nade' ? '#eab308' : w.kind === 'rpg' ? '#fb923c' : '#f97316';
      const podGlow = lv >= 5 ? '#fde047' : podAccent;

      if (lv >= 2) {
        // Lv 2+: Chrome armored launch-bay lock-band + dual laser target-designators
        metalPlate(ctx, podEnd - 12.2, -(podH + 0.3), 2.4, (podH + 0.3) * 2, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, podEnd - 9.2, -(podH - 2.0), 1.4, '#ffffff', podGlow);
        opticLens(ctx, podEnd - 9.2, (podH - 2.0), 1.4, '#ffffff', podGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Heavy angled steel blast-shield cowls on pod flanks + glowing guidance strips
        sculptPlate(ctx, [[-2, -(podH + 2.2)], [podEnd - 4, -(podH + 1.8)], [podEnd - 1, -(podH - 0.2)], [-3, -(podH - 0.2)]], '#cbd5e1', '#475569', '#1e293b', '#070a0f', false);
        sculptPlate(ctx, [[-2, (podH + 2.2)], [podEnd - 4, (podH + 1.8)], [podEnd - 1, (podH - 0.2)], [-3, (podH - 0.2)]], '#cbd5e1', '#475569', '#1e293b', '#070a0f', false);
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(-1.5, -2.5, podEnd - 8.5, 5.0);
        ctx.fillStyle = podGlow;
        ctx.fillRect(-0.5, -1.6, podEnd - 10.5, 1.15);
        ctx.fillRect(-0.5, 0.45, podEnd - 10.5, 1.15);
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium launch-bay front collar & side armor rails + cyan targeting conduits
        metalPlate(ctx, podEnd - 7.8, -(podH + 0.6), 2.2, (podH + 0.6) * 2, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 0, -(podH + 2.0), podEnd - 5.5, 1.8, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 0, (podH + 0.2), podEnd - 5.5, 1.8, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(1, -(podH - 0.4), podEnd - 9, 1.0);
        ctx.fillRect(1, (podH - 1.4), podEnd - 9, 1.0);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Swept forged-gold stabilizer wing-fins + blazing gold-white warhead guidance core!
        sculptPlate(ctx, [[3, -(podH + 1.4)], [podEnd + 2.5, -(podH + 4.4)], [podEnd + 4.2, -(podH + 2.0)], [podEnd - 2, -(podH - 0.2)]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[3, (podH + 1.4)], [podEnd + 2.5, (podH + 4.4)], [podEnd + 4.2, (podH + 2.0)], [podEnd - 2, (podH - 0.2)]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(1, -0.65, podEnd - 9, 1.3);
        opticLens(ctx, podEnd - 11.0, 0, 2.5, '#ffffff', '#fde047');
      }
    } else if (isSniperFamily) {
      const extra = w.kind === 'em' ? 10 : w.kind === 'rail16' ? 6 : 0;
      const crownX = Math.min(43, 33 + extra);

      if (lv >= 2) {
        // Lv 2+: Machined chrome scope rail & twin optical calibration lenses
        metalPlate(ctx, 4, -5.8, 12, 1.6, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, 5.5, -3.2, 1.35, '#ffffff', upGlow);
        opticLens(ctx, 5.5, 3.2, 1.35, '#ffffff', upGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Overclocked glowing magnetic accelerator coils + heavy mid-rail stabilizer bridge
        metalPlate(ctx, 24, -5.0, 4.0, 10.0, '#cbd5e1', '#334155', '#070a0f', false);
        ctx.fillStyle = upGlow;
        for (let ax = 16; ax <= crownX - 4; ax += 6) {
          ctx.fillRect(ax, -3.8, 1.8, 1.2);
          ctx.fillRect(ax, 2.6, 1.8, 1.2);
        }
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium upper/lower magnetic rail shrouds + cyan capacitor veins
        metalPlate(ctx, 13, -5.9, crownX - 16, 1.7, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 13, 4.2, crownX - 16, 1.7, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(15, -4.0, crownX - 18, 0.95);
        ctx.fillRect(15, 3.05, crownX - 18, 0.95);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Swept forged-gold forward rail-crown blades + blazing white-gold core rail!
        sculptPlate(ctx, [[crownX - 9, -6.8], [crownX + 3.5, -4.0], [crownX + 1.8, -2.2], [crownX - 10, -4.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[crownX - 9, 6.8], [crownX + 3.5, 4.0], [crownX + 1.8, 2.2], [crownX - 10, 4.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, -0.65, crownX - 11, 1.3);
        opticLens(ctx, 13.5, 0, 2.3, '#ffffff', '#fde047');
      }
    } else if (isBeamFamily) {
      if (lv >= 2) {
        // Lv 2+: Chrome containment clamp ring & precision optical emitter gauge
        metalPlate(ctx, 6.5, -6.1, 2.3, 12.2, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, 3.5, -3.2, 1.35, '#ffffff', upGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Glowing lateral plasma heat-radiators + reinforced front focusing collar
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(9, -5.0, 14, 1.8);
        ctx.fillRect(9, 3.2, 14, 1.8);
        ctx.fillStyle = upGlow;
        for (const vx of [10, 14, 18]) {
          ctx.fillRect(vx, -4.6, 2.6, 1.0);
          ctx.fillRect(vx, 3.6, 2.6, 1.0);
        }
        metalPlate(ctx, 24.5, -5.2, 3.2, 10.4, '#cbd5e1', '#334155', '#070a0f', false);
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium dorsal/ventral containment rails + glowing cyan flux conduits
        metalPlate(ctx, 7, -6.6, 17, 1.8, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 7, 4.8, 17, 1.8, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(9, -4.6, 14, 0.95);
        ctx.fillRect(9, 3.65, 14, 0.95);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Twin curved forged-gold focusing emitter prongs + blazing white-gold core crystal!
        sculptPlate(ctx, [[21, -7.2], [33.5, -4.6], [31.5, -2.5], [22, -4.4]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[21, 7.2], [33.5, 4.6], [31.5, 2.5], [22, 4.4]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(10, -0.7, 20, 1.4);
        opticLens(ctx, 16, 0, 2.5, '#ffffff', '#fde047');
      }
    } else if (isShotgunFamily) {
      if (lv >= 2) {
        // Lv 2+: Heavy chrome breech reinforcement band & close-range reflex optic
        metalPlate(ctx, 9, -6.5, 2.6, 13.0, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, 4.2, -3.4, 1.4, '#ffffff', upGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Perforated barrel heat-shroud with glowing thermal gas vents + heavy blast-choke collar
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(12.5, -5.2, 11.5, 10.4);
        metalPlate(ctx, 13, -4.8, 10.5, 9.6, '#64748b', '#1e293b', '#070a0f', false);
        ctx.fillStyle = upGlow;
        for (const hx of [14.5, 17.5, 20.5]) {
          ctx.fillRect(hx, -3.2, 1.6, 1.6);
          ctx.fillRect(hx, 1.6, 1.6, 1.6);
        }
        metalPlate(ctx, 25, -5.4, 3.6, 10.8, '#cbd5e1', '#334155', '#070a0f', false);
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium knuckle-guard rails + glowing cyan thermal conduits
        metalPlate(ctx, 6, -6.9, 18, 2.0, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 6, 4.9, 18, 2.0, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(8, -4.7, 15, 1.0);
        ctx.fillRect(8, 3.7, 15, 1.0);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Twin aggressive forged-gold forward breach-blades + glowing white-gold chamber core!
        sculptPlate(ctx, [[21, -7.4], [33.5, -5.6], [31.5, -2.8], [22, -4.5]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[21, 7.4], [33.5, 5.6], [31.5, 2.8], [22, 4.5]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(11, -0.7, 17, 1.4);
        opticLens(ctx, 11, 0, 2.4, '#ffffff', '#fde047');
      }
    } else if (isExoticFamily) {
      const endX = w.kind === 'disc' ? 25 : 30;
      if (lv >= 2) {
        // Lv 2+: Chrome field-stabilizer collar + twin optical sensors
        metalPlate(ctx, 5, -6.4, 2.3, 12.8, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, 2.5, -3.8, 1.35, '#ffffff', upGlow);
        opticLens(ctx, 2.5, 3.8, 1.35, '#ffffff', upGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Twin glowing capacitor vents + reinforced emitter frame
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(8, -6.0, 10, 2.0);
        ctx.fillRect(8, 4.0, 10, 2.0);
        ctx.fillStyle = upGlow;
        ctx.fillRect(9, -5.5, 3.4, 1.0);
        ctx.fillRect(13.6, -5.5, 3.4, 1.0);
        ctx.fillRect(9, 4.5, 3.4, 1.0);
        ctx.fillRect(13.6, 4.5, 3.4, 1.0);
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium emitter side rails & high-voltage cyan conduits
        metalPlate(ctx, 6, -7.4, endX - 10, 1.8, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 6, 5.6, endX - 10, 1.8, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(8, -5.4, endX - 13, 0.95);
        ctx.fillRect(8, 4.45, endX - 13, 0.95);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Swept forged-gold collector wings + blazing white-gold core emitter orb!
        sculptPlate(ctx, [[12, -7.8], [endX + 4, -5.2], [endX + 2, -3.0], [14, -5.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[12, 7.8], [endX + 4, 5.2], [endX + 2, 3.0], [14, 5.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        opticLens(ctx, w.kind === 'disc' ? 17 : 10, 0, 2.6, '#ffffff', '#fde047');
      }
    } else {
      // Assault / Rapid / Rotary Cannon Family (Autocannon, Pulse Cannon, Carbine, Minigun)
      if (lv >= 2) {
        // Lv 2+: Tactical chrome barrel band & precision reflex laser sight
        metalPlate(ctx, 10, -5.8, 2.2, 11.6, lv >= 4 ? '#fef08a' : '#e2e8f0', lv >= 4 ? '#b45309' : '#475569', '#070a0f', false);
        opticLens(ctx, 4, -3.2, 1.35, '#ffffff', upGlow);
      }
      if (lv >= 3) {
        // Lv 3+: Glowing overclocked cooling vents along receiver + reinforced muzzle clamp collar
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(1, -2.6, 12, 5.2);
        ctx.fillStyle = upGlow;
        ctx.fillRect(2, -1.8, 3.2, 1.4);
        ctx.fillRect(6.4, -1.8, 3.2, 1.4);
        ctx.fillRect(2, 0.4, 3.2, 1.4);
        ctx.fillRect(6.4, 0.4, 3.2, 1.4);
        metalPlate(ctx, 27, -4.8, 3.6, 9.6, '#cbd5e1', '#334155', '#070a0f', false);
      }
      if (lv >= 4) {
        // Lv 4+: Forged Gold-Titanium upper/lower receiver rails & glowing cyan power conduits
        metalPlate(ctx, 11, -6.3, 14, 1.9, '#fef08a', '#d97706', '#090d12', false);
        metalPlate(ctx, 11, 4.4, 14, 1.9, '#fef08a', '#d97706', '#090d12', false);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(13, -4.3, 11, 1.0);
        ctx.fillRect(13, 3.3, 11, 1.0);
      }
      if (lv >= 5) {
        // Lv 5 APEX: Twin angled forged-gold muzzle compensator fins + blazing gold-white core!
        sculptPlate(ctx, [[22, -6.8], [34, -4.2], [32, -2.4], [21, -4.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        sculptPlate(ctx, [[22, 6.8], [34, 4.2], [32, 2.4], [21, 4.2]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16, -0.7, 17, 1.4);
        opticLens(ctx, 15, 0, 2.4, '#ffffff', '#fde047');
      }
    }

    WEAPON_SPRITE_CACHE.set(key, c);
    return c;
  }

  // ---- Bake 3x Supersampled Realistic Mech Torso Sprite (240x240 -> 80x80 logical units, Skin-aware!) ----
  function getMechTorsoSprite(mechId, isBlue, skinId = 'default') {
    const sk = (isBlue && skinId && skinId !== 'default' && global.MechArenaExtras && global.MechArenaExtras.MECH_SKINS[skinId])
      ? global.MechArenaExtras.MECH_SKINS[skinId]
      : null;
    const key = mechId + '_' + (isBlue ? 'B' : 'R') + '_' + (sk ? sk.id : 'default');
    let spr = MECH_SPRITE_CACHE.get(key);
    if (spr) return spr;

    const def = MECH_DEFS[mechId] || MECH_DEFS.paragon;
    const S = 3;
    const c = document.createElement('canvas');
    c.width = 80 * S;
    c.height = 80 * S;
    const ctx = c.getContext('2d');
    ctx.scale(S, S);
    ctx.translate(40, 40);

    // Gritty realistic painted titanium military tones (or Custom Skin Finish!)
    const baseTop = sk && sk.top ? sk.top : def.colorTop;
    const baseBot = sk && sk.bot ? sk.bot : def.colorBot;
    const desat = sk && (sk.pattern === 'chrome' || sk.pattern === 'cosmic' || sk.pattern === 'neon') ? 0.06 : 0.24;
    const cLight = isBlue ? militaryPaint(baseTop, desat, sk && sk.pattern === 'chrome' ? 1.26 : 1.15) : militaryPaint('#e05252', 0.20, 1.12);
    const cMid   = isBlue ? militaryPaint(baseTop, desat + 0.06, 0.90) : militaryPaint('#a82828', 0.26, 0.88);
    const cDark  = isBlue ? militaryPaint(baseBot, desat + 0.10, 0.74) : militaryPaint('#4d0e14', 0.32, 0.72);
    const trimCol = isBlue ? (sk && sk.trim ? sk.trim : def.trim) : '#f87171';
    const visorCol = isBlue ? (sk && sk.trim ? sk.trim : '#38f2ff') : '#ff4d6d';
    const sil = def.silhouette || 'assault';

    // LAYER A: Exposed Dark Carbon-Steel Internal Frame + Braided Hydraulic Power Cables + Spherical Shoulder Bearings!
    ctx.strokeStyle = '#141a22'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-12, side * 6);
      ctx.quadraticCurveTo(-5, side * 16, 4, side * 15);
      ctx.stroke();
      // 3D-shaded spherical titanium shoulder ball-joint!
      const sg = ctx.createRadialGradient(-2, side * 15.5 - 2, 1, -1, side * 15.5, 7);
      sg.addColorStop(0, '#94a3b8'); sg.addColorStop(0.5, '#334155'); sg.addColorStop(1, '#0b0f14');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(-1, side * 15.5, 6.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1; ctx.stroke();
    }

    // LAYER B: Twin Heat-Blued Cylindrical Rear Jet Thruster Nozzles + Reactor Core Housing
    sculptPlate(ctx, [[-23, -11], [-12, -12.5], [-12, 12.5], [-23, 11], [-25, 8], [-25, -8]], '#52606e', '#26303b', '#10151c', '#070a0f', true);
    cylTube(ctx, -26.5, -6.5, 6.5, 3.2, '#1e293b', '#6b4f3a', '#cbd5e1');
    cylTube(ctx, -26.5, 6.5, 6.5, 3.2, '#1e293b', '#6b4f3a', '#cbd5e1');
    // Subtle dark carbon-soot scorch near exhaust vents
    ctx.fillStyle = 'rgba(5, 7, 10, 0.55)';
    ctx.fillRect(-23.5, -9, 3.2, 18);
    // Recessed glowing fusion reactor cooling slit
    ctx.fillStyle = '#070b10'; ctx.fillRect(-20, -6.5, 5, 13);
    ctx.fillStyle = visorCol; ctx.fillRect(-19, -5.2, 2.2, 10.4);

    // LAYER C: 14 COMPLETELY UNIQUE CUSTOM-SCULPTED MECH SILHOUETTES & HARDWARE!
    if (mechId === 'lancer') {
      // LANCER: Compact nimble jump-scout with giant swept twin Jump-Jet Booster Wings!
      sculptPlate(ctx, [[-12, -13], [-24, -22], [-27, -14], [-18, -6]], '#64748b', '#334155', '#111720', '#070a0f', true);
      sculptPlate(ctx, [[-12, 13], [-24, 22], [-27, 14], [-18, 6]], '#64748b', '#334155', '#111720', '#070a0f', true);
      sculptPlate(ctx, [[22, 0], [10, 12], [-12, 12], [-17, 6], [-17, -6], [-12, -12], [10, -12]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[12, 0], [4, 7], [-9, 7], [-11, -7], [4, -7]], '#738294', '#2e3a48', '#131a22', '#070a0f', false);
    } else if (mechId === 'paragon') {
      // PARAGON: Classic military frontline soldier mech with twin dorsal Overdrive Radiators!
      sculptPlate(ctx, [[19, -9], [19, 9], [11, 15.5], [-15, 15.5], [-19, 9], [-19, -9], [-15, -15.5], [11, -15.5]], cLight, cMid, cDark, '#070a0f', true);
      metalPlate(ctx, -16, -12, 13, 7, '#f59e0b', '#78350f', '#070a0f', true);
      metalPlate(ctx, -16, 5, 13, 7, '#f59e0b', '#78350f', '#070a0f', true);
      sculptPlate(ctx, [[12, -6], [12, 6], [-10, 6], [-10, -6]], '#64748b', '#2b3542', '#121820', '#070a0f', false);
    } else if (mechId === 'panther') {
      // PANTHER: Sleek elongated feline attacker with swept cyan Stasis Emitter Blades!
      sculptPlate(ctx, [[-4, -15], [-21, -21], [-18, -12], [-4, -10]], '#38f2ff', '#0284c7', '#082f49', '#070a0f', true);
      sculptPlate(ctx, [[-4, 15], [-21, 21], [-18, 12], [-4, 10]], '#38f2ff', '#0284c7', '#082f49', '#070a0f', true);
      sculptPlate(ctx, [[25, -4], [25, 4], [10, 14.5], [-16, 12], [-21, 0], [-16, -12], [10, -14.5]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[17, -3], [17, 3], [2, 8.5], [-13, 6], [-13, -6], [2, -8.5]], '#64748b', '#263445', '#101824', '#070a0f', false);
    } else if (mechId === 'killshot') {
      // KILLSHOT: Razor-sharp needle-nose ramming wedge + giant rear turbo cones + dash blades!
      sculptPlate(ctx, [[28, 0], [11, 13], [-12, 15.5], [-20, 8], [-17, 0], [-20, -8], [-12, -15.5], [11, -13]], cLight, cMid, cDark, '#070a0f', true);
      // Forward silver ramming blade edges
      sculptPlate(ctx, [[29, 0], [16, 7.5], [12, 5.5], [22, 0], [12, -5.5], [16, -7.5]], '#f8fafc', '#94a3b8', '#334155', '#070a0f', false);
      cylTube(ctx, -27, -8, 10, 3.8, '#1e293b', '#b45309', '#fef08a');
      cylTube(ctx, -27, 8, 10, 3.8, '#1e293b', '#b45309', '#fef08a');
    } else if (mechId === 'juggernaut') {
      // JUGGERNAUT: Heavy round-domed armored turtle-shell fortress hull!
      ctx.save();
      ctx.shadowColor = 'rgba(2, 5, 10, 0.70)'; ctx.shadowBlur = 5; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 2.5;
      const dg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 21);
      dg.addColorStop(0, cLight); dg.addColorStop(0.55, cMid); dg.addColorStop(1, cDark);
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.ellipse(0, 0, 22, 19.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      // Bolted heavy circular armored top hatch & dome emitter ring
      ctx.strokeStyle = trimCol; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-2, 0, 13, 0, Math.PI * 2); ctx.stroke();
      rivets(ctx, [[-12, 0], [8, 0], [-2, -10], [-2, 10], [-9, -7], [-9, 7], [5, -7], [5, 7]], 1.1);
    } else if (mechId === 'ares') {
      // ARES: Massive broad rectangular Spartan Tank + forward Wide-Shield Emitter Pylons + ERA bricks!
      sculptPlate(ctx, [[20, -13], [20, 13], [12, 19], [-17, 18.5], [-21, 12], [-21, -12], [-17, -18.5], [12, -19]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[13, -11], [13, 11], [-12, 12], [-14, -12]], '#64748b', '#283340', '#111720', '#070a0f', true);
      // Forward glowing cyan Wide-Shield Projector Pylons
      metalPlate(ctx, 13, -17.5, 11, 5.2, '#38f2ff', '#0369a1', '#070a0f', true);
      metalPlate(ctx, 13, 12.3, 11, 5.2, '#38f2ff', '#0369a1', '#070a0f', true);
      for (const side of [-1, 1]) {
        for (const bx of [-12, -3, 6]) metalPlate(ctx, bx, side * 14.8 - 2.2, 7.0, 4.4, '#7c8b9e', '#334155', '#070a0f', true);
      }
    } else if (mechId === 'shadow') {
      // SHADOW: Ultra-slim faceted F-117 Stealth-Fighter diamond hull + swept black stealth tail fins!
      sculptPlate(ctx, [[-6, -11], [-24, -18], [-21, -7]], '#334155', '#111827', '#05080e', '#04060a', true);
      sculptPlate(ctx, [[-6, 11], [-24, 18], [-21, 7]], '#334155', '#111827', '#05080e', '#04060a', true);
      sculptPlate(ctx, [[24, 0], [8, 13.5], [-14, 10], [-22, 0], [-14, -10], [8, -13.5]], '#475569', '#1e293b', '#090e17', '#04060a', true);
      // Glowing stealth violet-cyan radar-absorbent seam lines
      ctx.strokeStyle = trimCol; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -8); ctx.moveTo(16, 0); ctx.lineTo(-10, 8); ctx.stroke();
    } else if (mechId === 'guardian') {
      // GUARDIAN: Wide trapezoidal EMP Disruptor with huge copper-ringed Radar Dish on its spine!
      sculptPlate(ctx, [[19, -9], [19, 9], [10, 17.5], [-16, 17], [-20, 10], [-20, -10], [-16, -17], [10, -17.5]], cLight, cMid, cDark, '#070a0f', true);
      ctx.fillStyle = '#090d14';
      ctx.beginPath(); ctx.arc(-6, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.strokeStyle = '#38f2ff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(-6, 0, 8.2, 0, Math.PI * 2); ctx.stroke();
      opticLens(ctx, -6, 0, 5.5, '#f0f9ff', '#7c3aed');
    } else if (mechId === 'zephyr') {
      // ZEPHYR: Sweeping crescent mantis chassis with twin glowing teal Shock-Pulse Tesla Coils!
      sculptPlate(ctx, [[22, -6], [22, 6], [6, 16.5], [-9, 12], [-18, 16], [-18, -16], [-9, -12], [6, -16.5]], cLight, cMid, cDark, '#070a0f', true);
      opticLens(ctx, -5, -12.5, 4.4, '#ffffff', '#14b8a6');
      opticLens(ctx, -5, 12.5, 4.4, '#ffffff', '#14b8a6');
      sculptPlate(ctx, [[13, -5], [13, 5], [-8, 7], [-11, -7]], '#475569', '#134e4a', '#072221', '#070a0f', false);
    } else if (mechId === 'cheetah') {
      // CHEETAH: Low-slung wide ambush striker with visible 3-Cell Glowing Mine Dispenser Rack on back!
      sculptPlate(ctx, [[23, -5], [23, 5], [10, 15], [-15, 14], [-20, 9], [-20, -9], [-15, -14], [10, -15]], cLight, cMid, cDark, '#070a0f', true);
      // Visible 3 glowing Proximity Mine drums loaded on rear rack!
      metalPlate(ctx, -18, -10.5, 10, 21, '#334155', '#111827', '#070a0f', true);
      for (const my of [-6.5, 0, 6.5]) opticLens(ctx, -13, my, 2.8, '#fef08a', '#f59e0b');
    } else if (mechId === 'stalker') {
      // STALKER: Forward-horned predator frame with glowing molten Predator-Drive Reactor Vents!
      sculptPlate(ctx, [[26, -8], [18, -3], [26, 8], [8, 16], [-16, 14.5], [-21, 0], [-16, -14.5], [8, -16]], cLight, cMid, cDark, '#070a0f', true);
      // Glowing molten orange dorsal Predator spine vents
      ctx.fillStyle = '#0c0a09'; ctx.fillRect(-15, -5.5, 18, 11);
      ctx.fillStyle = '#f97316';
      for (const vx of [-13, -8, -3]) ctx.fillRect(vx, -4, 3, 8);
    } else if (mechId === 'tengu') {
      // TENGU: Samurai-winged crimson-obsidian sky-brawler with swept angular kabuto wings!
      sculptPlate(ctx, [[2, -13], [-16, -24], [-24, -15], [-12, -8]], cLight, cMid, '#2a060f', '#070a0f', true);
      sculptPlate(ctx, [[2, 13], [-16, 24], [-24, 15], [-12, 8]], cLight, cMid, '#2a060f', '#070a0f', true);
      sculptPlate(ctx, [[22, -5], [22, 5], [9, 14.5], [-15, 12], [-18, 0], [-15, -12], [9, -14.5]], '#475569', '#1e293b', '#090d14', '#070a0f', true);
      sculptPlate(ctx, [[15, -4], [15, 4], [2, 9], [-10, 6], [-10, -6], [2, -9]], cLight, cMid, cDark, '#070a0f', false);
    } else if (mechId === 'surge') {
      // SURGE: Razor electric storm-delta with twin forward-curving copper-cyan Lightning Ram Horns!
      sculptPlate(ctx, [[22, 0], [8, 15], [-15, 16], [-21, 7], [-17, 0], [-21, -7], [-15, -16], [8, -15]], cLight, cMid, cDark, '#070a0f', true);
      // Twin forward curving electric ram horns
      sculptPlate(ctx, [[14, -10], [27, -14], [24, -7], [12, -6]], '#e0fbff', '#38f2ff', '#0369a1', '#070a0f', true);
      sculptPlate(ctx, [[14, 10], [27, 14], [24, 7], [12, 6]], '#e0fbff', '#38f2ff', '#0369a1', '#070a0f', true);
      opticLens(ctx, -6, 0, 5.2, '#ffffff', '#22d3ee');
    } else if (mechId === 'md') {
      // M.D.: Clean white-emerald Field Medic with glowing Green Nano-Cross Emitter on back!
      sculptPlate(ctx, [[21, -6], [21, 6], [10, 14], [-14, 13], [-19, 6], [-19, -6], [-14, -13], [10, -14]], '#f1f5f9', '#94a3b8', '#334155', '#070a0f', true);
      ctx.fillStyle = '#052e16'; ctx.fillRect(-13, -8, 14, 16);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-10, -2.5, 8, 5); ctx.fillRect(-8.5, -5.5, 5, 11);
    } else if (mechId === 'redox') {
      // REDOX: Bio-hazard Acid Bruiser with twin glowing neon-acid glass canisters on its spine!
      sculptPlate(ctx, [[20, -10], [20, 10], [10, 17], [-16, 16], [-21, 8], [-21, -8], [-16, -16], [10, -17]], cLight, cMid, cDark, '#070a0f', true);
      cylTube(ctx, -18, -7, 17, 3.8, '#1a2e05', '#84cc16', '#ecfccb');
      cylTube(ctx, -18, 7, 17, 3.8, '#1a2e05', '#84cc16', '#ecfccb');
    } else if (mechId === 'brickhouse') {
      // BRICKHOUSE: Double-wide brutalist industrial anvil-fortress with glowing gold Overcharge Pylons!
      sculptPlate(ctx, [[20, -16], [20, 16], [14, 22], [-18, 22], [-22, 14], [-22, -14], [-18, -22], [14, -22]], cLight, cMid, cDark, '#070a0f', true);
      metalPlate(ctx, -15, -18, 12, 36, '#475569', '#1e293b', '#070a0f', true);
      opticLens(ctx, -9, -11, 4.2, '#fef08a', '#f59e0b');
      opticLens(ctx, -9, 11, 4.2, '#fef08a', '#f59e0b');
    } else if (mechId === 'orion') {
      // ORION: Sleek gilded cobalt marksman-hunter with angled golden Hunter-Crest fins!
      sculptPlate(ctx, [[26, 0], [10, 14], [-16, 13], [-21, 0], [-16, -13], [10, -14]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[6, -12], [-18, -19], [-14, -9]], '#fef08a', '#f59e0b', '#92400e', '#070a0f', true);
      sculptPlate(ctx, [[6, 12], [-18, 19], [-14, 9]], '#fef08a', '#f59e0b', '#92400e', '#070a0f', true);
      opticLens(ctx, -6, 0, 4.2, '#fef08a', '#f59e0b');
    } else if (mechId === 'aegis') {
      // AEGIS: Paladin dome-tank with angled cyan-gold kite-shield plates & central Dome Core Orb!
      sculptPlate(ctx, [[23, -8], [23, 8], [10, 18.5], [-16, 17], [-21, 9], [-21, -9], [-16, -17], [10, -18.5]], cLight, cMid, cDark, '#070a0f', true);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(-4, 0, 9.5, 0, Math.PI * 2); ctx.stroke();
      opticLens(ctx, -4, 0, 6.2, '#ffffff', '#38f2ff');
    } else if (mechId === 'gatecrasher') {
      // GATECRASHER: Asymmetrical obsidian-orange wall-breacher with dorsal orange Ion-Pod cannon!
      sculptPlate(ctx, [[24, -10], [20, 12], [6, 17], [-17, 16], [-21, 6], [-21, -10], [-14, -17], [12, -16]], cLight, cMid, cDark, '#070a0f', true);
      cylTube(ctx, -8, -8.5, 25, 3.2, '#431407', '#f97316', '#fef08a');
    } else if (mechId === 'onyx') {
      // ONYX: Heavy dark-gunmetal Siege Titan with a visible built-in Quad Siege Cannon on right shoulder!
      sculptPlate(ctx, [[21, -13], [21, 13], [12, 19.5], [-18, 19], [-22, 11], [-22, -11], [-18, -19], [12, -19.5]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[-12, 4], [14, 4], [16, 15], [-14, 15]], '#475569', '#1e293b', '#0b0f14', '#070a0f', true);
      cylTube(ctx, 8, 7.5, 19, 1.8, '#1e293b', '#ef4444', '#fecaca');
      cylTube(ctx, 8, 11.8, 19, 1.8, '#1e293b', '#ef4444', '#fecaca');
    } else if (mechId === 'slingshot') {
      // SLINGSHOT: Needle-nose arrow-dart speedster with swept twin chrome intake fins
      sculptPlate(ctx, [[27, 0], [11, 10], [-14, 16], [-21, 9], [-16, 0], [-21, -9], [-14, -16], [11, -10]], cLight, cMid, cDark, '#070a0f', true);
      ctx.fillStyle = '#fde047'; ctx.fillRect(4, -2.4, 15, 4.8);
    } else if (mechId === 'puma') {
      // LYNX-7: Sleek swept-forward feline prowler with chrome mirror-shield emitter vanes!
      sculptPlate(ctx, [[12, -13], [26, -18], [18, -8], [4, -9]], '#99f6e4', '#14b8a6', '#042f2e', '#070a0f', true);
      sculptPlate(ctx, [[12, 13], [26, 18], [18, 8], [4, 9]], '#99f6e4', '#14b8a6', '#042f2e', '#070a0f', true);
      sculptPlate(ctx, [[26, 0], [10, 12], [-12, 14], [-23, 5], [-19, 0], [-23, -5], [-12, -14], [10, -12]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[16, 0], [4, 7], [-12, 5], [-12, -5], [4, -7]], '#ccfbf1', '#0f766e', '#042f2e', '#070a0f', false);
    } else if (mechId === 'nomad') {
      // IRONRAM: Crimson cyber-blade assassin with twin forward katana ram-prongs!
      sculptPlate(ctx, [[28, -9], [16, -2], [16, 2], [28, 9], [12, 15], [-16, 15], [-22, 6], [-22, -6], [-16, -15], [12, -15]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[26, -8], [14, -4], [14, -8]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
      sculptPlate(ctx, [[26, 8], [14, 4], [14, 8]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
    } else if (mechId === 'seeker') {
      // RIFTSTALKER: Sleek cobalt-ice diamond teleporter with glowing rear Quantum Warp Ring!
      sculptPlate(ctx, [[26, 0], [10, 14], [-14, 15], [-23, 0], [-14, -15], [10, -14]], cLight, cMid, cDark, '#070a0f', true);
      ctx.strokeStyle = '#38f2ff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-6, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
      opticLens(ctx, -6, 0, 4.5, '#ffffff', '#38f2ff');
    } else if (mechId === 'hemlock') {
      // VENOMDART: Narrow cyber-arachnid thorax + bulbous glowing neon-venom rear sac + twin dart rails!
      ctx.fillStyle = '#052e16';
      ctx.beginPath(); ctx.ellipse(-13, 0, 12.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.8; ctx.stroke();
      sculptPlate(ctx, [[24, -4], [24, 4], [9, 13], [-5, 11], [-9, 0], [-5, -11], [9, -13]], cLight, cMid, cDark, '#070a0f', true);
      cylTube(ctx, -12, -9.5, 25, 2.3, '#14532d', '#4ade80', '#ecfccb');
      cylTube(ctx, -12, 9.5, 25, 2.3, '#14532d', '#4ade80', '#ecfccb');
      opticLens(ctx, -14, 0, 4.4, '#ecfccb', '#22c55e');
    } else if (mechId === 'scorpius') {
      // STINGTAIL: Forward armored scorpion pincers + articulated segmented curved tail-cannon!
      sculptPlate(ctx, [[16, -12], [29, -17], [30, -9], [20, -6]], '#fb923c', '#9a3412', '#431407', '#070a0f', true);
      sculptPlate(ctx, [[16, 12], [29, 17], [30, 9], [20, 6]], '#fb923c', '#9a3412', '#431407', '#070a0f', true);
      sculptPlate(ctx, [[20, -7], [20, 7], [8, 15], [-16, 13], [-24, 5], [-24, -5], [-16, -13], [8, -15]], cLight, cMid, cDark, '#070a0f', true);
      // Segmented arched dorsal scorpion stinger spine
      for (const sx of [-20, -13, -6, 1]) {
        metalPlate(ctx, sx, -4.8, 6.2, 9.6, '#fb923c', '#7c2d12', '#070a0f', true);
      }
      sculptPlate(ctx, [[6, -5], [16, 0], [6, 5]], '#fef08a', '#ef4444', '#7f1d1d', '#070a0f', true);
    } else if (mechId === 'outlaw') {
      // SCRAMBLER: Asymmetrical cyber-hacker chassis with oversized left jammer dish & right blade cowling!
      sculptPlate(ctx, [[25, -4], [22, 9], [7, 16], [-15, 14], [-22, 4], [-18, -12], [9, -15]], cLight, cMid, cDark, '#070a0f', true);
      // Left offset oversized neon-magenta cyber-jammer radar array
      ctx.fillStyle = '#090d14';
      ctx.beginPath(); ctx.arc(-9, -9, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.0; ctx.stroke();
      opticLens(ctx, -9, -9, 4.0, '#ffffff', '#ec4899');
      // Right swept antenna blade
      sculptPlate(ctx, [[14, 10], [-14, 21], [-18, 13], [6, 7]], '#38f2ff', '#0284c7', '#082f49', '#070a0f', true);
    } else if (mechId === 'sentinel') {
      // SHIELDCORE: Massive electric-cobalt fortress hexapod with giant overhanging V-shaped Arc Barricade Plow!
      sculptPlate(ctx, [[22, -13], [22, 13], [10, 19], [-18, 18], [-23, 10], [-23, -10], [-18, -18], [10, -19]], cLight, cMid, cDark, '#070a0f', true);
      // Giant forward overhanging electrified V-barricade shield plow
      sculptPlate(ctx, [[30, -17], [21, -17], [15, 0], [21, 17], [30, 17], [24, 0]], '#93c5fd', '#2563eb', '#172554', '#070a0f', true);
      opticLens(ctx, 22, -11, 2.8, '#ffffff', '#38f2ff');
      opticLens(ctx, 22, 11, 2.8, '#ffffff', '#38f2ff');
    } else if (mechId === 'solis') {
      // SUNBURST: Radiant 6-pointed golden solar-star halo wings surrounding a blazing sun-prism core!
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const c = Math.cos(a), s = Math.sin(a);
        sculptPlate(ctx, [
          [c * 28, s * 28],
          [Math.cos(a + 0.34) * 14, Math.sin(a + 0.34) * 14],
          [Math.cos(a - 0.34) * 14, Math.sin(a - 0.34) * 14],
        ], '#fef08a', '#f59e0b', '#78350f', '#070a0f', true);
      }
      sculptPlate(ctx, [[18, -7], [18, 7], [7, 15], [-15, 13], [-19, 0], [-15, -13], [7, -15]], cLight, cMid, cDark, '#070a0f', true);
      opticLens(ctx, -4, 0, 5.8, '#ffffff', '#fde047');
    } else if (mechId === 'vortex') {
      // SAWSTORM: Cyan-gold blade-cyclone titan with 4 swept curved plasma rotor blades!
      sculptPlate(ctx, [[21, -12], [21, 12], [11, 19], [-16, 19], [-22, 11], [-22, -11], [-16, -19], [11, -19]], cLight, cMid, cDark, '#070a0f', true);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(-2, 0, 12, 0, Math.PI * 2); ctx.stroke();
      for (const a of [0.6, 2.2, 3.8, 5.4]) {
        ctx.fillStyle = '#38f2ff';
        ctx.beginPath();
        ctx.arc(-2 + Math.cos(a) * 12, Math.sin(a) * 12, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mechId === 'blockhorn') {
      // BUNKER-X: Ultra-wide armored siege bulldozer plow + huge curved forward bull-horns!
      sculptPlate(ctx, [[20, -18], [20, 18], [8, 22], [-20, 21], [-24, 13], [-24, -13], [-20, -21], [8, -22]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[32, -16], [23, -18], [16, -9], [24, -9]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', true);
      sculptPlate(ctx, [[32, 16], [23, 18], [16, 9], [24, 9]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', true);
      metalPlate(ctx, -18, -12, 13, 24, '#475569', '#1e293b', '#070a0f', true);
    } else if (mechId === 'valiant') {
      // WARCREST: Knight-crest tapered royal frame with twin swept gold banner-fins & shield prow!
      sculptPlate(ctx, [[-2, -14], [-22, -23], [-25, -13], [-10, -8]], '#fef08a', '#d97706', '#78350f', '#070a0f', true);
      sculptPlate(ctx, [[-2, 14], [-22, 23], [-25, 13], [-10, 8]], '#fef08a', '#d97706', '#78350f', '#070a0f', true);
      sculptPlate(ctx, [[27, 0], [14, 13], [-14, 14], [-21, 0], [-14, -14], [14, -13]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[21, 0], [8, 9], [2, 5], [11, 0], [2, -5], [8, -9]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', false);
    } else if (mechId === 'kestrel') {
      // HAWKTALON: Swept razor-winged falcon scout with twin orange aerodynamic winglets!
      sculptPlate(ctx, [[6, -10], [-18, -22], [-25, -12], [-12, -6]], '#fb923c', '#c2410c', '#431407', '#070a0f', true);
      sculptPlate(ctx, [[6, 10], [-18, 22], [-25, 12], [-12, 6]], '#fb923c', '#c2410c', '#431407', '#070a0f', true);
      sculptPlate(ctx, [[27, 0], [11, 11], [-15, 11], [-22, 0], [-15, -11], [11, -11]], cLight, cMid, cDark, '#070a0f', true);
    } else if (mechId === 'spectre') {
      // BLINKFANG: Phantom stealth arrowhead with glowing violet blink-core spine!
      sculptPlate(ctx, [[27, 0], [8, 14], [-18, 12], [-13, 0], [-18, -12], [8, -14]], cLight, cMid, cDark, '#070a0f', true);
      ctx.fillStyle = '#e9d5ff'; ctx.fillRect(-10, -2, 26, 4);
    } else if (mechId === 'voltron') {
      // STORMKING: Heavy 6-leg Tesla Fortress with twin raised copper Tesla coil towers & electric cross-bar!
      sculptPlate(ctx, [[22, -13], [22, 13], [12, 20], [-19, 19], [-24, 10], [-24, -10], [-19, -19], [12, -20]], cLight, cMid, cDark, '#070a0f', true);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-10, 14); ctx.stroke();
      for (const [vx, vy] of [[-10, -14], [-10, 14], [4, -13], [4, 13]]) {
        ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(vx, vy, 5.2, 0, Math.PI * 2); ctx.fill();
        opticLens(ctx, vx, vy, 3.4, '#ffffff', '#fde047');
      }
    } else if (mechId === 'salvor') {
      // LIFEPULSE: Twin cylindrical glass cryo-medic tanks flanking a glowing white-emerald cross halo!
      sculptPlate(ctx, [[21, -7], [21, 7], [9, 15], [-16, 15], [-21, 7], [-21, -7], [-16, -15], [9, -15]], cLight, cMid, cDark, '#070a0f', true);
      cylTube(ctx, -18, -13, 20, 3.6, '#064e3b', '#34d399', '#ecfdf5');
      cylTube(ctx, -18, 13, 20, 3.6, '#064e3b', '#34d399', '#ecfdf5');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -3.0, 15, 6.0); ctx.fillRect(-5.5, -7.5, 6.0, 15);
    } else if (mechId === 'mimic') {
      // HOLOSHIFT: Faceted cyber prism core flanked by detached floating neon holo-wing shards!
      sculptPlate(ctx, [[8, -17], [-16, -24], [-21, -16], [2, -13]], '#f472b6', '#be185d', '#500724', '#070a0f', true);
      sculptPlate(ctx, [[8, 17], [-16, 24], [-21, 16], [2, 13]], '#2dd4bf', '#0f766e', '#042f2e', '#070a0f', true);
      sculptPlate(ctx, [[25, 0], [10, 11], [-14, 11], [-22, 0], [-14, -11], [10, -11]], cLight, cMid, cDark, '#070a0f', true);
      opticLens(ctx, -5, 0, 4.4, '#ffffff', '#f472b6');
    } else if (mechId === 'lacewing') {
      // AEROJUMP: Twin glowing magenta-cyan dragonfly jump-wings on an agile scout body!
      sculptPlate(ctx, [[2, -8], [-22, -24], [-28, -14], [-10, -5]], '#f0abfc', '#a21caf', '#4a044e', '#070a0f', true);
      sculptPlate(ctx, [[2, 8], [-22, 24], [-28, 14], [-10, 5]], '#f0abfc', '#a21caf', '#4a044e', '#070a0f', true);
      sculptPlate(ctx, [[26, 0], [12, 11], [-14, 10], [-21, 0], [-14, -10], [12, -11]], cLight, cMid, cDark, '#070a0f', true);
      opticLens(ctx, -4, 0, 4.2, '#ffffff', '#38f2ff');
    } else if (mechId === 'parasite') {
      // LEECHCORE: Jagged bio-organic crimson carapace with twin glowing lime siphon mandibles & rear sac!
      sculptPlate(ctx, [[16, -8], [29, -13], [24, -4]], '#bef264', '#65a30d', '#1a2e05', '#070a0f', true);
      sculptPlate(ctx, [[16, 8], [29, 13], [24, 4]], '#bef264', '#65a30d', '#1a2e05', '#070a0f', true);
      sculptPlate(ctx, [[20, -6], [20, 6], [8, 16], [-12, 14], [-24, 6], [-24, -6], [-12, -14], [8, -16]], cLight, cMid, cDark, '#070a0f', true);
      opticLens(ctx, -8, 0, 6.2, '#ecfccb', '#84cc16');
    } else if (mechId === 'dreadnought') {
      // SIEGEBREAKER: Elongated battleship dreadnought prow with twin armored deck citadel turrets!
      sculptPlate(ctx, [[29, -8], [29, 8], [16, 20], [-20, 21], [-25, 12], [-25, -12], [-20, -21], [16, -20]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[18, -14], [18, -5], [-16, -5], [-16, -14]], '#94a3b8', '#334155', '#0f172a', '#070a0f', true);
      sculptPlate(ctx, [[18, 5], [18, 14], [-16, 14], [-16, 5]], '#94a3b8', '#334155', '#0f172a', '#070a0f', true);
      cylTube(ctx, 14, -9.5, 13, 1.8, '#1e293b', '#f97316', '#fef08a');
      cylTube(ctx, 14, 9.5, 13, 1.8, '#1e293b', '#f97316', '#fef08a');
      opticLens(ctx, -3, 0, 4.6, '#ffffff', '#fb923c');
    } else if (mechId === 'titanx') {
      // APEX-X: Ultimate gilded-obsidian Apex Warlord with forged gold crown & twin cannons!
      sculptPlate(ctx, [[24, -14], [24, 14], [14, 21], [-19, 21], [-24, 12], [-24, -12], [-19, -21], [14, -21]], '#334155', '#1c1917', '#09090b', '#050507', true);
      sculptPlate(ctx, [[22, -9], [22, 9], [11, 14], [-15, 14], [-18, -14], [11, -14]], '#fef08a', '#f59e0b', '#78350f', '#070a0f', true);
      opticLens(ctx, -3, 0, 5.8, '#ffffff', '#38f2ff');
    } else if (mechId === 'deathwalker') {
      // REVIVER-9: Angular skeletal gold-ribbed reaper hull with twin swept scythe-fins & blazing crimson soul-core!
      sculptPlate(ctx, [[2, -13], [-21, -24], [-26, -15], [-11, -9]], '#fef08a', '#991b1b', '#450a0a', '#070a0f', true);
      sculptPlate(ctx, [[2, 13], [-21, 24], [-26, 15], [-11, 9]], '#fef08a', '#991b1b', '#450a0a', '#070a0f', true);
      sculptPlate(ctx, [[27, 0], [12, 14], [-15, 14], [-22, 0], [-15, -14], [12, -14]], cLight, cMid, cDark, '#070a0f', true);
      for (const rx of [-12, -5, 2]) {
        ctx.fillStyle = '#fef08a'; ctx.fillRect(rx, -9, 2.4, 18);
      }
      opticLens(ctx, -5, 0, 5.4, '#ffffff', '#f43f5e');
    } else if (mechId === 'eclipse') {
      // MIRAGE: Razor-sleek obsidian-violet Phase-Wraith with swept twin luminous void-wings!
      sculptPlate(ctx, [[0, -10], [-22, -23], [-27, -11], [-14, -6]], '#c084fc', '#581c87', '#1e0633', '#070a0f', true);
      sculptPlate(ctx, [[0, 10], [-22, 23], [-27, 11], [-14, 6]], '#c084fc', '#581c87', '#1e0633', '#070a0f', true);
      sculptPlate(ctx, [[27, 0], [11, 12], [-15, 11], [-22, 0], [-15, -11], [11, -12]], '#475569', '#1e1b4b', '#09071a', '#05040d', true);
      ctx.strokeStyle = '#38f2ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(-12, -7); ctx.moveTo(19, 0); ctx.lineTo(-12, 7); ctx.stroke();
    } else {
      // FORTRESS: Colossal octagonal gilded Apex Titan Fortress with 4 corner Blast-Shield Towers!
      sculptPlate(ctx, [[22, -11], [22, 11], [12, 20], [-14, 20], [-22, 12], [-22, -12], [-14, -20], [12, -20]], cLight, cMid, cDark, '#070a0f', true);
      sculptPlate(ctx, [[15, -11], [15, 11], [-12, 13], [-15, -13]], '#738294', '#334155', '#131a24', '#070a0f', true);
      // Forged gold-amber Apex command prow crest + 4 corner Blast-Shield Capacitor Nodes
      sculptPlate(ctx, [[20, -7], [20, 7], [13, 10.5], [13, -10.5]], '#fef08a', '#f59e0b', '#92400e', '#070a0f', true);
      for (const [cx, cy] of [[-13, -14], [-13, 14], [10, -15], [10, 15]]) {
        opticLens(ctx, cx, cy, 3.0, '#fef08a', '#f59e0b');
      }
    }

    // Central Armored Cooling Intake Louvers & Mechanical Panel Seams
    if (mechId !== 'guardian' && mechId !== 'juggernaut' && mechId !== 'stalker' && mechId !== 'solis' && mechId !== 'salvor' && mechId !== 'md') {
      ctx.fillStyle = '#080c12';
      for (const ly of [-4.5, -1.5, 1.5, 4.5]) ctx.fillRect(-10.5, ly, 8.5, 1.4);
    }

    // LAYER D: 6 Distinct Sculpted Shoulder Pauldron Styles per Mech Archetype!
    const pauldronStyle =
      ['lancer', 'tengu', 'kestrel', 'lacewing', 'eclipse', 'orion', 'valiant', 'mimic'].includes(mechId) ? 'winged'
      : ['killshot', 'slingshot', 'nomad', 'surge', 'stalker', 'deathwalker', 'spectre', 'seeker'].includes(mechId) ? 'spiked'
      : ['ares', 'bastion', 'juggernaut', 'brickhouse', 'onyx', 'sentinel', 'blockhorn', 'dreadnought', 'titanx', 'voltron'].includes(mechId) ? 'fortress'
      : ['hemlock', 'scorpius', 'parasite', 'redox', 'zephyr'].includes(mechId) ? 'bio'
      : ['md', 'salvor', 'aegis', 'solis', 'vortex'].includes(mechId) ? 'medpod'
      : 'tactical';

    for (const side of [-1, 1]) {
      const sy = side * (pauldronStyle === 'fortress' ? 17.5 : 15.8);
      if (pauldronStyle === 'fortress') {
        sculptPlate(ctx, [[-15, sy - side * 5.8], [12, sy - side * 5.8], [15, sy - side * 2], [13, sy + side * 6.0], [-13, sy + side * 6.2], [-16, sy + side * 2]], cLight, cMid, cDark, '#070a0f', true);
        metalPlate(ctx, -9, sy - 3.2, 16, 6.4, '#738294', '#1e293b', '#070a0f', false);
      } else if (pauldronStyle === 'winged') {
        sculptPlate(ctx, [[13, sy - side * 3.5], [16, sy + side * 1.0], [-10, sy + side * 6.2], [-17, sy + side * 3.8], [-9, sy - side * 4.2]], cLight, cMid, cDark, '#070a0f', true);
      } else if (pauldronStyle === 'spiked') {
        sculptPlate(ctx, [[17, sy - side * 1.2], [7, sy + side * 5.2], [-13, sy + side * 4.5], [-10, sy - side * 4.5], [7, sy - side * 4.8]], cLight, cMid, cDark, '#070a0f', true);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.moveTo(18, sy - side * 1.2); ctx.lineTo(10, sy - side * 3.2); ctx.lineTo(11, sy + side * 2.0); ctx.closePath(); ctx.fill();
      } else if (pauldronStyle === 'bio') {
        ctx.fillStyle = cMid;
        ctx.beginPath(); ctx.ellipse(-1, sy, 13.5, 5.4, side * 0.18, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1.4; ctx.stroke();
        opticLens(ctx, 2, sy, 2.3, '#ffffff', trimCol);
      } else if (pauldronStyle === 'medpod') {
        ctx.fillStyle = cLight;
        ctx.beginPath(); ctx.ellipse(0, sy, 13.0, 5.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = trimCol; ctx.lineWidth = 1.6; ctx.stroke();
      } else {
        sculptPlate(ctx, [[-11, sy - side * 4.4], [8, sy - side * 4.8], [14, sy - side * 1], [8, sy + side * 4.6], [-12, sy + side * 4.4]], cLight, cMid, cDark, '#070a0f', true);
        sculptPlate(ctx, [[-8, sy - side * 2.4], [5, sy - side * 2.4], [7, sy + side * 2.2], [-7, sy + side * 2.2]], '#738294', '#334155', '#151c24', '#070a0f', false);
      }
      ctx.fillStyle = trimCol; ctx.fillRect(4.0, sy - 3.2, 3.0, 6.4);
      rivets(ctx, [[-9.5, sy - 2.4], [-9.5, sy + 2.4], [8, sy]], 0.8);
    }

    // LAYER E: 9 Distinct Sculpted Head Helmets & Visor Archetypes across all 44 Mechs!
    ctx.fillStyle = '#0a0f16';
    ctx.beginPath(); ctx.arc(8, 0, 9.0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2; ctx.stroke();

    const helmStyle =
      ['lancer', 'juggernaut', 'md', 'salvor', 'vortex'].includes(mechId) ? 'cyclops'
      : ['shadow', 'stalker', 'eclipse', 'spectre', 'seeker'].includes(mechId) ? 'predator'
      : ['ares', 'bastion', 'sentinel', 'aegis', 'onyx'].includes(mechId) ? 'spartan'
      : ['tengu', 'kestrel', 'nomad', 'deathwalker'].includes(mechId) ? 'kabuto'
      : ['hemlock', 'scorpius', 'parasite', 'redox', 'cheetah'].includes(mechId) ? 'arachnid'
      : ['titanx', 'valiant', 'solis', 'orion'].includes(mechId) ? 'crown'
      : ['blockhorn', 'brickhouse', 'dreadnought', 'voltron'].includes(mechId) ? 'siege_helm'
      : ['guardian', 'outlaw', 'gatecrasher', 'mimic'].includes(mechId) ? 'sensor_dome'
      : 'tactical_visor';

    if (helmStyle === 'cyclops') {
      // Round armored dome helmet + large glowing single cyclops optic eye
      sculptPlate(ctx, [[16, -5], [16, 5], [9, 8.2], [2, 6.8], [0, 0], [2, -6.8], [9, -8.2]], '#7c8c9e', '#364250', '#141b24', '#070a0f', true);
      opticLens(ctx, 11.5, 0, 3.9, '#ffffff', visorCol);
    } else if (helmStyle === 'predator') {
      // Razor stealth cowl + menacing twin angled cyber-eyes!
      sculptPlate(ctx, [[20, 0], [11, 8.2], [1, 6.5], [-1, 0], [1, -6.5], [11, -8.2]], '#475569', '#1e293b', '#090e17', '#070a0f', true);
      ctx.fillStyle = '#05080e'; ctx.fillRect(9.5, -5.5, 5.5, 11);
      ctx.fillStyle = visorCol;
      ctx.beginPath(); ctx.moveTo(15.5, -1.0); ctx.lineTo(10.8, -5.0); ctx.lineTo(10.8, -1.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(15.5, 1.0); ctx.lineTo(10.8, 5.0); ctx.lineTo(10.8, 1.5); ctx.closePath(); ctx.fill();
    } else if (helmStyle === 'kabuto') {
      // Horned Samurai Kabuto war-helm with twin gold/trim crest horns & fierce slit visor!
      sculptPlate(ctx, [[18, -4.5], [18, 4.5], [10, 8.5], [1, 7.5], [-1, 0], [1, -7.5], [10, -8.5]], '#64748b', '#1e293b', '#090d14', '#070a0f', true);
      sculptPlate(ctx, [[13, -6], [21, -11], [15, -3]], '#fef08a', trimCol, '#78350f', '#070a0f', false);
      sculptPlate(ctx, [[13, 6], [21, 11], [15, 3]], '#fef08a', trimCol, '#78350f', '#070a0f', false);
      ctx.fillStyle = visorCol; ctx.fillRect(12.2, -4.4, 2.8, 8.8);
    } else if (helmStyle === 'arachnid') {
      // Multi-optic 4-eye spider/insectoid helm!
      sculptPlate(ctx, [[17.5, -4], [17.5, 4], [10, 8.0], [1, 6.8], [0, 0], [1, -6.8], [10, -8.0]], '#526070', '#1e293b', '#090d14', '#070a0f', true);
      opticLens(ctx, 13.5, -2.5, 2.1, '#ffffff', visorCol);
      opticLens(ctx, 13.5, 2.5, 2.1, '#ffffff', visorCol);
      opticLens(ctx, 9.8, -4.6, 1.4, '#ffffff', trimCol);
      opticLens(ctx, 9.8, 4.6, 1.4, '#ffffff', trimCol);
    } else if (helmStyle === 'crown') {
      // Royal gilded apex crown-helm with blazing jewel visor!
      sculptPlate(ctx, [[19, -4.8], [19, 4.8], [11, 8.4], [1, 7.8], [1, -7.8], [11, -8.4]], '#fef08a', '#d97706', '#78350f', '#070a0f', true);
      ctx.fillStyle = '#04080e'; ctx.fillRect(11.0, -5.2, 5.2, 10.4);
      ctx.fillStyle = visorCol; ctx.fillRect(12.4, -4.4, 3.0, 8.8);
      opticLens(ctx, 7.2, 0, 2.4, '#ffffff', '#38f2ff');
    } else if (helmStyle === 'siege_helm') {
      // Massive boxy bunker-turret command head with triple glowing armor-slit optics!
      sculptPlate(ctx, [[18, -7.2], [18, 7.2], [2, 8.6], [0, -8.6]], '#738294', '#2e3a48', '#101620', '#070a0f', true);
      ctx.fillStyle = '#04080e'; ctx.fillRect(11.5, -6.2, 5.0, 12.4);
      ctx.fillStyle = visorCol;
      ctx.fillRect(12.8, -5.4, 2.6, 2.8);
      ctx.fillRect(12.8, -1.4, 2.6, 2.8);
      ctx.fillRect(12.8, 2.6, 2.6, 2.8);
    } else if (helmStyle === 'sensor_dome') {
      // Asymmetrical cyber-recon sensor visor with offset laser scope pod!
      sculptPlate(ctx, [[17, -5.5], [17, 5.5], [9, 8.2], [1, 7.2], [1, -7.2], [9, -8.2]], '#64748b', '#26303d', '#0e141c', '#070a0f', true);
      ctx.fillStyle = '#04080e'; ctx.fillRect(10.5, -4.8, 4.8, 9.6);
      ctx.fillStyle = visorCol; ctx.fillRect(11.6, -4.0, 2.8, 8.0);
      opticLens(ctx, 13.5, 4.8, 2.8, '#ffffff', trimCol);
    } else if (helmStyle === 'spartan') {
      // Heavy wide fortified Spartan armored helm + bold T-visor!
      sculptPlate(ctx, [[17.5, -6.5], [17.5, 6.5], [10, 9.2], [1, 8.6], [1, -8.6], [10, -9.2]], '#7c8c9e', '#364250', '#141b24', '#070a0f', true);
      sculptPlate(ctx, [[11, -4.4], [11, 4.4], [3, 5.2], [3, -5.2]], cLight, cMid, cDark, '#070a0f', false);
      ctx.fillStyle = '#04080e'; ctx.fillRect(10.5, -6.0, 5.8, 12.0);
      ctx.fillStyle = visorCol; ctx.fillRect(12.0, -5.0, 3.2, 10.0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(13.0, -4.2, 1.2, 4.2);
    } else {
      // Sleek beveled combat visor helm
      sculptPlate(ctx, [[18, -5.2], [18, 5.2], [11.5, 8.2], [2.5, 7.6], [0, 4.4], [0, -4.4], [2.5, -7.6], [11.5, -8.2]], '#7c8c9e', '#364250', '#141b24', '#070a0f', true);
      sculptPlate(ctx, [[11, -3.8], [11, 3.8], [3, 4.4], [3, -4.4]], cLight, cMid, cDark, '#070a0f', false);
      ctx.fillStyle = '#04080e';
      ctx.beginPath(); ctx.moveTo(16.8, -4.8); ctx.lineTo(16.8, 4.8); ctx.lineTo(10.6, 5.8); ctx.lineTo(10.6, -5.8); ctx.closePath(); ctx.fill();
      const vg = ctx.createLinearGradient(11, -4.5, 16, 4.5);
      vg.addColorStop(0, '#ffffff'); vg.addColorStop(0.32, visorCol); vg.addColorStop(1, isBlue ? '#0369a1' : '#881337');
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.moveTo(15.8, -4.0); ctx.lineTo(15.8, 4.0); ctx.lineTo(11.6, 4.8); ctx.lineTo(11.6, -4.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'; ctx.fillRect(13.2, -3.8, 1.3, 3.4);
    }

    // Distinct Dorsal Hardware per Archetype (Whip Antennas / Twin Thruster Vents / Bio-Spines / Halo Crest!)
    if (pauldronStyle === 'fortress') {
      metalPlate(ctx, -20, -8, 6, 5, '#475569', '#0f172a', '#070a0f', false);
      metalPlate(ctx, -20, 3, 6, 5, '#475569', '#0f172a', '#070a0f', false);
      opticLens(ctx, -17, -5.5, 1.5, '#ffffff', trimCol);
      opticLens(ctx, -17, 5.5, 1.5, '#ffffff', trimCol);
    } else if (pauldronStyle === 'bio') {
      ctx.strokeStyle = trimCol; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -9); ctx.lineTo(-24, -14);
      ctx.moveTo(-12, 9); ctx.lineTo(-24, 14);
      ctx.stroke();
    } else if (pauldronStyle === 'winged' || pauldronStyle === 'spiked') {
      opticLens(ctx, 7.2, -6.2, 1.7, '#ffffff', trimCol);
      ctx.strokeStyle = trimCol; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-24, 0); ctx.stroke();
      opticLens(ctx, -24, 0, 1.8, '#ffffff', visorCol);
    } else {
      opticLens(ctx, 7.2, -6.2, 1.8, '#ffffff', trimCol);
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-10, -10.5); ctx.lineTo(-22, -16.5);
      ctx.moveTo(-10, 10.5); ctx.lineTo(-19, 15.0);
      ctx.stroke();
      opticLens(ctx, -22, -16.5, 1.4, '#ffffff', visorCol);
    }

    rivets(ctx, [[-13, -10], [-13, 10], [6, -11], [6, 11]], 0.95);

    // Bake Custom Skin Surface Pattern clipped cleanly to the Mech's exact hull silhouette!
    if (sk && sk.pattern && sk.pattern !== 'none') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const pc = sk.patCol || sk.trim || '#ffffff';
      if (sk.pattern === 'camo') {
        ctx.fillStyle = pc; ctx.globalAlpha = 0.44;
        ctx.beginPath();
        ctx.moveTo(-22, -16); ctx.lineTo(-4, -18); ctx.lineTo(-9, -4); ctx.lineTo(-24, -6); ctx.closePath();
        ctx.moveTo(4, -14); ctx.lineTo(22, -12); ctx.lineTo(14, 2); ctx.lineTo(2, -3); ctx.closePath();
        ctx.moveTo(-14, 5); ctx.lineTo(8, 7); ctx.lineTo(2, 19); ctx.lineTo(-18, 15); ctx.closePath();
        ctx.fill();
      } else if (sk.pattern === 'digital') {
        ctx.fillStyle = pc; ctx.globalAlpha = 0.42;
        for (const [bx, by, bw, bh] of [[-18,-14,7,5],[-8,-10,6,6],[4,-15,8,5],[12,-6,6,6],[-14,2,8,5],[-2,6,7,6],[10,8,7,5],[-18,10,6,5]]) {
          ctx.fillRect(bx, by, bw, bh);
        }
      } else if (sk.pattern === 'tiger' || sk.pattern === 'hazard') {
        ctx.strokeStyle = pc;
        ctx.globalAlpha = sk.pattern === 'hazard' ? 0.62 : 0.48;
        ctx.lineWidth = sk.pattern === 'hazard' ? 4.2 : 3.4;
        for (let sx = -32; sx <= 32; sx += 9.5) {
          ctx.beginPath(); ctx.moveTo(sx, -26); ctx.lineTo(sx - 12, 26); ctx.stroke();
        }
      } else if (sk.pattern === 'carbon') {
        ctx.strokeStyle = pc; ctx.globalAlpha = 0.50; ctx.lineWidth = 1.2;
        for (let s = -28; s <= 28; s += 5.5) {
          ctx.beginPath(); ctx.moveTo(s, -26); ctx.lineTo(s + 14, 26); ctx.moveTo(s, -26); ctx.lineTo(s - 14, 26); ctx.stroke();
        }
      } else if (sk.pattern === 'vapor') {
        ctx.fillStyle = pc; ctx.globalAlpha = 0.34;
        ctx.fillRect(-28, -14, 56, 4.5);
        ctx.fillRect(-28, 9.5, 56, 4.5);
      } else if (sk.pattern === 'chrome' || sk.pattern === 'gold' || sk.pattern === 'frost') {
        const sg = ctx.createLinearGradient(-24, -22, 24, 22);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.45, 'rgba(255,255,255,0.34)');
        sg.addColorStop(0.55, 'rgba(255,255,255,0.08)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-30, -30, 60, 60);
      }
      ctx.restore();
    }

    MECH_SPRITE_CACHE.set(key, c);
    return c;
  }

  // ---- Draw Dual-Arm Weapon Using 3x Supersampled Weapon Sprite + Live Recoil, High-Tier Aura & Muzzle Bloom ----
  function drawArmWeapon(ctx, weaponId, side, recoil, isBlue, elapsed, level = 1) {
    const w = WEAPON_DEFS[weaponId] || WEAPON_DEFS.autocannon;
    const rawLv = clamp(level || 1, 1, 20);
    const vTier = getWeaponVisualTier(rawLv);
    const spr = getWeaponSprite(weaponId, isBlue, rawLv);
    const ay = side * 21.5;
    const kick = (recoil || 0) * 6.5;

    ctx.save();
    ctx.translate(4 - kick, ay);
    if (side < 0) ctx.scale(1, -1); // Mirror cleanly for Left vs Right Arm symmetry!
    ctx.drawImage(spr, -16, -16, 64, 32);
    ctx.restore();

    // High-Tier Masterwork Subtle Live Energy Shimmer (Lv 12+ Cyan, Lv 17+ Gold, Lv 20 UNREAL Violet-Gold!)
    if (vTier >= 4) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const isPod = (
        w.kind === 'missile' || w.kind === 'cryo' || w.kind === 'mortar' ||
        w.kind === 'helix' || w.kind === 'storm' || w.kind === 'rpg'
      );
      const shimmerX = (isPod ? 15 : 22) - kick;
      const pulse = 0.22 + 0.16 * Math.sin(elapsed * 7 + side);
      const glowCol = rawLv >= 20
        ? `rgba(192, 132, 252, ${(pulse * 1.15).toFixed(2)})`
        : vTier >= 5
          ? `rgba(253, 224, 71, ${pulse.toFixed(2)})`
          : `rgba(56, 242, 255, ${(pulse * 0.85).toFixed(2)})`;
      const rad = rawLv >= 20 ? 22 : vTier >= 5 ? 19 : 14;
      const gg = ctx.createRadialGradient(shimmerX, ay, 2, shimmerX, ay, rad);
      gg.addColorStop(0, glowCol);
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(shimmerX, ay, rad, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Live Arc Torrent crackling electricity between copper prongs
    if (w.kind === 'arc') {
      ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18 - kick, ay);
      ctx.lineTo(24 - kick, ay + Math.sin(elapsed * 36) * 2.5);
      ctx.lineTo(32 - kick, ay);
      ctx.stroke();
    }

    // Layered Additive Muzzle Flash Bloom!
    if (recoil > 0.42) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const mg = ctx.createRadialGradient(34 - kick, ay, 1, 34 - kick, ay, 20 * recoil);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.42, w.color);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(34 - kick, ay, 20 * recoil, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // Realistic Mechanical Gait Evaluator: Rapid Elevated Swing (0..0.42) + Firmly Planted Ground Push Stance (0.42..1.0)!
  function evalMechanicalStep(phaseRad) {
    const p = ((phaseRad / (Math.PI * 2)) % 1 + 1) % 1;
    const swingFrac = 0.42;
    if (p < swingFrac) {
      const u = p / swingFrac;
      const smooth = u * u * (3 - 2 * u); // smooth S-curve acceleration forward
      return {
        pos: -1 + 2 * smooth,              // -1 -> +1 rapid forward reach
        lift: Math.sin(u * Math.PI),       // 0 -> 1 -> 0 clear vertical foot lift off deck!
        planted: false,
      };
    }
    const u = (p - swingFrac) / (1 - swingFrac);
    return {
      pos: 1 - 2 * u,                      // +1 -> -1 steady linear ground push while planted!
      lift: 0,
      planted: true,
    };
  }

  // =========================================================================
  // PHOTO-REALISTIC 3x SUPERSAMPLED ARTICULATED 2D MECH RENDERER
  // =========================================================================
  function drawArenaMech(ctx, m, elapsed, isPlayer, hangarScale = 1.0, showHudBar = true) {
    if (!m.alive && showHudBar) return;
    const def = MECH_DEFS[m.mechId] || MECH_DEFS.paragon;
    const isBlue = m.team === 'blue';
    const isHover = !!def.hover;
    const hoverPhase = (m.x || 0) * 0.013 + (m.y || 0) * 0.011;
    const hoverBob = isHover ? Math.sin(elapsed * 4.4 + hoverPhase) * 3.0 : 0;
    const jumpMax = (m.jumpMaxTimer || 0.68);
    const jumpLift = (m.jumpTimer || 0) > 0 ? Math.sin(clamp(m.jumpTimer / jumpMax, 0, 1) * Math.PI) : 0;
    const scale = (def.radius / 21) * (1 + jumpLift * 0.46 + (isHover ? 0.05 + hoverBob * 0.008 : 0)) * hangarScale;
    const stride = Math.sin(m.walkPhase || 0);
    const speedMag = Math.hypot(m.vx || 0, m.vy || 0);
    const moveBlend = clamp(speedMag / 110, 0, 1);
    const skinObj = ((isBlue || m.isRemotePlayer) && m.skinId && m.skinId !== 'default' && global.MechArenaExtras && global.MechArenaExtras.MECH_SKINS[m.skinId])
      ? global.MechArenaExtras.MECH_SKINS[m.skinId]
      : null;
    const trimCol = isBlue ? (skinObj && skinObj.trim ? skinObj.trim : def.trim) : '#f87171';

    ctx.save();
    ctx.translate(m.x, m.y);
    if ((m.stealthTimer || 0) > 0) ctx.globalAlpha = isBlue ? 0.44 : 0.16;

    // 1) Tactical Forward Headlamp Light Cone + Team Ring
    if (showHudBar) {
      ctx.save();
      ctx.rotate(m.aimAngle || 0);
      ctx.globalCompositeOperation = 'lighter';
      const cone = ctx.createLinearGradient(16, 0, 185, 0);
      cone.addColorStop(0, isBlue ? 'rgba(186, 230, 253, 0.20)' : 'rgba(254, 202, 202, 0.15)');
      cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(14, -8); ctx.lineTo(185, -56); ctx.lineTo(185, 56); ctx.lineTo(14, 8);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = isPlayer
        ? 'rgba(56, 242, 255, 0.88)'
        : m.isRemotePlayer
          ? 'rgba(253, 224, 71, 0.90)'
          : isBlue ? 'rgba(56, 189, 248, 0.36)' : 'rgba(248, 113, 113, 0.42)';
      ctx.lineWidth = (isPlayer || m.isRemotePlayer) ? 2.4 : 1.6;
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 7, 0, Math.PI * 2); ctx.stroke();
      if (m.isRemotePlayer) {
        const pulse = 0.55 + 0.45 * Math.sin(elapsed * 6);
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.45 * pulse).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, def.radius + 11 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 2) Soft Directional NW->SE Cast Shadow (Hover Mechs float higher with a softer, further-offset shadow!)
    const hoverShadowLift = isHover ? (0.34 + hoverBob * 0.025) : 0;
    const totalLift = jumpLift + hoverShadowLift;
    const shX = (10 + totalLift * 26) * hangarScale;
    const shY = (13 + totalLift * 30) * hangarScale;
    const shRad = def.radius * (isHover ? 1.56 : 1.62) * hangarScale;
    const ao = ctx.createRadialGradient(shX, shY, 4 * hangarScale, shX, shY, shRad);
    ao.addColorStop(0, `rgba(2, 4, 8, ${clamp(0.64 - totalLift * 0.22, 0.22, 0.64).toFixed(2)})`);
    ao.addColorStop(0.65, `rgba(2, 4, 8, ${clamp(0.28 - totalLift * 0.10, 0.08, 0.28).toFixed(2)})`);
    ao.addColorStop(1, 'rgba(2, 4, 8, 0)');
    ctx.fillStyle = ao;
    ctx.beginPath(); ctx.arc(shX, shY, shRad, 0, Math.PI * 2); ctx.fill();

    // 2b) Ground-Level Anti-Grav Downdraft Ripples beneath Hovering Mechs!
    if (isHover) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const [tr, tg, tb] = hexToRgb(trimCol);
      const rPulse = (elapsed * 1.45 + hoverPhase) % 1;
      const gRad = def.radius * (1.05 + rPulse * 0.55) * hangarScale;
      const hGlow = ctx.createRadialGradient(0, 0, 3 * hangarScale, 0, 0, def.radius * 1.38 * hangarScale);
      hGlow.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.34)`);
      hGlow.addColorStop(0.55, `rgba(${tr}, ${tg}, ${tb}, 0.14)`);
      hGlow.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);
      ctx.fillStyle = hGlow;
      ctx.beginPath(); ctx.arc(0, 0, def.radius * 1.38 * hangarScale, 0, Math.PI * 2); ctx.fill();
      // Expanding magnetic repulsor wave ring on deck
      ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${((1 - rPulse) * 0.58).toFixed(2)})`;
      ctx.lineWidth = 2.0 * hangarScale;
      ctx.beginPath(); ctx.arc(0, 0, gRad, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Apply subtle vertical float bob for Hover Mechs!
    if (isHover) ctx.translate(0, -hoverBob * hangarScale);
    ctx.scale(scale, scale);

    // 3) Chassis Lower Propulsion: Anti-Grav Hover Repulsor Skirt OR Articulated 2/4/6-Leg Walkers!
    const legCount = def.legs || (def.radius >= 25 ? 6 : def.radius >= 23 ? 4 : 2);
    ctx.save();
    ctx.rotate(isHover ? (moveBlend > 0.15 ? Math.atan2(m.vy || 0, m.vx || 0) : (m.aimAngle || 0)) : (m.legAngle || 0));

    if (isHover) {
      // SLEEK MECH-ARENA ANTI-GRAV HOVER CHASSIS (Repulsor Nacelle Pods + Plasma Thrusters — Zero Legs!)
      const podCount = def.radius >= 24 ? 4 : 3;
      const [tr, tg, tb] = hexToRgb(trimCol);

      // Directional Vector-Thrust Plasma Plumes firing opposite velocity when gliding!
      if (moveBlend > 0.12) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const plLen = 18 + moveBlend * 24 + Math.sin(elapsed * 28) * 4;
        const pg = ctx.createLinearGradient(-16, 0, -16 - plLen, 0);
        pg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        pg.addColorStop(0.38, `rgba(${tr}, ${tg}, ${tb}, 0.78)`);
        pg.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(-16, -11.5); ctx.lineTo(-16 - plLen, -6.5); ctx.lineTo(-16, -2.5);
        ctx.moveTo(-16, 2.5); ctx.lineTo(-16 - plLen, 6.5); ctx.lineTo(-16, 11.5);
        ctx.fill();
        ctx.restore();
      }

      // Outer Armored Stabilizer Hover-Fins + Repulsor Emitter Pods
      for (let pi = 0; pi < podCount; pi++) {
        const pAng = (pi / podCount) * Math.PI * 2 + (podCount === 4 ? Math.PI * 0.25 : Math.PI);
        ctx.save();
        ctx.rotate(pAng);
        // Sculpted swept aero-fin nacelle extending beyond torso so hover silhouette is unmistakable!
        metalPlate(ctx, 11, -5.8, 17.5, 11.6, '#6e7f92', '#1e293b', '#070a0f', true);
        // Twin chrome stabilizer winglets
        metalPlate(ctx, 21, -7.8, 7.2, 2.6, '#cbd5e1', '#475569', '#070a0f', false);
        metalPlate(ctx, 21, 5.2, 7.2, 2.6, '#cbd5e1', '#475569', '#070a0f', false);
        // Glowing magnetic levitation core vent
        opticLens(ctx, 23.5, 0, 3.6, '#ffffff', trimCol);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const vg = ctx.createRadialGradient(23.5, 0, 0.5, 23.5, 0, 8.5);
        vg.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.75)`);
        vg.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);
        ctx.fillStyle = vg;
        ctx.beginPath(); ctx.arc(23.5, 0, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.restore();
      }

      // Inner Rotating Anti-Grav Gyro Ring under Torso
      ctx.save();
      ctx.rotate(elapsed * 2.4);
      ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.72)`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 20.5, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (legCount === 2) {
      // REALISTIC 2-LEGGED BIPEDAL GAIT (Firmly Planted Stance + Elevated Swing + Drop Shadow + Pelvis Twist!)
      const wp = m.walkPhase || 0;
      const legStates = [-1, 1].map((side) => {
        const g = evalMechanicalStep(wp + (side < 0 ? 0 : Math.PI));
        const idleStagger = side * 10.5 * (1 - moveBlend);
        const fx = g.pos * 19.5 * moveBlend + idleStagger;
        const lift = g.lift * moveBlend;
        const fy = side * (18.2 - lift * 1.4);
        return { side, fx, fy, lift, planted: g.planted };
      });
      // Render planted support foot FIRST, lifted swinging foot ON TOP!
      legStates.sort((a, b) => a.lift - b.lift);

      for (const ls of legStates) {
        const { side, fx, fy, lift } = ls;
        const fScale = 1 + lift * 0.16;

        // 1) Foot Contact Shadow (tight under planted foot, separated SE when foot lifts off the ground!)
        ctx.fillStyle = `rgba(2, 5, 10, ${(0.48 - lift * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(fx + 2 + lift * 6.5, fy + 2.5 + lift * 7.5, 14.5 * (1 - lift * 0.12), 6.5 * (1 - lift * 0.12), 0, 0, Math.PI * 2);
        ctx.fill();

        // 2) Articulated Armored Footpad + Chrome Toe-Claws (rises & scales with vertical lift!)
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(fScale, fScale);
        metalPlate(ctx, -12.5, -5.8, 25.5, 11.6, lift > 0.15 ? '#94a3b8' : '#7a8a9c', '#25303d', '#070a0f', true);
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.60)'; ctx.lineWidth = 1.3;
        for (const rx of [-7.5, -2.0, 3.5, 8.0]) {
          ctx.beginPath(); ctx.moveTo(rx, -4.8); ctx.lineTo(rx, 4.8); ctx.stroke();
        }
        // Chrome toe-claws extend slightly when reaching forward during swing!
        const toeExt = lift * 1.8;
        metalPlate(ctx, 12.2 + toeExt, -5.1, 7.6, 3.8, '#f1f5f9', '#475569', '#090e14', true);
        metalPlate(ctx, 12.2 + toeExt, 1.3, 7.6, 3.8, '#f1f5f9', '#475569', '#090e14', true);
        metalPlate(ctx, -16.5, -2.9, 4.8, 5.8, '#64748b', '#1e293b', '#070a0f', false);
        ctx.fillStyle = trimCol;
        ctx.fillRect(-2, -1.1, 10, 2.2);
        rivets(ctx, [[-8.5, -2.9], [-8.5, 2.9], [9, 0]], 0.9);
        ctx.restore();

        // 3) Hydraulic Shin Piston + Articulated Forward-Flexing Knee & Thigh Greave
        const kneeX = fx * 0.62 + lift * 4.5;
        const kneeY = side * (14.8 - lift * 1.2);
        ctx.save();
        const shinLen = Math.hypot(fx - kneeX, fy - kneeY);
        const shinAng = Math.atan2(fy - kneeY, fx - kneeX);
        ctx.translate(kneeX, kneeY);
        ctx.rotate(shinAng);
        cylTube(ctx, 0, 0, Math.max(4, shinLen), 2.9, '#1e293b', '#94a3b8', '#f8fafc');
        ctx.restore();

        ctx.save();
        const thighLen = Math.hypot(kneeX, kneeY - side * 8.5);
        const thighAng = Math.atan2(kneeY - side * 8.5, kneeX);
        ctx.translate(0, side * 8.5);
        ctx.rotate(thighAng);
        cylTube(ctx, 0, 0, Math.max(4, thighLen), 3.1, '#0f172a', '#64748b', '#e2e8f0');
        metalPlate(ctx, thighLen * 0.12, -4.2, thighLen * 0.72, 8.4, '#738292', '#232e3b', '#070a0f', true);
        ctx.restore();

        const kr = 5.5 * (1 + lift * 0.12);
        const kg = ctx.createRadialGradient(kneeX - 1.3, kneeY - 1.3, 0.5, kneeX, kneeY, kr);
        kg.addColorStop(0, '#cbd5e1'); kg.addColorStop(0.55, '#334155'); kg.addColorStop(1, '#090d14');
        ctx.fillStyle = kg;
        ctx.beginPath(); ctx.arc(kneeX, kneeY, kr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1; ctx.stroke();
        opticLens(ctx, kneeX, kneeY, 2.0, '#ffffff', trimCol);
      }

      // Pelvis Counter-Twist synced to bipedal stride!
      ctx.save();
      ctx.rotate(stride * 0.11 * moveBlend);
      metalPlate(ctx, -9.5, -12.5, 19, 25, '#4c5968', '#1a2028', '#070a0f', true);
      ctx.restore();
    } else {
      // REALISTIC MULTI-LEG WALKER GAIT (4-Leg Diagonal Trot / 6-Leg Alternating Tripod with Foot Lift & IK Compression!)
      const isHex = legCount >= 6;
      const legSpecs = isHex
        ? [
            { ang: -0.62, phase: 0 },        // Front-Left
            { ang:  0.62, phase: Math.PI },  // Front-Right
            { ang: -1.57, phase: Math.PI },  // Mid-Left
            { ang:  1.57, phase: 0 },        // Mid-Right
            { ang: -2.52, phase: 0 },        // Rear-Left
            { ang:  2.52, phase: Math.PI },  // Rear-Right
          ]
        : [
            { ang: -0.74, phase: 0 },        // Front-Left
            { ang:  0.74, phase: Math.PI },  // Front-Right
            { ang: -2.40, phase: Math.PI },  // Rear-Left
            { ang:  2.40, phase: 0 },        // Rear-Right
          ];

      const wp = m.walkPhase || 0;
      const hipR = isHex ? 12.5 : 11.5;
      const kneeR = isHex ? 24.5 : 23.0;
      const footR = isHex ? 35.5 : 33.5;

      // Compute all leg poses first, then sort so planted legs draw under lifted swinging legs!
      const computed = legSpecs.map((sp) => {
        const g = evalMechanicalStep(wp + sp.phase);
        const lift = g.lift * moveBlend;
        const swingX = g.pos * (isHex ? 8.0 : 9.6) * moveBlend;
        const baseAng = sp.ang;
        const hipX = Math.cos(baseAng) * hipR;
        const hipY = Math.sin(baseAng) * hipR;
        // Knee flares slightly outward under weight when planted, tucks smoothly upward when lifted!
        const kneePull = (1 - lift) * 1.4 - lift * 2.2;
        const kneeX = Math.cos(baseAng) * (kneeR + kneePull) + swingX * 0.45;
        const kneeY = Math.sin(baseAng) * (kneeR + kneePull);
        const footX = Math.cos(baseAng) * (footR + lift * 2.6) + swingX;
        const footY = Math.sin(baseAng) * (footR + lift * 2.6);
        return { baseAng, hipX, hipY, kneeX, kneeY, footX, footY, lift };
      });
      computed.sort((a, b) => a.lift - b.lift);

      for (const lg of computed) {
        const { baseAng, hipX, hipY, kneeX, kneeY, footX, footY, lift } = lg;
        const fScale = 1 + lift * 0.14;

        // Ground contact shadow beneath foot (separates visibly when lifted!)
        ctx.fillStyle = `rgba(2, 5, 10, ${(0.44 - lift * 0.20).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(footX + 1.5 + lift * 5.5, footY + 2 + lift * 6.5, (isHex ? 7.5 : 6.8) * (1 - lift * 0.15), 0, Math.PI * 2);
        ctx.fill();

        // 1) Planted / Lifted Armored Multi-Claw Siege Footpad!
        ctx.save();
        ctx.translate(footX, footY);
        ctx.rotate(baseAng);
        ctx.scale(fScale, fScale);
        const fw = isHex ? 12.2 : 11.0;
        const fh = isHex ? 8.6 : 7.6;
        metalPlate(ctx, -fw * 0.42, -fh * 0.5, fw, fh, lift > 0.15 ? '#8897a8' : '#728090', '#202832', '#070a0f', true);
        metalPlate(ctx, fw * 0.52, -fh * 0.44, 4.8, 2.7, '#e2e8f0', '#475569', '#090d14', false);
        metalPlate(ctx, fw * 0.52, fh * 0.44 - 2.7, 4.8, 2.7, '#e2e8f0', '#475569', '#090d14', false);
        rivets(ctx, [[0, 0]], 0.85);
        ctx.restore();

        // 2) Lower Tibia Chrome Hydraulic Piston Strut (Knee -> Foot)
        ctx.save();
        const tibLen = Math.hypot(footX - kneeX, footY - kneeY);
        const tibAng = Math.atan2(footY - kneeY, footX - kneeX);
        ctx.translate(kneeX, kneeY);
        ctx.rotate(tibAng);
        cylTube(ctx, 0, 0, tibLen, isHex ? 2.5 : 2.15, '#1e293b', '#94a3b8', '#f8fafc');
        metalPlate(ctx, tibLen * 0.16, -(isHex ? 3.5 : 3.0), tibLen * 0.52, isHex ? 7.0 : 6.0, '#627080', '#1e2630', '#070a0f', false);
        ctx.restore();

        // 3) Upper Armored Femur Strut (Hip -> Knee)
        ctx.save();
        const femLen = Math.hypot(kneeX - hipX, kneeY - hipY);
        const femAng = Math.atan2(kneeY - hipY, kneeX - hipX);
        ctx.translate(hipX, hipY);
        ctx.rotate(femAng);
        cylTube(ctx, 0, 0, femLen, isHex ? 2.8 : 2.4, '#0f172a', '#64748b', '#e2e8f0');
        metalPlate(ctx, femLen * 0.12, -(isHex ? 4.2 : 3.6), femLen * 0.68, isHex ? 8.4 : 7.2, '#738292', '#26303c', '#070a0f', true);
        ctx.restore();

        // 4) Articulated Spherical Hydraulic Knee Drum + Glowing Actuator Optic!
        const kr = (isHex ? 4.9 : 4.3) * (1 + lift * 0.10);
        const kg = ctx.createRadialGradient(kneeX - 1.2, kneeY - 1.2, 0.5, kneeX, kneeY, kr);
        kg.addColorStop(0, '#cbd5e1'); kg.addColorStop(0.55, '#334155'); kg.addColorStop(1, '#090d14');
        ctx.fillStyle = kg;
        ctx.beginPath(); ctx.arc(kneeX, kneeY, kr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 1; ctx.stroke();
        opticLens(ctx, kneeX, kneeY, isHex ? 1.75 : 1.5, '#ffffff', trimCol);
      }

      // Reinforced Octagonal / Hexagonal Under-Chassis Walker Pelvis Ring (no live shadowBlur!)
      const pr = isHex ? 16 : 14.5;
      const pPts = [];
      const pSides = isHex ? 6 : 8;
      for (let k = 0; k < pSides; k++) {
        const a = (k / pSides) * Math.PI * 2 + (isHex ? 0 : Math.PI / 8);
        pPts.push([Math.cos(a) * pr, Math.sin(a) * pr]);
      }
      sculptPlate(ctx, pPts, '#5a6878', '#222b36', '#0d1219', '#070a0f', false);
    }
    ctx.restore();

    // 4) Independent 360° Swiveling Upper Combat Torso with Realistic Stride Weight Sway & Vertical Mechanical Bob!
    ctx.save();
    if (!isHover && moveBlend > 0.05 && (m.jumpTimer || 0) <= 0 && (m.dashTimer || 0) <= 0) {
      const wp = m.walkPhase || 0;
      const la = m.legAngle || 0;
      const isBiped = legCount === 2;
      // Lateral weight shift toward planted support leg + forward stride drive micro-surge!
      const swayAmt = Math.sin(wp) * (isBiped ? 2.4 : 1.1) * moveBlend;
      const driveAmt = Math.abs(Math.cos(wp)) * (isBiped ? 1.4 : 0.7) * moveBlend;
      ctx.translate(
        Math.cos(la) * driveAmt - Math.sin(la) * swayAmt,
        Math.sin(la) * driveAmt + Math.cos(la) * swayAmt
      );
      // Realistic double-frequency vertical stride bob (lifts mid-step, settles on footplant!)
      const bobScale = 1 + Math.abs(Math.sin(wp)) * (isBiped ? 0.038 : 0.022) * moveBlend;
      ctx.scale(bobScale, bobScale);
    }
    ctx.rotate(m.aimAngle || 0);

    // Sniper Railgun / Railgun 16 / Quantum Gun / Tetra Rifle / EM Rifle Optical Laser Sight
    const isSniperW = (id) => id === 'railgun' || id === 'railgun16' || id === 'em_rifle' || id === 'quantum_gun' || id === 'tetra_rifle' || id === 'gauss_rifle' || id === 'rail_lance';
    if (showHudBar && (isSniperW(m.leftWeapon) || isSniperW(m.rightWeapon))) {
      ctx.strokeStyle = isBlue ? 'rgba(56, 242, 255, 0.30)' : 'rgba(244, 63, 94, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(540, 0); ctx.stroke();
    }

    // Active Jet Thruster Exhaust Plumes + Supersonic Mach Cone on Dash/Jump!
    if ((m.overdriveTimer || 0) > 0 || (m.predatorTimer || 0) > 0 || (m.dashTimer || 0) > 0 || (m.jumpTimer || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const isDash = (m.dashTimer || 0) > 0;
      const isJump = (m.jumpTimer || 0) > 0;
      const fl = isDash ? 68 : isJump ? 52 : 36;
      const cMid = (m.predatorTimer || 0) > 0 ? '#f97316' : isDash ? '#fde047' : isJump ? (m.mechId === 'lacewing' ? '#e879f9' : '#38f2ff') : '#fbbf24';
      const fg = ctx.createLinearGradient(-20, 0, -20 - fl, 0);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, cMid);
      fg.addColorStop(1, 'rgba(56, 242, 255, 0)');
      ctx.fillStyle = fg;
      const flick = Math.sin(elapsed * 45) * 4;
      ctx.beginPath();
      ctx.moveTo(-20, -11.5); ctx.lineTo(-20 - fl - flick, -6.5); ctx.lineTo(-20, -2.5);
      ctx.moveTo(-20, 2.5); ctx.lineTo(-20 - fl + flick, 6.5); ctx.lineTo(-20, 11.5);
      ctx.fill();
      // Supersonic Dash / Jump Mach Chevron Wave around nose!
      if (isDash || isJump) {
        ctx.strokeStyle = isDash ? 'rgba(253, 224, 71, 0.85)' : 'rgba(56, 242, 255, 0.78)';
        ctx.lineWidth = isDash ? 3.2 : 2.4;
        ctx.beginPath();
        ctx.moveTo(-14, -32); ctx.quadraticCurveTo(32, -16, 36, 0); ctx.quadraticCurveTo(32, 16, -14, 32);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Independently Drawn 3x Supersampled LEFT & RIGHT Dual-Arm Weapons (with live Upgrade Level visuals!)
    if (!m.hideWeapons) {
      drawArmWeapon(ctx, m.leftWeapon, -1, m.leftRecoil, isBlue, elapsed, m.leftLevel || 1);
      drawArmWeapon(ctx, m.rightWeapon, 1, m.rightRecoil, isBlue, elapsed, m.rightLevel || 1);
    }

    // Single Crisp 3x Supersampled Realistic Torso Draw (with active Custom Skin Finish!)
    const torsoSpr = getMechTorsoSprite(m.mechId, isBlue, m.skinId || 'default');
    ctx.drawImage(torsoSpr, -40, -40, 80, 80);

    // Custom Skin Special Live Surface Overlays (Cosmic / Magma / Neon / Toxic / Holo / Storm / Gold / Frost!)
    if (skinObj && skinObj.pattern === 'cosmic') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
      cg.addColorStop(0, 'rgba(192, 132, 252, 0.36)');
      cg.addColorStop(0.6, 'rgba(56, 242, 255, 0.22)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      for (let skp = 0; skp < 5; skp++) {
        const sa = elapsed * 2.2 + skp * 1.25;
        const sr = 14 + Math.sin(elapsed * 4 + skp) * 5;
        ctx.fillStyle = skp % 2 === 0 ? '#ffffff' : '#38f2ff';
        ctx.beginPath(); ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 1.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (skinObj && (skinObj.pattern === 'magma' || skinObj.pattern === 'neon' || skinObj.pattern === 'toxic')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = skinObj.trim;
      ctx.globalAlpha = 0.42 + 0.24 * Math.sin(elapsed * 6);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, 0); ctx.lineTo(12, -7); ctx.moveTo(-10, 8); ctx.lineTo(2, 2); ctx.lineTo(11, 8); ctx.stroke();
      ctx.restore();
    } else if (skinObj && skinObj.pattern === 'storm') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = Math.sin(elapsed * 22) > 0 ? '#38f2ff' : '#fde047';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.5;
      const ja = Math.sin(elapsed * 30) * 4;
      ctx.beginPath(); ctx.moveTo(-14, -7); ctx.lineTo(-2, ja); ctx.lineTo(13, 6); ctx.stroke();
      ctx.restore();
    } else if (skinObj && skinObj.pattern === 'holo') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const scanY = -14 + ((elapsed * 32) % 28);
      ctx.strokeStyle = Math.sin(elapsed * 5) > 0 ? '#38f2ff' : '#f472b6';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-16, scanY); ctx.lineTo(16, scanY); ctx.stroke();
      ctx.restore();
    } else if (skinObj && (skinObj.pattern === 'gold' || skinObj.pattern === 'frost')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sa = elapsed * 2.6;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(elapsed * 8);
      ctx.beginPath(); ctx.arc(Math.cos(sa) * 10, Math.sin(sa) * 10, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Hit-flash white impact shimmer
    if ((m.hitFlash || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Live Visor Subtle Soft Glow Halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const vg = ctx.createRadialGradient(13.5, 0, 1, 13.5, 0, 11);
    vg.addColorStop(0, isBlue ? 'rgba(120, 198, 232, 0.30)' : 'rgba(244, 114, 132, 0.34)');
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vg;
    ctx.beginPath(); ctx.arc(13.5, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Hex-Shimmer Energy Shields (Ares Curved Frontal vs Juggernaut/Bastion/Vortex/Titan-X 360° Dome!)
    if ((m.shieldHp || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const shCol = isBlue ? '56, 242, 255' : '248, 113, 113';
      if (m.shieldFullDome) {
        const sg = ctx.createRadialGradient(0, 0, 16, 0, 0, 41);
        sg.addColorStop(0, `rgba(${shCol}, 0.04)`);
        sg.addColorStop(0.80, `rgba(${shCol}, 0.28)`);
        sg.addColorStop(1, `rgba(${shCol}, 0.90)`);
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, 41, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(${shCol}, 0.96)`; ctx.lineWidth = 3.2; ctx.stroke();
        // Rotating hex-energy orbital segments around dome
        ctx.save();
        ctx.rotate(elapsed * 2.2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.arc(0, 0, 36.5, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        ctx.strokeStyle = `rgba(${shCol}, 0.98)`; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(4, 0, 39, -1.12, 1.12); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(4, 0, 39, -1.04, 1.04); ctx.stroke();
        ctx.strokeStyle = `rgba(${shCol}, 0.36)`; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.arc(4, 0, 39, -1.12, 1.12); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Rich Active Buff & Status Auras (Predator Drive, Phase Cloak, Overdrive, Hunter's Mark, Stun, Slow!)
    if ((m.predatorTimer || 0) > 0 || (m.overdriveTimer || 0) > 0 || (m.phaseTimer || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const aCol = (m.predatorTimer || 0) > 0 ? '#fb923c' : (m.phaseTimer || 0) > 0 ? '#c084fc' : '#facc15';
      const ag = ctx.createRadialGradient(0, 0, 14, 0, 0, def.radius + 18);
      ag.addColorStop(0, 'rgba(0,0,0,0)');
      ag.addColorStop(0.7, aCol + '44');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = aCol;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 11, -elapsed * 5, -elapsed * 5 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if ((m.markedTimer || 0) > 0) {
      // Orion Rotating Holographic Hunter's Mark Crosshair!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(elapsed * 3.2);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 12, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (def.radius + 5), Math.sin(a) * (def.radius + 5));
        ctx.lineTo(Math.cos(a) * (def.radius + 19), Math.sin(a) * (def.radius + 19));
        ctx.stroke();
      }
      ctx.restore();
    }

    if ((m.stunTimer || 0) > 0 || (m.slowTimer || 0) > 0 || (m.overheatTimer || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sCol = (m.stunTimer || 0) > 0 ? '#c084fc' : (m.overheatTimer || 0) > 0 ? '#fb923c' : '#7dd3fc';
      ctx.strokeStyle = sCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 7, elapsed * 10, elapsed * 10 + 2.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, def.radius + 7, elapsed * 10 + Math.PI, elapsed * 10 + Math.PI + 2.0); ctx.stroke();
      // Crackling EMP spark arcs when Stunned!
      if ((m.stunTimer || 0) > 0) {
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1.8;
        const a1 = (elapsed * 17) % (Math.PI * 2);
        const a2 = a1 + 1.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a1) * (def.radius - 4), Math.sin(a1) * (def.radius - 4));
        ctx.lineTo(Math.cos((a1 + a2) * 0.5) * (def.radius + 14), Math.sin((a1 + a2) * 0.5) * (def.radius + 14));
        ctx.lineTo(Math.cos(a2) * (def.radius - 4), Math.sin(a2) * (def.radius - 4));
        ctx.stroke();
      }
      ctx.restore();
    }

    if ((m.healAuraTimer || 0) > 0 || (m.overchargeTimer || 0) > 0) {
      const isHeal = (m.healAuraTimer || 0) > 0;
      const rgb = isHeal ? '74, 222, 128' : '250, 204, 21';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(0, 0, 20, 0, 0, 215);
      fg.addColorStop(0, `rgba(${rgb}, 0.04)`);
      fg.addColorStop(0.75, `rgba(${rgb}, 0.14)`);
      fg.addColorStop(1, `rgba(${rgb}, 0.34)`);
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, 0, 215, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${rgb}, 0.85)`;
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]);
      ctx.beginPath(); ctx.arc(0, 0, 215, elapsed * 1.5, elapsed * 1.5 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Orbiting '+' Repair Crosses OR '▲' Overcharge Chevrons around field perimeter!
      ctx.fillStyle = `rgba(${rgb}, 0.92)`;
      ctx.font = '900 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let k = 0; k < 6; k++) {
        const oa = elapsed * 1.1 + (k / 6) * Math.PI * 2;
        const ox = Math.cos(oa) * 165;
        const oy = Math.sin(oa) * 165 - ((elapsed * 26 + k * 19) % 18);
        ctx.fillText(isHeal ? '+' : '▲', ox, oy);
      }
      ctx.restore();
    }

    ctx.restore();

    if (showHudBar) {
      ctx.save();
      ctx.translate(m.x, m.y - def.radius - 23);
      const bw = 50;
      ctx.fillStyle = 'rgba(5, 8, 14, 0.86)';
      ctx.fillRect(-bw * 0.5 - 1, -1, bw + 2, 7);
      const hpPct = clamp(m.hp / m.maxHp, 0, 1);
      ctx.fillStyle = isPlayer ? '#4ade80' : m.isRemotePlayer ? (isBlue ? '#38f2ff' : '#fb923c') : isBlue ? '#38bdf8' : '#ef4444';
      ctx.fillRect(-bw * 0.5, 0, bw * hpPct, 5);
      if ((m.shieldHp || 0) > 0) {
        const shPct = clamp(m.shieldHp / 420, 0, 1);
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(-bw * 0.5, -4, bw * shPct, 2.8);
      }
      ctx.fillStyle = (isPlayer || m.isRemotePlayer) ? '#fef08a' : isBlue ? '#bae6fd' : '#fecaca';
      ctx.font = m.isRemotePlayer ? '900 10.5px "Segoe UI", sans-serif' : '800 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isPlayer ? `${m.callsign || 'YOU'} (${def.name})` : m.isRemotePlayer ? `★ ${m.callsign} (${def.name})` : m.callsign, 0, -7);

      // Mode-specific Overhead Badges: Gem Grab Gems (◆) & Showdown Power Cubes (⚡)!
      if ((m.gems || 0) > 0) {
        ctx.fillStyle = 'rgba(88, 28, 135, 0.92)';
        ctx.fillRect(-18, -32, 36, 14);
        ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.2; ctx.strokeRect(-18, -32, 36, 14);
        ctx.fillStyle = '#f5d0fe';
        ctx.font = '900 10px "Segoe UI", sans-serif';
        ctx.fillText(`◆ ${m.gems}`, 0, -21.5);
      } else if ((m.powerCubes || 0) > 0) {
        ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
        ctx.fillRect(-18, -32, 36, 14);
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.2; ctx.strokeRect(-18, -32, 36, 14);
        ctx.fillStyle = '#bef264';
        ctx.font = '900 10px "Segoe UI", sans-serif';
        ctx.fillText(`⚡ ${m.powerCubes}`, 0, -21.5);
      }
      ctx.restore();
    }
  }

  function drawLockReticle(ctx, target, lockPct, elapsed) {
    if (!target || !target.alive) return;
    ctx.save();
    ctx.translate(target.x, target.y);
    const locked = lockPct >= 1;
    const r = 38 - lockPct * 9;
    ctx.rotate(elapsed * (locked ? 2.8 : 1.2));
    ctx.strokeStyle = locked ? '#ef4444' : '#fbbf24';
    ctx.lineWidth = locked ? 3.2 : 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      ctx.beginPath(); ctx.arc(0, 0, r, a - 0.35, a + 0.35); ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // PHOTO-REALISTIC INDUSTRIAL MECH HANGAR BAY (With Wet-Floor Reflections & Gantries!)
  // =========================================================================
  function drawHangarStage(ctx, w, h, deck, activeSlot, mechRanks, elapsed, weaponLevels, baySkins) {
    ctx.save();
    // Calm, Matte Studio Charcoal-Slate Backdrop (Easy on the Eyes!)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#101620');
    bg.addColorStop(0.48, '#161f2d');
    bg.addColorStop(0.74, '#1b2535');
    bg.addColorStop(1, '#121924');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle matte steel bay wall ribs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
    ctx.lineWidth = 1.4;
    for (let gx = 0; gx < w; gx += 88) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h * 0.72); ctx.stroke();
    }
    for (let gy = 48; gy < h * 0.72; gy += 54) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Overhead matte gantry girder with gentle accent trim
    metalPlate(ctx, 0, 0, w, 12, '#344152', '#17202c', '#0b1017', false);
    ctx.fillStyle = 'rgba(125, 178, 212, 0.24)';
    ctx.fillRect(0, 12, w, 1.5);

    // Soft subtle horizon line separating wall & matte studio floor
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillRect(0, h * 0.72, w, 1.5);

    const spacing = Math.min(340, w / 3.12);
    const cx0 = w * 0.5;
    const cy = h * 0.52;

    for (let i = 0; i < 3; i++) {
      const sl = deck[i];
      if (!sl) continue;
      const bx = cx0 + (i - 1) * spacing;
      const isSelected = i === activeSlot;
      const def = MECH_DEFS[sl.mechId] || MECH_DEFS.lancer;
      const lw = WEAPON_DEFS[sl.leftWeapon] || WEAPON_DEFS.autocannon;
      const rw = WEAPON_DEFS[sl.rightWeapon] || WEAPON_DEFS.autocannon;

      // Subtle Maintenance Gantry Pillars behind each Bay
      metalPlate(ctx, bx - 108, 13, 15, h * 0.65, '#2b3646', '#161e29', '#0c1118', true);
      metalPlate(ctx, bx + 93, 13, 15, h * 0.65, '#2b3646', '#161e29', '#0c1118', true);

      // Gentle Neutral Studio Softbox Spotlight (No Harsh Neon Glare!)
      ctx.save();
      const spot = ctx.createLinearGradient(bx, 12, bx, cy + 90);
      spot.addColorStop(0, isSelected ? 'rgba(162, 198, 224, 0.14)' : 'rgba(148, 163, 184, 0.05)');
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.moveTo(bx - 30, 12); ctx.lineTo(bx + 30, 12);
      ctx.lineTo(bx + 140, cy + 90); ctx.lineTo(bx - 140, cy + 90);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Soft Matte Ceiling Light Strip
      ctx.fillStyle = isSelected ? '#b8d4e8' : '#4b596b';
      ctx.fillRect(bx - 26, 10, 52, 4);

      // Soft Floor Reflection beneath Turntable
      const padR = isSelected ? 94 : 78;
      const refl = ctx.createRadialGradient(bx, cy + padR * 0.85, 8, bx, cy + padR * 0.85, padR * 1.1);
      refl.addColorStop(0, isSelected ? 'rgba(130, 178, 212, 0.14)' : 'rgba(148, 163, 184, 0.06)');
      refl.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = refl;
      ctx.beginPath(); ctx.ellipse(bx, cy + padR * 0.85, padR * 1.08, padR * 0.34, 0, 0, Math.PI * 2); ctx.fill();

      // Matte Steel Armored Turntable Pedestal
      const pg = ctx.createRadialGradient(bx - 20, cy - 20, 10, bx, cy, padR);
      pg.addColorStop(0, '#3a4758');
      pg.addColorStop(0.72, '#1e2734');
      pg.addColorStop(1, '#121923');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(bx, cy, padR, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = isSelected ? '#7cb8db' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = isSelected ? 2.6 : 1.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bx, cy, padR * 0.68, 0, Math.PI * 2); ctx.stroke();

      // Live Articulated High-Detail Mech Model standing on the Turntable!
      const idleAim = -Math.PI * 0.5 + Math.sin(elapsed * 0.75 + i * 2.1) * 0.36;
      const lLv = (weaponLevels && weaponLevels[sl.leftWeapon]) || 1;
      const rLv = (weaponLevels && weaponLevels[sl.rightWeapon]) || 1;
      const previewMech = {
        mechId: sl.mechId, team: 'blue', alive: true,
        skinId: (baySkins && baySkins[i]) || 'default',
        x: bx, y: cy, vx: 0, vy: 0,
        legAngle: -Math.PI * 0.5, aimAngle: idleAim, walkPhase: 0,
        leftWeapon: sl.leftWeapon, rightWeapon: sl.rightWeapon,
        leftLevel: lLv, rightLevel: rLv,
        leftRecoil: 0, rightRecoil: 0,
        shieldHp: 0,
        shieldFullDome: false,
      };
      drawArenaMech(ctx, previewMech, elapsed, false, isSelected ? 1.92 : 1.48, false);

      ctx.fillStyle = isSelected ? '#9ecae6' : '#8091a7';
      ctx.font = '800 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`HANGAR BAY 0${i + 1}${isSelected ? ' • ACTIVE' : ''}`, bx, 30);

      ctx.fillStyle = '#e8eef5';
      ctx.font = `900 ${isSelected ? 15.5 : 13.5}px "Segoe UI", sans-serif`;
      ctx.fillText(`${def.name.toUpperCase()}  (Lv ${mechRanks[sl.mechId] || 1})`, bx, cy + padR + 22);

      ctx.fillStyle = '#d6c294';
      ctx.font = '700 11.5px "Segoe UI", sans-serif';
      ctx.fillText(`L: ${lw.short} Lv${lLv}  •  R: ${rw.short} Lv${rLv}`, bx, cy + padR + 40);
    }

    ctx.restore();
  }

  // ---- Cached High-Res Thumbnail Data URLs for Hangar Cards (Mechs, Weapons & Arenas!) ----
  const THUMB_CACHE = new Map();

  function getMechThumbDataURL(mechId, skinId = 'default') {
    const key = 'M_' + mechId + '_' + (skinId || 'default');
    if (THUMB_CACHE.has(key)) return THUMB_CACHE.get(key);
    const def = MECH_DEFS[mechId] || MECH_DEFS.lancer;
    const S = 148;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    const bg = ctx.createRadialGradient(S * 0.5, S * 0.45, 8, S * 0.5, S * 0.5, S * 0.62);
    bg.addColorStop(0, '#1b2b3f');
    bg.addColorStop(1, '#09101a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Subtle illuminated hangar turntable ring inside thumbnail
    ctx.strokeStyle = 'rgba(56, 242, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(S * 0.5, S * 0.52, S * 0.41, 0, Math.PI * 2); ctx.stroke();

    // Scale nicely so Hover, 2-leg, 4-leg, and 6-leg chassis all fit cleanly inside the frame!
    const fitScale = def.hover ? (1.42 * (22 / def.radius)) : (def.legs || 2) >= 4 ? (1.26 * (22 / def.radius)) : (1.52 * (21 / def.radius));
    const preview = {
      mechId, team: 'blue', alive: true, hideWeapons: true, skinId: skinId || 'default',
      x: S * 0.5, y: S * 0.52, vx: 0, vy: 0,
      legAngle: -Math.PI * 0.5, aimAngle: -Math.PI * 0.5, walkPhase: 0,
      leftWeapon: 'autocannon', rightWeapon: 'autocannon',
      leftLevel: 1, rightLevel: 1, leftRecoil: 0, rightRecoil: 0,
    };
    drawArenaMech(ctx, preview, 0, false, fitScale, false);

    const url = c.toDataURL('image/png');
    THUMB_CACHE.set(key, url);
    return url;
  }

  function getWeaponThumbDataURL(weaponId, level = 1) {
    const rawLv = clamp(level || 1, 1, 20);
    const vTier = getWeaponVisualTier(rawLv);
    const key = 'W_' + weaponId + '_V' + vTier + (rawLv >= 20 ? '_MAX' : '');
    if (THUMB_CACHE.has(key)) return THUMB_CACHE.get(key);
    const w = WEAPON_DEFS[weaponId] || WEAPON_DEFS.autocannon;
    const S = 148;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    const bg = ctx.createRadialGradient(S * 0.5, S * 0.5, 6, S * 0.5, S * 0.5, S * 0.62);
    bg.addColorStop(0, rawLv >= 20 ? '#381952' : vTier >= 5 ? '#3b2b10' : vTier >= 4 ? '#153042' : '#1b2a3d');
    bg.addColorStop(1, '#09101a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Subtle colored weapon glow behind sprite
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = rawLv >= 20 ? '#c084fc' : vTier >= 5 ? '#fde047' : w.color;
    ctx.beginPath(); ctx.arc(S * 0.5, S * 0.5, 42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const spr = getWeaponSprite(weaponId, true, rawLv);
    ctx.save();
    ctx.translate(S * 0.44, S * 0.54);
    ctx.rotate(-0.34);
    ctx.scale(2.15, 2.15);
    ctx.drawImage(spr, -16, -16, 64, 32);
    ctx.restore();

    const url = c.toDataURL('image/png');
    THUMB_CACHE.set(key, url);
    return url;
  }

  function getArenaThumbDataURL(mapObj) {
    if (!mapObj) return '';
    const key = 'A_' + mapObj.id;
    if (THUMB_CACHE.has(key)) return THUMB_CACHE.get(key);
    const W = 156, H = 104;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const sx = W / mapObj.width, sy = H / mapObj.height;

    ctx.fillStyle = mapObj.floorB;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = mapObj.accentCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Cover walls
    ctx.fillStyle = mapObj.wallTop;
    for (const w of mapObj.walls) {
      ctx.fillRect(w.x * sx, w.y * sy, Math.max(2, w.w * sx), Math.max(2, w.h * sy));
    }
    // Interactive terminals
    for (const t of (mapObj.terminals || [])) {
      ctx.fillStyle = t.kind === 'drone' ? '#38f2ff' : t.kind === 'overcharge' ? '#facc15' : t.kind === 'shield' ? '#60a5fa' : '#fb7185';
      ctx.beginPath(); ctx.arc(t.x * sx, t.y * sy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // 3 Beacons
    for (const b of mapObj.beacons) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(b.x * sx, b.y * sy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.id, b.x * sx, b.y * sy + 0.5);
    }

    const url = c.toDataURL('image/png');
    THUMB_CACHE.set(key, url);
    return url;
  }

  // =========================================================================
  // STYLIZED WEAPON PROJECTILES, MUZZLE FLASHES & EPIC SPECIAL ATTACK VFX!
  // =========================================================================
  function drawProjectile(ctx, pr, elapsed) {
    const k = pr.kind || 'kinetic';
    const ang = Math.atan2(pr.vy, pr.vx);
    const col = pr.color || '#38f2ff';
    const r = pr.radius || 4;
    const stepDist = Math.hypot(pr.x - pr.prevX, pr.y - pr.prevY);

    // 1. SPINNING SAWBLADES & MAGNETIC CHAKRAM DISCS (Sawblade Pod, Shred-Shot)
    if (k === 'disc' || k === 'ripper') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(elapsed * (k === 'ripper' ? 32 : 24));
      const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.5);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.45, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2); ctx.fill();
      if (k === 'ripper') {
        // Aggressive serrated circular-saw blade!
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const teeth = 10;
        for (let t = 0; t < teeth; t++) {
          const a1 = (t / teeth) * Math.PI * 2;
          const a2 = a1 + 0.24;
          const a3 = a1 + (Math.PI * 2) / teeth;
          if (t === 0) ctx.moveTo(Math.cos(a1) * r * 1.05, Math.sin(a1) * r * 1.05);
          ctx.lineTo(Math.cos(a2) * r * 2.05, Math.sin(a2) * r * 2.05);
          ctx.lineTo(Math.cos(a3) * r * 1.05, Math.sin(a3) * r * 1.05);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2); ctx.fill();
      } else {
        // Sleek glowing magnetic energy chakram ring!
        ctx.strokeStyle = col; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        for (let t = 0; t < 4; t++) {
          const a1 = (t / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.75, a1, a1 + 0.65);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    // 2. BOOMERANG CRESCENT ENERGY SCYTHES (Revoker / Boomerang Arc)
    if (k === 'revoker') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang + Math.sin(elapsed * 28 + pr.x * 0.04) * 0.55);
      const R = r * 2.35;
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 1.35);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.35, 0, Math.PI * 2); ctx.fill();
      // Swept glowing crescent blade!
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, R, -1.25, 1.25, false);
      ctx.arc(-R * 0.42, 0, R * 0.88, 1.05, -1.05, true);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.94, -1.1, 1.1, false);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 3. GUIDED / HOMING SMART MISSILES (Sky-Seeker, Frost-Seeker, Spiral Swarm, Twin-Sting, Smart-Lock, Venom-Pod, Tail)
    if (k === 'missile' || k === 'cryo' || k === 'helix' || k === 'gemini' || k === 'savant' || k === 'scorpion_rack' || k === 'tail') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(15, r * 2.85);
      const w = Math.max(2.9, r * 0.56);
      // Wavy sinuous smart-homing contrail ribbon!
      const tailLen = len * 1.65;
      const phase = elapsed * 36 + (pr.x + pr.y) * 0.08;
      ctx.strokeStyle = col;
      ctx.lineWidth = w * 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      for (let s = 1; s <= 5; s++) {
        const f = s / 5;
        const wy = Math.sin(phase - f * 5.2) * (w * 1.15 * f);
        ctx.lineTo(-len * 0.42 - tailLen * f, wy);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = w * 0.45;
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      ctx.lineTo(-len * 0.42 - tailLen * 0.42, Math.sin(phase - 1.8) * w * 0.45);
      ctx.stroke();
      // Swept rear delta fins + forward canard steering fins!
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-len * 0.46, -w * 2.1); ctx.lineTo(-len * 0.05, -w * 0.55); ctx.lineTo(-len * 0.46, -w * 0.45);
      ctx.moveTo(-len * 0.46, w * 2.1); ctx.lineTo(-len * 0.05, w * 0.55); ctx.lineTo(-len * 0.46, w * 0.45);
      // Forward steering canards
      ctx.moveTo(len * 0.16, -w * 1.35); ctx.lineTo(len * 0.34, -w * 0.45); ctx.lineTo(len * 0.16, -w * 0.45);
      ctx.moveTo(len * 0.16, w * 1.35); ctx.lineTo(len * 0.34, w * 0.45); ctx.lineTo(len * 0.16, w * 0.45);
      ctx.fill();
      // Sleek needle fuselage
      ctx.fillStyle = k === 'cryo' ? '#e0f2fe' : k === 'scorpion_rack' ? '#1e293b' : '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(len * 0.72, 0);
      ctx.lineTo(len * 0.24, -w * 0.92);
      ctx.lineTo(-len * 0.46, -w * 0.72);
      ctx.lineTo(-len * 0.46, w * 0.72);
      ctx.lineTo(len * 0.24, w * 0.92);
      ctx.closePath(); ctx.fill();
      // Glowing telemetry band + pulsing target-lock nose sensor eye!
      ctx.fillStyle = col;
      ctx.fillRect(-len * 0.08, -w * 0.85, len * 0.18, w * 1.7);
      const blink = 0.55 + 0.45 * Math.sin(elapsed * 30);
      ctx.fillStyle = blink > 0.7 ? '#ffffff' : col;
      ctx.beginPath(); ctx.arc(len * 0.52, 0, w * 0.65, 0, Math.PI * 2); ctx.fill();
      // Holographic lock ring on Savant / Frost diamond aura on Cryo
      if (k === 'savant') {
        ctx.strokeStyle = '#38f2ff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(len * 0.08, 0, w * 0.7, w * 2.1, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (k === 'cryo') {
        ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(len * 0.78, 0); ctx.lineTo(len * 0.25, -w * 1.5); ctx.lineTo(len * 0.25, w * 1.5); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 4. DUMBFIRE HEAVY ROCKETS / SALVO MISSILES (Salvo Pod, Thunder Salvo, Shock Rocket, Glacier Lobber)
    if (k === 'rpg' || k === 'storm' || k === 'voltaic' || k === 'cryo_rpg') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(14, r * 2.45);
      const w = Math.max(4.0, r * 0.74);
      // Roaring multi-layered rocket exhaust cone!
      const fLen = len * (1.35 + 0.4 * Math.sin(elapsed * 60 + pr.x));
      const fg = ctx.createLinearGradient(-len * 0.42, 0, -len * 0.42 - fLen, 0);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.28, k === 'cryo_rpg' ? '#bae6fd' : '#fde047');
      fg.addColorStop(0.68, col);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, -w * 1.05);
      ctx.lineTo(-len * 0.42 - fLen, 0);
      ctx.lineTo(-len * 0.42, w * 1.05);
      ctx.closePath(); ctx.fill();
      // Chunky boxy stabilizer fins
      ctx.fillStyle = '#475569';
      ctx.fillRect(-len * 0.48, -w * 1.75, len * 0.34, w * 3.5);
      // Thick steel rocket tube
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-len * 0.44, -w * 0.88, len * 0.68, w * 1.76);
      // Bold hazard band stripe
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-len * 0.08, -w * 0.88, len * 0.14, w * 1.76);
      // Bulbous colored high-explosive warhead cone
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(len * 0.68, 0);
      ctx.quadraticCurveTo(len * 0.45, -w * 1.05, len * 0.22, -w * 0.95);
      ctx.lineTo(len * 0.22, w * 0.95);
      ctx.quadraticCurveTo(len * 0.45, w * 1.05, len * 0.68, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(len * 0.44, 0, w * 0.42, 0, Math.PI * 2); ctx.fill();
      // Elemental flair for Shock Rocket / Thunder Salvo / Glacier Lobber
      if (k === 'voltaic') {
        ctx.strokeStyle = '#f5d0fe'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-len * 0.3, -w * 1.3); ctx.lineTo(0, w * 1.3); ctx.lineTo(len * 0.35, -w * 1.1);
        ctx.stroke();
      } else if (k === 'storm') {
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(-len * 0.32, -w * 1.5, len * 0.36, w * 0.45);
        ctx.fillRect(-len * 0.32, w * 1.05, len * 0.36, w * 0.45);
      }
      ctx.restore();
      return;
    }

    // 5. LOBBED PLASMA GRENADES (Blast Lobber)
    if (k === 'nade') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.1);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(elapsed * 14 + pr.x * 0.03);
      // Armored spherical ribbed grenade body
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Glowing equatorial blast band + fuse cap
      ctx.fillStyle = col;
      ctx.fillRect(-r * 1.15, -r * 0.32, r * 2.3, r * 0.64);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-r * 0.38, -r * 1.48, r * 0.76, r * 0.42);
      ctx.fillStyle = Math.sin(elapsed * 32) > 0 ? '#ffffff' : '#ef4444';
      ctx.beginPath(); ctx.arc(0, -r * 1.48, r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 6. HEAVY ARTILLERY MORTARS, METEOR BOMBS & SIEGE SHELLS (Sky-Howitzer, Comet Artillery, Apex Siege, Quad Cannon)
    if (k === 'mortar' || k === 'meteor' || k === 'titan' || k === 'quad') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const isSiege = k === 'titan' || k === 'quad';
      const len = Math.max(18, r * 2.5);
      const w = Math.max(6.2, r * 0.92);
      // Fiery comet / shock-aura wake
      const fLen = len * (1.5 + 0.3 * Math.sin(elapsed * 45));
      const fg = ctx.createLinearGradient(len * 0.2, 0, -fLen, 0);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.25, '#fde047');
      fg.addColorStop(0.62, col);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(len * 0.1, -w * 1.35);
      ctx.lineTo(-fLen, 0);
      ctx.lineTo(len * 0.1, w * 1.35);
      ctx.closePath(); ctx.fill();
      // Stubby tail stabilizer ring + heavy teardrop bomb casing
      ctx.fillStyle = '#334155';
      ctx.fillRect(-len * 0.62, -w * 1.15, len * 0.26, w * 2.3);
      ctx.fillStyle = isSiege ? '#1e293b' : '#27303f';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(len * 0.65, 0);
      ctx.quadraticCurveTo(len * 0.42, -w * 1.18, -len * 0.15, -w * 0.95);
      ctx.lineTo(-len * 0.5, -w * 0.55);
      ctx.lineTo(-len * 0.5, w * 0.55);
      ctx.lineTo(-len * 0.15, w * 0.95);
      ctx.quadraticCurveTo(len * 0.42, w * 1.18, len * 0.65, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Glowing molten payload core + bow shock cone on siege shells
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(len * 0.15, 0, w * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(len * 0.24, 0, w * 0.28, 0, Math.PI * 2); ctx.fill();
      if (isSiege) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(len * 0.35, 0, w * 1.25, -0.95, 0.95); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 7. COLOSSAL PLASMA DISRUPTOR ORBS (Orb-Breaker)
    if (k === 'disruptor') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.38, col);
      g.addColorStop(0.75, 'rgba(168,85,247,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2); ctx.fill();
      // Twin counter-rotating tilted plasma halos
      ctx.strokeStyle = '#f5d0fe'; ctx.lineWidth = 2.0;
      ctx.save(); ctx.rotate(elapsed * 9);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.rotate(-elapsed * 11 + 1.1);
      ctx.strokeStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 8. ARMED HEXAGONAL ENERGY MINE PODS (Sticky-Mine Gun)
    if (k === 'podgun') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(elapsed * 12);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.2);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
      // 3 protruding metallic prongs
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const pa = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(pa) * r * 1.75, Math.sin(pa) * r * 1.75);
        ctx.stroke();
      }
      // Hexagonal armored pod body
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ha = (i / 6) * Math.PI * 2;
        const hx = Math.cos(ha) * r * 1.15, hy = Math.sin(ha) * r * 1.15;
        if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Math.sin(elapsed * 28) > 0 ? '#ffffff' : col;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 9. GRAVITY SINGULARITY BLACK-HOLE ORBS (Crush Beam)
    if (k === 'graviton') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.9);
      g.addColorStop(0, '#090212');
      g.addColorStop(0.45, '#581c87');
      g.addColorStop(0.72, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 1.6;
      for (let z = 0; z < 3; z++) {
        const za = -elapsed * 18 + z * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.55, za, za + 1.1);
        ctx.stroke();
      }
      ctx.fillStyle = '#05010a';
      ctx.strokeStyle = '#f3e8ff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }

    // 10. JAGGED CHAIN-LIGHTNING BOLTS (Tesla Whip)
    if (k === 'arc') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(26, stepDist * 1.25);
      const seed = Math.floor(elapsed * 35) + pr.x * 0.13;
      const pts = [[r * 1.4, 0]];
      for (let i = 1; i <= 4; i++) {
        const px = r * 1.4 - (len * i) / 4;
        const py = Math.sin(seed * 3.1 + i * 2.7) * r * 1.65;
        pts.push([px, py]);
      }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = col; ctx.lineWidth = r * 1.3;
      ctx.beginPath(); pts.forEach(([x, y], idx) => idx ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.48;
      ctx.beginPath(); pts.forEach(([x, y], idx) => idx ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.restore();
      return;
    }

    // 11. SNIPER / RAILGUN / GAUSS / ION HYPER-VELOCITY LANCES (Piercer Rail, Mag-Sniper, Hyper-Rail, Phase Sniper, Quad-Burst, Coil Sniper, Nova-Lance, Ion Pod)
    if (pr.pierce || k === 'rail' || k === 'rail16' || k === 'em' || k === 'quantum' || k === 'tetra' || k === 'gauss' || k === 'raillance' || k === 'ion') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(42, stepDist * 1.45);
      const lg = ctx.createLinearGradient(14, 0, -len, 0);
      lg.addColorStop(0, '#ffffff');
      lg.addColorStop(0.22, col);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(15, 0); ctx.lineTo(-len * 0.16, -r * 1.15); ctx.lineTo(-len, 0); ctx.lineTo(-len * 0.16, r * 1.15);
      ctx.closePath(); ctx.fill();
      // Razor-sharp white-hot core lance
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(-len * 0.55, -r * 0.36); ctx.lineTo(-len * 0.85, 0); ctx.lineTo(-len * 0.55, r * 0.36);
      ctx.closePath(); ctx.fill();
      // Twin perpendicular Mach shock-rings along wake!
      ctx.strokeStyle = col; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.ellipse(-4, 0, 2.8, r * 1.85, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.ellipse(-18, 0, 2.2, r * 1.35, 0, 0, Math.PI * 2); ctx.stroke();
      // Electromagnetic sine-coil helix on Mag-Sniper & Coil Sniper
      if (k === 'em' || k === 'gauss') {
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let s = 0; s <= 6; s++) {
          const sx = 6 - (len * 0.75 * s) / 6;
          const sy = Math.sin(s * 2.1 + elapsed * 32) * r * 1.1;
          if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 12. CONTINUOUS THERMAL & CRYO LASER BEAMS (Heat Ray, Freeze Ray)
    if (k === 'beam' || k === 'stasis') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(30, stepDist * 1.35);
      const bg = ctx.createLinearGradient(r * 2, 0, -len, 0);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.3, col);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(-len, -r * 0.85, len + r * 2, r * 1.7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-len * 0.8, -r * 0.34, len * 0.8 + r * 1.8, r * 0.68);
      if (k === 'stasis') {
        // Sparkling diamond frost crystals flanking cryo beam
        ctx.fillStyle = '#e0f2fe';
        const d = r * 1.35;
        ctx.beginPath(); ctx.moveTo(0, -d); ctx.lineTo(3, -d - 3); ctx.lineTo(6, -d); ctx.lineTo(3, -d + 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-10, d); ctx.lineTo(-7, d - 3); ctx.lineTo(-4, d); ctx.lineTo(-7, d + 3); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      return;
    }

    // 13. PLASMA & SOLAR FUSION BOLTS (Ion Blaster, Star-Core Cannon)
    if (k === 'plasma' || k === 'fusion') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(20, r * 4.2);
      const g = ctx.createLinearGradient(r * 1.8, 0, -len, 0);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(r * 0.6, 0, r * 1.25, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(-len, 0);
      ctx.closePath(); ctx.fill();
      // Orbiting concentric plasma pulse rings
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(-r * 0.6, 0, r * 0.45, r * 1.35, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(r * 0.65, 0, r * 0.68, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 14. MINIGUN & CHAINGUN ROTARY BULLETS (Rotary Shredder, Gatling-X)
    if (k === 'minigun' || k === 'chaingun') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const tLen = Math.max(20, stepDist * 1.35);
      // Narrow razor-fast tracer streak
      const tg = ctx.createLinearGradient(4, 0, -tLen, 0);
      tg.addColorStop(0, '#ffffff');
      tg.addColorStop(0.22, col);
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = tg;
      ctx.lineWidth = Math.max(2.0, r * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-tLen, 0); ctx.stroke();
      // Crisp pointed brass/steel minigun bullet slug!
      const bw = Math.max(2.1, r * 0.58);
      ctx.fillStyle = k === 'minigun' ? '#eab308' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(8.5, 0);
      ctx.lineTo(3.5, -bw);
      ctx.lineTo(-3.5, -bw);
      ctx.lineTo(-3.5, bw);
      ctx.lineTo(3.5, bw);
      ctx.closePath(); ctx.fill();
      // Incandescent bullet tip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(4.5, -bw * 0.65); ctx.lineTo(4.5, bw * 0.65); ctx.closePath(); ctx.fill();
      ctx.restore();
      return;
    }

    // 15. CLOSE-QUARTERS SCATTER AMMO (Shotgun Buckshot, Flak Shards, Ember Magma, Flechettes, Volt Pellets)
    if (k === 'shotgun' || k === 'frag' || k === 'ember' || k === 'repeater' || k === 'stormbreaker') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      if (k === 'frag') {
        // Spinning jagged metallic shrapnel shard!
        ctx.rotate(elapsed * 22 + pr.x);
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = col; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * 1.9, 0); ctx.lineTo(-r * 0.9, -r * 1.4); ctx.lineTo(-r * 1.5, r * 0.5); ctx.lineTo(0, r * 1.3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (k === 'repeater') {
        // Needle-thin aerodynamic cyan flechette dart with micro-fins!
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(r * 3.2, 0); ctx.lineTo(-r * 1.6, -r * 0.5); ctx.lineTo(-r * 2.8, -r * 1.25);
        ctx.lineTo(-r * 2.1, 0);
        ctx.lineTo(-r * 2.8, r * 1.25); ctx.lineTo(-r * 1.6, r * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-r * 0.4, -r * 0.25, r * 2.8, r * 0.5);
      } else if (k === 'ember') {
        // Dripping molten magma globule!
        const eg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r * 2.2);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.38, '#fb923c');
        eg.addColorStop(0.75, '#dc2626');
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.ellipse(-r * 0.4, 0, r * 2.2, r * 1.4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (k === 'stormbreaker') {
        // Electric-charged volt pellet with snapping mini-arcs!
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
        const j = Math.sin(elapsed * 45 + pr.x) * r * 1.6;
        ctx.beginPath(); ctx.moveTo(-r * 2.4, -j * 0.6); ctx.lineTo(-r * 0.8, j * 0.5); ctx.lineTo(r * 1.2, 0); ctx.stroke();
      } else {
        // Hot brass shotgun buckshot sphere + short fiery cone wake!
        const sg = ctx.createLinearGradient(r, 0, -r * 3.6, 0);
        sg.addColorStop(0, col);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(-r * 3.6, 0); ctx.lineTo(0, r * 0.9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.2, r * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    // 16. PULSE LASER BOLTS (Rapid Laser)
    if (k === 'pulse') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      const len = Math.max(18, r * 5.0);
      ctx.fillStyle = col;
      ctx.fillRect(-len * 0.65, -r * 0.85, len, r * 1.7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-len * 0.55, -r * 0.36, len * 0.88, r * 0.72);
      ctx.strokeStyle = col; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, -r * 1.45); ctx.lineTo(len * 0.25, -r * 1.45);
      ctx.moveTo(-len * 0.45, r * 1.45); ctx.lineTo(len * 0.25, r * 1.45);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 17. ASSAULT RIFLE / CARBINE / BURST / VENOM / MELTDOWN ROUNDS (Twin Vulcan, Rifle-X, Counter-Blast, Fang-Burst, Meltdown Gun)
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);
    const tLen = Math.max(17, stepDist * 1.25);
    const tg = ctx.createLinearGradient(r * 1.3, 0, -tLen, 0);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.28, col);
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.lineTo(-r * 0.6, -r * 0.85);
    ctx.lineTo(-tLen, 0);
    ctx.lineTo(-r * 0.6, r * 0.85);
    ctx.closePath(); ctx.fill();
    // Pointed jacketed armor-piercing rifle round
    const bw = Math.max(2.4, r * 0.68);
    ctx.fillStyle = k === 'viper' ? '#22c55e' : k === 'overdriver' ? '#f97316' : '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(r * 2.25, 0);
    ctx.lineTo(r * 0.7, -bw);
    ctx.lineTo(-r * 1.15, -bw * 0.88);
    ctx.lineTo(-r * 1.15, bw * 0.88);
    ctx.lineTo(r * 0.7, bw);
    ctx.closePath(); ctx.fill();
    // Copper/steel crimp ring + glowing tip
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.45, -bw * 0.88, r * 0.42, bw * 1.76);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(r * 0.95, 0, r * 0.68, bw * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawMuzzleFlash(ctx, mf) {
    const a = clamp(mf.life / mf.maxLife, 0, 1);
    ctx.save();
    ctx.translate(mf.x, mf.y);
    ctx.rotate(mf.angle);
    ctx.globalAlpha = a;
    const s = mf.size * (0.75 + 0.45 * a);
    const g = ctx.createRadialGradient(s * 0.2, 0, 1, s * 0.2, 0, s * 1.3);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.42, mf.color || '#fde047');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s * 0.2, 0, s * 1.3, 0, Math.PI * 2); ctx.fill();
    // Sharp directional 3-prong barrel flash star
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25); ctx.lineTo(s * 1.6, 0); ctx.lineTo(0, s * 0.25);
    ctx.lineTo(s * 0.35, s * 0.85); ctx.lineTo(-s * 0.15, s * 0.18);
    ctx.lineTo(-s * 0.15, -s * 0.18); ctx.lineTo(s * 0.35, -s * 0.85);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawEmpWave(ctx, ew, elapsed) {
    const a = clamp(ew.life / ew.maxLife, 0, 1);
    const isFull = ew.arc >= Math.PI * 0.95;
    const col = ew.color || '#c084fc';
    const [r, g, b] = hexToRgb(col);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Soft luminous electric band behind leading edge
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(a * 0.36).toFixed(2)})`;
    ctx.lineWidth = 22 * a;
    ctx.beginPath();
    ctx.arc(ew.x, ew.y, ew.r, ew.angle - ew.arc, ew.angle + ew.arc);
    ctx.stroke();
    // Crisp bright leading wave front
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(a * 0.95).toFixed(2)})`;
    ctx.lineWidth = 5.5 * a;
    ctx.beginPath();
    ctx.arc(ew.x, ew.y, ew.r, ew.angle - ew.arc, ew.angle + ew.arc);
    ctx.stroke();
    // Secondary inner white-hot arc
    ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.85).toFixed(2)})`;
    ctx.lineWidth = 2.0 * a;
    ctx.beginPath();
    ctx.arc(ew.x, ew.y, Math.max(8, ew.r - 4), ew.angle - ew.arc, ew.angle + ew.arc);
    ctx.stroke();
    // Crackling jagged electric lightning filaments dancing along the wave!
    const segs = isFull ? 10 : 6;
    ctx.strokeStyle = `rgba(233, 213, 255, ${(a * 0.92).toFixed(2)})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let s = 0; s < segs; s++) {
      const t1 = -ew.arc + (s / segs) * ew.arc * 2;
      const t2 = -ew.arc + ((s + 1) / segs) * ew.arc * 2;
      const tm = (t1 + t2) * 0.5;
      const j = Math.sin(elapsed * 40 + s * 3.7) * 14 * a;
      const x1 = ew.x + Math.cos(ew.angle + t1) * ew.r;
      const y1 = ew.y + Math.sin(ew.angle + t1) * ew.r;
      const xm = ew.x + Math.cos(ew.angle + tm) * (ew.r + j);
      const ym = ew.y + Math.sin(ew.angle + tm) * (ew.r + j);
      const x2 = ew.x + Math.cos(ew.angle + t2) * ew.r;
      const y2 = ew.y + Math.sin(ew.angle + t2) * ew.r;
      ctx.moveTo(x1, y1); ctx.lineTo(xm, ym); ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawShockwave(ctx, sw) {
    const a = clamp(sw.life / sw.maxLife, 0, 1);
    const [r, g, b] = hexToRgb(sw.color || '#38f2ff');
    // Soft radial blast flash inside ring
    const fg = ctx.createRadialGradient(sw.x, sw.y, Math.max(2, sw.r * 0.55), sw.x, sw.y, Math.max(6, sw.r));
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${(a * 0.24).toFixed(2)})`);
    fg.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${(a * 0.62).toFixed(2)})`);
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.fill();
    // Crisp outer ring + inner white core ring
    ctx.strokeStyle = sw.color || '#38f2ff';
    ctx.globalAlpha = a * 0.92;
    ctx.lineWidth = Math.max(1.5, 6.5 * a);
    ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = a * 0.72;
    ctx.lineWidth = Math.max(1, 2.2 * a);
    ctx.beginPath(); ctx.arc(sw.x, sw.y, Math.max(4, sw.r * 0.88), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawBeamTrail(ctx, bt, elapsed) {
    const a = clamp(bt.life / bt.maxLife, 0, 1);
    const st = bt.style || 'rail';
    const dx = bt.x2 - bt.x1, dy = bt.y2 - bt.y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len, ny = dx / len;

    // Outer colored glow beam
    ctx.strokeStyle = bt.color;
    ctx.globalAlpha = a * (st === 'rail' ? 0.68 : 0.85);
    ctx.lineWidth = (st === 'siphon' || st === 'daze' || st === 'mark' ? 11 : 8) * a;
    ctx.beginPath(); ctx.moveTo(bt.x1, bt.y1); ctx.lineTo(bt.x2, bt.y2); ctx.stroke();

    // Inner bright core
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = a * 0.95;
    ctx.lineWidth = (st === 'rail' ? 2.4 : 3.2) * a;
    ctx.beginPath(); ctx.moveTo(bt.x1, bt.y1); ctx.lineTo(bt.x2, bt.y2); ctx.stroke();

    // Special Ability Helix / Electric Coil wrapping around Siphon, Mark, and Daze beams!
    if (st === 'siphon' || st === 'daze' || st === 'mark') {
      const steps = Math.max(8, Math.min(22, Math.floor(len / 26)));
      ctx.strokeStyle = st === 'siphon' ? '#a3e635' : st === 'daze' ? '#bef264' : '#fde047';
      ctx.globalAlpha = a * 0.92;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const wave = Math.sin(f * Math.PI * 5 - elapsed * 24) * 11 * Math.sin(f * Math.PI);
        const px = bt.x1 + dx * f + nx * wave;
        const py = bt.y1 + dy * f + ny * wave;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawAbilityFx(ctx, fx, elapsed) {
    const a = clamp(fx.life / fx.maxLife, 0, 1);
    const prog = 1 - a;
    const col = fx.color || '#38f2ff';
    const [r, g, b] = hexToRgb(col);

    ctx.save();
    if (fx.type === 'portal') {
      // Quantum Warp Portal Rift (Seeker / Spectre!)
      ctx.translate(fx.x, fx.y);
      const rad = fx.maxR * (0.45 + 0.55 * Math.sin(prog * Math.PI));
      const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(6, rad));
      pg.addColorStop(0, `rgba(255, 255, 255, ${(a * 0.85).toFixed(2)})`);
      pg.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(a * 0.65).toFixed(2)})`);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, Math.max(6, rad), 0, Math.PI * 2); ctx.fill();
      ctx.rotate(elapsed * 12);
      ctx.strokeStyle = col;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, Math.max(6, rad * 0.9), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (fx.type === 'cyclone') {
      // Vortex Whirling Plasma Scythe-Blades!
      ctx.translate(fx.x, fx.y);
      ctx.rotate(prog * 11.5);
      const rad = fx.maxR * (0.35 + 0.65 * prog);
      ctx.globalAlpha = a;
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k / 6) * Math.PI * 2);
        const bg = ctx.createLinearGradient(18, 0, rad, 0);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.45, col);
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = bg;
        ctx.lineWidth = 7 * a;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.78, -0.36, 0.36);
        ctx.stroke();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(18, -3); ctx.quadraticCurveTo(rad * 0.6, -24, rad, 0); ctx.quadraticCurveTo(rad * 0.6, -8, 18, 4);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (fx.type === 'solar') {
      // Solis Radiant Sunburst Corona Rays!
      ctx.translate(fx.x, fx.y);
      ctx.rotate(prog * 1.4);
      const rad = fx.maxR * (0.28 + 0.72 * prog);
      ctx.globalAlpha = a;
      const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
      sg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      sg.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.55)`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 12; k++) {
        const ra = (k / 12) * Math.PI * 2;
        const rLen = rad * (k % 2 === 0 ? 1.06 : 0.76);
        ctx.fillStyle = k % 2 === 0 ? '#ffffff' : col;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra - 0.08) * 14, Math.sin(ra - 0.08) * 14);
        ctx.lineTo(Math.cos(ra) * rLen, Math.sin(ra) * rLen);
        ctx.lineTo(Math.cos(ra + 0.08) * 14, Math.sin(ra + 0.08) * 14);
        ctx.closePath(); ctx.fill();
      }
    } else if (fx.type === 'caustic') {
      // Redox Bubbling Caustic Acid Nova Pool + Splash Rings!
      ctx.translate(fx.x, fx.y);
      const rad = fx.maxR * (0.25 + 0.75 * prog);
      const ag = ctx.createRadialGradient(0, 0, rad * 0.25, 0, 0, rad);
      ag.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(a * 0.16).toFixed(2)})`);
      ag.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${(a * 0.42).toFixed(2)})`);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = a * 0.92;
      ctx.strokeStyle = col; ctx.lineWidth = 4 * a;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 10; k++) {
        const ba = (k / 10) * Math.PI * 2 + prog * 1.1;
        const br = rad * (0.45 + 0.45 * ((k * 37 % 10) / 10));
        ctx.fillStyle = k % 2 === 0 ? '#ecfccb' : col;
        ctx.beginPath(); ctx.arc(Math.cos(ba) * br, Math.sin(ba) * br, (3 + (k % 3) * 1.8) * a, 0, Math.PI * 2); ctx.fill();
      }
    } else if (fx.type === 'reviver_spark') {
      // Reviver-9 Big Lasting Zone of Crackling Purple-Pink Electricity!
      ctx.translate(fx.x, fx.y);
      const fadeIn = clamp((fx.maxLife - fx.life) / 0.16, 0, 1);
      const fadeOut = clamp(fx.life / 1.3, 0, 1);
      const vis = fadeIn * fadeOut;
      const rad = (fx.maxR || 105) * (0.95 + 0.07 * Math.sin(elapsed * 14 + (fx.seed || 0)));

      // Soft glowing purple-pink electric field puddle
      const eg = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
      eg.addColorStop(0, `rgba(255, 228, 250, ${(0.58 * vis).toFixed(3)})`);
      eg.addColorStop(0.32, `rgba(244, 114, 182, ${(0.50 * vis).toFixed(3)})`);
      eg.addColorStop(0.68, `rgba(192, 38, 211, ${(0.36 * vis).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();

      // Twin flickering electric purple-pink perimeter rings
      ctx.globalAlpha = vis * (0.68 + 0.3 * Math.sin(elapsed * 26 + (fx.seed || 0)));
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([12, 9]);
      ctx.save();
      ctx.rotate(elapsed * 2.4);
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.82, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([8, 10]);
      ctx.save();
      ctx.rotate(-elapsed * 3.4);
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);

      // 8 live crackling jagged purple-pink lightning arcs dancing across the spot!
      const tick = Math.floor(elapsed * 22) + (fx.seed || 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < 8; k++) {
        const baseA = (k / 8) * Math.PI * 2 + Math.sin(tick * 1.7 + k * 2.9) * 0.55;
        const r1 = rad * (0.26 + 0.18 * Math.abs(Math.sin(tick * 2.3 + k)));
        const r2 = rad * (0.56 + 0.18 * Math.abs(Math.cos(tick * 2.1 + k * 1.7)));
        const r3 = rad * (0.78 + 0.22 * Math.abs(Math.cos(tick * 1.9 + k * 3.1)));
        const a1 = baseA + Math.sin(tick * 4.1 + k * 5.2) * 0.38;
        const a2 = baseA - Math.sin(tick * 3.7 + k * 3.4) * 0.34;
        const a3 = baseA + Math.cos(tick * 3.3 + k * 2.1) * 0.30;
        const x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1;
        const x2 = Math.cos(a2) * r2, y2 = Math.sin(a2) * r2;
        const x3 = Math.cos(a3) * r3, y3 = Math.sin(a3) * r3;

        ctx.globalAlpha = vis * 0.94;
        ctx.strokeStyle = k % 2 === 0 ? '#e879f9' : '#f472b6';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
      }

      // Dancing pink-violet spark flecks
      for (let s = 0; s < 10; s++) {
        const sa = elapsed * 3.1 + s * 0.63 + (fx.seed || 0);
        const sr = rad * (0.30 + 0.62 * Math.abs(Math.sin(elapsed * 4.5 + s * 2.3)));
        ctx.fillStyle = s % 2 === 0 ? '#fbcfe8' : '#d946ef';
        ctx.globalAlpha = vis * (0.5 + 0.5 * Math.sin(elapsed * 20 + s * 4));
        ctx.beginPath(); ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 3.0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (fx.type === 'afterimage') {
      // Translucent Holographic Speed Ghost Trail for Dashing / Jumping Mechs!
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle || 0);
      ctx.globalAlpha = a * 0.48;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, fx.maxR || 26);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, fx.maxR || 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(16, 0); ctx.lineTo(-10, -16); ctx.lineTo(-4, 0); ctx.lineTo(-10, 16);
      ctx.closePath(); ctx.stroke();
    } else if (fx.type === 'launchring') {
      // Twin Expanding Thruster Blast Rings (Jump-Jet Launch / Slam!)
      ctx.translate(fx.x, fx.y);
      const rad = fx.maxR * (0.2 + 0.8 * prog);
      ctx.globalAlpha = a;
      ctx.strokeStyle = col; ctx.lineWidth = 5.5 * a;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2 * a;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.68, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Volatile Explosive Chokepoint Barrel (Ribbed Industrial Fuel Drum + Hazard Core!) ----
  function drawExplosiveBarrel(ctx, b, elapsed) {
    if (!b.alive) return;
    const hpPct = clamp(b.hp / (b.maxHp || 105), 0, 1);
    const critical = hpPct < 0.62 || (b.fuseTimer || 0) > 0;
    const shake = critical ? (Math.sin(elapsed * 55 + b.x) * 1.8) : 0;

    ctx.save();
    ctx.translate(b.x + shake, b.y);

    // Subtle blast-radius hazard ring when damaged or primed!
    if (critical) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 22);
      ctx.strokeStyle = `rgba(251, 146, 60, ${(0.35 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 48 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cast ground shadow
    ctx.fillStyle = 'rgba(2, 5, 10, 0.52)';
    ctx.beginPath(); ctx.ellipse(5, 6, b.r + 3, b.r + 1, 0, 0, Math.PI * 2); ctx.fill();

    // Ribbed crimson-steel industrial drum body
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, b.r + 2);
    g.addColorStop(0, critical ? '#fde047' : '#fb7185');
    g.addColorStop(0.45, critical ? '#ea580c' : '#dc2626');
    g.addColorStop(1, '#450a0a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#090d14'; ctx.lineWidth = 2.0; ctx.stroke();

    // Steel rim + yellow-black hazard ring
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(0, 0, b.r - 3.5, elapsed * (critical ? 5 : 0.4), elapsed * (critical ? 5 : 0.4) + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Top pressure valve + glowing volatile core
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
    opticLens(ctx, 0, 0, critical ? 3.8 : 2.8, '#ffffff', critical ? '#fef08a' : '#f97316');

    // Compact HP bar when damaged
    if (hpPct < 0.99) {
      ctx.fillStyle = 'rgba(5, 8, 14, 0.85)';
      ctx.fillRect(-16, -b.r - 10, 32, 4.5);
      ctx.fillStyle = critical ? '#fde047' : '#f97316';
      ctx.fillRect(-15, -b.r - 9, 30 * hpPct, 2.5);
    }
    ctx.restore();
  }

  // ---- Directional Off-Screen / Incoming Damage Indicator Arcs around Player Mech ----
  function drawDamageArcs(ctx, px, py, radius, arcs) {
    if (!arcs || !arcs.length) return;
    ctx.save();
    ctx.translate(px, py);
    for (const arc of arcs) {
      const a = clamp(arc.life / (arc.maxLife || 0.72), 0, 1);
      const r = radius + 24 + (1 - a) * 10;
      const spread = 0.36;
      ctx.save();
      ctx.rotate(arc.angle);
      ctx.globalAlpha = a * 0.92;
      ctx.strokeStyle = arc.crit ? '#fde047' : '#ff3355';
      ctx.lineWidth = 4.6 * a + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -spread, spread);
      ctx.stroke();
      // Sharp directional warning chevron pointing straight toward the attacker!
      ctx.fillStyle = arc.crit ? '#fef08a' : '#ff4d6d';
      ctx.beginPath();
      ctx.moveTo(r + 11, 0);
      ctx.lineTo(r + 2, -6);
      ctx.lineTo(r + 2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- Crisp Tactical Crosshair Hit-Marker (White Hit / Gold Backshot Crit / Crimson Kill X!) ----
  function drawHitMarker(ctx, mx, my, hm) {
    if (!hm || hm.timer <= 0) return;
    const prog = 1 - clamp(hm.timer / (hm.maxTimer || 0.22), 0, 1);
    const a = clamp(1 - prog * prog, 0, 1);
    const isKill = hm.kind === 'kill';
    const isCrit = hm.kind === 'crit';
    const inner = (isKill ? 7 : isCrit ? 6 : 5) + prog * (isKill ? 9 : 5);
    const outer = inner + (isKill ? 12 : isCrit ? 10 : 7);
    const col = isKill ? '#ff3355' : isCrit ? '#fde047' : '#ffffff';

    ctx.save();
    ctx.translate(mx, my);
    ctx.globalAlpha = a;

    // Dark outline for crystal-clear visibility over bright explosions
    ctx.strokeStyle = 'rgba(5, 8, 14, 0.85)';
    ctx.lineWidth = isKill ? 5.2 : 4.0;
    ctx.lineCap = 'round';
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(dx * inner, dy * inner);
      ctx.lineTo(dx * outer, dy * outer);
      ctx.stroke();
    }

    // Crisp bright foreground ticks
    ctx.strokeStyle = col;
    ctx.lineWidth = isKill ? 3.0 : isCrit ? 2.6 : 2.0;
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(dx * inner, dy * inner);
      ctx.lineTo(dx * outer, dy * outer);
      ctx.stroke();
    }

    if (isKill) {
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 0, 12 + prog * 18, 0, Math.PI * 2); ctx.stroke();
    } else if (isCrit) {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CRIT', 0, -outer - 5);
    }
    ctx.restore();
  }

  global.MechArenaRenderer = {
    bakeArenaFloor,
    drawDestructibleWalls,
    drawMapHazard,
    drawExplosiveBarrel,
    drawDamageArcs,
    drawHitMarker,
    drawBossMech,
    drawPayloadConvoy,
    drawLiveWeather,
    drawBeacon,
    drawRepairPad,
    drawMapTerminal,
    drawSupportDrone,
    drawOrbitalStrike,
    drawGemMine,
    drawGemItem,
    drawPowerCrate,
    drawPowerCube,
    drawStormZone,
    drawHeistSafe,
    drawStasisBarrier,
    drawTacticalDome,
    drawMine,
    drawArenaMech,
    drawProjectile,
    drawMuzzleFlash,
    drawEmpWave,
    drawShockwave,
    drawBeamTrail,
    drawAbilityFx,
    drawLockReticle,
    drawHangarStage,
    getMechThumbDataURL,
    getWeaponThumbDataURL,
    getArenaThumbDataURL,
  };
})(window);
