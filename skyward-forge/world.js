// Skyward Forge 2D - Painterly Skyreach Overworld & Nature Engine
(function (global) {
  'use strict';

  const WORLD_W = 3400;
  const WORLD_H = 2600;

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
    const grid = new Float32Array(size * size);
    for (let i = 0; i < grid.length; i++) grid[i] = rand();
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
      const n00 = grid[y0 * size + x0];
      const n10 = grid[y0 * size + x1];
      const n01 = grid[y1 * size + x0];
      const n11 = grid[y1 * size + x1];
      return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
    };
  }

  class Overworld {
    constructor(seed) {
      this.w = WORLD_W;
      this.h = WORLD_H;
      this.seed = seed || 20260512;
      this.noise = makeNoise2D(this.seed);
      this.noise2 = makeNoise2D(this.seed + 137);

      this.spawnX = 1520;
      this.spawnY = 1280;

      // Key landmarks
      this.lakes = [
        { x: 2260, y: 1520, rx: 460, ry: 340 },
        { x: 760, y: 1850, rx: 280, ry: 210 },
      ];
      // Small island inside main lake!
      this.lakeIsland = { x: 2310, y: 1510, rx: 125, ry: 95 };

      // Winding dirt trail connecting meadow, ruins, lake shore, and shrine
      this.pathPoints = [
        { x: 960, y: 920 },
        { x: 1260, y: 1100 },
        { x: 1520, y: 1280 },
        { x: 1750, y: 1410 },
        { x: 1820, y: 1500 },
        { x: 1520, y: 1280 },
        { x: 1780, y: 1020 },
        { x: 2050, y: 760 },
        { x: 2340, y: 660 },
      ];

      this.shrines = [
        {
          id: 'shrine_meadow',
          name: 'Meadow Light Beacon',
          x: 2340,
          y: 660,
          r: 44,
          activated: false,
        },
        {
          id: 'shrine_island',
          name: 'Mirror Lake Sky Beacon',
          x: 2310,
          y: 1505,
          r: 44,
          activated: false,
        },
      ];

      this.trees = [];
      this.rocks = [];
      this.ruins = [];
      this.grassTufts = [];
      this.flowers = [];
      this.lilyPads = [];
      this.chests = [];
      this.campfires = [];
      this.skyPlatforms = [];

      this.generate();
    }

    isWater(x, y) {
      // Check island inside main lake first
      const isl = this.lakeIsland;
      const idx = (x - isl.x) / isl.rx;
      const idy = (y - isl.y) / isl.ry;
      if (idx * idx + idy * idy < 1.0) return false;

      for (const l of this.lakes) {
        const dx = (x - l.x) / l.rx;
        const dy = (y - l.y) / l.ry;
        const wobble = (this.noise(x * 0.004, y * 0.004) - 0.5) * 0.28;
        if (dx * dx + dy * dy < 1.0 + wobble) return true;
      }
      return false;
    }

    isShore(x, y) {
      if (this.isWater(x, y)) return false;
      const isl = this.lakeIsland;
      const idx = (x - isl.x) / (isl.rx + 28);
      const idy = (y - isl.y) / (isl.ry + 28);
      if (idx * idx + idy * idy < 1.05 && idx * idx + idy * idy > 0.72) return true;

      for (const l of this.lakes) {
        const dx = (x - l.x) / (l.rx + 36);
        const dy = (y - l.y) / (l.ry + 36);
        const wobble = (this.noise(x * 0.004, y * 0.004) - 0.5) * 0.28;
        if (dx * dx + dy * dy < 1.08 + wobble) return true;
      }
      return false;
    }

    distToPath(x, y) {
      let best = Infinity;
      const segs = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [2, 6],
        [6, 7],
        [7, 8],
      ];
      for (const [a, b] of segs) {
        const p1 = this.pathPoints[a];
        const p2 = this.pathPoints[b];
        const vx = p2.x - p1.x;
        const vy = p2.y - p1.y;
        const len2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((x - p1.x) * vx + (y - p1.y) * vy) / len2));
        const px = p1.x + vx * t;
        const py = p1.y + vy * t;
        const d = Math.hypot(x - px, y - py);
        if (d < best) best = d;
      }
      return best;
    }

    generate() {
      const rand = mulberry32(this.seed + 42);

      // 1. Ancient Aether Ruins stone arches & weathered pedestals
      this.ruins = [
        { x: 1320, y: 1120, w: 96, h: 30, type: 'arch' },
        { x: 1680, y: 1140, w: 46, h: 46, type: 'pillar' },
        { x: 1740, y: 1190, w: 38, h: 38, type: 'pillar_broken' },
        { x: 2150, y: 740, w: 96, h: 30, type: 'arch' },
        { x: 930, y: 900, w: 110, h: 34, type: 'ruin_wall' },
        { x: 1050, y: 820, w: 42, h: 42, type: 'pillar' },
        { x: 2560, y: 1120, w: 44, h: 44, type: 'pillar' },
        { x: 2630, y: 1160, w: 96, h: 30, type: 'arch' },
      ];

      // 2. Elevated Sky-Fallen Aether Stone Decks (visual landmarks with glowing moss)
      this.skyPlatforms = [
        { x: 1520, y: 1280, r: 95, style: 'plaza' },
        { x: 2340, y: 660, r: 90, style: 'shrine_ring' },
        { x: 2310, y: 1505, r: 78, style: 'shrine_ring' },
        { x: 960, y: 940, r: 85, style: 'camp' },
      ];

      // 3. Campfires (warm glowing hubs)
      this.campfires = [
        { x: 1410, y: 1310, lit: true },
        { x: 960, y: 940, lit: true },
        { x: 1785, y: 1530, lit: true },
        { x: 2740, y: 960, lit: true },
      ];

      // 4. Treasure Chests (grant Aether Capsules & Gleams)
      this.chests = [
        { x: 1465, y: 1175, opened: false, reward: 'Aether Starter Cache', gleams: 35 },
        { x: 920, y: 985, opened: false, reward: 'Grubkin Camp Stash', gleams: 50 },
        { x: 2345, y: 1460, opened: false, reward: 'Sky Island Relic', gleams: 100 },
        { x: 2660, y: 1190, opened: false, reward: 'Ancient Ruin Chest', gleams: 65 },
        { x: 640, y: 1420, opened: false, reward: 'Forest Glade Chest', gleams: 55 },
      ];

      // 5. Trees (lush green oaks & golden-autumn Sky Island birches!)
      const isClearArea = (x, y, pad = 70) => {
        if (x < 120 || x > this.w - 120 || y < 120 || y > this.h - 120) return false;
        if (this.isWater(x, y) || this.isShore(x, y)) return false;
        if (this.distToPath(x, y) < 62) return false;
        if (Math.hypot(x - this.spawnX, y - this.spawnY) < 190) return false;
        for (const s of this.shrines) {
          if (Math.hypot(x - s.x, y - s.y) < 130) return false;
        }
        for (const c of this.campfires) {
          if (Math.hypot(x - c.x, y - c.y) < 85) return false;
        }
        for (const r of this.ruins) {
          if (Math.hypot(x - r.x, y - r.y) < 85) return false;
        }
        for (const t of this.trees) {
          if (Math.hypot(x - t.x, y - t.y) < pad) return false;
        }
        return true;
      };

      for (let i = 0; i < 420; i++) {
        const x = 140 + rand() * (this.w - 280);
        const y = 140 + rand() * (this.h - 280);
        if (!isClearArea(x, y, 76)) continue;
        // Golden Sky-Island birch clusters near shrines & north-east
        const goldenZone = y < 1050 && x > 1750;
        const kind = goldenZone
          ? rand() < 0.72
            ? 'golden'
            : 'oak'
          : rand() < 0.16
            ? 'golden'
            : rand() < 0.55
              ? 'oak'
              : 'pine';
        this.trees.push({
          x,
          y,
          kind,
          r: 18 + rand() * 8,
          canopy: 44 + rand() * 22,
          phase: rand() * Math.PI * 2,
          hp: 3,
          shake: 0,
        });
      }

      // 6. Mossy boulders & glowing Luminous Stone outcrops
      for (let i = 0; i < 95; i++) {
        const x = 140 + rand() * (this.w - 280);
        const y = 140 + rand() * (this.h - 280);
        if (!isClearArea(x, y, 52)) continue;
        const luminous = rand() < 0.22;
        this.rocks.push({
          x,
          y,
          r: 16 + rand() * 14,
          luminous,
          angle: rand() * Math.PI * 2,
        });
      }

      // 7. Wind-swept meadow grass tufts
      for (let i = 0; i < 950; i++) {
        const x = 60 + rand() * (this.w - 120);
        const y = 60 + rand() * (this.h - 120);
        if (this.isWater(x, y) || this.isShore(x, y)) continue;
        if (this.distToPath(x, y) < 34) continue;
        this.grassTufts.push({
          x,
          y,
          blades: 3 + Math.floor(rand() * 3),
          h: 10 + rand() * 9,
          phase: rand() * Math.PI * 2,
          tint: rand() < 0.35 ? '#66b847' : rand() < 0.7 ? '#4ea33c' : '#82c951',
          cut: false,
        });
      }

      // 8. Skyreach wildflowers (Moonbell cyan, Warm Sunpetal gold, Skyreach Herb, Poppy)
      const flowerColors = ['#7be8ff', '#ffd659', '#ff758f', '#f4f7ff', '#c9a6ff'];
      for (let i = 0; i < 240; i++) {
        const x = 80 + rand() * (this.w - 160);
        const y = 80 + rand() * (this.h - 160);
        if (this.isWater(x, y) || this.isShore(x, y)) continue;
        if (this.distToPath(x, y) < 42) continue;
        this.flowers.push({
          x,
          y,
          color: flowerColors[Math.floor(rand() * flowerColors.length)],
          glow: rand() < 0.2, // Moonbell subtle glow at night!
          phase: rand() * Math.PI * 2,
          size: 3.5 + rand() * 2.5,
        });
      }

      // 9. Floating lily pads in lakes
      for (let i = 0; i < 45; i++) {
        const lake = this.lakes[i % this.lakes.length];
        const ang = rand() * Math.PI * 2;
        const dist = 0.25 + rand() * 0.65;
        const x = lake.x + Math.cos(ang) * lake.rx * dist;
        const y = lake.y + Math.sin(ang) * lake.ry * dist;
        if (!this.isWater(x, y)) continue;
        this.lilyPads.push({
          x,
          y,
          r: 10 + rand() * 7,
          rot: rand() * Math.PI * 2,
          flower: rand() < 0.35,
          phase: rand() * Math.PI * 2,
        });
      }
    }

    // Check collision against solid world obstacles (trees, rocks, ruins, shrines)
    resolveCircleObstacles(ent, radius) {
      const pushOut = (ox, oy, orad) => {
        const dx = ent.x - ox;
        const dy = ent.y - oy;
        const minD = radius + orad;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const overlap = minD - d;
          ent.x += (dx / d) * overlap;
          ent.y += (dy / d) * overlap;
          return true;
        }
        return false;
      };

      for (const t of this.trees) {
        pushOut(t.x, t.y, t.r * 0.65);
      }
      for (const r of this.rocks) {
        pushOut(r.x, r.y, r.r * 0.85);
      }
      for (const s of this.shrines) {
        pushOut(s.x, s.y - 10, s.r * 0.68);
      }
      for (const ru of this.ruins) {
        if (ru.type === 'arch') {
          // Walk through the middle of arches; collide only with side pillars!
          pushOut(ru.x - ru.w * 0.42, ru.y, 14);
          pushOut(ru.x + ru.w * 0.42, ru.y, 14);
        } else {
          pushOut(ru.x, ru.y, Math.max(ru.w, ru.h) * 0.44);
        }
      }

      // World borders
      ent.x = Math.max(48, Math.min(this.w - 48, ent.x));
      ent.y = Math.max(48, Math.min(this.h - 48, ent.y));
    }
  }

  global.SkyreachWorld = {
    WORLD_W,
    WORLD_H,
    Overworld,
  };
})(window);
