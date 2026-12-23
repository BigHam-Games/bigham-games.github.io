// Sundrift Odyssey — Giant 24,000 x 24,000 Procedural Archipelago, 7 Sea Regions, 28 Named Islands & 8 Lighthouses
(function (global) {
  'use strict';

  const CFG = global.SUNDRIFT_CONFIG || {};
  const WORLD_SIZE = CFG.WORLD_SIZE || 24000;
  const HALF_WORLD = WORLD_SIZE * 0.5;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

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

  function hash2(ix, iy) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 2147483647;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function noise2D(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, oct = 3) {
    let sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += noise2D(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return sum / norm;
  }

  // ---- 7 Distinct Ocean Regions ----
  const REGIONS = {
    haven: {
      id: 'haven',
      name: 'Azure Shallows',
      deepSea: [18, 72, 118],
      shallowSea: [42, 156, 178],
      sand: [232, 214, 166],
      turf: [84, 158, 78],
      turfAlt: [68, 138, 70],
      rock: [122, 126, 122],
      treeKind: 'palm',
      enemyKind: 'corsair',
    },
    tropics: {
      id: 'tropics',
      name: 'Emerald Tropics',
      deepSea: [14, 84, 112],
      shallowSea: [38, 174, 166],
      sand: [238, 218, 162],
      turf: [46, 136, 68],
      turfAlt: [32, 112, 58],
      rock: [106, 114, 102],
      treeKind: 'jungle',
      enemyKind: 'golem',
    },
    amber: {
      id: 'amber',
      name: 'Amber Archipelago',
      deepSea: [24, 78, 124],
      shallowSea: [64, 148, 172],
      sand: [224, 198, 152],
      turf: [164, 134, 62],
      turfAlt: [192, 106, 48],
      rock: [132, 118, 104],
      treeKind: 'autumn',
      enemyKind: 'corsair',
    },
    sunken: {
      id: 'sunken',
      name: 'Sunken Shoals',
      deepSea: [18, 62, 92],
      shallowSea: [48, 138, 146],
      sand: [188, 194, 182],
      turf: [76, 124, 104],
      turfAlt: [58, 102, 92],
      rock: [136, 148, 146],
      treeKind: 'willow',
      enemyKind: 'wraith',
    },
    volcanic: {
      id: 'volcanic',
      name: 'Cinderpeak Reach',
      deepSea: [24, 42, 64],
      shallowSea: [58, 86, 102],
      sand: [82, 74, 72],
      turf: [64, 58, 62],
      turfAlt: [94, 54, 44],
      rock: [44, 40, 44],
      treeKind: 'charred',
      enemyKind: 'magma_crab',
    },
    frost: {
      id: 'frost',
      name: 'Frostfjord Sea',
      deepSea: [20, 56, 98],
      shallowSea: [74, 144, 178],
      sand: [188, 206, 222],
      turf: [216, 230, 242],
      turfAlt: [182, 204, 224],
      rock: [112, 126, 146],
      treeKind: 'snow_pine',
      enemyKind: 'wraith',
    },
    abyss: {
      id: 'abyss',
      name: 'Storm Crown Abyss',
      deepSea: [14, 34, 68],
      shallowSea: [38, 84, 122],
      sand: [112, 120, 132],
      turf: [62, 86, 84],
      turfAlt: [48, 68, 72],
      rock: [76, 84, 96],
      treeKind: 'pine',
      enemyKind: 'golem',
    },
  };

  function getRegionAt(x, y) {
    const d = Math.hypot(x, y);
    if (d < 2900) return REGIONS.haven;
    const ang = Math.atan2(y, x); // -PI..PI (North is -PI/2, East is 0, South is +PI/2, West is +-PI)
    if (d > 9400 && ang < -0.5 && ang > -2.5) return REGIONS.abyss;
    if (ang >= -2.25 && ang < -0.85) return REGIONS.volcanic; // North
    if (ang >= -0.85 && ang < 0.25) return REGIONS.amber;     // East / NE
    if (ang >= 0.25 && ang < 1.45) return REGIONS.tropics;    // South-East
    if (ang >= 1.45 && ang < 2.65) return REGIONS.frost;      // South-West
    if (d > 8200 && ang < -2.25) return REGIONS.abyss;
    return REGIONS.sunken;                                    // West
  }

  // ---- 28 Named Islands Across the Giant 24,000 x 24,000 World ----
  const ISLAND_BLUEPRINTS = [
    // Center: Home Haven
    { name: 'Port Haven', x: 0, y: 0, r: 640, region: 'haven', lighthouse: true, home: true, tier: 1 },
    { name: 'Sunburst Cay', x: 1850, y: 820, r: 460, region: 'haven', tier: 1 },
    { name: 'Coral Drift Atoll', x: -1750, y: 950, r: 520, region: 'haven', tier: 1 },
    { name: 'Gullwing Rock', x: -1350, y: -1550, r: 440, region: 'haven', tier: 1 },
    { name: 'Breeze Harbor', x: 1550, y: -1650, r: 500, region: 'haven', tier: 1 },

    // East / NE: Amber Archipelago
    { name: 'Amberwood Isle', x: 4650, y: -1100, r: 860, region: 'amber', lighthouse: true, tier: 2 },
    { name: 'Golden Windmill Cay', x: 6450, y: 750, r: 580, region: 'amber', tier: 2 },
    { name: 'Saffron Ridge', x: 7850, y: -3200, r: 760, region: 'amber', tier: 3 },
    { name: 'Copperbell Haven', x: 9650, y: -650, r: 690, region: 'amber', tier: 3 },

    // South-East: Emerald Tropics
    { name: 'Emerald Sanctum', x: 3950, y: 4200, r: 940, region: 'tropics', lighthouse: true, tier: 2 },
    { name: 'Jade Lagoon', x: 1450, y: 5450, r: 620, region: 'tropics', tier: 2 },
    { name: 'Sun-Temple Atoll', x: 7650, y: 4950, r: 880, region: 'tropics', tier: 3 },
    { name: 'Monsoon Palms', x: 5450, y: 8650, r: 740, region: 'tropics', tier: 4 },
    { name: 'Turtleback Reef', x: 9450, y: 8300, r: 660, region: 'tropics', tier: 4 },

    // South-West: Frostfjord Sea
    { name: 'Frostspire Fjord', x: -3900, y: 4900, r: 920, region: 'frost', lighthouse: true, tier: 3 },
    { name: 'Glacier Watch', x: -1450, y: 8100, r: 720, region: 'frost', tier: 3 },
    { name: 'Rimeheart Isle', x: -7600, y: 5800, r: 820, region: 'frost', tier: 4 },
    { name: 'Aurora Drift', x: -5800, y: 9450, r: 780, region: 'frost', tier: 4 },

    // West: Sunken Shoals
    { name: 'Sunken Citadel', x: -4950, y: -650, r: 880, region: 'sunken', lighthouse: true, tier: 2 },
    { name: 'Starlight Shoal', x: -7900, y: 1250, r: 640, region: 'sunken', tier: 3 },
    { name: 'Whispering Pillars', x: -9650, y: -1950, r: 760, region: 'sunken', tier: 4 },
    { name: 'Mistveil Atoll', x: -5950, y: -3950, r: 600, region: 'sunken', tier: 3 },

    // North: Cinderpeak Reach (Volcanic)
    { name: 'Cinderpeak Caldera', x: 450, y: -5200, r: 980, region: 'volcanic', lighthouse: true, tier: 3 },
    { name: 'Obsidian Fang', x: 4250, y: -6450, r: 740, region: 'volcanic', tier: 4 },
    { name: 'Brimstone Spire', x: -2950, y: -7650, r: 800, region: 'volcanic', tier: 4 },
    { name: 'Ashen Crown', x: 2450, y: -9650, r: 840, region: 'volcanic', tier: 5 },

    // Outer Rim: Storm Crown Abyss
    { name: 'Maelstrom Crown', x: -8450, y: -7950, r: 960, region: 'abyss', lighthouse: true, tier: 5 },
    { name: 'Sovereign Bastion', x: 8550, y: -8450, r: 920, region: 'abyss', lighthouse: true, tier: 5 },
  ];

  // ---- 4 Colossal Roaming Sea Titans (One in each outer quadrant of the giant world!) ----
  const BOSS_SPECS = [
    {
      id: 'boss_kraken',
      name: 'Kraken of the Abyss',
      kind: 'kraken',
      x: -7400,
      y: -1400,
      hp: 1100,
      rewardGold: 650,
      color: '#9333ea',
      accent: '#e879f9',
    },
    {
      id: 'boss_leviathan',
      name: 'Cindermaw Magma Leviathan',
      kind: 'leviathan',
      x: 1950,
      y: -7600,
      hp: 1350,
      rewardGold: 800,
      color: '#dc2626',
      accent: '#fb923c',
    },
    {
      id: 'boss_frostback',
      name: 'Frostback Glacier Titan',
      kind: 'frostback',
      x: -5100,
      y: 7450,
      hp: 1250,
      rewardGold: 750,
      color: '#0284c7',
      accent: '#bae6fd',
    },
    {
      id: 'boss_sovereign',
      name: 'Dread-Galleon Sovereign',
      kind: 'galleon',
      x: 7850,
      y: 2350,
      hp: 1500,
      rewardGold: 950,
      color: '#1e293b',
      accent: '#f43f5e',
    },
  ];

  // Deterministic organic island elevation contribution
  function getIslandElevation(x, y, isl) {
    const dx = x - isl.x;
    const dy = y - isl.y;
    const dist = Math.hypot(dx, dy);
    const maxR = isl.r * 1.42;
    if (dist >= maxR) return -1.0;

    const ang = Math.atan2(dy, dx);
    // Organic coastal peninsulas & coves unique to each island
    const lobe =
      1.0 +
      isl.lobeA * Math.sin(ang * 2 + isl.phaseA) +
      isl.lobeB * Math.cos(ang * 3 + isl.phaseB) +
      isl.lobeC * Math.sin(ang * 5 - isl.phaseA) +
      (fbm(x * 0.0042 + isl.seedOff, y * 0.0042 - isl.seedOff, 3) - 0.5) * 0.34;

    // Carve a gentle harbor cove on the south side of Port Haven so your dock sits cleanly in turquoise water!
    let cove = 0;
    if (isl.home) {
      const coveAngle = Math.abs(ang - Math.PI * 0.5);
      if (coveAngle < 0.45) {
        cove = (1 - coveAngle / 0.45) * 0.24;
      }
    }

    const effR = isl.r * Math.max(0.55, lobe - cove);
    const normD = dist / effR;
    // Smooth falloff from highland peak (+0.85) -> turf (+0.35) -> beach (0.0) -> shallows (-0.18) -> deep sea (-0.5)
    let h = 0.82 * (1 - normD * normD);
    if (normD > 1.0) {
      h = -0.35 * smoothstep(1.0, 1.45, normD);
    } else {
      // Interior hills & volcanic craters
      const ridge = (fbm(x * 0.006 + isl.seedOff, y * 0.006, 3) - 0.45) * 0.32;
      h += ridge * (1 - normD);
    }
    return h;
  }

  class SundriftWorld {
    constructor(seed = 8842) {
      this.rand = mulberry32(seed);
      this.size = WORLD_SIZE;
      this.half = HALF_WORLD;

      // Fog-of-war chart grid: 120 x 120 cells (200px per cell covering 24,000 x 24,000!)
      this.fogRes = 120;
      this.fog = new Uint8Array(this.fogRes * this.fogRes);

      this.islands = ISLAND_BLUEPRINTS.map((bp, idx) => {
        const reg = REGIONS[bp.region] || REGIONS.haven;
        return {
          id: 'isl_' + idx,
          idx,
          name: bp.name,
          x: bp.x,
          y: bp.y,
          r: bp.r,
          maxR: bp.r * 1.45,
          regionId: reg.id,
          region: reg,
          home: !!bp.home,
          hasLighthouse: !!bp.lighthouse,
          tier: bp.tier || 1,
          lobeA: bp.home ? 0.08 : 0.12 + this.rand() * 0.14,
          lobeB: bp.home ? 0.06 : 0.08 + this.rand() * 0.12,
          lobeC: 0.04 + this.rand() * 0.06,
          phaseA: this.rand() * Math.PI * 2,
          phaseB: this.rand() * Math.PI * 2,
          seedOff: idx * 37.3 + 11.7,
          discovered: !!bp.home,
          props: [],
          chests: [],
          spawnedEnemies: false,
        };
      });

      this.lighthouses = [];
      this.shipwrecks = [];
      this.merchants = [];
      this.bossZones = BOSS_SPECS.map((b) => ({ ...b, defeated: false, active: false }));

      this.populateWorld();
      this.revealArea(0, 0, 1450);
    }

    getElevation(x, y) {
      let maxH = -0.45 + (noise2D(x * 0.0009, y * 0.0009) - 0.5) * 0.12;
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        if (Math.abs(x - isl.x) > isl.maxR || Math.abs(y - isl.y) > isl.maxR) continue;
        const h = getIslandElevation(x, y, isl);
        if (h > maxH) maxH = h;
      }
      return maxH;
    }

    getNearestIsland(x, y) {
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        const d = Math.hypot(x - isl.x, y - isl.y);
        if (d < bestD) {
          bestD = d;
          best = isl;
        }
      }
      return { island: best, dist: bestD };
    }

    getIslandAt(x, y) {
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        if (Math.abs(x - isl.x) <= isl.maxR && Math.abs(y - isl.y) <= isl.maxR) {
          if (getIslandElevation(x, y, isl) > -0.15) return isl;
        }
      }
      return null;
    }

    getRegionInfo(x, y) {
      const isl = this.getIslandAt(x, y);
      if (isl) return isl.region;
      return getRegionAt(x, y);
    }

    populateWorld() {
      const rand = this.rand;

      // 1. Populate each of the 28 islands with Lighthouses, Trees, Rocks, Crystals & Treasure Chests!
      for (const isl of this.islands) {
        // Place Lighthouse on prominent cape/high ground
        if (isl.hasLighthouse) {
          let lx = isl.x;
          let ly = isl.home ? isl.y - 140 : isl.y;
          // Dock/spawn point just off south shore of the island for Fast-Travel!
          let dockX = isl.x;
          let dockY = isl.y + isl.r * 1.12;
          for (let step = 0; step < 30; step++) {
            if (this.getElevation(dockX, dockY) < -0.12) break;
            dockY += 45;
          }
          this.lighthouses.push({
            id: 'lh_' + isl.idx,
            islandId: isl.id,
            name: isl.name + ' Lighthouse',
            x: lx,
            y: ly,
            dockX,
            dockY,
            lit: !!isl.home,
            rewardGold: 180 + isl.tier * 70,
          });
        }

        // Port Haven wooden dock & starter campfire
        if (isl.home) {
          isl.dock = { x: 0, y: 545, w: 72, h: 150 };
        }

        // Harvestable Trees, Boulders & Glowing Starlight Crystals
        const propTarget = Math.round(clamp(isl.r * 0.062, 22, 62));
        let tries = 0;
        while (isl.props.length < propTarget && tries < propTarget * 8) {
          tries++;
          const ang = rand() * Math.PI * 2;
          const rad = Math.sqrt(rand()) * isl.r * 0.92;
          const px = isl.x + Math.cos(ang) * rad;
          const py = isl.y + Math.sin(ang) * rad;
          const h = getIslandElevation(px, py, isl);
          if (h < 0.14 || h > 0.72) continue;
          if (isl.home && Math.hypot(px - 0, py - 180) < 170) continue; // keep Port Haven town square clear
          if (isl.hasLighthouse && Math.hypot(px - isl.x, py - (isl.home ? isl.y - 140 : isl.y)) < 110) continue;

          let overlap = false;
          for (let j = Math.max(0, isl.props.length - 24); j < isl.props.length; j++) {
            if (Math.hypot(px - isl.props[j].x, py - isl.props[j].y) < 58) {
              overlap = true;
              break;
            }
          }
          if (overlap) continue;

          const roll = rand();
          let kind = 'tree';
          let hp = 45;
          let radius = 18;
          if (roll < 0.12) {
            kind = 'crystal';
            hp = 55;
            radius = 16;
          } else if (roll < 0.30) {
            kind = 'rock';
            hp = 60;
            radius = 22;
          }
          isl.props.push({
            id: `${isl.id}_p${isl.props.length}`,
            x: px,
            y: py,
            kind,
            treeStyle: isl.region.treeKind,
            scale: 0.78 + rand() * 0.55,
            hp,
            maxHp: hp,
            radius,
            alive: true,
            hitFlash: 0,
            swayOff: rand() * 6.28,
          });
        }

        // Hidden Treasure Chests on beaches & clearings (2–5 per island!)
        const chestCount = isl.home ? 2 : 2 + Math.min(3, Math.floor(isl.r / 260));
        tries = 0;
        while (isl.chests.length < chestCount && tries < 60) {
          tries++;
          const ang = rand() * Math.PI * 2;
          const rad = (0.35 + rand() * 0.52) * isl.r;
          const cx = isl.x + Math.cos(ang) * rad;
          const cy = isl.y + Math.sin(ang) * rad;
          const h = getIslandElevation(cx, cy, isl);
          if (h < 0.06 || h > 0.52) continue;
          if (isl.home && Math.hypot(cx, cy) < 180) continue;
          isl.chests.push({
            id: `${isl.id}_c${isl.chests.length}`,
            x: cx,
            y: cy,
            gold: 45 + isl.tier * 35 + Math.floor(rand() * 35),
            timber: 12 + Math.floor(rand() * 18),
            stone: 6 + Math.floor(rand() * 12),
            opened: false,
          });
        }
      }

      // 2. 28 Drifting Sunken Shipwrecks across the open sea (salvageable from your ship!)
      let tries = 0;
      while (this.shipwrecks.length < 28 && tries < 600) {
        tries++;
        const wx = (rand() * 2 - 1) * (HALF_WORLD - 1200);
        const wy = (rand() * 2 - 1) * (HALF_WORLD - 1200);
        if (Math.hypot(wx, wy) < 1200) continue;
        if (this.getElevation(wx, wy) > -0.15) continue;
        this.shipwrecks.push({
          id: 'wreck_' + this.shipwrecks.length,
          x: wx,
          y: wy,
          rot: rand() * Math.PI * 2,
          gold: 65 + Math.floor(rand() * 95),
          timber: 22 + Math.floor(rand() * 25),
          claimed: false,
        });
      }

      // 3. 5 Friendly Sea Merchant Barges anchored near major routes (instant heal & free trade bonus!)
      const merchantSpots = [
        [2800, -400],
        [-2750, 2650],
        [450, -3350],
        [4900, 2200],
        [-4700, -2950],
      ];
      this.merchants = merchantSpots.map(([mx, my], i) => ({
        id: 'merch_' + i,
        name: ['Captain Barnaby', 'Sora the Spice Trader', 'Old Flint', 'Mira Star-Chart', 'Gideon Ironhull'][i],
        x: mx,
        y: my,
        phase: rand() * 6.28,
      }));
    }

    revealArea(x, y, radius) {
      const cellSize = WORLD_SIZE / this.fogRes;
      const cx = Math.floor(((x + HALF_WORLD) / WORLD_SIZE) * this.fogRes);
      const cy = Math.floor(((y + HALF_WORLD) / WORLD_SIZE) * this.fogRes);
      const rCells = Math.ceil(radius / cellSize);
      const r2 = rCells * rCells;
      for (let dy = -rCells; dy <= rCells; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= this.fogRes) continue;
        for (let dx = -rCells; dx <= rCells; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= this.fogRes) continue;
          if (dx * dx + dy * dy <= r2) {
            this.fog[ny * this.fogRes + nx] = 1;
          }
        }
      }

      // Mark nearby islands discovered
      for (const isl of this.islands) {
        if (!isl.discovered && Math.hypot(x - isl.x, y - isl.y) < radius + isl.r * 0.7) {
          isl.discovered = true;
        }
      }
    }

    getExploredPercent() {
      let sum = 0;
      for (let i = 0; i < this.fog.length; i++) sum += this.fog[i];
      return Math.round((sum / this.fog.length) * 1000) / 10;
    }

    // Keep ships off beaches/islands cleanly by sliding along coastline gradient
    resolveShipCollision(ship, radius = 34) {
      const lim = HALF_WORLD - 260;
      ship.x = clamp(ship.x, -lim, lim);
      ship.y = clamp(ship.y, -lim, lim);

      const h = this.getElevation(ship.x, ship.y);
      if (h > -0.02) {
        const eps = 24;
        const gx = this.getElevation(ship.x + eps, ship.y) - this.getElevation(ship.x - eps, ship.y);
        const gy = this.getElevation(ship.x, ship.y + eps) - this.getElevation(ship.x, ship.y - eps);
        const len = Math.hypot(gx, gy) || 1;
        const push = (h + 0.03) * 145;
        ship.x -= (gx / len) * push;
        ship.y -= (gy / len) * push;
        ship.vx *= 0.65;
        ship.vy *= 0.65;
      }
    }

    // Keep on-foot adventurer from walking into deep water or clipping through trees/rocks/buildings
    resolveHeroCollision(hero, structures) {
      const lim = HALF_WORLD - 120;
      hero.x = clamp(hero.x, -lim, lim);
      hero.y = clamp(hero.y, -lim, lim);

      // Gentle pushback at deep water edge (can wade into turquoise shallows down to -0.10!)
      const h = this.getElevation(hero.x, hero.y);
      if (h < -0.11) {
        const eps = 18;
        const gx = this.getElevation(hero.x + eps, hero.y) - this.getElevation(hero.x - eps, hero.y);
        const gy = this.getElevation(hero.x, hero.y + eps) - this.getElevation(hero.x, hero.y - eps);
        const len = Math.hypot(gx, gy) || 1;
        hero.x += (gx / len) * 12;
        hero.y += (gy / len) * 12;
      }

      // Collide with nearby island trees/rocks/crystals
      const isl = this.getIslandAt(hero.x, hero.y);
      if (isl) {
        for (let i = 0; i < isl.props.length; i++) {
          const p = isl.props[i];
          if (!p.alive) continue;
          const dx = hero.x - p.x;
          const dy = hero.y - p.y;
          const minD = 14 + p.radius * 0.75;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2);
            hero.x += (dx / d) * (minD - d);
            hero.y += (dy / d) * (minD - d);
          }
        }
      }

      // Collide with player-built island structures
      if (structures) {
        for (const st of structures) {
          if (st.type === 'dock') continue;
          const dx = hero.x - st.x;
          const dy = hero.y - st.y;
          const minD = 14 + (st.radius || 22);
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2);
            hero.x += (dx / d) * (minD - d);
            hero.y += (dy / d) * (minD - d);
          }
        }
      }
    }
  }

  global.SundriftWorld = {
    WORLD_SIZE,
    HALF_WORLD,
    REGIONS,
    SundriftWorld,
    noise2D,
    fbm,
  };
})(window);
