// Aegis Forge 2199 - Futuristic Exo-Colony Sector & Environment Generator
(function (global) {
  'use strict';

  const CFG = global.AEGIS_CONFIG;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoise2D(seed) {
    const rand = mulberry32(seed);
    const size = 64;
    const g = new Float32Array(size * size);
    for (let i = 0; i < g.length; i++) g[i] = rand();
    return function (x, y) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const x0 = ((xi % size) + size) % size;
      const x1 = (x0 + 1) % size;
      const y0 = ((yi % size) + size) % size;
      const y1 = (y0 + 1) % size;
      const n00 = g[y0 * size + x0];
      const n10 = g[y0 * size + x1];
      const n01 = g[y1 * size + x0];
      const n11 = g[y1 * size + x1];
      return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
    };
  }

  class ColonySector {
    constructor(seed = 219907) {
      this.w = CFG.WORLD_W;
      this.h = CFG.WORLD_H;
      this.seed = seed;
      this.noise = makeNoise2D(seed);
      this.noise2 = makeNoise2D(seed + 77);

      this.baseX = Math.floor(this.w / 2);
      this.baseY = Math.floor(this.h / 2);

      // Glowing plasma coolant trenches (visual sci-fi waterways/hazards near edges)
      this.coolantPools = [
        { x: 640, y: 660, rx: 190, ry: 120 },
        { x: 2560, y: 1760, rx: 210, ry: 130 },
      ];

      this.landingPads = [
        { x: this.baseX, y: this.baseY, r: 190, label: 'AEGIS CORE' },
        { x: 760, y: 1580, r: 105, label: 'PAD-W2' },
        { x: 2440, y: 780, r: 105, label: 'PAD-E4' },
      ];

      this.radarDishes = [];
      this.wrecks = [];
      this.scrapNodes = [];
      this.pillars = [];
      this.craters = [];
      this.solarArrays = [];

      this.generate();
    }

    isCoolant(x, y) {
      for (const p of this.coolantPools) {
        const dx = (x - p.x) / p.rx;
        const dy = (y - p.y) / p.ry;
        if (dx * dx + dy * dy < 1) return true;
      }
      return false;
    }

    isHighway(x, y) {
      // Cross-shaped cyber highway converging on the central Aegis Command Pad
      return Math.abs(x - this.baseX) < 58 || Math.abs(y - this.baseY) < 58;
    }

    generate() {
      const rand = mulberry32(this.seed + 19);

      const clear = (x, y, pad = 95) => {
        if (x < 160 || x > this.w - 160 || y < 160 || y > this.h - 160) return false;
        if (this.isCoolant(x, y) || this.isHighway(x, y)) return false;
        if (Math.hypot(x - this.baseX, y - this.baseY) < 330) return false;
        for (const lp of this.landingPads) {
          if (Math.hypot(x - lp.x, y - lp.y) < lp.r + 50) return false;
        }
        for (const o of [...this.pillars, ...this.wrecks, ...this.radarDishes]) {
          if (Math.hypot(x - o.x, y - o.y) < pad) return false;
        }
        return true;
      };

      // Rotating communications radar dishes
      const radarSpots = [
        { x: this.baseX - 240, y: this.baseY - 210 },
        { x: this.baseX + 240, y: this.baseY + 210 },
        { x: 760, y: 1410 },
        { x: 2440, y: 940 },
      ];
      for (const rs of radarSpots) {
        this.radarDishes.push({ x: rs.x, y: rs.y, r: 26, angle: rand() * Math.PI * 2 });
      }

      // Solar panel arrays
      for (let i = 0; i < 16; i++) {
        const x = 220 + rand() * (this.w - 440);
        const y = 220 + rand() * (this.h - 440);
        if (!clear(x, y, 110)) continue;
        this.solarArrays.push({ x, y, w: 68, h: 36, r: 30 });
      }

      // Armored cover pylons & industrial crates
      for (let i = 0; i < 42; i++) {
        const x = 200 + rand() * (this.w - 400);
        const y = 200 + rand() * (this.h - 400);
        if (!clear(x, y, 90)) continue;
        this.pillars.push({
          x,
          y,
          r: 22 + rand() * 14,
          hex: rand() < 0.5,
          accent: rand() < 0.5 ? '#38bdf8' : '#f59e0b',
        });
      }

      // Fallen war-machine wrecks (atmospheric sci-fi storytelling!)
      for (let i = 0; i < 14; i++) {
        const x = 240 + rand() * (this.w - 480);
        const y = 240 + rand() * (this.h - 480);
        if (!clear(x, y, 130)) continue;
        this.wrecks.push({
          x,
          y,
          r: 34,
          angle: rand() * Math.PI * 2,
          sparkPhase: rand() * Math.PI * 2,
        });
      }

      // Glowing Titanium/Plasma Scrap Crystal Clusters (shoot to harvest extra Scrap!)
      for (let i = 0; i < 36; i++) {
        const x = 200 + rand() * (this.w - 400);
        const y = 200 + rand() * (this.h - 400);
        if (!clear(x, y, 75)) continue;
        this.scrapNodes.push({
          x,
          y,
          r: 18,
          hp: 45,
          maxHp: 45,
          scrap: 35,
          color: rand() < 0.5 ? '#38f2ff' : '#fbbf24',
          hitFlash: 0,
        });
      }

      // Impact craters
      for (let i = 0; i < 45; i++) {
        const x = 140 + rand() * (this.w - 280);
        const y = 140 + rand() * (this.h - 280);
        if (this.isCoolant(x, y) || Math.hypot(x - this.baseX, y - this.baseY) < 230) continue;
        this.craters.push({ x, y, r: 22 + rand() * 38 });
      }
    }

    resolveObstacles(ent, radius) {
      const push = (ox, oy, orad) => {
        const dx = ent.x - ox;
        const dy = ent.y - oy;
        const minD = radius + orad;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          ent.x += (dx / d) * (minD - d);
          ent.y += (dy / d) * (minD - d);
        }
      };

      for (const p of this.pillars) push(p.x, p.y, p.r);
      for (const w of this.wrecks) push(w.x, w.y, w.r * 0.85);
      for (const r of this.radarDishes) push(r.x, r.y, r.r);
      for (const s of this.solarArrays) push(s.x, s.y, s.r);
      for (const n of this.scrapNodes) {
        if (n.hp > 0) push(n.x, n.y, n.r);
      }

      ent.x = Math.max(44, Math.min(this.w - 44, ent.x));
      ent.y = Math.max(44, Math.min(this.h - 44, ent.y));
    }
  }

  global.AegisWorld = { ColonySector };
})(window);
