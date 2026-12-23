// Rustsea Drifter — Semi-Realistic Weathered 2D Wasteland Renderer
// Matching gritty weathered metallic graphics across Terrain, Mega-Islands, Fast-Running Mech,
// Armored Mech-Carrier Boat (with visible Mech-Bay deck loading!), UNIT-07, Companions & War Machines!
(function (global) {
  'use strict';

  const CFG = global.RUSTSEA_CONFIG || {};
  const { REGIONS, noise2D, fbm } = global.RustseaWorld;

  const CHUNK_SIZE = CFG.CHUNK_SIZE || 512;
  const MAX_CACHED_CHUNKS = CFG.MAX_CACHED_CHUNKS || 48;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ---- Unique Wasteland Toolkit: Outpost Structures + Autonomous Companion Robots! ----
  const BUILD_DEFS = {
    repair_pylon: {
      id: 'repair_pylon',
      name: 'Welder Beacon',
      short: 'Welder',
      scrap: 22,
      alloy: 8,
      cores: 0,
      radius: 18,
      hp: 175,
      desc: 'Auto-repairs UNIT-07 & Runner Mech, recharges battery & lights dark storms',
    },
    scrap_barricade: {
      id: 'scrap_barricade',
      name: 'Steel Barricade',
      short: 'Barrier',
      scrap: 14,
      alloy: 12,
      cores: 0,
      radius: 24,
      hp: 420,
      desc: 'Heavy riveted blast wall that blocks enemy war-machine fire',
    },
    sentry_tripod: {
      id: 'sentry_tripod',
      name: 'Sentry Tripod',
      short: 'Sentry',
      scrap: 38,
      alloy: 18,
      cores: 4,
      radius: 21,
      hp: 260,
      range: 500,
      fireRate: 0.40,
      damage: 24,
      desc: 'Swiveling weathered autocannon turret guarding your island outpost',
    },
    escort_drone: {
      id: 'escort_drone',
      name: 'Escort Gun-Drone',
      short: 'Gun-Bot',
      scrap: 60,
      alloy: 25,
      cores: 8,
      isCompanion: true,
      companionKind: 'escort',
      hp: 185,
      desc: 'Deploys a FLYING companion robot that follows your Mech & Boat into battle!',
    },
    salvage_bot: {
      id: 'salvage_bot',
      name: 'Salvage Harvester',
      short: 'Loot-Bot',
      scrap: 55,
      alloy: 22,
      cores: 6,
      isCompanion: true,
      companionKind: 'harvester',
      hp: 165,
      desc: 'Deploys a mini wheeled companion bot that auto-harvests nearby scrap!',
    },
  };

  const HOTBAR_KEYS = ['repair_pylon', 'scrap_barricade', 'sentry_tripod', 'escort_drone', 'salvage_bot'];

  // =========================================================================
  // WEATHERED METALLIC GRAPHICS PRIMITIVES (NW->SE lighting, bevels, rivets!)
  // =========================================================================
  function metalPlate(ctx, x, y, w, h, topCol, botCol, borderCol = '#14181d', bevel = true) {
    const g = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
    g.addColorStop(0, topCol);
    g.addColorStop(1, botCol);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    if (bevel) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.min(2, h * 0.28));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x + 1, y + h - 2, Math.max(0, w - 2), 1.6);
    }
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function rivets(ctx, pts, r = 1.15) {
    for (let i = 0; i < pts.length; i++) {
      const [rx, ry] = pts[i];
      ctx.fillStyle = 'rgba(10, 14, 18, 0.72)';
      ctx.beginPath(); ctx.arc(rx + 0.4, ry + 0.4, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.beginPath(); ctx.arc(rx - 0.3, ry - 0.3, r * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }

  function opticLens(ctx, x, y, r, innerCol, outerCol) {
    ctx.fillStyle = '#0b1016';
    ctx.beginPath(); ctx.arc(x, y, r + 1.4, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, innerCol);
    g.addColorStop(1, outerCol);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.32, Math.max(0.7, r * 0.28), 0, Math.PI * 2); ctx.fill();
  }

  function treadBelt(ctx, x, y, w, h, phase) {
    ctx.fillStyle = '#12161a';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#333c45';
    ctx.lineWidth = 1.2;
    const step = 4.5;
    const off = ((phase || 0) % step + step) % step;
    if (w >= h) {
      for (let lx = x + off; lx < x + w; lx += step) {
        ctx.beginPath(); ctx.moveTo(lx, y + 0.6); ctx.lineTo(lx, y + h - 0.6); ctx.stroke();
      }
    } else {
      for (let ly = y + off; ly < y + h; ly += step) {
        ctx.beginPath(); ctx.moveTo(x + 0.6, ly); ctx.lineTo(x + w - 0.6, ly); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#090c10';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
  }

  // ---- Semi-Realistic Weathered 512x512 Terrain & Cracked Road Chunk Cache ----
  class ChunkCache {
    constructor(world) {
      this.world = world;
      this.map = new Map();
    }

    getChunk(cx, cy) {
      const key = cx + ',' + cy;
      let entry = this.map.get(key);
      if (entry) {
        this.map.delete(key);
        this.map.set(key, entry);
        return entry.canvas;
      }
      const canvas = this.bakeChunk(cx, cy);
      this.map.set(key, { canvas });
      if (this.map.size > MAX_CACHED_CHUNKS) {
        const oldest = this.map.keys().next().value;
        this.map.delete(oldest);
      }
      return canvas;
    }

    bakeChunk(cx, cy) {
      const worldX0 = cx * CHUNK_SIZE;
      const worldY0 = cy * CHUNK_SIZE;
      const res = 144;
      const step = CHUNK_SIZE / res;
      const c = document.createElement('canvas');
      c.width = res;
      c.height = res;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(res, res);
      const d = img.data;

      const regionList = ['rust_basin', 'cinder_dunes', 'acid_sump', 'cryo_ash', 'dead_metro', 'slag_foundry', 'dead_core'];

      for (let py = 0; py < res; py++) {
        const wy = worldY0 + py * step;
        for (let px = 0; px < res; px++) {
          const wx = worldX0 + px * step;
          const h = this.world.getElevation(wx, wy);
          const hw = this.world.getHighwayInfo(wx, wy);
          const wts = this.world.getRegionWeights(wx, wy);

          let bwR = 0, bwG = 0, bwB = 0;
          let bsR = 0, bsG = 0, bsB = 0;
          let mdR = 0, mdG = 0, mdB = 0;
          let s1R = 0, s1G = 0, s1B = 0;
          let s2R = 0, s2G = 0, s2B = 0;
          let rkR = 0, rkG = 0, rkB = 0;
          for (let ri = 0; ri < regionList.length; ri++) {
            const k = regionList[ri];
            const wt = wts[k];
            if (wt < 0.005) continue;
            const reg = REGIONS[k];
            bwR += reg.basinWater[0] * wt; bwG += reg.basinWater[1] * wt; bwB += reg.basinWater[2] * wt;
            bsR += reg.basinShallow[0] * wt; bsG += reg.basinShallow[1] * wt; bsB += reg.basinShallow[2] * wt;
            mdR += reg.mud[0] * wt; mdG += reg.mud[1] * wt; mdB += reg.mud[2] * wt;
            s1R += reg.soil[0] * wt; s1G += reg.soil[1] * wt; s1B += reg.soil[2] * wt;
            s2R += reg.soilAlt[0] * wt; s2G += reg.soilAlt[1] * wt; s2B += reg.soilAlt[2] * wt;
            rkR += reg.rock[0] * wt; rkG += reg.rock[1] * wt; rkB += reg.rock[2] * wt;
          }

          const m1 = fbm(wx * 0.012, wy * 0.012, 2);
          const grit = (noise2D(wx * 0.14, wy * 0.14) - 0.5) * 16;
          const crackN = Math.abs(noise2D(wx * 0.042 + m1 * 1.4, wy * 0.042 - m1 * 1.4) - 0.5);
          const crack = crackN < 0.028 ? 0.78 : 1.0;
          const idx = (py * res + px) * 4;
          let r, g, b;

          if (hw && hw.onRoad) {
            const drift = clamp((m1 - 0.54) * 2.4, 0, 0.72);
            const asphalt = (52 + grit * 0.7) * (crackN < 0.022 ? 0.68 : 1.0);
            r = lerp(asphalt + 3, s1R * 0.95, drift);
            g = lerp(asphalt + 2, s1G * 0.95, drift);
            b = lerp(asphalt + 4, s1B * 0.95, drift);
            if (hw.centerDist < 2.6 && Math.abs(hw.along % 96) < 42 && drift < 0.45) {
              r = lerp(r, 188, 0.75);
              g = lerp(g, 145, 0.75);
              b = lerp(b, 56, 0.75);
            }
            if (hw.centerDist > 33 && hw.centerDist < 36.5 && drift < 0.4) {
              r = lerp(r, 152, 0.52);
              g = lerp(g, 148, 0.52);
              b = lerp(b, 140, 0.52);
            }
          } else if (hw && hw.onShoulder) {
            const curb = (86 + grit) * crack;
            r = curb; g = curb - 2; b = curb - 4;
          } else if (h < -0.18) {
            const slick = noise2D(wx * 0.022, wy * 0.022);
            const oil = slick > 0.68 ? (slick - 0.68) * 65 : 0;
            const wave = Math.sin(wx * 0.028 + wy * 0.015 + m1 * 5) * 4.5;
            r = bwR + (m1 - 0.5) * 10 + oil * 0.6 + wave * 0.4;
            g = bwG + (m1 - 0.5) * 10 + oil * 0.9 + wave * 0.6;
            b = bwB + (m1 - 0.5) * 10 + oil * 1.1 + wave * 0.7;
          } else if (h < 0.0) {
            const t = clamp((h + 0.18) / 0.18, 0, 1);
            const foam = h > -0.026 && m1 > 0.42 ? (0.026 + h) * 1400 : 0;
            r = lerp(bwR, bsR, t) + grit * 0.3 + foam * 0.6;
            g = lerp(bwG, bsG, t) + grit * 0.3 + foam * 0.65;
            b = lerp(bwB, bsB, t) + grit * 0.3 + foam * 0.55;
          } else if (h < 0.09) {
            const dry = clamp(h / 0.09, 0, 1);
            const shade = lerp(0.66, 0.98, dry);
            r = mdR * shade + grit * 0.6;
            g = mdG * shade + grit * 0.6;
            b = mdB * shade + grit * 0.6;
          } else if (h < 0.54) {
            const hNW = this.world.getElevation(wx - 14, wy - 14);
            const hill = clamp(1.0 + (h - hNW) * 4.5, 0.70, 1.30) * crack;
            const mixT = clamp(m1 * 1.25 - 0.12, 0, 1);
            r = lerp(s1R, s2R, mixT) * hill + grit;
            g = lerp(s1G, s2G, mixT) * hill + grit;
            b = lerp(s1B, s2B, mixT) * hill + grit;
            if (wts.dead_metro > 0.45 && (Math.abs(wx % 110) < 4 || Math.abs(wy % 110) < 4)) {
              r *= 0.80; g *= 0.80; b *= 0.82;
            }
          } else {
            const hNW = this.world.getElevation(wx - 14, wy - 14);
            const hill = clamp(1.0 + (h - hNW) * 5.8, 0.62, 1.36) * crack;
            r = rkR * hill + grit * 0.8;
            g = rkG * hill + grit * 0.8;
            b = rkB * hill + grit * 0.8;
            if (wts.slag_foundry > 0.35 && h > 0.64 && m1 > 0.54) {
              const slag = clamp((m1 - 0.54) * 3.8 * wts.slag_foundry, 0, 1);
              r = lerp(r, 245, slag);
              g = lerp(g, 92, slag);
              b = lerp(b, 18, slag);
            }
          }

          d[idx] = clamp(r, 0, 255);
          d[idx + 1] = clamp(g, 0, 255);
          d[idx + 2] = clamp(b, 0, 255);
          d[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c;
    }
  }

  function drawTerrainChunks(ctx, chunkCache, camX, camY, viewW, viewH, zoom) {
    const halfW = (viewW * 0.5) / zoom;
    const halfH = (viewH * 0.5) / zoom;
    const minCx = Math.floor((camX - halfW) / CHUNK_SIZE);
    const maxCx = Math.floor((camX + halfW) / CHUNK_SIZE);
    const minCy = Math.floor((camY - halfH) / CHUNK_SIZE);
    const maxCy = Math.floor((camY + halfH) / CHUNK_SIZE);

    ctx.imageSmoothingEnabled = true;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = chunkCache.getChunk(cx, cy);
        ctx.drawImage(chunk, cx * CHUNK_SIZE, cy * CHUNK_SIZE, CHUNK_SIZE + 1, CHUNK_SIZE + 1);
      }
    }
  }

  // ---- Home Bunker Courtyard Pad at (0, 0) ----
  function drawHomeBunker(ctx, elapsed) {
    ctx.save();
    ctx.translate(0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath(); ctx.arc(10, 12, 140, 0, Math.PI * 2); ctx.fill();
    const padG = ctx.createRadialGradient(-30, -30, 14, 0, 0, 136);
    padG.addColorStop(0, '#5a6169');
    padG.addColorStop(1, '#373d43');
    ctx.fillStyle = padG;
    ctx.beginPath(); ctx.arc(0, 0, 136, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1f242a';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 119, 6, 0.58)';
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    metalPlate(ctx, -52, -44, 104, 88, '#464f58', '#272d33', '#15191e', true);
    metalPlate(ctx, -42, -34, 84, 24, '#646e78', '#424a52', '#1d2227', true);
    rivets(ctx, [[-45, -37], [45, -37], [-45, 37], [45, 37]], 1.8);
    ctx.fillStyle = Math.sin(elapsed * 3) > 0 ? '#38f2ff' : '#0284c7';
    ctx.fillRect(-26, 22, 52, 5);
    ctx.restore();
  }

  // ---- Home Steel Launching Jetty / Carrier Dock ----
  function drawPier(ctx, dock) {
    if (!dock) return;
    ctx.save();
    ctx.translate(dock.x, dock.y);
    // Cast shadow onto dark sea
    ctx.fillStyle = 'rgba(4, 8, 12, 0.45)';
    ctx.fillRect(-dock.w * 0.5 + 10, -dock.h * 0.5 + 12, dock.w, dock.h);

    // Heavy riveted steel pier deck
    metalPlate(ctx, -dock.w * 0.5, -dock.h * 0.5, dock.w, dock.h, '#525962', '#31373f', '#171b20', true);
    // Deck expansion ribs & rust patina
    ctx.strokeStyle = 'rgba(15, 20, 26, 0.52)';
    ctx.lineWidth = 1.6;
    for (let py = -dock.h * 0.5 + 14; py < dock.h * 0.5 - 6; py += 14) {
      ctx.beginPath();
      ctx.moveTo(-dock.w * 0.48, py);
      ctx.lineTo(dock.w * 0.48, py);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(138, 62, 28, 0.34)';
    ctx.fillRect(-dock.w * 0.36, -18, 34, 48);
    ctx.fillRect(6, 28, 28, 36);

    // Hazard stripe apron at the south boat-loading edge
    for (let hx = -dock.w * 0.45; hx < dock.w * 0.44; hx += 14) {
      ctx.fillStyle = ((Math.round(hx) / 14) & 1) === 0 ? '#d97706' : '#181c20';
      ctx.fillRect(hx, dock.h * 0.5 - 10, 12, 8);
    }

    // Heavy iron mooring bollards
    for (const bx of [-dock.w * 0.41, dock.w * 0.41]) {
      for (const by of [-dock.h * 0.38, 0, dock.h * 0.36]) {
        ctx.fillStyle = '#181d22';
        ctx.beginPath(); ctx.arc(bx, by, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8b95a1';
        ctx.beginPath(); ctx.arc(bx - 1, by - 1, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- Floating Sea Salvage Hulks (26 across the Rust-Sea!) ----
  function drawWreck(ctx, wr, elapsed) {
    ctx.save();
    ctx.translate(wr.x, wr.y);
    const bob = Math.sin(elapsed * 1.9 + wr.x * 0.01) * 2.2;
    ctx.translate(0, bob);

    // Oil-slick water rings
    ctx.strokeStyle = wr.claimed ? 'rgba(100,116,139,0.22)' : 'rgba(56, 242, 255, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 34 + Math.sin(elapsed * 2.4 + wr.y) * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(wr.rot);
    ctx.fillStyle = 'rgba(4, 8, 12, 0.46)';
    ctx.fillRect(-26 + 5, -13 + 7, 52, 26);

    // Broken rusted freighter hull half
    metalPlate(ctx, -26, -13, 52, 26, wr.claimed ? '#3a4148' : '#73442a', wr.claimed ? '#23282d' : '#432316', '#15191e', true);
    metalPlate(ctx, -14, -9, 24, 18, '#39414a', '#21262c', '#12161a', true);
    ctx.fillStyle = 'rgba(148, 66, 26, 0.55)';
    ctx.fillRect(-20, -10, 14, 20);
    if (!wr.claimed) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5 + wr.x);
      opticLens(ctx, 14, 0, 4.2, `rgba(186, 250, 255, ${pulse})`, '#0284c7');
    }
    ctx.restore();
  }

  // ---- Semi-Realistic Weathered Wasteland Ruins & Salvage Props ----
  function drawProp(ctx, p, elapsed) {
    if (!p.alive) return;
    const x = p.x, y = p.y, s = p.scale;
    const flash = p.hitFlash > 0;
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(8, 10, 12, 0.38)';
    ctx.beginPath();
    ctx.ellipse(9 * s, 11 * s, p.radius * 1.18, p.radius * 0.78, 0.2, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'girder') {
      ctx.rotate(p.rot);
      metalPlate(ctx, -22 * s, -5 * s, 44 * s, 10 * s, flash ? '#ffffff' : '#7c4830', flash ? '#f1f5f9' : '#4a2617', '#26140c', true);
      metalPlate(ctx, -5 * s, -17 * s, 10 * s, 30 * s, flash ? '#ffffff' : '#653b28', flash ? '#f1f5f9' : '#3d2014', '#26140c', false);
      rivets(ctx, [[-14 * s, 0], [0, 0], [14 * s, 0]], 1.4 * s);
    } else if (p.kind === 'shack') {
      ctx.rotate(p.rot);
      metalPlate(ctx, -24 * s, -16 * s, 48 * s, 32 * s, flash ? '#ffffff' : '#5b6168', flash ? '#f1f5f9' : '#373c42', '#1d2126', true);
      ctx.strokeStyle = 'rgba(18,22,26,0.48)';
      ctx.lineWidth = 1.5;
      for (let gx = -18; gx <= 18; gx += 6) {
        ctx.beginPath(); ctx.moveTo(gx * s, -15 * s); ctx.lineTo(gx * s, 15 * s); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(138, 66, 32, 0.56)';
      ctx.fillRect(-16 * s, -10 * s, 20 * s, 14 * s);
      ctx.fillStyle = '#7c3a20';
      ctx.beginPath(); ctx.arc(27 * s, 8 * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#29150c'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (p.kind === 'pillar') {
      ctx.rotate(p.rot);
      ctx.fillStyle = flash ? '#ffffff' : '#666b6e';
      ctx.beginPath();
      ctx.moveTo(-17 * s, 12 * s);
      ctx.lineTo(-14 * s, -15 * s);
      ctx.lineTo(10 * s, -18 * s);
      ctx.lineTo(19 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2a2e32'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(-13 * s, -13 * s); ctx.lineTo(9 * s, -16 * s); ctx.lineTo(3 * s, -3 * s); ctx.lineTo(-14 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a4420';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -15 * s); ctx.lineTo(-10 * s, -26 * s);
      ctx.moveTo(4 * s, -16 * s); ctx.lineTo(9 * s, -25 * s);
      ctx.stroke();
    } else if (p.kind === 'mech_husk') {
      ctx.rotate(p.rot);
      metalPlate(ctx, -19 * s, -15 * s, 38 * s, 30 * s, flash ? '#ffffff' : '#444e58', flash ? '#f1f5f9' : '#252b32', '#13171b', true);
      metalPlate(ctx, -13 * s, -10 * s, 26 * s, 12 * s, '#753924', '#4a2114', '#1d120d', false);
      ctx.fillStyle = '#12161a';
      ctx.fillRect(-8 * s, 3 * s, 16 * s, 7 * s);
      ctx.strokeStyle = '#1e242a';
      ctx.lineWidth = 4.5 * s;
      ctx.beginPath();
      ctx.moveTo(17 * s, -6 * s); ctx.lineTo(30 * s, -15 * s);
      ctx.moveTo(-17 * s, 8 * s); ctx.lineTo(-28 * s, 17 * s);
      ctx.stroke();
    } else {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4 + p.phase);
      ctx.fillStyle = '#2c333a';
      ctx.beginPath(); ctx.arc(0, 2 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#14181d'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = flash ? '#ffffff' : `rgba(56, 224, 245, ${pulse})`;
      for (const [ox, oy, h, w, r] of [[0, 0, 22, 6.5, 0.08], [-8, 3, 15, 5, -0.45], [7, 4, 14, 5, 0.45]]) {
        ctx.save();
        ctx.translate(ox * s, oy * s);
        ctx.rotate(r);
        ctx.beginPath();
        ctx.moveTo(0, -h * s); ctx.lineTo(w * s, 0); ctx.lineTo(0, 5 * s); ctx.lineTo(-w * s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawCrate(ctx, cr, elapsed) {
    ctx.save();
    ctx.translate(cr.x, cr.y);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(-11, -5, 30, 22);
    metalPlate(ctx, -15, -10, 30, 20, cr.opened ? '#3b4248' : '#5e695a', cr.opened ? '#24292e' : '#3a4238', cr.opened ? '#475569' : '#d97706', true);
    ctx.fillStyle = '#1b2025';
    ctx.fillRect(-15, -2, 30, 4);
    rivets(ctx, [[-11, -6], [11, -6], [-11, 6], [11, 6]], 1.0);
    if (!cr.opened) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5 + cr.x);
      ctx.fillStyle = `rgba(56, 242, 255, ${0.4 + pulse * 0.6})`;
      ctx.fillRect(-4, -2.5, 8, 5);
    }
    ctx.restore();
  }

  function drawRelay(ctx, rel, elapsed) {
    ctx.save();
    ctx.translate(rel.x, rel.y);

    if (rel.active) {
      const ang = elapsed * 0.85 + rel.x * 0.01;
      ctx.save();
      ctx.rotate(ang);
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 330);
      grad.addColorStop(0, 'rgba(56, 224, 245, 0.30)');
      grad.addColorStop(1, 'rgba(56, 224, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 330, -0.2, 0.2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath(); ctx.ellipse(12, 14, 46, 28, 0, 0, Math.PI * 2); ctx.fill();
    const baseG = ctx.createRadialGradient(-10, -10, 6, 0, 0, 42);
    baseG.addColorStop(0, '#545d66');
    baseG.addColorStop(1, '#262b30');
    ctx.fillStyle = baseG;
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#181c20';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.strokeStyle = '#8b95a0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-18, 6); ctx.lineTo(-4, -84);
    ctx.moveTo(18, 6); ctx.lineTo(4, -84);
    ctx.moveTo(-14, -22); ctx.lineTo(14, -22);
    ctx.moveTo(-10, -50); ctx.lineTo(10, -50);
    ctx.stroke();

    opticLens(ctx, 0, -90, 8.5, rel.active ? '#e0fbff' : '#fca5a5', rel.active ? '#06b6d4' : '#b91c1c');
    ctx.restore();
  }

  // ---- Friendly Sea Repair-Bot Barge ----
  function drawTraderBot(ctx, tr, elapsed) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    const bob = Math.sin(elapsed * 2.2 + tr.phase) * 2.4;
    ctx.translate(0, bob);

    ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 2, 42, 28, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.40)';
    ctx.fillRect(-30 + 6, -21 + 8, 60, 42);

    // Floating weathered pontoon repair barge
    metalPlate(ctx, -30, -21, 60, 42, '#4e5862', '#2c3239', '#d97706', true);
    metalPlate(ctx, -24, -15, 48, 30, '#3a424a', '#23282e', '#14181d', true);
    rivets(ctx, [[-26, -17], [26, -17], [-26, 17], [26, 17]], 1.3);

    // Friendly floating repair bot above barge
    const hover = Math.sin(elapsed * 3.8 + tr.phase) * 3;
    metalPlate(ctx, -11, -10 + hover, 22, 17, '#e08914', '#92400e', '#1a1e24', true);
    opticLens(ctx, 0, -2 + hover, 4.2, '#e0fbff', '#06b6d4');
    opticLens(ctx, 21, -13, 3.8, '#bbf7d0', '#16a34a');
    ctx.restore();
  }

  // =========================================================================
  // FAST-RUNNING BIPEDAL WASTELAND MECH ("VANGUARD RUNNER")
  // High-detail weathered steel, articulated running legs + 360 swiveling torso!
  // Supports isDocked=true to stand locked onto the Carrier Boat's Mech-Bay Deck!
  // =========================================================================
  function drawRunnerMech(ctx, m, elapsed, isDocked = false) {
    const tier = m.tier || 1;
    const sc = (0.94 + tier * 0.06) * (isDocked ? 0.84 : 1.0);
    const recoil = m.recoil || 0;
    const stride = isDocked ? 0 : Math.sin(m.walkPhase || 0);
    const moveBlend = isDocked ? 0 : clamp((m.moveSpeed || 0) / 140, 0, 1);

    // Tier metallic weathered palettes (top highlight, bottom shadow, accent trim)
    const palettes = [
      null,
      { top: '#8c6945', bot: '#4f3722', trim: '#d97706', visor: '#38f2ff' }, // Tier 1 Rust-Runner
      { top: '#687362', bot: '#394036', trim: '#ca8a04', visor: '#38f2ff' }, // Tier 2 Vanguard
      { top: '#586573', bot: '#2c343d', trim: '#f59e0b', visor: '#67e8f9' }, // Tier 3 Predator
      { top: '#434b57', bot: '#1b2027', trim: '#22d3ee', visor: '#a5f3fc' }, // Tier 4 Apex Strider
    ];
    const pal = palettes[clamp(tier, 1, 4)];

    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    // 1) Directional NW->SE Cast Shadow on Island Soil
    if (!isDocked) {
      ctx.fillStyle = 'rgba(4, 6, 8, 0.44)';
      ctx.beginPath();
      ctx.ellipse(9, 12, 27, 19, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2) INDEPENDENTLY ANIMATED ARTICULATED RUNNING LEGS!
    ctx.save();
    ctx.rotate(m.legAngle || 0);

    // Left & Right Mechanical Stride Feet + Hydraulic Shin Struts + Knee Servos
    for (const side of [-1, 1]) {
      const footX = stride * side * 15 * moveBlend;
      const footY = side * 13.5;
      const footScale = 1 + (stride * side * 0.08 * moveBlend);

      ctx.save();
      ctx.translate(footX, footY);
      ctx.scale(footScale, footScale);

      // Heavy armored steel boot + twin forward toe claws + rear heel spur
      metalPlate(ctx, -11, -5.2, 22, 10.4, '#505963', '#252b31', '#111519', true);
      metalPlate(ctx, 10, -4.6, 5.5, 3.4, '#7d8894', '#3d454e', '#111519', false);
      metalPlate(ctx, 10, 1.2, 5.5, 3.4, '#7d8894', '#3d454e', '#111519', false);
      // Rust/mud grime near foot edge
      ctx.fillStyle = 'rgba(130, 62, 28, 0.42)';
      ctx.fillRect(-9, -3.5, 9, 7);
      rivets(ctx, [[-7, -2.5], [-7, 2.5], [6, 0]], 0.9);
      ctx.restore();

      // Brushed Chrome Hydraulic Shin Piston connecting pelvis to foot
      ctx.strokeStyle = '#1b2128';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(footX * 0.22, side * 9);
      ctx.lineTo(footX * 0.85, footY);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(footX * 0.26, side * 9);
      ctx.lineTo(footX * 0.78, footY);
      ctx.stroke();

      // Armored Knee Actuator Joint
      ctx.fillStyle = '#2d353e';
      ctx.beginPath(); ctx.arc(footX * 0.55, side * 11.5, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#12161b'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.beginPath(); ctx.arc(footX * 0.55, side * 11.5, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    // Lower Armored Pelvis Hub
    metalPlate(ctx, -9, -11, 18, 22, '#414952', '#22272e', '#101418', true);
    ctx.restore();

    // 3) INDEPENDENT 360-DEGREE SWIVELING COMBAT UPPER TORSO!
    ctx.save();
    ctx.rotate(m.torsoAngle || m.legAngle || 0);

    // Subtle gait shoulder-sway bounce while sprinting
    const bobX = isDocked ? 0 : Math.abs(stride) * 1.6 * moveBlend;
    ctx.translate(bobX, 0);

    // Twin Warm Forward Tactical Headlamp Cones (when active on land!)
    if (!isDocked) {
      const hlGrad = ctx.createLinearGradient(16, 0, 185, 0);
      hlGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
      hlGrad.addColorStop(1, 'rgba(254, 240, 138, 0.0)');
      ctx.fillStyle = hlGrad;
      ctx.beginPath();
      ctx.moveTo(14, -10);
      ctx.lineTo(185, -52);
      ctx.lineTo(185, 52);
      ctx.lineTo(14, 10);
      ctx.closePath();
      ctx.fill();
    }

    // Rear Jet-Sprint Thruster Pack + Plasma Flame when Boosting!
    metalPlate(ctx, -23, -12, 10, 24, '#3d454e', '#1c2127', '#101418', true);
    ctx.fillStyle = '#0f1317';
    ctx.fillRect(-25, -9, 3, 6);
    ctx.fillRect(-25, 3, 3, 6);
    if (!isDocked && m.boostFlash > 0) {
      const fl = 14 + m.boostFlash * 38;
      const fg = ctx.createLinearGradient(-25, 0, -25 - fl, 0);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, '#38f2ff');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-25, -9); ctx.lineTo(-25 - fl, -6); ctx.lineTo(-25, -3);
      ctx.moveTo(-25, 3); ctx.lineTo(-25 - fl, 6); ctx.lineTo(-25, 9);
      ctx.fill();
    }

    // Dual Heavy Mechanical Weapon Arms + Rotary Autocannons (with Recoil & Cooling Sleeves!)
    const barrelLen = 22 + tier * 2.4;
    for (const side of [-1, 1]) {
      const ay = side * 19;
      // Upper arm mount & elbow servo
      metalPlate(ctx, -9, ay - 5.5, 21, 11, '#58626e', '#2c333b', '#12161b', true);
      // Heavy Twin/Rotary Autocannon Receiver & Ventilated Barrel
      const rx = 8 - recoil * 6;
      metalPlate(ctx, rx, ay - 3.6, 13, 7.2, '#3a424a', '#1b2026', '#0e1115', false);
      metalPlate(ctx, rx + 11, ay - 2.4, barrelLen - 8, 2.2, '#cbd5e1', '#64748b', '#1e293b', false);
      metalPlate(ctx, rx + 11, ay + 0.3, barrelLen - 8, 2.2, '#cbd5e1', '#64748b', '#1e293b', false);
      // Muzzle brake collar
      ctx.fillStyle = '#1e242a';
      ctx.fillRect(rx + barrelLen, ay - 3, 3.2, 6);
      // Muzzle flash flare on shot
      if (recoil > 0.45 && !isDocked) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.beginPath();
        ctx.ellipse(rx + barrelLen + 8, ay, 8 * recoil, 4 * recoil, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Heavy Riveted Shoulder Pauldrons + Twin 4-Tube Shoulder Rocket Pods
    for (const side of [-1, 1]) {
      const py = side * 14;
      metalPlate(ctx, -13, py - 5.8, 24, 11.6, pal.top, pal.bot, '#12161a', true);
      // Chipped rust patina & yellow hazard stripe
      ctx.fillStyle = 'rgba(138, 60, 26, 0.36)';
      ctx.fillRect(-10, py - 4, 9, 8);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(4, py - 4.5, 4.5, 9);
      rivets(ctx, [[-10, py - 3.5], [-10, py + 3.5], [8, py - 3.5], [8, py + 3.5]], 0.95);
      // Compact Rocket Pod Tubes (Tier 2+ adds glowing warhead tips!)
      metalPlate(ctx, -11, side * 16.5 - 3, 12, 6, '#2e353d', '#161b20', '#0c0f13', false);
      ctx.fillStyle = tier >= 2 ? '#f97316' : '#94a3b8';
      ctx.fillRect(0.5, side * 16.5 - 2.1, 2.2, 1.7);
      ctx.fillRect(0.5, side * 16.5 + 0.5, 2.2, 1.7);
    }

    // Sloped Main Armored Combat Torso Carapace (NW highlight -> SE shadow)
    const torsoG = ctx.createLinearGradient(-15, -14, 16, 14);
    torsoG.addColorStop(0, pal.top);
    torsoG.addColorStop(0.55, pal.bot);
    torsoG.addColorStop(1, '#1c2128');
    ctx.fillStyle = torsoG;
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(18, 8);
    ctx.lineTo(9, 14.5);
    ctx.lineTo(-14, 13.5);
    ctx.lineTo(-17, 7);
    ctx.lineTo(-17, -7);
    ctx.lineTo(-14, -13.5);
    ctx.lineTo(9, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111519';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Top Armored Hatch, Heat Vents & Specular Bevel Edge
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -12.5); ctx.lineTo(8, -13.5); ctx.lineTo(16.5, -7);
    ctx.stroke();
    metalPlate(ctx, -10, -7.5, 16, 15, '#47515c', '#262d34', '#12161b', true);
    // Exhaust louver slats
    ctx.fillStyle = '#0e1216';
    for (let vy = -5; vy <= 5; vy += 3.2) ctx.fillRect(-8, vy, 6, 1.6);

    // Armored Head Cowl + Recessed Glowing Ballistic Glass Visor
    metalPlate(ctx, 2, -6.5, 13, 13, '#58626e', '#2a313a', '#101418', true);
    ctx.fillStyle = '#0a1017';
    ctx.beginPath();
    ctx.moveTo(14.5, -4.8); ctx.lineTo(14.5, 4.8); ctx.lineTo(8.5, 5.5); ctx.lineTo(8.5, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.visor;
    ctx.fillRect(10.5, -4.0, 3.4, 8.0);
    // Crisp white specular glass highlight on visor
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(11.4, -3.4, 1.2, 3.0);

    // Tactical Whip Antenna + Rivets
    rivets(ctx, [[-12, -9], [-12, 9], [6, -10], [6, 10]], 1.0);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-22, -17); ctx.stroke();
    ctx.fillStyle = '#38f2ff';
    ctx.beginPath(); ctx.arc(-22, -17, 1.7, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  // =========================================================================
  // ARMORED MECH-CARRIER BOAT ("RUST-BARGE LANDING CRAFT")
  // Carries your Fast-Running Mech VISIBLY locked onto its open Mech-Bay Deck!
  // =========================================================================
  function drawCarrierBoat(ctx, b, mech, elapsed) {
    const tier = b.tier || 1;
    const len = 54 + tier * 6;
    const wid = 28 + tier * 2.8;
    const spd = Math.hypot(b.vx || 0, b.vy || 0);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    // 1) Animated Foaming Rust-Sea Wake V-Trail
    if (spd > 14 || b.boostFlash > 0) {
      const wakeLen = 36 + spd * 0.25 + (b.boostFlash || 0) * 45;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(len * 0.68, -wid * 0.45);
      ctx.lineTo(-len * 0.9 - wakeLen * 0.5, -wid * 1.35);
      ctx.moveTo(len * 0.68, wid * 0.45);
      ctx.lineTo(-len * 0.9 - wakeLen * 0.5, wid * 1.35);
      ctx.stroke();

      // Rear Propeller / Hydro-Jet Churn Foam
      const jetCol = b.boostFlash > 0 ? 'rgba(56, 242, 255, 0.72)' : 'rgba(203, 213, 225, 0.38)';
      ctx.fillStyle = jetCol;
      for (const py of [-wid * 0.45, wid * 0.45]) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.88 - wakeLen * 0.22, py, wakeLen * 0.28, 5.5 + (b.boostFlash || 0) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2) Directional Shadow on Dark Water
    ctx.fillStyle = 'rgba(2, 6, 10, 0.48)';
    ctx.fillRect(-len * 0.88 + 8, -wid * 0.92 + 10, len * 1.78, wid * 1.84);

    // 3) Forward Searchlight Cones over the Rust-Sea
    const slGrad = ctx.createLinearGradient(len * 0.75, 0, len * 0.75 + 210, 0);
    slGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    slGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = slGrad;
    ctx.beginPath();
    ctx.moveTo(len * 0.72, -wid * 0.52);
    ctx.lineTo(len * 0.72 + 210, -wid * 2.1);
    ctx.lineTo(len * 0.72 + 210, wid * 2.1);
    ctx.lineTo(len * 0.72, wid * 0.52);
    ctx.closePath();
    ctx.fill();

    // 4) Heavy Weathered Metallic Landing-Craft Hull & Twin Side Pontoons
    const hullTop = tier >= 4 ? '#4d5866' : tier >= 3 ? '#525e68' : tier >= 2 ? '#655c4e' : '#7b553b';
    const hullBot = tier >= 4 ? '#1e242c' : tier >= 3 ? '#262d35' : tier >= 2 ? '#363028' : '#452b1b';

    // Outer Armored Sponsons (Port & Starboard)
    metalPlate(ctx, -len * 0.86, -wid * 1.02, len * 1.54, wid * 0.30, hullTop, hullBot, '#111519', true);
    metalPlate(ctx, -len * 0.86, wid * 0.72, len * 1.54, wid * 0.30, hullTop, hullBot, '#111519', true);

    // Main Wide Flat-Bottomed Steel Carrier Hull
    const hGrad = ctx.createLinearGradient(-len * 0.85, -wid, len * 0.9, wid);
    hGrad.addColorStop(0, hullTop);
    hGrad.addColorStop(1, hullBot);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(len * 0.94, -wid * 0.64);
    ctx.lineTo(len * 0.94, wid * 0.64);
    ctx.lineTo(len * 0.68, wid * 0.92);
    ctx.lineTo(-len * 0.88, wid * 0.90);
    ctx.lineTo(-len * 0.92, wid * 0.55);
    ctx.lineTo(-len * 0.92, -wid * 0.55);
    ctx.lineTo(-len * 0.88, -wid * 0.90);
    ctx.lineTo(len * 0.68, -wid * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111519';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Hydraulic Bow Mech-Drop Ramp with Hazard Chevrons!
    metalPlate(ctx, len * 0.64, -wid * 0.58, len * 0.28, wid * 1.16, '#5c6670', '#343b42', '#12161b', true);
    for (let hy = -wid * 0.50; hy < wid * 0.48; hy += 9) {
      ctx.fillStyle = (Math.floor((hy + 100) / 9) & 1) === 0 ? '#d97706' : '#181c20';
      ctx.fillRect(len * 0.83, hy, 5, 7);
    }

    // Rust Weathering Streaks along Gunwales
    ctx.fillStyle = 'rgba(138, 62, 28, 0.38)';
    ctx.fillRect(-len * 0.55, -wid * 0.88, len * 0.42, 6);
    ctx.fillRect(-len * 0.22, wid * 0.78, len * 0.38, 6);

    // 5) OPEN RECESSED MID-DECK ARMORED MECH-BAY PAD!
    const bayX = -len * 0.36;
    const bayY = -wid * 0.56;
    const bayW = len * 0.86;
    const bayH = wid * 1.12;
    metalPlate(ctx, bayX, bayY, bayW, bayH, '#323941', '#1e2329', '#101418', false);
    // Steel Deck Grating Ribs
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
    ctx.lineWidth = 1.2;
    for (let gx = bayX + 8; gx < bayX + bayW - 4; gx += 8) {
      ctx.beginPath(); ctx.moveTo(gx, bayY + 2); ctx.lineTo(gx, bayY + bayH - 2); ctx.stroke();
    }
    // Yellow Corner Mech-Lock Brackets
    ctx.strokeStyle = mech && mech.onBoat ? '#38f2ff' : '#d97706';
    ctx.lineWidth = 2.2;
    const pad = 5;
    for (const [cx, cy, dx, dy] of [
      [bayX + pad, bayY + pad, 9, 9],
      [bayX + bayW - pad, bayY + pad, -9, 9],
      [bayX + pad, bayY + bayH - pad, 9, -9],
      [bayX + bayW - pad, bayY + bayH - pad, -9, -9],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
      ctx.stroke();
    }

    // 6) VISIBLE FAST-RUNNING MECH PARKED & LOCKED ONTO THE MECH-BAY DECK!
    if (mech && mech.onBoat) {
      const bayCenterX = bayX + bayW * 0.52;
      const dockedMech = {
        x: bayCenterX,
        y: 0,
        tier: mech.tier || 1,
        legAngle: 0,
        torsoAngle: (b.turretAngle !== undefined ? b.turretAngle - b.angle : 0) * 0.45,
        walkPhase: 0,
        moveSpeed: 0,
        recoil: 0,
        boostFlash: 0,
      };
      drawRunnerMech(ctx, dockedMech, elapsed, true);

      // Glowing Hydraulic Deck Lock-Clamps holding Mech boots securely!
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bayCenterX - 10, -16, 20, 3);
      ctx.fillRect(bayCenterX - 10, 13, 20, 3);
    }

    // 7) Armored Stern Engine Cowling + Starboard Wheelhouse Bridge + Rotating Radar
    metalPlate(ctx, -len * 0.84, -wid * 0.52, len * 0.40, wid * 1.04, '#47505a', '#232830', '#111519', true);
    // Starboard Bridge Cabin
    metalPlate(ctx, -len * 0.76, wid * 0.14, len * 0.30, wid * 0.56, '#5f6b78', '#2f3740', '#101418', true);
    // Armored Bridge Glass Windows
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(-len * 0.52, wid * 0.22, 5, wid * 0.40);
    ctx.fillStyle = '#38f2ff';
    ctx.fillRect(-len * 0.50, wid * 0.24, 2, wid * 0.36);

    // Spinning Roof Radar Bar
    ctx.save();
    ctx.translate(-len * 0.62, wid * 0.42);
    ctx.rotate(elapsed * 2.6);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.fillStyle = '#38f2ff';
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Twin Rear Exhaust Stacks & Bow Searchlight Bulbs
    ctx.fillStyle = '#14181d';
    ctx.beginPath(); ctx.arc(-len * 0.70, -wid * 0.24, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-len * 0.70, -wid * 0.02, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(len * 0.87, -wid * 0.52, 4, 5);
    ctx.fillRect(len * 0.87, wid * 0.52 - 5, 4, 5);

    rivets(ctx, [
      [-len * 0.80, -wid * 0.86], [0, -wid * 0.86], [len * 0.56, -wid * 0.86],
      [-len * 0.80, wid * 0.86], [0, wid * 0.86], [len * 0.56, wid * 0.86],
    ], 1.2);

    ctx.restore();

    // 8) Independent 360-Degree Swiveling Port-Stern Naval Autocannon Turret!
    const tLocalX = -len * 0.64;
    const tLocalY = -wid * 0.34;
    const cosA = Math.cos(b.angle), sinA = Math.sin(b.angle);
    const tx = b.x + tLocalX * cosA - tLocalY * sinA;
    const ty = b.y + tLocalX * sinA + tLocalY * cosA;
    const recoil = b.recoil || 0;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(b.turretAngle || b.angle);
    const tg = ctx.createRadialGradient(-3, -3, 2, 0, 0, 12 + tier);
    tg.addColorStop(0, '#626f7c');
    tg.addColorStop(1, '#232930');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(0, 0, 10 + tier * 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#101418'; ctx.lineWidth = 1.8; ctx.stroke();

    const barrels = tier >= 3 ? [-5.5, -1.8, 1.8, 5.5] : tier >= 2 ? [-3.5, 3.5] : [0];
    for (const by of barrels) {
      metalPlate(ctx, 7 - recoil * 6, by - 1.7, 22 + tier * 2.2, 3.4, '#cbd5e1', '#64748b', '#1e293b', false);
    }
    opticLens(ctx, 2, 0, 3.0, '#e0fbff', '#0284c7');
    ctx.restore();
  }

  // =========================================================================
  // YOU: Small Scrappy Weathered Utility Robot ("UNIT-07")
  // =========================================================================
  function drawSmallBot(ctx, bot, elapsed) {
    ctx.save();
    ctx.translate(bot.x, bot.y);

    // Directional NW->SE cast shadow
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath(); ctx.ellipse(4.5, 11, 12.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    // Forward headlamp cone
    ctx.save();
    ctx.rotate(bot.aimAngle);
    const cone = ctx.createLinearGradient(8, 0, 118, 0);
    cone.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
    cone.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(118, -36); ctx.lineTo(118, 36); ctx.lineTo(6, 3); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Plasma Cutter welding arc
    if (bot.arcTimer > 0) {
      const t = bot.arcTimer / 0.18;
      ctx.save();
      ctx.rotate(bot.aimAngle);
      ctx.strokeStyle = `rgba(56, 242, 255, ${t})`;
      ctx.lineWidth = 5 * t;
      ctx.beginPath(); ctx.arc(0, 0, 39, -0.9, 0.9); ctx.stroke();
      ctx.restore();
    }

    // Animated Detailed Mini Rubber Tank Treads with Drive Sprockets
    const phase = bot.moving ? (bot.walkPhase || 0) * 3.5 : 0;
    treadBelt(ctx, -11, 1.5, 6.2, 11.5, phase);
    treadBelt(ctx, 4.8, 1.5, 6.2, 11.5, -phase);

    // Articulated 2-Segment Welding / Plasma Cutter Arm with Copper Coil
    ctx.save();
    ctx.rotate(bot.aimAngle);
    metalPlate(ctx, 5, 2.2, 10, 4.4, '#707b87', '#384048', '#14181d', false);
    metalPlate(ctx, 13, 2.8, 7, 3.2, '#b45309', '#78350f', '#1a120a', false);
    ctx.fillStyle = '#38f2ff';
    ctx.fillRect(19.5, 3.1, 4.2, 2.6);
    ctx.restore();

    // Chipped Industrial Yellow-Ochre Metallic Chassis + Scratched Steel Edges
    metalPlate(ctx, -9.5, -8.5, 19, 14.5, '#e59417', '#8c4409', '#161b20', true);
    // Rust patch + rivets
    ctx.fillStyle = 'rgba(124, 45, 18, 0.35)';
    ctx.fillRect(-8.5, 0.5, 7, 4.5);
    rivets(ctx, [[-7.5, -6.5], [7.5, -6.5], [-7.5, 4.2], [7.5, 4.2]], 0.8);

    // Recessed Dark Steel Camera Lens Bezel + Glass Cyan Optic Eye
    metalPlate(ctx, -6.8, -6.2, 13.6, 6.8, '#283038', '#0d1218', '#090c10', false);
    const ex = Math.cos(bot.aimAngle) * 2.5;
    const ey = Math.sin(bot.aimAngle) * 1.1;
    opticLens(ctx, ex, -2.8 + ey, 2.6, '#e0fbff', '#06b6d4');

    // Rear Battery Status Micro-Bar
    const batPct = clamp((bot.energy || 0) / (bot.maxEnergy || 100), 0, 1);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, 2.4, 10, 2.2);
    ctx.fillStyle = batPct > 0.25 ? '#4ade80' : '#ef4444';
    ctx.fillRect(-5, 2.4, 10 * batPct, 2.2);

    // Bent Tactical Wire Antenna + Blinking LED
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(4.5, -8.5); ctx.lineTo(7.5, -16.5); ctx.stroke();
    opticLens(ctx, 7.5, -16.5, 2.0, '#ffffff', batPct > 0.25 ? '#38f2ff' : '#ef4444');
    ctx.restore();
  }

  // =========================================================================
  // DEPLOYABLE COMPANION ROBOTS (Escort Gun-Drone & Salvage Harvester Bot)
  // =========================================================================
  function drawCompanion(ctx, comp, elapsed) {
    ctx.save();
    ctx.translate(comp.x, comp.y);
    if (comp.kind === 'escort') {
      const bob = Math.sin(elapsed * 5 + comp.phase) * 3;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(5, 16, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(0, bob);

      // Carbon-steel tri-rotor struts + shrouded ducted fans
      ctx.strokeStyle = '#252c34';
      ctx.lineWidth = 3;
      for (const [rx, ry] of [[-12, -9], [12, -9], [0, 12]]) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rx, ry); ctx.stroke();
      }
      for (const [rx, ry] of [[-12, -9], [12, -9], [0, 12]]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.beginPath(); ctx.arc(rx, ry, 6.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6; ctx.stroke();
        // Motion-blur rotor blades
        const rot = elapsed * 24 + comp.phase;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rx + Math.cos(rot) * 5, ry + Math.sin(rot) * 5);
        ctx.lineTo(rx - Math.cos(rot) * 5, ry - Math.sin(rot) * 5);
        ctx.stroke();
      }

      ctx.rotate(comp.angle);
      // Twin under-slung mini blasters
      metalPlate(ctx, 5, -6, 10, 2.5, '#cbd5e1', '#475569', '#0f172a', false);
      metalPlate(ctx, 5, 3.5, 10, 2.5, '#cbd5e1', '#475569', '#0f172a', false);
      // Armored metallic central core
      const cg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
      cg.addColorStop(0, '#64748b');
      cg.addColorStop(1, '#1e293b');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.stroke();
      opticLens(ctx, 4.2, 0, 3.2, '#e0fbff', '#06b6d4');
    } else {
      // High-Detail 4-Wheeled Salvage Harvester Bot with Magnetic Claw & Scrap Hopper!
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(4.5, 9.5, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(comp.angle);
      // 4 rugged rubber tires
      ctx.fillStyle = '#111519';
      ctx.fillRect(-9, -10.5, 7, 3.5);
      ctx.fillRect(2, -10.5, 7, 3.5);
      ctx.fillRect(-9, 7, 7, 3.5);
      ctx.fillRect(2, 7, 7, 3.5);
      // Weathered olive-industrial chassis
      metalPlate(ctx, -9, -7.5, 18, 15, '#6d8a2e', '#364a14', '#141a0d', true);
      // Rear salvage hopper with glint bits
      metalPlate(ctx, -8, -5.5, 8, 11, '#2b323a', '#161a1f', '#0d1014', false);
      ctx.fillStyle = '#d97706'; ctx.fillRect(-6.5, -3.5, 3, 3);
      ctx.fillStyle = '#38f2ff'; ctx.fillRect(-3.5, 1, 2.5, 2.5);
      // Front magnetic scoop claw
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(9, -4.5); ctx.lineTo(14, -2.5);
      ctx.moveTo(9, 4.5); ctx.lineTo(14, 2.5);
      ctx.stroke();
      opticLens(ctx, 4.5, 0, 2.8, '#fef08a', '#ca8a04');
    }
    ctx.restore();
  }

  // ---- Physical Magnetic Salvage Pickups ----
  function drawPickup(ctx, pk, elapsed) {
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.arc(2, 3, 6, 0, Math.PI * 2); ctx.fill();
    if (pk.kind === 'core') {
      const p = 0.75 + 0.25 * Math.sin(elapsed * 7 + pk.x);
      opticLens(ctx, 0, 0, 5.2, `rgba(224, 251, 255, ${p})`, '#0284c7');
    } else if (pk.kind === 'alloy') {
      metalPlate(ctx, -4.8, -3.6, 9.6, 7.2, '#cbd5e1', '#64748b', '#1e293b', false);
    } else {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.arc(0, 0, 1.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ---- Outpost Structures (Matched Weathered Metallic Quality) ----
  function drawStructure(ctx, st, elapsed, ghost = false) {
    ctx.save();
    ctx.translate(st.x, st.y);
    if (ghost) ctx.globalAlpha = 0.58;
    else {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(7, 9, (st.radius || 20) * 1.08, (st.radius || 20) * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    }

    if (st.type === 'repair_pylon') {
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
      g.addColorStop(0, '#55606b');
      g.addColorStop(1, '#232930');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111519'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 11 + Math.sin(elapsed * 5) * 2, 0, Math.PI * 2); ctx.stroke();
      opticLens(ctx, 0, 0, 5.0, '#dcfce7', '#16a34a');
    } else if (st.type === 'scrap_barricade') {
      metalPlate(ctx, -26, -12, 52, 24, '#605d58', '#33312f', '#141312', true);
      metalPlate(ctx, -20, -8, 14, 16, '#9c4e24', '#5c2b12', '#1c120c', false);
      metalPlate(ctx, 6, -8, 14, 16, '#9c4e24', '#5c2b12', '#1c120c', false);
      rivets(ctx, [[-23, -8], [-23, 8], [23, -8], [23, 8]], 1.2);
    } else if (st.type === 'sentry_tripod') {
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 20);
      g.addColorStop(0, '#4f5863');
      g.addColorStop(1, '#21272e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#12161b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.rotate(st.angle || 0);
      metalPlate(ctx, -8, -8.5, 19, 17, '#64707d', '#313942', '#12161b', true);
      metalPlate(ctx, 10, -5.2, 18, 3.2, '#e2e8f0', '#64748b', '#1e293b', false);
      metalPlate(ctx, 10, 2.0, 18, 3.2, '#e2e8f0', '#64748b', '#1e293b', false);
      opticLens(ctx, 1, 0, 3.5, '#e0fbff', '#0284c7');
    } else if (st.type === 'escort_drone' || st.type === 'salvage_bot') {
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // REALISTIC WEATHERED ROGUE WAR MACHINES (Sea + Land + 4 Colossal Bosses!)
  // =========================================================================
  function drawWarMachine(ctx, en, elapsed) {
    ctx.save();
    ctx.translate(en.x, en.y);
    const flash = en.hitFlash > 0;
    const stunned = (en.stunTimer || 0) > 0;
    const phase = elapsed * 8 + (en.id ? en.id.length * 1.7 : 0);

    // Directional NW->SE cast shadow
    ctx.fillStyle = 'rgba(4, 6, 8, 0.44)';
    ctx.beginPath();
    ctx.ellipse(en.isBoss ? 14 : 6, en.isBoss ? 16 : 9, en.radius * 1.08, en.radius * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    if (en.isBoss) {
      if (en.kind === 'octo_mech') {
        // KRAKEN EXCAVATOR MK-IX: 8 Articulated Hydraulic Steel Legs + Armored Reactor Core!
        for (let t = 0; t < 8; t++) {
          const baseA = (t / 8) * Math.PI * 2 + elapsed * 0.30;
          const stride = Math.sin(elapsed * 4 + t * 1.6) * 15;
          const mx = Math.cos(baseA) * 58;
          const my = Math.sin(baseA) * 58;
          const ex = Math.cos(baseA) * (106 + stride);
          const ey = Math.sin(baseA) * (106 + stride);

          ctx.strokeStyle = '#14181d';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();

          ctx.strokeStyle = flash ? '#ffffff' : '#535e69';
          ctx.lineWidth = 9.5;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();

          // Chrome hydraulic piston glint along upper segment
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(mx * 0.35, my * 0.35); ctx.lineTo(mx * 0.88, my * 0.88); ctx.stroke();

          ctx.fillStyle = '#9a3412';
          ctx.beginPath(); ctx.arc(mx, my, 7.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#14181d'; ctx.lineWidth = 1.6; ctx.stroke();
          opticLens(ctx, ex, ey, 6.2, '#fca5a5', '#b91c1c');
        }
        const bg = ctx.createRadialGradient(-14, -14, 8, 0, 0, 52);
        bg.addColorStop(0, flash ? '#ffffff' : '#525d69');
        bg.addColorStop(1, flash ? '#e2e8f0' : '#1b2127');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 4; ctx.stroke();
        rivets(ctx, [[0, -38], [38, 0], [0, 38], [-38, 0], [27, -27], [-27, -27], [27, 27], [-27, 27]], 2.2);
        opticLens(ctx, 0, 0, 15 + Math.sin(elapsed * 6) * 2, '#fecaca', '#dc2626');
      } else if (en.kind === 'smelter_worm') {
        // SMELTER LEVIATHAN: 8 Armored Plated Furnace Segments with Glowing Vents
        for (let s = 7; s >= 0; s--) {
          const ang = en.angle + Math.PI;
          const dist = s * 31;
          const wig = Math.sin(elapsed * 4.2 - s * 0.7) * 18;
          const px = Math.cos(ang) * dist - Math.sin(ang) * wig;
          const py = Math.sin(ang) * dist + Math.cos(ang) * wig;
          const rad = s === 0 ? 42 : Math.max(17, 36 - s * 2.5);
          const sg = ctx.createRadialGradient(px - rad * 0.3, py - rad * 0.3, 4, px, py, rad);
          sg.addColorStop(0, flash ? '#ffffff' : '#4a4542');
          sg.addColorStop(1, flash ? '#e2e8f0' : '#181615');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#78716c'; ctx.lineWidth = 2.8; ctx.stroke();
          opticLens(ctx, px, py, rad * 0.36, '#fef08a', '#ea580c');
        }
      } else if (en.kind === 'cryo_tank') {
        // CRYO-BASTION SUPER-TANK: Dual Frost-Crusted Treads + Twin Cryo Rail-Turrets
        ctx.rotate(en.angle);
        treadBelt(ctx, -68, -48, 136, 17, elapsed * 18);
        treadBelt(ctx, -68, 31, 136, 17, elapsed * 18);
        metalPlate(ctx, -62, -35, 124, 70, flash ? '#ffffff' : '#47647f', flash ? '#f1f5f9' : '#1f3040', '#38f2ff', true);
        metalPlate(ctx, -46, -24, 86, 48, '#32485e', '#192634', '#0f172a', true);
        rivets(ctx, [[-54, -28], [54, -28], [-54, 28], [54, 28]], 2.2);
        metalPlate(ctx, 14, -18, 64, 9, '#cbd5e1', '#64748b', '#1e293b', false);
        metalPlate(ctx, 14, 9, 64, 9, '#cbd5e1', '#64748b', '#1e293b', false);
        opticLens(ctx, -16, 0, 16, '#e0fbff', '#0284c7');
      } else {
        // APEX-00 AUTONOMOUS DREADNOUGHT CARRIER: Triple-Deck Crimson-Gunmetal Fortress
        ctx.rotate(en.angle);
        treadBelt(ctx, -76, -52, 152, 16, elapsed * 14);
        treadBelt(ctx, -76, 36, 152, 16, elapsed * 14);
        metalPlate(ctx, -72, -42, 144, 84, flash ? '#ffffff' : '#434b54', flash ? '#f1f5f9' : '#1c2026', '#b91c1c', true);
        metalPlate(ctx, -44, -28, 88, 56, '#991b1b', '#450a0a', '#180505', true);
        // 4 corner deck gun turrets
        for (const [gx, gy] of [[-52, -26], [52, -26], [-52, 26], [52, 26]]) {
          metalPlate(ctx, gx - 8, gy - 6, 16, 12, '#64748b', '#334155', '#0f172a', false);
          metalPlate(ctx, gx + 6, gy - 2, 14, 4, '#e2e8f0', '#64748b', '#0f172a', false);
        }
        rivets(ctx, [[-64, -34], [64, -34], [-64, 34], [64, 34]], 2.2);
        opticLens(ctx, 0, 0, 14, '#fecaca', '#dc2626');
      }
    } else if (en.kind === 'gunboat_drone') {
      // SEA WAR MACHINE: Armored Autonomous Patrol Gunboat
      ctx.rotate(en.angle);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.30)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, -9); ctx.lineTo(-28, -19);
      ctx.moveTo(14, 9); ctx.lineTo(-28, 19);
      ctx.stroke();

      const hg = ctx.createLinearGradient(-22, -13, 24, 13);
      hg.addColorStop(0, flash ? '#ffffff' : '#58626e');
      hg.addColorStop(1, flash ? '#f1f5f9' : '#232930');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(26, 0); ctx.lineTo(12, 13); ctx.lineTo(-22, 11); ctx.lineTo(-22, -11); ctx.lineTo(12, -13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111519'; ctx.lineWidth = 1.8; ctx.stroke();
      // Crimson war stripes & deck turret
      metalPlate(ctx, -12, -7, 18, 14, '#991b1b', '#450a0a', '#14181d', true);
      metalPlate(ctx, 3, -2.2, 16, 4.4, '#cbd5e1', '#64748b', '#1e293b', false);
      opticLens(ctx, -2, 0, 3.2, '#fecaca', '#dc2626');
    } else if (en.kind === 'hydro_serpent') {
      // SEA WAR MACHINE: Articulated Armored Hydro-Serpent Drone
      for (let s = 5; s >= 0; s--) {
        const ang = en.angle + Math.PI;
        const dist = s * 13;
        const wig = Math.sin(elapsed * 6.5 - s * 0.9) * 8;
        const px = Math.cos(ang) * dist - Math.sin(ang) * wig;
        const py = Math.sin(ang) * dist + Math.cos(ang) * wig;
        const r = s === 0 ? 13 : Math.max(5.5, 11.5 - s * 1.1);
        const sg = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, r);
        sg.addColorStop(0, flash ? '#ffffff' : '#52606d');
        sg.addColorStop(1, '#1d242b');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f1419'; ctx.lineWidth = 1.4; ctx.stroke();
        if (s === 0) opticLens(ctx, px + Math.cos(en.angle) * 4, py + Math.sin(en.angle) * 4, 3.8, '#fecaca', '#dc2626');
        else {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (en.kind === 'heavy_tank') {
      // LAND WAR MACHINE: Sloped ERA-Armored Autonomous Heavy Tank
      ctx.rotate(en.angle);
      treadBelt(ctx, -27, -22, 54, 9.5, phase * 1.6);
      treadBelt(ctx, -27, 12.5, 54, 9.5, phase * 1.6);
      metalPlate(ctx, -23, -14.5, 46, 29, flash ? '#ffffff' : '#4a535d', flash ? '#f1f5f9' : '#242a30', '#111519', true);
      // Reactive armor side bricks
      metalPlate(ctx, -18, -14, 9, 4, '#6b7280', '#374151', '#111519', false);
      metalPlate(ctx, -6, -14, 9, 4, '#6b7280', '#374151', '#111519', false);
      metalPlate(ctx, -18, 10, 9, 4, '#6b7280', '#374151', '#111519', false);
      metalPlate(ctx, -6, 10, 9, 4, '#6b7280', '#374151', '#111519', false);
      // Armored Crimson-Steel Turret + Heavy Cannon with Bore Evacuator
      metalPlate(ctx, -11, -10.5, 22, 21, '#991b1b', '#4c1010', '#14181d', true);
      metalPlate(ctx, 9, -3.2, 28, 6.4, '#cbd5e1', '#64748b', '#1e293b', false);
      metalPlate(ctx, 18, -4.4, 7, 8.8, '#475569', '#1e293b', '#0f172a', false);
      rivets(ctx, [[-8, -7], [8, -7], [-8, 7], [8, 7]], 1.0);
      opticLens(ctx, 6, -4.5, 2.8, '#fecaca', '#ef4444');
    } else if (en.kind === 'saw_crawler') {
      // LAND WAR MACHINE: Tracked Demolition Saw-Crawler
      ctx.rotate(en.angle);
      treadBelt(ctx, -19, -16.5, 31, 7.5, phase * 2);
      treadBelt(ctx, -19, 9, 31, 7.5, phase * 2);
      metalPlate(ctx, -16, -11.5, 25, 23, flash ? '#ffffff' : '#655c54', flash ? '#f1f5f9' : '#35302b', '#141312', true);
      ctx.fillStyle = 'rgba(138, 60, 26, 0.45)';
      ctx.fillRect(-13, -8, 10, 16);
      // Spinning Toothed Circular Steel Sawblade!
      ctx.save();
      ctx.translate(16, 0);
      ctx.rotate(elapsed * 14);
      const sg = ctx.createRadialGradient(-2, -2, 2, 0, 0, 12);
      sg.addColorStop(0, '#f8fafc');
      sg.addColorStop(1, '#64748b');
      ctx.fillStyle = sg;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = i % 2 === 0 ? 12.5 : 9.2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      opticLens(ctx, -1, 0, 3.4, '#fecaca', '#dc2626');
    } else if (en.kind === 'strider_bot') {
      // LAND WAR MACHINE: Articulated Bipedal Combat Strider
      ctx.rotate(en.angle);
      const st = Math.sin(phase) * 7;
      // Animated steel legs
      metalPlate(ctx, -6 + st, -17, 13, 6, '#4b5563', '#1f2937', '#0f172a', false);
      metalPlate(ctx, -6 - st, 11, 13, 6, '#4b5563', '#1f2937', '#0f172a', false);
      // Twin arm autocannons
      metalPlate(ctx, 7, -14.5, 19, 4.2, '#cbd5e1', '#64748b', '#1e293b', false);
      metalPlate(ctx, 7, 10.3, 19, 4.2, '#cbd5e1', '#64748b', '#1e293b', false);
      // Sloped Armored Torso & Crimson Shoulder Core
      metalPlate(ctx, -14, -13, 28, 26, flash ? '#ffffff' : '#4a5562', flash ? '#f1f5f9' : '#222931', '#101418', true);
      metalPlate(ctx, -8, -9.5, 18, 19, '#991b1b', '#450a0a', '#14181d', true);
      rivets(ctx, [[-11, -10], [-11, 10], [11, -10], [11, 10]], 0.9);
      opticLens(ctx, 9, 0, 3.8, '#fecaca', '#ef4444');
    } else if (en.kind === 'sentinel_orb') {
      // LAND WAR MACHINE: Armored Hovering Gyro-Sentinel Sphere
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, en.radius + 4.5, elapsed * 3.5, elapsed * 3.5 + Math.PI * 1.35); ctx.stroke();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, en.radius + 2.2, -elapsed * 2.8, -elapsed * 2.8 + Math.PI * 1.1); ctx.stroke();

      const og = ctx.createRadialGradient(-en.radius * 0.35, -en.radius * 0.35, 2, 0, 0, en.radius);
      og.addColorStop(0, flash ? '#ffffff' : '#64748b');
      og.addColorStop(0.55, flash ? '#e2e8f0' : '#27303a');
      og.addColorStop(1, '#0f141a');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(0, 0, en.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0c1015'; ctx.lineWidth = 1.6; ctx.stroke();
      opticLens(ctx, Math.cos(en.angle) * 6.5, Math.sin(en.angle) * 6.5, 5.2, '#fecaca', '#dc2626');
    } else {
      // LAND WAR MACHINE: Animated 4-Legged Rusted Scrap-Hound Hunter Bot
      ctx.rotate(en.angle);
      const st = Math.sin(phase * 1.4) * 6;
      ctx.strokeStyle = '#252b32';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8, -7); ctx.lineTo(-10 + st, -13);
      ctx.moveTo(6, -7); ctx.lineTo(8 - st, -13);
      ctx.moveTo(-8, 7); ctx.lineTo(-10 - st, 13);
      ctx.moveTo(6, 7); ctx.lineTo(8 + st, 13);
      ctx.stroke();

      metalPlate(ctx, -14, -8, 24, 16, flash ? '#ffffff' : '#854229', flash ? '#f1f5f9' : '#4a2112', '#1a0e09', true);
      metalPlate(ctx, 7, -6, 9, 12, '#3a424a', '#1b2026', '#0e1115', true);
      rivets(ctx, [[-10, -5], [-10, 5], [4, -5], [4, 5]], 0.8);
      opticLens(ctx, 13.5, 0, 2.8, '#fecaca', '#ef4444');
    }

    // Crackling blue EMP Stun arcs when zapped by UNIT-07's EMP Nova (Q)!
    if (stunned) {
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, en.radius + 6, elapsed * 10, elapsed * 10 + 1.8);
      ctx.moveTo(-en.radius, 0); ctx.lineTo(0, -6); ctx.lineTo(en.radius, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Desolate Smog-Day / Rust-Sunset / Ash-Night + Dynamic Ash-Squall Overlay ----
  function drawAtmosphereOverlay(ctx, w, h, dayPhase, stormStrength, screenLights) {
    let r = 158, g = 112, b = 72, a = 0.08;
    if (dayPhase >= 0.45 && dayPhase < 0.65) {
      const t = Math.sin(((dayPhase - 0.45) / 0.20) * Math.PI);
      r = 198; g = 74; b = 32; a = 0.08 + t * 0.24;
    } else if (dayPhase >= 0.65 && dayPhase < 0.92) {
      const t = Math.sin(((dayPhase - 0.65) / 0.27) * Math.PI);
      r = 8; g = 12; b = 18; a = 0.08 + t * 0.56;
    } else if (dayPhase >= 0.92) {
      const t = Math.sin(((dayPhase - 0.92) / 0.08) * Math.PI);
      r = 178; g = 104; b = 56; a = 0.08 + t * 0.14;
    }

    if (stormStrength > 0.01) {
      r = lerp(r, 176, stormStrength * 0.75);
      g = lerp(g, 118, stormStrength * 0.75);
      b = lerp(b, 64, stormStrength * 0.75);
      a = Math.min(0.68, a + stormStrength * 0.30);
    }

    ctx.save();
    ctx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    if ((dayPhase >= 0.55 && dayPhase <= 0.96) || stormStrength > 0.35) {
      if (screenLights && screenLights.length) {
        ctx.globalCompositeOperation = 'lighter';
        for (const lt of screenLights) {
          const gr = ctx.createRadialGradient(lt.x, lt.y, 4, lt.x, lt.y, lt.r);
          gr.addColorStop(0, `rgba(${lt.col || '56, 242, 255'}, ${(Math.max(0.25, a) * 0.58).toFixed(3)})`);
          gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(lt.x, lt.y, lt.r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  global.RustseaRenderer = {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ChunkCache,
    drawTerrainChunks,
    drawHomeBunker,
    drawPier,
    drawWreck,
    drawProp,
    drawCrate,
    drawRelay,
    drawTraderBot,
    drawRunnerMech,
    drawCarrierBoat,
    drawSmallBot,
    drawCompanion,
    drawPickup,
    drawStructure,
    drawWarMachine,
    drawAtmosphereOverlay,
  };
})(window);
