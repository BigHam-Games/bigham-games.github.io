// Rustsea Drifter — Giant 24,000 x 24,000 Desolate Wasteland Sea with 18 MASSIVE Mega-Islands!
// Combines huge explorable wasteland islands (r=1200..2150) with flooded oil/acid sea channels,
// cracked island access roads, 8 Fast-Travel Signal Relays, Floating Hulks & 4 Colossal Boss War Machines!
(function (global) {
  'use strict';

  const CFG = global.RUSTSEA_CONFIG || {};
  const WORLD_SIZE = CFG.WORLD_SIZE || 24000;
  const HALF_WORLD = WORLD_SIZE * 0.5;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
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
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 198491317;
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

  // ---- 7 Realistic Desaturated Wasteland Regions ----
  const REGIONS = {
    rust_basin: {
      id: 'rust_basin',
      name: 'Rusthaven Sea',
      basinWater: [21, 31, 35],
      basinShallow: [48, 64, 62],
      mud: [98, 76, 58],
      soil: [118, 90, 68],
      soilAlt: [88, 67, 52],
      rock: [68, 60, 56],
      enemyKind: 'scrap_hound',
    },
    cinder_dunes: {
      id: 'cinder_dunes',
      name: 'Cinder Dunes',
      basinWater: [28, 34, 38],
      basinShallow: [64, 66, 58],
      mud: [136, 110, 78],
      soil: [154, 126, 92],
      soilAlt: [122, 92, 64],
      rock: [86, 70, 56],
      enemyKind: 'strider_bot',
    },
    acid_sump: {
      id: 'acid_sump',
      name: 'Acidic Sump',
      basinWater: [19, 39, 30],
      basinShallow: [56, 94, 58],
      mud: [82, 80, 58],
      soil: [92, 88, 66],
      soilAlt: [68, 72, 54],
      rock: [56, 56, 50],
      enemyKind: 'saw_crawler',
    },
    cryo_ash: {
      id: 'cryo_ash',
      name: 'Cryo-Ash Waste',
      basinWater: [20, 32, 44],
      basinShallow: [60, 82, 96],
      mud: [118, 124, 130],
      soil: [148, 154, 160],
      soilAlt: [114, 122, 130],
      rock: [76, 82, 92],
      enemyKind: 'sentinel_orb',
    },
    dead_metro: {
      id: 'dead_metro',
      name: 'Shattered Megacity',
      basinWater: [18, 25, 32],
      basinShallow: [44, 56, 64],
      mud: [84, 82, 78],
      soil: [96, 95, 92],
      soilAlt: [70, 72, 74],
      rock: [52, 54, 58],
      enemyKind: 'strider_bot',
    },
    slag_foundry: {
      id: 'slag_foundry',
      name: 'Molten Slag Reach',
      basinWater: [22, 20, 26],
      basinShallow: [64, 44, 38],
      mud: [64, 52, 48],
      soil: [58, 50, 48],
      soilAlt: [84, 48, 38],
      rock: [38, 35, 36],
      enemyKind: 'heavy_tank',
    },
    dead_core: {
      id: 'dead_core',
      name: 'Iron Dead-Zone',
      basinWater: [14, 17, 24],
      basinShallow: [36, 42, 52],
      mud: [72, 70, 72],
      soil: [66, 66, 70],
      soilAlt: [48, 48, 54],
      rock: [36, 36, 40],
      enemyKind: 'heavy_tank',
    },
  };

  function getRegionWeights(x, y) {
    const wx = x + (fbm(x * 0.00018 + 3.1, y * 0.00018 - 2.4, 2) - 0.5) * 2000;
    const wy = y + (fbm(x * 0.00018 - 7.3, y * 0.00018 + 5.1, 2) - 0.5) * 2000;
    const d = Math.hypot(wx, wy);
    const wCenter = 1 - smoothstep(2600, 5000, d);
    const wNorth = smoothstep(-1500, -4800, wy) * (1 - wCenter * 0.8);
    const wEast = smoothstep(1500, 4800, wx) * (1 - wNorth * 0.4) * (1 - wCenter * 0.8);
    const wSE = smoothstep(1400, 4600, wx) * smoothstep(1400, 4600, wy);
    const wSW = smoothstep(-1400, -4600, wx) * smoothstep(1500, 4800, wy);
    const wWest = smoothstep(-1600, -5000, wx) * (1 - wSW * 0.55) * (1 - wNorth * 0.35) * (1 - wCenter * 0.8);
    const wCore = smoothstep(7800, 10600, d) * smoothstep(-1000, -4500, wy);

    const wBasin = Math.max(0.05, wCenter + (1 - Math.min(1, wNorth + wEast + wSE + wSW + wWest + wCore)) * 0.5);
    const tot = wBasin + wEast + wSE + wSW + wWest + wNorth + wCore;
    return {
      rust_basin: wBasin / tot,
      cinder_dunes: wEast / tot,
      acid_sump: wSE / tot,
      cryo_ash: wSW / tot,
      dead_metro: wWest / tot,
      slag_foundry: wNorth / tot,
      dead_core: wCore / tot,
    };
  }

  function getRegionAt(x, y) {
    const w = getRegionWeights(x, y);
    let best = 'rust_basin', bv = -1;
    for (const k in w) { if (w[k] > bv) { bv = w[k]; best = k; } }
    return REGIONS[best];
  }

  // ---- 18 MASSIVE Wasteland Mega-Islands (r = 1220 up to 2150!) Separated by Flooded Rust-Sea Channels ----
  const MEGA_ISLAND_SPECS = [
    // Center: Huge Home Scrapyard Mega-Island!
    { name: 'Rusthaven Scrapyard', x: 0, y: 0, r: 1480, region: 'rust_basin', relay: true, home: true, tier: 1 },
    { name: 'Ironbone Flats', x: 3550, y: 1550, r: 1260, region: 'rust_basin', tier: 1 },
    { name: 'Rusted Hull Mesa', x: -3350, y: 1650, r: 1320, region: 'rust_basin', tier: 1 },

    // East: Cinder Dunes Mega-Islands
    { name: 'Cinder Refinery', x: 6650, y: -1650, r: 1920, region: 'cinder_dunes', relay: true, tier: 2 },
    { name: 'Solar-Array Graveyard', x: 9650, y: -4650, r: 1480, region: 'cinder_dunes', tier: 3 },
    { name: 'Sun-Bleached Convoy', x: 9550, y: 1750, r: 1560, region: 'cinder_dunes', tier: 3 },

    // South-East: Acidic Sump Mega-Islands
    { name: 'Acid Sump Sector-14', x: 5250, y: 6150, r: 2050, region: 'acid_sump', relay: true, tier: 2 },
    { name: 'Corroded Vat Atoll', x: 8950, y: 8650, r: 1650, region: 'acid_sump', tier: 4 },
    { name: 'Sludge Pipeline', x: 1150, y: 7850, r: 1450, region: 'acid_sump', tier: 3 },

    // South-West: Cryo-Ash Mega-Islands
    { name: 'Cryo-Core Shelf', x: -5350, y: 6150, r: 1980, region: 'cryo_ash', relay: true, tier: 3 },
    { name: 'Coolant-Leak Fjord', x: -8950, y: 8250, r: 1680, region: 'cryo_ash', tier: 4 },

    // West: Shattered Megacity Mega-Islands
    { name: 'Shattered Metro-09', x: -6650, y: -1150, r: 2080, region: 'dead_metro', relay: true, tier: 2 },
    { name: 'Dead-Grid Overpass', x: -9650, y: 2650, r: 1520, region: 'dead_metro', tier: 3 },
    { name: 'Collapsed Highway-7', x: -9150, y: -4850, r: 1580, region: 'dead_metro', tier: 4 },

    // North: Molten Slag Mega-Islands
    { name: 'Smelter Caldera', x: 550, y: -6450, r: 2150, region: 'slag_foundry', relay: true, tier: 3 },
    { name: 'Obsidian Furnace Ridge', x: 5250, y: -8850, r: 1650, region: 'slag_foundry', tier: 4 },

    // Far Outer Rim: Iron Dead-Zone Mega-Islands
    { name: 'Omega Scrap-Citadel', x: -8450, y: -8850, r: 1850, region: 'dead_core', relay: true, tier: 5 },
    { name: 'Apex War-Yard', x: 8750, y: -8650, r: 1820, region: 'dead_core', relay: true, tier: 5 },
  ];

  // ---- 4 Colossal Autonomous Boss War Machines (Roaming the Flooded Rust-Sea & Mega-Island Coasts!) ----
  const BOSS_SPECS = [
    {
      id: 'boss_octo',
      name: 'OCTO-EXCAVATOR MK-IX',
      kind: 'octo_mech',
      x: -3650,
      y: -3850,
      hp: 1300,
      maxHp: 1300,
      rewardScrap: 750,
      rewardCores: 65,
    },
    {
      id: 'boss_smelter',
      name: 'SMELTER-WORM COLOSSUS',
      kind: 'smelter_worm',
      x: -3650,
      y: -9350,
      hp: 1550,
      maxHp: 1550,
      rewardScrap: 900,
      rewardCores: 80,
    },
    {
      id: 'boss_cryo',
      name: 'CRYO-DREADNOUGHT "FROSTIRON"',
      kind: 'cryo_tank',
      x: -2450,
      y: 9350,
      hp: 1450,
      maxHp: 1450,
      rewardScrap: 850,
      rewardCores: 75,
    },
    {
      id: 'boss_apex',
      name: 'OVERLORD CARRIER "APEX-00"',
      kind: 'apex_carrier',
      x: 6950,
      y: 2650,
      hp: 1800,
      maxHp: 1800,
      rewardScrap: 1150,
      rewardCores: 100,
    },
  ];

  function getMegaIslandElevation(x, y, isl) {
    const dx = x - isl.x;
    const dy = y - isl.y;
    const dist = Math.hypot(dx, dy);
    const maxR = isl.r * 1.38;
    if (dist >= maxR) return -1.0;

    const ang = Math.atan2(dy, dx);
    const lobe =
      1.0 +
      isl.lobeA * Math.sin(ang * 2 + isl.phaseA) +
      isl.lobeB * Math.cos(ang * 3 + isl.phaseB) +
      isl.lobeC * Math.sin(ang * 5 - isl.phaseA) +
      (fbm(x * 0.0022 + isl.seedOff, y * 0.0022 - isl.seedOff, 3) - 0.5) * 0.30;

    // Natural sheltered south harbor cove on Rusthaven Scrapyard for your Carrier Boat pier!
    let cove = 0;
    if (isl.home) {
      const coveAngle = Math.abs(ang - Math.PI * 0.5);
      if (coveAngle < 0.34) {
        cove = (1 - coveAngle / 0.34) * 0.22;
      }
    }

    const effR = isl.r * Math.max(0.58, lobe - cove);
    const normD = dist / effR;
    let h = 0.86 * (1 - normD * normD);
    if (normD > 1.0) {
      h = -0.36 * smoothstep(1.0, 1.40, normD);
    } else {
      const ridge = (fbm(x * 0.0036 + isl.seedOff, y * 0.0036, 3) - 0.46) * 0.32;
      h += ridge * (1 - normD);
    }
    return h;
  }

  class WastelandWorld {
    constructor(seed = 7331) {
      this.rand = mulberry32(seed);
      this.size = WORLD_SIZE;
      this.half = HALF_WORLD;

      this.fogRes = 120;
      this.fog = new Uint8Array(this.fogRes * this.fogRes);

      this.islands = MEGA_ISLAND_SPECS.map((bp, idx) => ({
        id: 'isl_' + idx,
        idx,
        name: bp.name,
        x: bp.x,
        y: bp.y,
        r: bp.r,
        maxR: bp.r * 1.42,
        regionId: bp.region,
        region: REGIONS[bp.region] || REGIONS.rust_basin,
        home: !!bp.home,
        hasRelay: !!bp.relay,
        tier: bp.tier || 1,
        lobeA: bp.home ? 0.07 : 0.11 + this.rand() * 0.14,
        lobeB: bp.home ? 0.05 : 0.08 + this.rand() * 0.11,
        lobeC: 0.04 + this.rand() * 0.05,
        phaseA: this.rand() * Math.PI * 2,
        phaseB: this.rand() * Math.PI * 2,
        seedOff: idx * 41.7 + 9.3,
        discovered: !!bp.home,
        spawnedBots: false,
      }));

      this.relays = [];
      this.crates = [];
      this.wrecks = [];
      this.traders = [];
      this.bossZones = BOSS_SPECS.map((b) => ({ ...b, defeated: false, active: false }));

      // Fast spatial hash for ~1,750 ruins/girders/shacks/dead-mechs across the 18 mega-islands!
      this.cellSize = 512;
      this.propGrid = new Map();
      this.allProps = [];

      this.populateWorld();
      this.revealArea(0, 0, 2100);
    }

    getElevation(x, y) {
      let maxH = -0.46 + (noise2D(x * 0.0008, y * 0.0008) - 0.5) * 0.12;
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        if (Math.abs(x - isl.x) > isl.maxR || Math.abs(y - isl.y) > isl.maxR) continue;
        const h = getMegaIslandElevation(x, y, isl);
        if (h > maxH) maxH = h;
      }
      return maxH;
    }

    // Cracked abandoned concrete access roads running across the interiors of mega-islands!
    getHighwayInfo(x, y) {
      const isl = this.getIslandAt(x, y);
      if (!isl) return null;
      const h = getMegaIslandElevation(x, y, isl);
      if (h < 0.06) return null;
      const dx = Math.abs(x - isl.x);
      const dy = Math.abs(y - isl.y);
      const minD = Math.min(dx, dy);
      if (minD < 52 && Math.hypot(x - isl.x, y - isl.y) < isl.r * 0.88) {
        return {
          onRoad: minD < 43,
          onShoulder: minD >= 43 && minD < 52,
          centerDist: minD,
          along: dx < dy ? y : x,
        };
      }
      return null;
    }

    getRegionInfo(x, y) {
      const isl = this.getIslandAt(x, y);
      if (isl) return isl.region;
      return getRegionAt(x, y);
    }

    getRegionWeights(x, y) {
      return getRegionWeights(x, y);
    }

    getIslandAt(x, y) {
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        if (Math.abs(x - isl.x) <= isl.maxR && Math.abs(y - isl.y) <= isl.maxR) {
          if (getMegaIslandElevation(x, y, isl) > -0.14) return isl;
        }
      }
      return null;
    }

    getNearestIsland(x, y) {
      let best = this.islands[0], bestD = Infinity;
      for (let i = 0; i < this.islands.length; i++) {
        const isl = this.islands[i];
        const d = Math.hypot(x - isl.x, y - isl.y);
        if (d < bestD) { bestD = d; best = isl; }
      }
      return { island: best, dist: bestD };
    }

    addProp(prop) {
      this.allProps.push(prop);
      const gx = Math.floor(prop.x / this.cellSize);
      const gy = Math.floor(prop.y / this.cellSize);
      const key = gx + ',' + gy;
      let list = this.propGrid.get(key);
      if (!list) { list = []; this.propGrid.set(key, list); }
      list.push(prop);
    }

    getPropsInBox(minX, minY, maxX, maxY) {
      const gx0 = Math.floor(minX / this.cellSize);
      const gx1 = Math.floor(maxX / this.cellSize);
      const gy0 = Math.floor(minY / this.cellSize);
      const gy1 = Math.floor(maxY / this.cellSize);
      const out = [];
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const list = this.propGrid.get(gx + ',' + gy);
          if (list) for (let i = 0; i < list.length; i++) out.push(list[i]);
        }
      }
      return out;
    }

    populateWorld() {
      const rand = this.rand;

      for (const isl of this.islands) {
        // Place Signal Relay Bunker & clear boat harbor coordinates for Fast-Travel!
        if (isl.hasRelay) {
          const rx = isl.x;
          const ry = isl.home ? -260 : isl.y;
          let dockX = isl.x;
          let dockY = isl.y + isl.r * 0.96;
          for (let step = 0; step < 44; step++) {
            if (this.getElevation(dockX, dockY) < -0.14) break;
            dockY += 55;
          }
          this.relays.push({
            id: 'rel_' + isl.idx,
            islandId: isl.id,
            name: isl.name + ' Relay',
            x: rx,
            y: ry,
            dockX,
            dockY,
            active: !!isl.home,
            rewardScrap: 250 + isl.tier * 85,
            rewardCores: 20 + isl.tier * 8,
          });
        }

        // Home Rusthaven Mega-Island launching jetty!
        if (isl.home) {
          let pierY = isl.r * 0.72;
          while (pierY < isl.r * 1.25 && this.getElevation(0, pierY) > 0.04) pierY += 25;
          isl.dock = { x: 0, y: pierY + 25, w: 94, h: 175 };
        }

        // Populate massive desolate ruins across each huge mega-island!
        const targetCount = Math.round(clamp(isl.r * 0.068, 72, 138));
        let added = 0, tries = 0;
        while (added < targetCount && tries < targetCount * 8) {
          tries++;
          const ang = rand() * Math.PI * 2;
          const rad = Math.sqrt(rand()) * isl.r * 0.92;
          const px = isl.x + Math.cos(ang) * rad;
          const py = isl.y + Math.sin(ang) * rad;
          const h = getMegaIslandElevation(px, py, isl);
          if (h < 0.10 || h > 0.76) continue;
          if (this.getHighwayInfo(px, py)) continue;
          if (isl.home && Math.hypot(px, py) < 280) continue;
          if (isl.home && isl.dock && Math.hypot(px - isl.dock.x, py - (isl.dock.y - 160)) < 210) continue;
          if (isl.hasRelay && Math.hypot(px - isl.x, py - (isl.home ? -260 : isl.y)) < 150) continue;

          const local = this.getPropsInBox(px - 80, py - 80, px + 80, py + 80);
          let overlap = false;
          for (let j = 0; j < local.length; j++) {
            if (Math.hypot(px - local[j].x, py - local[j].y) < 76) { overlap = true; break; }
          }
          if (overlap) continue;

          const roll = rand();
          let kind = 'girder', hp = 45, radius = 20;
          if (roll < 0.13) { kind = 'cell'; hp = 55; radius = 16; }
          else if (roll < 0.28) { kind = 'mech_husk'; hp = 74; radius = 26; }
          else if (roll < 0.44) { kind = 'shack'; hp = 82; radius = 28; }
          else if (roll < 0.68) { kind = 'pillar'; hp = 60; radius = 22; }

          this.addProp({
            id: 'p_' + this.allProps.length,
            x: px, y: py,
            kind,
            rot: rand() * Math.PI * 2,
            scale: 0.82 + rand() * 0.62,
            hp, maxHp: hp, radius,
            alive: true, hitFlash: 0, phase: rand() * 6.28,
          });
          added++;
        }

        // Military Supply Crates scattered across each mega-island (5–8 per island!)
        const crateTarget = isl.home ? 5 : 5 + Math.min(3, Math.floor(isl.r / 600));
        let cAdded = 0; tries = 0;
        while (cAdded < crateTarget && tries < 80) {
          tries++;
          const ang = rand() * Math.PI * 2;
          const rad = (0.25 + rand() * 0.62) * isl.r;
          const cx = isl.x + Math.cos(ang) * rad;
          const cy = isl.y + Math.sin(ang) * rad;
          const h = getMegaIslandElevation(cx, cy, isl);
          if (h < 0.08 || h > 0.58) continue;
          if (isl.home && Math.hypot(cx, cy) < 240) continue;
          this.crates.push({
            id: 'cr_' + this.crates.length,
            x: cx, y: cy,
            scrap: 60 + isl.tier * 40 + Math.floor(rand() * 40),
            alloy: 18 + Math.floor(rand() * 20),
            cores: 6 + isl.tier * 3 + Math.floor(rand() * 6),
            opened: false,
          });
          cAdded++;
        }
      }

      // 26 Floating Salvage Hulks in the Flooded Rust-Sea channels (salvageable from your Carrier Boat!)
      let tries = 0;
      while (this.wrecks.length < 26 && tries < 900) {
        tries++;
        const wx = (rand() * 2 - 1) * (HALF_WORLD - 1300);
        const wy = (rand() * 2 - 1) * (HALF_WORLD - 1300);
        if (Math.hypot(wx, wy) < 2000) continue;
        if (this.getElevation(wx, wy) > -0.16) continue;
        this.wrecks.push({
          id: 'hulk_' + this.wrecks.length,
          x: wx, y: wy,
          rot: rand() * Math.PI * 2,
          scrap: 90 + Math.floor(rand() * 100),
          alloy: 28 + Math.floor(rand() * 26),
          cores: 8 + Math.floor(rand() * 10),
          claimed: false,
        });
      }

      // 5 Friendly Autonomous Repair-Bot Barges anchored along sea channels
      const spots = [
        [2450, -1950],
        [-2350, 3850],
        [450, -3450],
        [5250, 2650],
        [-4750, -4150],
      ];
      this.traders = spots.map(([tx, ty], i) => {
        // Nudge slightly if on land
        let x = tx, y = ty;
        for (let k = 0; k < 20 && this.getElevation(x, y) > -0.12; k++) { x += 90; y += 90; }
        return {
          id: 'tr_' + i,
          name: ['UNIT-404 "Tinker"', 'SCRAP-9 "Anvil"', 'DRONE-88 "Spark"', 'FORGE-12 "Welder"', 'AUTO-7 "Relay"'][i],
          x, y,
          phase: rand() * 6.28,
        };
      });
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
          if (dx * dx + dy * dy <= r2) this.fog[ny * this.fogRes + nx] = 1;
        }
      }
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

    // Keep Carrier Boat & Sea War Machines in water off island beaches
    resolveBoatCollision(boat) {
      const lim = HALF_WORLD - 260;
      boat.x = clamp(boat.x, -lim, lim);
      boat.y = clamp(boat.y, -lim, lim);

      const h = this.getElevation(boat.x, boat.y);
      if (h > -0.02) {
        const eps = 26;
        const gx = this.getElevation(boat.x + eps, boat.y) - this.getElevation(boat.x - eps, boat.y);
        const gy = this.getElevation(boat.x, boat.y + eps) - this.getElevation(boat.x, boat.y - eps);
        const len = Math.hypot(gx, gy) || 1;
        const push = (h + 0.03) * 150;
        boat.x -= (gx / len) * push;
        boat.y -= (gy / len) * push;
        boat.vx *= 0.62;
        boat.vy *= 0.62;
      }
    }

    // Check if (x, y) is solid dry mega-island land OR the home steel launching pier!
    isWalkableLand(x, y) {
      const dock = this.islands[0] && this.islands[0].dock;
      if (dock) {
        const hw = dock.w * 0.5 - 6;
        const hh = dock.h * 0.5 - 4;
        if (Math.abs(x - dock.x) <= hw && Math.abs(y - dock.y) <= hh) {
          return true;
        }
      }
      return this.getElevation(x, y) >= 0.02;
    }

    // Keep UNIT-07, Fast-Running Mech & Land War Machines strictly on Mega-Islands (NEVER able to push into water!)
    resolveLandCollision(ent, radius, structures, prevX, prevY) {
      const lim = HALF_WORLD - 120;
      ent.x = clamp(ent.x, -lim, lim);
      ent.y = clamp(ent.y, -lim, lim);

      const isDrySpot = (tx, ty) => {
        if (!this.isWalkableLand(tx, ty)) return false;
        const checkR = radius * 0.52;
        return (
          this.isWalkableLand(tx + checkR, ty) &&
          this.isWalkableLand(tx - checkR, ty) &&
          this.isWalkableLand(tx, ty + checkR) &&
          this.isWalkableLand(tx, ty - checkR)
        );
      };

      if (!isDrySpot(ent.x, ent.y)) {
        const hasPrev = typeof prevX === 'number' && typeof prevY === 'number';
        if (hasPrev && isDrySpot(ent.x, prevY)) {
          // Slide cleanly along the shoreline horizontally
          ent.y = prevY;
          if (typeof ent.vy === 'number') ent.vy = 0;
          if (typeof ent.dashVy === 'number') ent.dashVy = 0;
        } else if (hasPrev && isDrySpot(prevX, ent.y)) {
          // Slide cleanly along the shoreline vertically
          ent.x = prevX;
          if (typeof ent.vx === 'number') ent.vx = 0;
          if (typeof ent.dashVx === 'number') ent.dashVx = 0;
        } else if (hasPrev && this.isWalkableLand(prevX, prevY)) {
          // Hard-stop right at the water's edge — impossible to push or jet-dash into water!
          ent.x = prevX;
          ent.y = prevY;
          if (typeof ent.vx === 'number') ent.vx = 0;
          if (typeof ent.vy === 'number') ent.vy = 0;
          if (typeof ent.dashVx === 'number') ent.dashVx = 0;
          if (typeof ent.dashVy === 'number') ent.dashVy = 0;
        } else {
          // Safety recovery if ever spawned slightly wet: march uphill back onto dry island land
          for (let step = 0; step < 14 && !this.isWalkableLand(ent.x, ent.y); step++) {
            const eps = 24;
            const gx = this.getElevation(ent.x + eps, ent.y) - this.getElevation(ent.x - eps, ent.y);
            const gy = this.getElevation(ent.x, ent.y + eps) - this.getElevation(ent.x, ent.y - eps);
            const len = Math.hypot(gx, gy);
            if (len > 0.0001) {
              ent.x += (gx / len) * 18;
              ent.y += (gy / len) * 18;
            } else {
              const near = this.getNearestIsland(ent.x, ent.y).island;
              const a = Math.atan2(near.y - ent.y, near.x - ent.x);
              ent.x += Math.cos(a) * 28;
              ent.y += Math.sin(a) * 28;
            }
          }
          if (typeof ent.vx === 'number') ent.vx = 0;
          if (typeof ent.vy === 'number') ent.vy = 0;
        }
      }

      const nearProps = this.getPropsInBox(ent.x - 70, ent.y - 70, ent.x + 70, ent.y + 70);
      for (let i = 0; i < nearProps.length; i++) {
        const p = nearProps[i];
        if (!p.alive) continue;
        const dx = ent.x - p.x;
        const dy = ent.y - p.y;
        const minD = radius + p.radius * 0.78;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD && d2 > 0.001) {
          const d = Math.sqrt(d2);
          ent.x += (dx / d) * (minD - d);
          ent.y += (dy / d) * (minD - d);
        }
      }

      if (structures) {
        for (const st of structures) {
          const dx = ent.x - st.x;
          const dy = ent.y - st.y;
          const minD = radius + (st.radius || 20);
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2);
            ent.x += (dx / d) * (minD - d);
            ent.y += (dy / d) * (minD - d);
          }
        }
      }

      // Final guard so a prop/barricade push near a beach can never shove you into the sea
      if (!this.isWalkableLand(ent.x, ent.y) && typeof prevX === 'number' && this.isWalkableLand(prevX, prevY)) {
        ent.x = prevX;
        ent.y = prevY;
      }
    }
  }

  global.RustseaWorld = {
    WORLD_SIZE,
    HALF_WORLD,
    REGIONS,
    WastelandWorld,
    noise2D,
    fbm,
  };
})(window);
