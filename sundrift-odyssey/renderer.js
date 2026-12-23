// Sundrift Odyssey — Painterly 2D Canvas Renderer + Fast LRU 512x512 Terrain Chunk Cache
(function (global) {
  'use strict';

  const CFG = global.SUNDRIFT_CONFIG || {};
  const { noise2D, fbm } = global.SundriftWorld;

  const CHUNK_SIZE = CFG.CHUNK_SIZE || 512;
  const MAX_CACHED_CHUNKS = CFG.MAX_CACHED_CHUNKS || 48;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ---- Buildable Island Structures ----
  const BUILD_DEFS = {
    campfire: {
      id: 'campfire',
      name: 'Harbor Campfire',
      short: 'Campfire',
      timber: 12,
      stone: 6,
      gold: 0,
      radius: 18,
      hp: 140,
      desc: 'Heals nearby explorer & lights up night',
    },
    stone_wall: {
      id: 'stone_wall',
      name: 'Stone Wall',
      short: 'Wall',
      timber: 4,
      stone: 14,
      gold: 0,
      radius: 24,
      hp: 320,
      desc: 'Sturdy island fortification wall',
    },
    watchtower: {
      id: 'watchtower',
      name: 'Watchtower',
      short: 'Tower',
      timber: 22,
      stone: 14,
      gold: 20,
      radius: 22,
      hp: 220,
      range: 420,
      fireRate: 0.75,
      damage: 24,
      desc: 'Fires arrows at island monsters',
    },
    harbor_cannon: {
      id: 'harbor_cannon',
      name: 'Coastal Cannon',
      short: 'Cannon',
      timber: 24,
      stone: 20,
      gold: 45,
      radius: 26,
      hp: 260,
      range: 640,
      fireRate: 1.55,
      damage: 52,
      desc: 'Blasts pirate ships & sea monsters',
    },
    windmill: {
      id: 'windmill',
      name: 'Trade Windmill',
      short: 'Windmill',
      timber: 32,
      stone: 16,
      gold: 50,
      radius: 28,
      hp: 240,
      desc: 'Generates +8 Gold every 6 seconds!',
    },
  };

  const HOTBAR_KEYS = ['campfire', 'stone_wall', 'watchtower', 'harbor_cannon', 'windmill'];

  // ---- Fast On-Demand 512x512 Terrain Chunk Cache (Makes 24,000x24,000 Load Instantly!) ----
  class ChunkCache {
    constructor(world) {
      this.world = world;
      this.map = new Map();
    }

    getChunk(cx, cy) {
      const key = cx + ',' + cy;
      let entry = this.map.get(key);
      if (entry) {
        // Refresh LRU order
        this.map.delete(key);
        this.map.set(key, entry);
        return entry.canvas;
      }

      const canvas = this.bakeChunk(cx, cy);
      this.map.set(key, { canvas });
      if (this.map.size > MAX_CACHED_CHUNKS) {
        const oldestKey = this.map.keys().next().value;
        this.map.delete(oldestKey);
      }
      return canvas;
    }

    bakeChunk(cx, cy) {
      const worldX0 = cx * CHUNK_SIZE;
      const worldY0 = cy * CHUNK_SIZE;
      const centerX = worldX0 + CHUNK_SIZE * 0.5;
      const centerY = worldY0 + CHUNK_SIZE * 0.5;

      // Quick check: does any island touch this 512x512 chunk?
      const nearIslands = [];
      for (let i = 0; i < this.world.islands.length; i++) {
        const isl = this.world.islands[i];
        if (Math.hypot(centerX - isl.x, centerY - isl.y) < isl.maxR + CHUNK_SIZE * 0.8) {
          nearIslands.push(isl);
        }
      }

      // Fast open-ocean chunk (16x16 upscaled smoothly = ~0.1ms!)
      if (nearIslands.length === 0) {
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 32;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(32, 32);
        const d = img.data;
        const step = CHUNK_SIZE / 32;
        for (let py = 0; py < 32; py++) {
          const wy = worldY0 + py * step;
          for (let px = 0; px < 32; px++) {
            const wx = worldX0 + px * step;
            const reg = this.world.getRegionInfo(wx, wy);
            const wave = (noise2D(wx * 0.0025, wy * 0.0025) - 0.5) * 18;
            const idx = (py * 32 + px) * 4;
            d[idx] = clamp(reg.deepSea[0] + wave, 0, 255);
            d[idx + 1] = clamp(reg.deepSea[1] + wave, 0, 255);
            d[idx + 2] = clamp(reg.deepSea[2] + wave * 1.1, 0, 255);
            d[idx + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
        return c;
      }

      // Detailed coastal/island chunk (128x128 = 4px resolution, ~2ms!)
      const res = 128;
      const step = CHUNK_SIZE / res;
      const c = document.createElement('canvas');
      c.width = res;
      c.height = res;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(res, res);
      const d = img.data;

      for (let py = 0; py < res; py++) {
        const wy = worldY0 + py * step;
        for (let px = 0; px < res; px++) {
          const wx = worldX0 + px * step;
          const h = this.world.getElevation(wx, wy);
          const reg = this.world.getRegionInfo(wx, wy);
          const mottle = fbm(wx * 0.018, wy * 0.018, 2);
          const idx = (py * res + px) * 4;
          let r, g, b;

          if (h < -0.20) {
            const wv = (mottle - 0.5) * 16;
            r = reg.deepSea[0] + wv;
            g = reg.deepSea[1] + wv;
            b = reg.deepSea[2] + wv;
          } else if (h < 0.0) {
            // Luminous turquoise coastal shallows + white surf-foam rim
            const t = clamp((h + 0.20) / 0.20, 0, 1);
            r = lerp(reg.deepSea[0], reg.shallowSea[0], t);
            g = lerp(reg.deepSea[1], reg.shallowSea[1], t);
            b = lerp(reg.deepSea[2], reg.shallowSea[2], t);
            if (h > -0.022) {
              const foam = clamp((h + 0.022) / 0.022, 0, 1) * 0.65;
              r = lerp(r, 245, foam);
              g = lerp(g, 252, foam);
              b = lerp(b, 255, foam);
            }
          } else if (h < 0.13) {
            // Wet sand -> warm sunlit dry beach
            const dry = clamp(h / 0.13, 0, 1);
            const shade = lerp(0.84, 1.04, dry) + (mottle - 0.5) * 0.1;
            r = reg.sand[0] * shade;
            g = reg.sand[1] * shade;
            b = reg.sand[2] * shade;
          } else if (h < 0.56) {
            // Rich painterly biome turf with directional sunlight relief
            const h2 = this.world.getElevation(wx - 10, wy - 10);
            const hill = clamp(1.0 + (h - h2) * 3.8, 0.78, 1.22);
            const mixT = clamp(mottle * 1.2 - 0.1, 0, 1);
            r = lerp(reg.turf[0], reg.turfAlt[0], mixT) * hill;
            g = lerp(reg.turf[1], reg.turfAlt[1], mixT) * hill;
            b = lerp(reg.turf[2], reg.turfAlt[2], mixT) * hill;
          } else {
            // Highland cliffs & volcanic ember fissures
            const h2 = this.world.getElevation(wx - 10, wy - 10);
            const hill = clamp(1.0 + (h - h2) * 5.2, 0.68, 1.32);
            r = reg.rock[0] * hill;
            g = reg.rock[1] * hill;
            b = reg.rock[2] * hill;
            if (reg.id === 'volcanic' && h > 0.68 && mottle > 0.55) {
              const lava = clamp((mottle - 0.55) * 3.5, 0, 1);
              r = lerp(r, 255, lava);
              g = lerp(g, 108, lava);
              b = lerp(b, 22, lava);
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

  // ---- Painterly Drawing Helpers ----
  function drawTerrainChunks(ctx, chunkCache, camX, camY, viewW, viewH, zoom, elapsed, gfxMode) {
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

    // Animated sunlit ocean wave crests (skipped on Eco for max cooling)
    if (gfxMode !== 'eco') {
      const grid = 220;
      const sx = Math.floor((camX - halfW) / grid) * grid;
      const ex = camX + halfW + grid;
      const sy = Math.floor((camY - halfH) / grid) * grid;
      const ey = camY + halfH + grid;
      ctx.strokeStyle = 'rgba(225, 248, 255, 0.22)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let wy = sy; wy <= ey; wy += grid) {
        for (let wx = sx; wx <= ex; wx += grid) {
          const jitterX = wx + Math.sin(wy * 0.017) * 55 + Math.sin(elapsed * 1.4 + wy * 0.01) * 18;
          const jitterY = wy + Math.cos(wx * 0.013) * 45;
          if (chunkCache.world.getElevation(jitterX, jitterY) > -0.05) continue;
          const wLen = 22 + Math.sin(elapsed * 2.2 + wx * 0.02 + wy * 0.01) * 10;
          ctx.moveTo(jitterX - wLen, jitterY);
          ctx.quadraticCurveTo(jitterX, jitterY - 6, jitterX + wLen, jitterY);
        }
      }
      ctx.stroke();
    }
  }

  function drawDock(ctx, dock) {
    ctx.save();
    ctx.translate(dock.x, dock.y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-dock.w * 0.5 + 6, -dock.h * 0.5 + 8, dock.w, dock.h);
    ctx.fillStyle = '#7c5230';
    ctx.fillRect(-dock.w * 0.5, -dock.h * 0.5, dock.w, dock.h);
    ctx.strokeStyle = '#4e311a';
    ctx.lineWidth = 2;
    for (let py = -dock.h * 0.5 + 10; py < dock.h * 0.5; py += 14) {
      ctx.beginPath();
      ctx.moveTo(-dock.w * 0.5, py);
      ctx.lineTo(dock.w * 0.5, py);
      ctx.stroke();
    }
    // Wooden mooring bollards
    ctx.fillStyle = '#3f2614';
    for (const [bx, by] of [[-dock.w * 0.44, -dock.h * 0.42], [dock.w * 0.44, -dock.h * 0.42], [-dock.w * 0.44, dock.h * 0.42], [dock.w * 0.44, dock.h * 0.42]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProp(ctx, p, elapsed) {
    if (!p.alive) return;
    const x = p.x, y = p.y, s = p.scale;
    const flash = p.hitFlash > 0;
    ctx.save();
    ctx.translate(x, y);

    // Soft grounded shadow
    ctx.fillStyle = 'rgba(10, 22, 30, 0.26)';
    ctx.beginPath();
    ctx.ellipse(6 * s, 9 * s, p.radius * 1.15, p.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'rock') {
      ctx.fillStyle = flash ? '#f8fafc' : '#73797a';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 6 * s);
      ctx.lineTo(-12 * s, -14 * s);
      ctx.lineTo(8 * s, -16 * s);
      ctx.lineTo(19 * s, 2 * s);
      ctx.lineTo(10 * s, 14 * s);
      ctx.lineTo(-10 * s, 13 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(-10 * s, -12 * s);
      ctx.lineTo(6 * s, -14 * s);
      ctx.lineTo(2 * s, -2 * s);
      ctx.lineTo(-13 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    if (p.kind === 'crystal') {
      const pulse = 0.78 + 0.22 * Math.sin(elapsed * 3.5 + p.swayOff);
      ctx.fillStyle = flash ? '#ffffff' : `rgba(56, 242, 255, ${pulse})`;
      for (const [ox, oy, h, w, rot] of [[0, 0, 28, 9, 0.05], [-9, 4, 20, 7, -0.4], [9, 5, 18, 6, 0.45]]) {
        ctx.save();
        ctx.translate(ox * s, oy * s);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, -h * s);
        ctx.lineTo(w * s, 0);
        ctx.lineTo(0, 6 * s);
        ctx.lineTo(-w * s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Swaying Trees tailored by Sea Region!
    const sway = Math.sin(elapsed * 1.9 + p.swayOff) * 3.2 * s;
    if (p.treeStyle === 'palm') {
      ctx.strokeStyle = '#7c5332';
      ctx.lineWidth = 7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 6 * s);
      ctx.quadraticCurveTo(sway * 0.5, -14 * s, sway, -28 * s);
      ctx.stroke();

      ctx.translate(sway, -28 * s);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + p.swayOff;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = flash ? '#fef08a' : (i % 2 === 0 ? '#2f8f46' : '#3ea654');
        ctx.beginPath();
        ctx.ellipse(16 * s, 0, 17 * s, 5.5 * s, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (p.treeStyle === 'charred') {
      ctx.strokeStyle = flash ? '#fdba74' : '#292524';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(0, 8 * s);
      ctx.lineTo(sway * 0.2, -26 * s);
      ctx.moveTo(0, -10 * s);
      ctx.lineTo(13 * s, -22 * s);
      ctx.moveTo(0, -14 * s);
      ctx.lineTo(-12 * s, -24 * s);
      ctx.stroke();
    } else {
      // Lush canopy tree (Jungle / Autumn / Willow / Snow Pine)
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(-4 * s, -10 * s, 8 * s, 18 * s);
      let c1 = '#216e3a', c2 = '#2f8f4b', c3 = '#46ad5d';
      if (p.treeStyle === 'autumn') { c1 = '#b45309'; c2 = '#d97706'; c3 = '#f59e0b'; }
      else if (p.treeStyle === 'snow_pine') { c1 = '#335c67'; c2 = '#94b8c8'; c3 = '#e2eff8'; }
      else if (p.treeStyle === 'willow') { c1 = '#2d6a62'; c2 = '#3c8c7e'; c3 = '#56b09f'; }
      if (flash) { c1 = c2 = c3 = '#ffffff'; }

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(sway * 0.4, -18 * s, 21 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(sway * 0.7 - 6 * s, -24 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(sway * 0.7 + 7 * s, -21 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c3;
      ctx.beginPath();
      ctx.arc(sway - 2 * s, -28 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawChest(ctx, ch, elapsed) {
    ctx.save();
    ctx.translate(ch.x, ch.y);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!ch.opened) {
      const glow = 0.45 + 0.35 * Math.sin(elapsed * 4 + ch.x);
      ctx.fillStyle = `rgba(251, 191, 36, ${glow * 0.45})`;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ch.opened ? '#57402e' : '#8a5226';
    ctx.fillRect(-13, -9, 26, 18);
    ctx.strokeStyle = ch.opened ? '#78716c' : '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-13, -9, 26, 18);
    ctx.fillStyle = ch.opened ? '#1c1917' : '#fde047';
    ctx.fillRect(-3, -2, 6, 6);
    ctx.restore();
  }

  function drawLighthouse(ctx, lh, elapsed) {
    ctx.save();
    ctx.translate(lh.x, lh.y);

    // Sweeping golden light beam when lit!
    if (lh.lit) {
      const ang = elapsed * 0.75 + lh.x * 0.01;
      ctx.save();
      ctx.rotate(ang);
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 320);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 320, -0.22, 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Stone foundation plaza
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(8, 12, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Tall striped lighthouse tower
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.lineTo(-11, -68);
    ctx.lineTo(11, -68);
    ctx.lineTo(18, 8);
    ctx.closePath();
    ctx.fill();

    // Crimson nautical stripes
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-15, -24, 30, 13);
    ctx.fillRect(-13, -52, 26, 12);

    // Lantern room & beacon flame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-13, -76, 26, 9);
    ctx.fillStyle = lh.lit ? '#fef08a' : '#64748b';
    ctx.beginPath();
    ctx.arc(0, -82, 10, 0, Math.PI * 2);
    ctx.fill();
    if (lh.lit) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.beginPath();
      ctx.arc(0, -82, 22 + Math.sin(elapsed * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Roof cap
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(-14, -88);
    ctx.lineTo(0, -104);
    ctx.lineTo(14, -88);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShipwreck(ctx, wr, elapsed) {
    if (wr.claimed) return;
    ctx.save();
    ctx.translate(wr.x, wr.y);
    const bob = Math.sin(elapsed * 2.1 + wr.x) * 3;
    ctx.translate(0, bob);

    // Swirling foam around wreck
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 38 + Math.sin(elapsed * 2.5) * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(wr.rot);
    ctx.fillStyle = '#4a3525';
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-16, -15);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-16, 15);
    ctx.closePath();
    ctx.fill();
    // Broken mast & bobbing salvage crate
    ctx.strokeStyle = '#785a3d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(12, 14);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(16, -16, 12, 12);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, -16, 12, 12);
    ctx.restore();
  }

  function drawMerchant(ctx, m, elapsed) {
    ctx.save();
    ctx.translate(m.x, m.y + Math.sin(elapsed * 2 + m.phase) * 3);
    // Warm wooden trader raft + striped awning
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 10, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-26, -18, 52, 36);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.strokeRect(-26, -18, 52, 36);
    // Striped red-and-cream bazaar canopy
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef3c7';
      ctx.fillRect(-22 + i * 9, -14, 9, 24);
    }
    // Warm floating lantern
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(24, -14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- Player Ship (Visibly Upgrades Across 4 Tiers: Sloop -> Brigantine -> Frigate -> Sun-Galleon!) ----
  function drawShip(ctx, ship, windAngle, elapsed, isPlayer = true, tint = null) {
    const tier = ship.tier || 1;
    const len = 34 + tier * 7;
    const wid = 15 + tier * 2.8;
    const speedFrac = clamp(Math.hypot(ship.vx || 0, ship.vy || 0) / 280, 0, 1.3);

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    // Water shadow & bow wave foam
    ctx.fillStyle = 'rgba(6, 22, 38, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-2, 6, len * 1.02, wid * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();

    if (speedFrac > 0.12) {
      ctx.strokeStyle = `rgba(224, 247, 255, ${0.42 * Math.min(1, speedFrac)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(len * 0.85, 0);
      ctx.quadraticCurveTo(0, -wid * (1.2 + speedFrac * 0.4), -len * 1.2, -wid * 1.6);
      ctx.moveTo(len * 0.85, 0);
      ctx.quadraticCurveTo(0, wid * (1.2 + speedFrac * 0.4), -len * 1.2, wid * 1.6);
      ctx.stroke();
    }

    // Wooden Hull
    const hullCol = tint || (tier >= 4 ? '#5c2d16' : tier >= 3 ? '#6b3a1e' : '#854d27');
    const deckCol = tint ? '#334155' : '#b8834b';
    ctx.fillStyle = hullCol;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.quadraticCurveTo(len * 0.55, -wid, -len * 0.65, -wid * 0.82);
    ctx.lineTo(-len * 0.85, -wid * 0.55);
    ctx.lineTo(-len * 0.85, wid * 0.55);
    ctx.lineTo(-len * 0.65, wid * 0.82);
    ctx.quadraticCurveTo(len * 0.55, wid, len, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tier >= 4 && isPlayer ? '#fbbf24' : '#3b2110';
    ctx.lineWidth = tier >= 4 ? 3 : 2;
    ctx.stroke();

    // Planked Deck
    ctx.fillStyle = deckCol;
    ctx.beginPath();
    ctx.moveTo(len * 0.78, 0);
    ctx.quadraticCurveTo(len * 0.4, -wid * 0.72, -len * 0.62, -wid * 0.62);
    ctx.lineTo(-len * 0.62, wid * 0.62);
    ctx.quadraticCurveTo(len * 0.4, wid * 0.72, len * 0.78, 0);
    ctx.closePath();
    ctx.fill();

    // Bowsprit spar
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(len * 0.75, 0);
    ctx.lineTo(len * 1.32, 0);
    ctx.stroke();

    // Broadside Cannons peeking out both rails
    const gunPairs = Math.min(4, tier);
    ctx.fillStyle = '#1e293b';
    for (let g = 0; g < gunPairs; g++) {
      const gx = lerp(-len * 0.35, len * 0.35, gunPairs === 1 ? 0.5 : g / (gunPairs - 1));
      ctx.fillRect(gx - 2.5, -wid * 0.92, 5, 7);
      ctx.fillRect(gx - 2.5, wid * 0.92 - 7, 5, 7);
    }

    // Masts & Billowing Sails (1 sail for Sloop, 2 for Brigantine, 3 for Frigate/Galleon!)
    const mastXs = tier === 1 ? [4] : tier === 2 ? [-10, 14] : [-20, 4, 24];
    const billow = 7 + speedFrac * 13 + Math.sin(elapsed * 4) * 1.6;
    const sailColor = isPlayer ? (tier >= 4 ? '#fef3c7' : '#f8fafc') : '#1e293b';
    const trimColor = isPlayer ? (tier >= 4 ? '#f59e0b' : '#0284c7') : '#dc2626';

    for (let mi = 0; mi < mastXs.length; mi++) {
      const mx = mastXs[mi];
      const sSpan = wid * (mi === 1 && mastXs.length === 3 ? 1.25 : 1.05);
      // Yardarm
      ctx.strokeStyle = '#52341b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx, -sSpan);
      ctx.lineTo(mx, sSpan);
      ctx.stroke();

      // Billowing canvas sail
      ctx.fillStyle = sailColor;
      ctx.beginPath();
      ctx.moveTo(mx, -sSpan);
      ctx.quadraticCurveTo(mx + billow, 0, mx, sSpan);
      ctx.quadraticCurveTo(mx + billow * 0.45, 0, mx, -sSpan);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Mast top cap
      ctx.fillStyle = '#3b2110';
      ctx.beginPath();
      ctx.arc(mx, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm Golden Bow Lantern
    if (isPlayer) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(len * 0.82, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ---- On-Foot Explorer Character ----
  function drawHero(ctx, hero, elapsed) {
    ctx.save();
    ctx.translate(hero.x, hero.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sword slash arc!
    if (hero.slashTimer > 0) {
      const t = hero.slashTimer / 0.22;
      ctx.save();
      ctx.rotate(hero.aimAngle);
      ctx.strokeStyle = `rgba(254, 240, 138, ${t * 0.9})`;
      ctx.lineWidth = 7 * t;
      ctx.beginPath();
      ctx.arc(0, 0, 44, -1.05, 1.05);
      ctx.stroke();
      ctx.restore();
    }

    // Walking legs
    const stride = hero.moving ? Math.sin(hero.walkPhase) * 6 : 0;
    ctx.fillStyle = '#3b281a';
    ctx.beginPath();
    ctx.arc(-4, 6 + stride * 0.4, 4, 0, Math.PI * 2);
    ctx.arc(4, 6 - stride * 0.4, 4, 0, Math.PI * 2);
    ctx.fill();

    // Flowing Sea-Captain Cloak
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.ellipse(0, 1, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cutlass blade
    ctx.save();
    ctx.rotate(hero.aimAngle + (hero.slashTimer > 0 ? 0.9 : 0.25));
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(28, 2);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(10, 6);
    ctx.stroke();
    ctx.restore();

    // Adventurer Hat & Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(0, -10, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -12, 12, 2.5);
    ctx.restore();
  }

  // ---- Buildable Island Structures ----
  function drawStructure(ctx, st, elapsed, ghost = false) {
    ctx.save();
    ctx.translate(st.x, st.y);
    if (ghost) ctx.globalAlpha = 0.55;

    if (st.type === 'campfire') {
      ctx.fillStyle = '#57534e';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 12, Math.sin(a) * 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const f = 1 + Math.sin(elapsed * 12 + st.x) * 0.22;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, -2, 10 * f, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -4, 5.5 * f, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.type === 'stone_wall') {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-24, -12, 48, 24);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-24, -12, 48, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-20, -8, 18, 7);
      ctx.fillRect(2, -8, 18, 7);
      ctx.fillRect(-10, 1, 20, 7);
    } else if (st.type === 'watchtower') {
      ctx.fillStyle = '#7c4a26';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-16, -16, 32, 32);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(st.angle || 0);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
    } else if (st.type === 'harbor_cannon') {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.rotate(st.angle || 0);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -7, 30, 14);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(18, -8, 4, 16);
    } else if (st.type === 'windmill') {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.rotate(elapsed * 1.4 + st.x);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(0, -2, 34, 4);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(8, 2, 24, 9);
      }
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Sea Monsters, Island Monsters & 4 Colossal Sea Bosses! ----
  function drawEnemy(ctx, en, elapsed) {
    if (en.kind === 'pirate_ship') {
      drawShip(ctx, en, 0, elapsed, false, '#1f2937');
      return;
    }

    ctx.save();
    ctx.translate(en.x, en.y);
    const flash = en.hitFlash > 0;

    if (en.kind === 'serpent') {
      for (let s = 5; s >= 0; s--) {
        const ang = en.angle + Math.PI;
        const dist = s * 16;
        const wiggle = Math.sin(elapsed * 6 - s * 0.9) * 8;
        const px = Math.cos(ang) * dist - Math.sin(ang) * wiggle;
        const py = Math.sin(ang) * dist + Math.cos(ang) * wiggle;
        ctx.fillStyle = flash ? '#ffffff' : (s === 0 ? '#10b981' : '#047857');
        ctx.beginPath();
        ctx.arc(px, py, s === 0 ? 15 : 13 - s * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Colossal Sea Bosses!
    if (en.isBoss) {
      if (en.kind === 'galleon') {
        ctx.restore();
        drawShip(ctx, { ...en, tier: 5 }, 0, elapsed, false, '#111827');
        return;
      }
      if (en.kind === 'kraken') {
        // 8 Writhing Kraken Tentacles + Giant Mantle
        for (let t = 0; t < 8; t++) {
          const baseA = (t / 8) * Math.PI * 2 + elapsed * 0.4;
          ctx.strokeStyle = flash ? '#ffffff' : '#7e22ce';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          const wx = Math.cos(baseA) * 55 + Math.sin(elapsed * 4 + t) * 16;
          const wy = Math.sin(baseA) * 55 + Math.cos(elapsed * 4 + t) * 16;
          const ex = Math.cos(baseA) * 105 + Math.sin(elapsed * 5 + t * 1.4) * 24;
          const ey = Math.sin(baseA) * 105 + Math.cos(elapsed * 5 + t * 1.4) * 24;
          ctx.quadraticCurveTo(wx, wy, ex, ey);
          ctx.stroke();
        }
        ctx.fillStyle = flash ? '#ffffff' : '#581c87';
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-16, -12, 9, 0, Math.PI * 2);
        ctx.arc(16, -12, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      if (en.kind === 'leviathan') {
        // Colossal 8-Segment Magma Sea Dragon!
        for (let s = 7; s >= 0; s--) {
          const ang = en.angle + Math.PI;
          const dist = s * 28;
          const wig = Math.sin(elapsed * 4.5 - s * 0.7) * 18;
          const px = Math.cos(ang) * dist - Math.sin(ang) * wig;
          const py = Math.sin(ang) * dist + Math.cos(ang) * wig;
          const rad = s === 0 ? 38 : Math.max(14, 34 - s * 2.8);
          ctx.fillStyle = flash ? '#ffffff' : (s % 2 === 0 ? '#991b1b' : '#292524');
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(px, py, rad * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }
      // Frostback Glacier Titan Whale-Golem
      ctx.rotate(en.angle);
      ctx.fillStyle = flash ? '#ffffff' : '#0369a1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 74, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(-25, -24); ctx.lineTo(5, -42); ctx.lineTo(28, -14);
      ctx.lineTo(10, 26); ctx.lineTo(-28, 18); ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // Island Monsters (Corsair / Golem / Magma Crab / Frost Wraith)
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 10, en.radius * 0.9, en.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (en.kind === 'golem') {
      ctx.fillStyle = flash ? '#ffffff' : '#4d6b53';
      ctx.beginPath();
      ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(-7, -5, 5, 4);
      ctx.fillRect(2, -5, 5, 4);
    } else if (en.kind === 'magma_crab') {
      ctx.fillStyle = flash ? '#ffffff' : '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 0, en.radius * 1.15, en.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, -2, en.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.kind === 'wraith') {
      ctx.fillStyle = flash ? '#ffffff' : 'rgba(125, 211, 252, 0.84)';
      ctx.beginPath();
      ctx.arc(0, Math.sin(elapsed * 5 + en.x) * 4, en.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bone Corsair
      ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Dynamic Day / Sunset / Moonlit-Night Atmosphere Overlay ----
  function drawDayNightOverlay(ctx, w, h, dayPhase, screenLights) {
    // dayPhase: 0.0 = dawn, 0.25 = bright noon, 0.55 = golden sunset, 0.78 = moonlit night
    let r = 0, g = 0, b = 0, a = 0;
    if (dayPhase >= 0.45 && dayPhase < 0.65) {
      const t = Math.sin(((dayPhase - 0.45) / 0.20) * Math.PI);
      r = 255; g = 115; b = 45; a = t * 0.24;
    } else if (dayPhase >= 0.65 && dayPhase < 0.92) {
      const t = Math.sin(((dayPhase - 0.65) / 0.27) * Math.PI);
      r = 8; g = 18; b = 48; a = t * 0.52;
    } else if (dayPhase >= 0.92 || dayPhase < 0.08) {
      const p = dayPhase >= 0.92 ? (dayPhase - 0.92) / 0.16 : (dayPhase + 0.08) / 0.16;
      const t = Math.sin(p * Math.PI);
      r = 245; g = 160; b = 90; a = t * 0.16;
    }

    if (a > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);

      // Warm golden lantern & campfire halos at dusk/night!
      if (dayPhase >= 0.58 && dayPhase <= 0.95 && screenLights && screenLights.length) {
        ctx.globalCompositeOperation = 'lighter';
        for (const lt of screenLights) {
          const gr = ctx.createRadialGradient(lt.x, lt.y, 4, lt.x, lt.y, lt.r);
          gr.addColorStop(0, `rgba(255, 210, 110, ${(a * 0.65).toFixed(3)})`);
          gr.addColorStop(1, 'rgba(255, 180, 70, 0)');
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(lt.x, lt.y, lt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  global.SundriftRenderer = {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ChunkCache,
    drawTerrainChunks,
    drawDock,
    drawProp,
    drawChest,
    drawLighthouse,
    drawShipwreck,
    drawMerchant,
    drawShip,
    drawHero,
    drawStructure,
    drawEnemy,
    drawDayNightOverlay,
  };
})(window);
