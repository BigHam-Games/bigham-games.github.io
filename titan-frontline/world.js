// Aegis Titan: Frontline 2240 - Massive 8000x6400 Natural Multi-Biome Frontier & 8 Enemy Camps
(function (global) {
  'use strict';

  const CFG = global.TITAN_CONFIG;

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

  class FrontlineWorld {
    constructor(seed = 224099) {
      this.w = CFG.WORLD_W;
      this.h = CFG.WORLD_H;
      this.seed = seed;
      this.noise = makeNoise2D(seed);
      this.noise2 = makeNoise2D(seed + 131);
      this.noise3 = makeNoise2D(seed + 509);

      this.baseX = Math.floor(this.w / 2); // 4000
      this.baseY = Math.floor(this.h / 2); // 3200

      // 8 Fortified Hostile War-Machine Camps nestled naturally across the giant 8000x6400 frontier!
      this.camps = [
        {
          id: 'camp_ridge',
          name: 'Pine Ridge Recon Camp',
          biome: 'highlands',
          tier: 1,
          x: 2680,
          y: 2340,
          radius: 255,
          coreHp: 460,
          coreMaxHp: 460,
          rewardScrap: 180,
          conquered: false,
          garrison: ['drone', 'drone', 'drone', 'strider'],
          turrets: [
            { ox: -130, oy: -95 },
            { ox: 130, oy: 95 },
          ],
        },
        {
          id: 'camp_river',
          name: 'Riverbend Mech Outpost',
          biome: 'highlands',
          tier: 2,
          x: 5260,
          y: 2560,
          radius: 265,
          coreHp: 560,
          coreMaxHp: 560,
          rewardScrap: 210,
          conquered: false,
          garrison: ['drone', 'drone', 'strider', 'strider'],
          turrets: [
            { ox: -140, oy: -95 },
            { ox: 140, oy: -95 },
            { ox: 0, oy: 135 },
          ],
        },
        {
          id: 'camp_canyon',
          name: 'Redrock Canyon Depot',
          biome: 'canyon',
          tier: 2,
          x: 1320,
          y: 3560,
          radius: 280,
          coreHp: 650,
          coreMaxHp: 650,
          rewardScrap: 240,
          conquered: false,
          garrison: ['drone', 'drone', 'strider', 'strider', 'siege_tank'],
          turrets: [
            { ox: 150, oy: -105 },
            { ox: 150, oy: 105 },
            { ox: -145, oy: 0 },
          ],
        },
        {
          id: 'camp_caldera',
          name: 'Obsidian Caldera Forge',
          biome: 'volcanic',
          tier: 3,
          x: 3920,
          y: 1080,
          radius: 295,
          coreHp: 820,
          coreMaxHp: 820,
          rewardScrap: 290,
          conquered: false,
          garrison: ['drone', 'strider', 'strider', 'siege_tank', 'siege_tank'],
          turrets: [
            { ox: -155, oy: 115 },
            { ox: 155, oy: 115 },
            { ox: 0, oy: -160 },
          ],
        },
        {
          id: 'camp_ruins',
          name: 'Overgrown Sector Relay',
          biome: 'ruins',
          tier: 3,
          x: 6680,
          y: 3280,
          radius: 290,
          coreHp: 820,
          coreMaxHp: 820,
          rewardScrap: 300,
          conquered: false,
          garrison: ['drone', 'drone', 'drone', 'strider', 'strider', 'siege_tank'],
          turrets: [
            { ox: -160, oy: -105 },
            { ox: -160, oy: 105 },
            { ox: 145, oy: 0 },
          ],
        },
        {
          id: 'camp_glacier',
          name: 'Glacial Basin Citadel',
          biome: 'tundra',
          tier: 4,
          x: 3780,
          y: 5380,
          radius: 305,
          coreHp: 940,
          coreMaxHp: 940,
          rewardScrap: 340,
          conquered: false,
          garrison: ['drone', 'strider', 'strider', 'siege_tank', 'siege_tank', 'siege_tank'],
          turrets: [
            { ox: -165, oy: -115 },
            { ox: 165, oy: -115 },
            { ox: -125, oy: 145 },
            { ox: 125, oy: 145 },
          ],
        },
        {
          id: 'camp_mesa',
          name: 'Iron Mesa Dread-Yard',
          biome: 'canyon',
          tier: 4,
          x: 1560,
          y: 5180,
          radius: 300,
          coreHp: 960,
          coreMaxHp: 960,
          rewardScrap: 360,
          conquered: false,
          garrison: ['drone', 'drone', 'strider', 'siege_tank', 'siege_tank', 'dreadnought'],
          turrets: [
            { ox: 165, oy: -110 },
            { ox: 165, oy: 110 },
            { ox: -145, oy: -110 },
          ],
        },
        {
          id: 'camp_omega',
          name: 'OMEGA TITAN STRONGHOLD',
          biome: 'volcanic',
          tier: 5,
          x: 6680,
          y: 1220,
          radius: 350,
          coreHp: 1480,
          coreMaxHp: 1480,
          rewardScrap: 550,
          conquered: false,
          garrison: ['drone', 'drone', 'strider', 'strider', 'siege_tank', 'dreadnought'],
          turrets: [
            { ox: -190, oy: -130 },
            { ox: -190, oy: 130 },
            { ox: 175, oy: -140 },
            { ox: 175, oy: 140 },
          ],
        },
      ];

      // Natural organic gravel/alloy frontier roads (smooth curves radiating from Citadel!)
      this.roadPolylines = [
        [
          { x: 4000, y: 3200 },
          { x: 3520, y: 2820 },
          { x: 2980, y: 2560 },
          { x: 2240, y: 2950 },
          { x: 1540, y: 3420 },
        ],
        [
          { x: 4000, y: 3200 },
          { x: 4060, y: 2480 },
          { x: 3860, y: 1840 },
          { x: 3920, y: 1320 },
        ],
        [
          { x: 4000, y: 3200 },
          { x: 4680, y: 3060 },
          { x: 5420, y: 3320 },
          { x: 6280, y: 3280 },
        ],
        [
          { x: 4000, y: 3200 },
          { x: 3920, y: 3920 },
          { x: 4120, y: 4620 },
          { x: 3820, y: 5120 },
        ],
      ];

      // Natural hazards (volcanic magma pools in North, frozen glacial lakes in South)
      this.hazards = [
        { x: 3040, y: 980, rx: 280, ry: 150, kind: 'lava' },
        { x: 5050, y: 960, rx: 310, ry: 155, kind: 'lava' },
        { x: 2680, y: 5180, rx: 330, ry: 195, kind: 'cryo' },
        { x: 5220, y: 5260, rx: 360, ry: 210, kind: 'cryo' },
      ];

      // Colossal Crashed Colony Dreadnought half-buried in the Western Canyon!
      this.crashedShip = { x: 1860, y: 2420, angle: -0.32 };

      this.trees = [];
      this.boulders = [];
      this.bushes = [];
      this.fallenLogs = [];
      this.grassPatches = [];
      this.radarDishes = [];
      this.solarArrays = [];
      this.wrecks = [];
      this.scrapNodes = [];
      this.supplyDrops = [];
      this.craters = [];
      this.vents = [];

      this.generate();
    }

    // Domain-warped organic multi-octave FBM noise for super natural geography!
    fbm(x, y) {
      return (
        this.noise(x, y) * 0.52 +
        this.noise2(x * 2.1, y * 2.1) * 0.31 +
        this.noise3(x * 4.3, y * 4.3) * 0.17
      );
    }

    // Natural meandering frontier river winding West-to-East through the valley!
    riverCenterY(x) {
      return 3840 + Math.sin(x * 0.00095 + 0.6) * 340 + Math.cos(x * 0.0021) * 145;
    }

    isRiver(x, y) {
      // Natural shallow ford crossing near the South frontier road!
      if (Math.abs(x - 3920) < 115) return false;
      const ry = this.riverCenterY(x);
      const width = 56 + (this.noise(x * 0.003, y * 0.003) - 0.5) * 34;
      return Math.abs(y - ry) < width;
    }

    isRiverBank(x, y) {
      const ry = this.riverCenterY(x);
      const width = 94 + (this.noise(x * 0.003, y * 0.003) - 0.5) * 34;
      return Math.abs(y - ry) < width && !this.isRiver(x, y);
    }

    // Smoothly warped biome weights (wide 1400px smoothstep feathering so biomes blend seamlessly!)
    getBiomeWeights(x, y) {
      const n1 = this.noise(x * 0.00065, y * 0.00065);
      const n2 = this.noise2(x * 0.0019, y * 0.0019);
      const n3 = this.noise3(x * 0.0055, y * 0.0055);
      const wx = x + (n1 - 0.5) * 1150 + (n2 - 0.5) * 420 + (n3 - 0.5) * 140;
      const wy = y + (n2 - 0.5) * 1150 + (n1 - 0.5) * 420 + (n3 - 0.5) * 140;

      const smooth = (edge0, edge1, v) => {
        const t = Math.max(0, Math.min(1, (v - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
      };

      const volcanic = smooth(2450, 1050, wy);
      const tundra = smooth(3950, 5350, wy);
      const canyon = smooth(3150, 1650, wx) * (1 - volcanic * 0.6) * (1 - tundra * 0.6);
      const ruins = smooth(4850, 6350, wx) * (1 - volcanic * 0.6) * (1 - tundra * 0.6);
      const others = Math.min(1, volcanic + tundra + canyon + ruins);
      const highlands = Math.max(0, 1 - others);
      const sum = volcanic + tundra + canyon + ruins + highlands || 1;
      return {
        volcanic: volcanic / sum,
        tundra: tundra / sum,
        canyon: canyon / sum,
        ruins: ruins / sum,
        highlands: highlands / sum,
      };
    }

    getBiomeAt(x, y) {
      if (Math.hypot(x - this.baseX, y - this.baseY) < 460) return 'citadel';
      const w = this.getBiomeWeights(x, y);
      let best = 'highlands';
      let bestV = w.highlands;
      for (const k of ['volcanic', 'tundra', 'canyon', 'ruins']) {
        if (w[k] > bestV) {
          bestV = w[k];
          best = k;
        }
      }
      return best;
    }

    getHazardAt(x, y) {
      if (this.isRiver(x, y)) return 'water';
      for (const h of this.hazards) {
        const dx = (x - h.x) / h.rx;
        const dy = (y - h.y) / h.ry;
        const wob = (this.noise(x * 0.004, y * 0.004) - 0.5) * 0.34;
        if (dx * dx + dy * dy < 1 + wob) return h.kind;
      }
      return null;
    }

    distToRoad(x, y) {
      let best = Infinity;
      for (const poly of this.roadPolylines) {
        for (let i = 0; i < poly.length - 1; i++) {
          const p1 = poly[i];
          const p2 = poly[i + 1];
          const vx = p2.x - p1.x;
          const vy = p2.y - p1.y;
          const len2 = vx * vx + vy * vy || 1;
          const t = Math.max(0, Math.min(1, ((x - p1.x) * vx + (y - p1.y) * vy) / len2));
          const d = Math.hypot(x - (p1.x + vx * t), y - (p1.y + vy * t));
          if (d < best) best = d;
        }
      }
      return best;
    }

    generate() {
      const rand = mulberry32(this.seed + 77);

      const isClear = (x, y, pad = 90) => {
        if (x < 200 || x > this.w - 200 || y < 200 || y > this.h - 200) return false;
        if (this.getHazardAt(x, y) || this.isRiverBank(x, y)) return false;
        if (this.distToRoad(x, y) < 68) return false;
        if (Math.hypot(x - this.baseX, y - this.baseY) < 420) return false;
        if (Math.hypot(x - this.crashedShip.x, y - this.crashedShip.y) < 240) return false;
        for (const c of this.camps) {
          if (Math.hypot(x - c.x, y - c.y) < c.radius + 95) return false;
        }
        for (const o of [...this.boulders, ...this.wrecks, ...this.radarDishes, ...this.solarArrays]) {
          if (Math.hypot(x - o.x, y - o.y) < pad) return false;
        }
        return true;
      };

      // Central Citadel perimeter radar dishes
      for (const [ox, oy] of [[-280, -250], [280, -250], [-280, 250], [280, 250]]) {
        this.radarDishes.push({ x: this.baseX + ox, y: this.baseY + oy, r: 28, angle: rand() * Math.PI * 2 });
      }

      // 1. Natural Forest Groves with probabilistic biome transitions (no sharp tree-line borders!)
      for (let i = 0; i < 1300; i++) {
        const x = 180 + rand() * (this.w - 360);
        const y = 180 + rand() * (this.h - 360);
        const bw = this.getBiomeWeights(x, y);
        if (bw.volcanic > 0.65) continue;
        // Blend tree density smoothly across biome transition zones!
        const forestDensity = this.noise(x * 0.0014, y * 0.0014);
        const thresh =
          bw.highlands * 0.34 +
          bw.ruins * 0.48 +
          bw.tundra * 0.46 +
          bw.canyon * 0.68 +
          bw.volcanic * 0.92;
        if (forestDensity < thresh) continue;
        if (!isClear(x, y, 56)) continue;
        let close = false;
        for (let k = Math.max(0, this.trees.length - 40); k < this.trees.length; k++) {
          if (Math.hypot(this.trees[k].x - x, this.trees[k].y - y) < 58) {
            close = true;
            break;
          }
        }
        if (close) continue;
        // Pick tree species probabilistically from local biome weights so borders intermix naturally!
        const roll = rand();
        let kind = 'pine';
        if (roll < bw.tundra) kind = 'snow_pine';
        else if (roll < bw.tundra + bw.canyon) kind = 'arid_tree';
        else kind = rand() < 0.62 ? 'pine' : 'cypress';
        this.trees.push({
          x,
          y,
          kind,
          scale: 0.78 + rand() * 0.56,
          r: 18,
          phase: rand() * Math.PI * 2,
        });
      }

      // 2. Natural Weathered Rocky Outcrops & Mossy Boulders (clustered near cliffs & highlands)
      for (let i = 0; i < 240; i++) {
        const x = 180 + rand() * (this.w - 360);
        const y = 180 + rand() * (this.h - 360);
        if (!isClear(x, y, 75)) continue;
        const biome = this.getBiomeAt(x, y);
        this.boulders.push({
          x,
          y,
          r: 20 + rand() * 24,
          rot: rand() * Math.PI * 2,
          biome,
          variant: Math.floor(rand() * 3),
        });
      }

      // 3. Natural Shrubs, Ferns & Desert Scrub (non-blocking lush ground foliage!)
      for (let i = 0; i < 520; i++) {
        const x = 140 + rand() * (this.w - 280);
        const y = 140 + rand() * (this.h - 280);
        if (this.getHazardAt(x, y) || this.distToRoad(x, y) < 42) continue;
        const biome = this.getBiomeAt(x, y);
        if (biome === 'volcanic') continue;
        this.bushes.push({
          x,
          y,
          r: 8 + rand() * 11,
          biome,
          phase: rand() * Math.PI * 2,
        });
      }

      // 3b. Fallen Mossy Forest Logs & Wind-Swaying Highland Tall Grass Clusters
      for (let i = 0; i < 85; i++) {
        const x = 220 + rand() * (this.w - 440);
        const y = 220 + rand() * (this.h - 440);
        const b = this.getBiomeAt(x, y);
        if (b !== 'highlands' && b !== 'ruins') continue;
        if (this.getHazardAt(x, y) || this.distToRoad(x, y) < 60) continue;
        this.fallenLogs.push({ x, y, len: 34 + rand() * 26, angle: rand() * Math.PI, moss: rand() < 0.7 });
      }
      for (let i = 0; i < 650; i++) {
        const x = 140 + rand() * (this.w - 280);
        const y = 140 + rand() * (this.h - 280);
        const b = this.getBiomeAt(x, y);
        if (b !== 'highlands' && b !== 'canyon' && b !== 'ruins') continue;
        if (this.getHazardAt(x, y) || this.distToRoad(x, y) < 44) continue;
        this.grassPatches.push({
          x,
          y,
          blades: 3 + Math.floor(rand() * 3),
          h: 9 + rand() * 8,
          phase: rand() * Math.PI * 2,
          color: b === 'canyon' ? '#9e8d52' : rand() < 0.5 ? '#5c8c42' : '#73a64e',
        });
      }

      // 4. Solar Arrays near Citadel & Ruins
      for (let i = 0; i < 28; i++) {
        const x = 360 + rand() * (this.w - 720);
        const y = 360 + rand() * (this.h - 720);
        if (!isClear(x, y, 130)) continue;
        this.solarArrays.push({ x, y, w: 76, h: 38, r: 34 });
      }

      // 5. Shattered War-Machine Hulks
      for (let i = 0; i < 36; i++) {
        const x = 260 + rand() * (this.w - 520);
        const y = 260 + rand() * (this.h - 520);
        if (!isClear(x, y, 130)) continue;
        this.wrecks.push({ x, y, r: 36, angle: rand() * Math.PI * 2, sparkPhase: rand() * Math.PI * 2 });
      }

      // 6. Geothermal & Cryo Steam Vents
      for (let i = 0; i < 34; i++) {
        const x = 260 + rand() * (this.w - 520);
        const y = 260 + rand() * (this.h - 520);
        if (!isClear(x, y, 110)) continue;
        const b = this.getBiomeAt(x, y);
        if (b !== 'volcanic' && b !== 'tundra' && b !== 'ruins') continue;
        this.vents.push({ x, y, color: b === 'volcanic' ? '#fb923c' : b === 'tundra' ? '#67e8f9' : '#a78bfa' });
      }

      // 7. Rich Alloy Scrap Crystal Clusters
      for (let i = 0; i < 95; i++) {
        const x = 240 + rand() * (this.w - 480);
        const y = 240 + rand() * (this.h - 480);
        if (!isClear(x, y, 80)) continue;
        this.scrapNodes.push({
          x,
          y,
          r: 19,
          hp: 50,
          maxHp: 50,
          scrap: 48,
          color: rand() < 0.5 ? '#38f2ff' : '#fbbf24',
          hitFlash: 0,
        });
      }

      // 8. Orbital Supply Drop Crates scattered across the giant frontier!
      const dropSpots = [
        { x: 3250, y: 2680, scrap: 95 },
        { x: 4820, y: 2840, scrap: 110 },
        { x: 2450, y: 4220, scrap: 120 },
        { x: 5450, y: 4320, scrap: 130 },
        { x: 2040, y: 2560, scrap: 160 },
        { x: 5620, y: 1740, scrap: 175 },
        { x: 2740, y: 1480, scrap: 155 },
        { x: 5980, y: 4720, scrap: 180 },
      ];
      for (const ds of dropSpots) {
        this.supplyDrops.push({ x: ds.x, y: ds.y, scrap: ds.scrap, opened: false });
      }

      // 9. Natural Terrain Craters
      for (let i = 0; i < 110; i++) {
        const x = 180 + rand() * (this.w - 360);
        const y = 180 + rand() * (this.h - 360);
        if (this.getHazardAt(x, y) || Math.hypot(x - this.baseX, y - this.baseY) < 280) continue;
        this.craters.push({ x, y, r: 24 + rand() * 48 });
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

      for (const t of this.trees) push(t.x, t.y, t.r * 0.62 * t.scale);
      for (const b of this.boulders) push(b.x, b.y, b.r * 0.88);
      for (const w of this.wrecks) push(w.x, w.y, w.r * 0.85);
      for (const r of this.radarDishes) push(r.x, r.y, r.r);
      for (const s of this.solarArrays) push(s.x, s.y, s.r);
      for (const n of this.scrapNodes) {
        if (n.hp > 0) push(n.x, n.y, n.r);
      }
      push(this.crashedShip.x, this.crashedShip.y, 96);

      for (const c of this.camps) {
        if (!c.conquered) push(c.x, c.y, 40);
      }

      ent.x = Math.max(58, Math.min(this.w - 58, ent.x));
      ent.y = Math.max(58, Math.min(this.h - 58, ent.y));
    }
  }

  global.TitanWorld = { FrontlineWorld };
})(window);
