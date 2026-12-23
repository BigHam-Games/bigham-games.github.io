// Aegis Titan 3D - Procedural 3D Heightmap Terrain, Smoothly Blended Biomes, River, Forests & 6 Enemy Camps
(function (global) {
  'use strict';

  const CFG = global.TITAN3D_CONFIG || {};
  const WORLD_SIZE = CFG.WORLD_SIZE || 1200;
  const HALF_WORLD = WORLD_SIZE * 0.5;
  const TERRAIN_RES = CFG.TERRAIN_RES || 180;
  const WATER_LEVEL = CFG.WATER_LEVEL !== undefined ? CFG.WATER_LEVEL : -3.2;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Deterministic PRNG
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

  // Fast deterministic 2D hash & smooth value noise
  function hash2(ix, iz) {
    let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + 1442695041;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise2D(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += valueNoise2D(x * freq, z * freq) * amp;
      norm += amp;
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function ridgedFbm(x, z, octaves = 3) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const v = 1 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
      sum += v * v * amp;
      norm += amp;
      freq *= 2.07;
      amp *= 0.48;
    }
    return sum / norm;
  }

  // ---- River Geometry ----
  function getRiverCenterZ(x) {
    return 140 + Math.sin(x * 0.0085) * 64 + Math.cos(x * 0.019 + 0.8) * 22;
  }

  function getRiverInfo(x, z) {
    const rz = getRiverCenterZ(x);
    const dist = Math.abs(z - rz);
    const width = 26 + Math.sin(x * 0.015 + 1.1) * 7;
    // Natural rocky ford/bridge near x = 0 so players can easily cross south to Glacial Tundra
    const fordFactor = 1 - smoothstep(10, 34, Math.abs(x));
    return { dist, width, fordFactor };
  }

  // ---- Enemy Camp Blueprints (6 Fortified Camps Across All 5 Biomes) ----
  const CAMP_SPECS = [
    {
      id: 'camp_alpha',
      name: 'Alpha Ridge Outpost',
      tier: 1,
      x: 185,
      z: -150,
      biome: 'highlands',
      coreHp: 620,
      rewardScrap: 170,
      turretCount: 2,
      garrison: ['drone', 'drone', 'strider'],
    },
    {
      id: 'camp_ruins',
      name: 'Overgrown Relay Base',
      tier: 2,
      x: 345,
      z: 35,
      biome: 'ruins',
      coreHp: 840,
      rewardScrap: 230,
      turretCount: 3,
      garrison: ['drone', 'drone', 'strider', 'strider'],
    },
    {
      id: 'camp_canyon',
      name: 'Crimson Canyon Depot',
      tier: 2,
      x: -320,
      z: -30,
      biome: 'canyon',
      coreHp: 900,
      rewardScrap: 250,
      turretCount: 3,
      garrison: ['drone', 'strider', 'strider', 'siege_tank'],
    },
    {
      id: 'camp_tundra',
      name: 'Glacial Basin Foundry',
      tier: 3,
      x: 85,
      z: 355,
      biome: 'tundra',
      coreHp: 1120,
      rewardScrap: 310,
      turretCount: 4,
      garrison: ['drone', 'drone', 'strider', 'siege_tank', 'siege_tank'],
    },
    {
      id: 'camp_volcanic',
      name: 'Obsidian Caldera Fortress',
      tier: 4,
      x: 65,
      z: -375,
      biome: 'volcanic',
      coreHp: 1400,
      rewardScrap: 390,
      turretCount: 4,
      garrison: ['drone', 'strider', 'strider', 'siege_tank', 'siege_tank'],
    },
    {
      id: 'camp_omega',
      name: 'OMEGA Dreadnought Citadel',
      tier: 5,
      x: -365,
      z: -355,
      biome: 'volcanic',
      coreHp: 1950,
      rewardScrap: 560,
      turretCount: 5,
      garrison: ['drone', 'drone', 'strider', 'siege_tank', 'dreadnought'],
    },
  ];

  // Distance to segment for subtle natural dirt tracks from base to camps
  function distToSegment(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const c1 = wx * vx + wz * vz;
    if (c1 <= 0) return Math.hypot(px - ax, pz - az);
    const c2 = vx * vx + vz * vz;
    if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
    const t = c1 / c2;
    return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
  }

  function getRoadFactor(x, z) {
    let minD = 9999;
    // Slight organic curve wobble
    const wx = x + (fbm(x * 0.012, z * 0.012, 2) - 0.5) * 18;
    const wz = z + (fbm(x * 0.012 + 41, z * 0.012 - 19, 2) - 0.5) * 18;
    for (let i = 0; i < CAMP_SPECS.length; i++) {
      const c = CAMP_SPECS[i];
      const d = distToSegment(wx, wz, 0, 0, c.x, c.z);
      if (d < minD) minD = d;
    }
    return 1 - smoothstep(4.5, 13.5, minD);
  }

  // ---- Smoothly Domain-Warped Biome Weights ----
  function getBiomeWeights(x, z) {
    // Broad organic warp so borders curve like real geography
    const warpX = (fbm(x * 0.0024 + 11.3, z * 0.0024 - 7.1, 3) - 0.5) * 190;
    const warpZ = (fbm(x * 0.0024 - 23.7, z * 0.0024 + 19.4, 3) - 0.5) * 190;
    const wx = x + warpX;
    const wz = z + warpZ;

    // North (-Z): Volcanic Caldera
    const wVolcanic = smoothstep(-75, -265, wz);
    // South (+Z): Glacial Tundra
    const wTundra = smoothstep(105, 295, wz);
    // West (-X): Red-Rock Canyon (strongest in middle-west)
    const wCanyon = smoothstep(-70, -255, wx) * (1 - 0.55 * wTundra);
    // East (+X): Overgrown Ruins
    const wRuins = smoothstep(85, 265, wx) * (1 - 0.45 * wVolcanic);
    // Central Alpine Highlands fills the remaining weight smoothly
    const outerSum = wVolcanic + wTundra + wCanyon + wRuins;
    const wHighlands = Math.max(0.08, 1.15 - outerSum * 0.88);

    const total = wHighlands + wVolcanic + wTundra + wCanyon + wRuins;
    return {
      highlands: wHighlands / total,
      volcanic: wVolcanic / total,
      tundra: wTundra / total,
      canyon: wCanyon / total,
      ruins: wRuins / total,
    };
  }

  function getDominantBiome(x, z) {
    const w = getBiomeWeights(x, z);
    let best = 'highlands';
    let bestVal = w.highlands;
    if (w.volcanic > bestVal) { best = 'volcanic'; bestVal = w.volcanic; }
    if (w.tundra > bestVal) { best = 'tundra'; bestVal = w.tundra; }
    if (w.canyon > bestVal) { best = 'canyon'; bestVal = w.canyon; }
    if (w.ruins > bestVal) { best = 'ruins'; bestVal = w.ruins; }
    return best;
  }

  // Raw terrain height before camp plateau flattening
  function getRawHeight(x, z) {
    const w = getBiomeWeights(x, z);

    // Broad rolling hills + medium ridges + fine undulation
    const broad = (fbm(x * 0.0028 + 3.1, z * 0.0028 - 4.7, 4) - 0.46) * 28;
    const detail = (fbm(x * 0.011 - 12.4, z * 0.011 + 8.3, 3) - 0.5) * 6.5;
    const ridges = (ridgedFbm(x * 0.0036 + 21, z * 0.0036 - 14, 3) - 0.35) * 22;

    // Biome-specific elevation character
    // Canyon has stepped mesa shelves!
    const mesaRaw = broad + ridges * 0.65;
    const canyonH = Math.floor((mesaRaw + 20) / 7.5) * 5.8 - 10 + smoothstep(0.15, 0.85, ((mesaRaw + 20) % 7.5) / 7.5) * 5.2 + detail * 0.35;
    const volcanicH = broad * 0.85 + ridges * 1.15 + detail * 0.7 + 4.5;
    const tundraH = broad * 0.72 + ridges * 0.55 + detail * 0.45 + 1.5;
    const ruinsH = broad * 0.75 + ridges * 0.35 + detail * 0.6 + 2.0;
    const highlandsH = broad * 0.78 + ridges * 0.45 + detail * 0.55 + 2.5;

    let h =
      highlandsH * w.highlands +
      volcanicH * w.volcanic +
      tundraH * w.tundra +
      canyonH * w.canyon +
      ruinsH * w.ruins;

    // Carve meandering river valley
    const riv = getRiverInfo(x, z);
    const riverCarve = 1 - smoothstep(riv.width * 0.45, riv.width * 1.85, riv.dist);
    if (riverCarve > 0.001) {
      const targetBed = lerp(-7.4, 0.2, riv.fordFactor);
      h = lerp(h, targetBed, riverCarve);
    }

    // Outer mountain ring framing the 3D frontier horizon
    const edgeDist = Math.max(Math.abs(x), Math.abs(z));
    const rimT = smoothstep(HALF_WORLD - 125, HALF_WORLD - 12, edgeDist);
    if (rimT > 0) {
      h += rimT * rimT * (38 + ridges * 0.85);
    }

    // Flatten central Command Citadel plateau around (0, 0)
    const baseDist = Math.hypot(x, z);
    const baseFlat = 1 - smoothstep(48, 92, baseDist);
    if (baseFlat > 0) {
      h = lerp(h, 2.5, baseFlat);
    }

    return h;
  }

  // Precompute camp plateau heights once from raw terrain
  const CAMP_PLATEAU_HEIGHTS = CAMP_SPECS.map((c) => clamp(getRawHeight(c.x, c.z), 3.0, 22.0));

  function getHeight(x, z) {
    let h = getRawHeight(x, z);
    // Smoothly level each of the 6 Enemy Camp sites so their 3D fortifications sit cleanly
    for (let i = 0; i < CAMP_SPECS.length; i++) {
      const c = CAMP_SPECS[i];
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < 72) {
        const flat = 1 - smoothstep(32, 72, d);
        h = lerp(h, CAMP_PLATEAU_HEIGHTS[i], flat);
      }
    }
    return h;
  }

  function getNormal(x, z) {
    const eps = 2.0;
    const hL = getHeight(x - eps, z);
    const hR = getHeight(x + eps, z);
    const hD = getHeight(x, z - eps);
    const hU = getHeight(x, z + eps);
    let nx = hL - hR;
    let ny = 2 * eps;
    let nz = hD - hU;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  // ---- Realistic Natural Per-Vertex Terrain Color ----
  function getTerrainColor(x, z, h, ny) {
    const w = getBiomeWeights(x, z);
    const n1 = fbm(x * 0.025 + 5.2, z * 0.025 - 3.8, 3);
    const n2 = fbm(x * 0.075 - 17.1, z * 0.075 + 9.4, 2);
    const shade = 0.86 + n1 * 0.22 + (n2 - 0.5) * 0.12;

    // Natural, earthy photo-referenced biome palettes (RGB 0..1)
    // Highlands: realistic olive-pine meadow + dry mountain grass patches
    const hiR = lerp(0.20, 0.30, n1);
    const hiG = lerp(0.31, 0.40, n1);
    const hiB = lerp(0.16, 0.21, n1);

    // Volcanic: dark weathered basalt, charcoal ash & molten fissure veins in low calderas
    const fissure = smoothstep(0.69, 0.84, ridgedFbm(x * 0.028, z * 0.028, 2)) * smoothstep(10, 1, h);
    const voR = lerp(0.16, 0.26, n1) + fissure * 0.62;
    const voG = lerp(0.16, 0.22, n1) + fissure * 0.16;
    const voB = lerp(0.17, 0.21, n1) + fissure * 0.02;

    // Tundra: realistic wind-packed alpine snow blended with frosty slate lichen
    const tuR = lerp(0.68, 0.84, n1);
    const tuG = lerp(0.73, 0.87, n1);
    const tuB = lerp(0.79, 0.91, n1);

    // Canyon: layered iron-oxide terracotta, ochre & dusty sandstone
    const strata = 0.5 + 0.5 * Math.sin(h * 0.92 + n1 * 2.5);
    const caR = lerp(0.50, 0.66, strata);
    const caG = lerp(0.29, 0.40, strata);
    const caB = lerp(0.19, 0.26, strata);

    // Overgrown Ruins: deep mossy fern earth & forest humus
    const ruR = lerp(0.18, 0.26, n1);
    const ruG = lerp(0.28, 0.37, n1);
    const ruB = lerp(0.19, 0.24, n1);

    let r = (hiR * w.highlands + voR * w.volcanic + tuR * w.tundra + caR * w.canyon + ruR * w.ruins) * shade;
    let g = (hiG * w.highlands + voG * w.volcanic + tuG * w.tundra + caG * w.canyon + ruG * w.ruins) * shade;
    let b = (hiB * w.highlands + voB * w.volcanic + tuB * w.tundra + caB * w.canyon + ruB * w.ruins) * shade;

    // Steep slope exposes cliff rock (tinted by canyon terracotta or basalt/granite)
    const slope = 1 - ny; // 0 = flat, >0.18 = steep
    const rockT = smoothstep(0.11, 0.32, slope);
    if (rockT > 0.001) {
      const rockR = lerp(0.38, 0.52, w.canyon) * (1 - 0.35 * w.volcanic) * shade;
      const rockG = lerp(0.37, 0.33, w.canyon) * (1 - 0.35 * w.volcanic) * shade;
      const rockB = lerp(0.36, 0.26, w.canyon) * (1 - 0.32 * w.volcanic) * shade;
      r = lerp(r, rockR, rockT);
      g = lerp(g, rockG, rockT);
      b = lerp(b, rockB, rockT);
    }

    // High-altitude alpine snowline on mountain peaks
    const peakSnow = smoothstep(23, 37, h) * smoothstep(0.32, 0.14, slope) * (1 - 0.65 * w.volcanic);
    if (peakSnow > 0.001) {
      r = lerp(r, 0.88, peakSnow);
      g = lerp(g, 0.91, peakSnow);
      b = lerp(b, 0.95, peakSnow);
    }

    // Riverbanks (wet gravel/sand) and submerged dark riverbed
    const bankT = 1 - smoothstep(WATER_LEVEL - 0.6, WATER_LEVEL + 3.2, h);
    if (bankT > 0.001) {
      const wet = smoothstep(WATER_LEVEL + 0.5, WATER_LEVEL - 2.6, h);
      const sandR = lerp(0.52, 0.19, wet) * shade;
      const sandG = lerp(0.47, 0.24, wet) * shade;
      const sandB = lerp(0.37, 0.27, wet) * shade;
      r = lerp(r, sandR, bankT * 0.92);
      g = lerp(g, sandG, bankT * 0.92);
      b = lerp(b, sandB, bankT * 0.92);
    }

    // Subtle dirt frontier trails & compacted gravel around Command Base
    const basePad = 1 - smoothstep(20, 44, Math.hypot(x, z));
    const roadT = Math.max(getRoadFactor(x, z) * 0.58, basePad * 0.65);
    if (roadT > 0.01 && h > WATER_LEVEL + 0.3) {
      r = lerp(r, 0.44 * shade, roadT);
      g = lerp(g, 0.41 * shade, roadT);
      b = lerp(b, 0.35 * shade, roadT);
    }

    return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
  }

  // ---- Build Indexed 3D Terrain Mesh (128x128 = 16,641 verts, fits Uint16Array) ----
  function buildTerrainMeshData() {
    const N = TERRAIN_RES;
    const vertsPerRow = N + 1;
    const vertCount = vertsPerRow * vertsPerRow;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const step = WORLD_SIZE / N;

    let ptr = 0;
    for (let iz = 0; iz <= N; iz++) {
      const z = -HALF_WORLD + iz * step;
      for (let ix = 0; ix <= N; ix++) {
        const x = -HALF_WORLD + ix * step;
        const h = getHeight(x, z);
        const norm = getNormal(x, z);
        const col = getTerrainColor(x, z, h, norm[1]);

        positions[ptr] = x;
        positions[ptr + 1] = h;
        positions[ptr + 2] = z;

        normals[ptr] = norm[0];
        normals[ptr + 1] = norm[1];
        normals[ptr + 2] = norm[2];

        colors[ptr] = col[0];
        colors[ptr + 1] = col[1];
        colors[ptr + 2] = col[2];
        ptr += 3;
      }
    }

    // CCW winding viewed from +Y so top faces pass gl.CULL_FACE(gl.BACK)!
    const indices = new Uint16Array(N * N * 6);
    let ip = 0;
    for (let iz = 0; iz < N; iz++) {
      for (let ix = 0; ix < N; ix++) {
        const a = iz * vertsPerRow + ix;
        const b = a + 1;
        const c = a + vertsPerRow;
        const d = c + 1;
        indices[ip++] = a;
        indices[ip++] = c;
        indices[ip++] = b;
        indices[ip++] = b;
        indices[ip++] = c;
        indices[ip++] = d;
      }
    }

    return { positions, normals, colors, indices };
  }

  // ---- Build Translucent 3D River Water Surface Mesh ----
  function buildWaterMeshData() {
    const segsX = 96;
    const segsZ = 24;
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    for (let iz = 0; iz <= segsZ; iz++) {
      const v = iz / segsZ;
      for (let ix = 0; ix <= segsX; ix++) {
        const u = ix / segsX;
        const x = lerp(-HALF_WORLD + 8, HALF_WORLD - 8, u);
        const rz = getRiverCenterZ(x);
        const z = rz + (v - 0.5) * 95;
        const edgeFade = Math.abs(v - 0.5) * 2;
        const shimmer = valueNoise2D(x * 0.06, z * 0.06);

        positions.push(x, WATER_LEVEL, z);
        normals.push(0, 1, 0);
        // Deep turquoise-blue center fading to teal shallows
        colors.push(
          lerp(0.10, 0.18, edgeFade) + shimmer * 0.04,
          lerp(0.36, 0.49, edgeFade) + shimmer * 0.05,
          lerp(0.50, 0.56, edgeFade) + shimmer * 0.05
        );
      }
    }

    const row = segsX + 1;
    for (let iz = 0; iz < segsZ; iz++) {
      for (let ix = 0; ix < segsX; ix++) {
        const a = iz * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      colors: new Float32Array(colors),
      indices: new Uint16Array(indices),
    };
  }

  // ---- Generate Static 3D World Props, Crystals, Supply Drops & 6 Enemy Camps ----
  function createWorldData(seed = 2245) {
    const rand = mulberry32(seed);

    // 1. Build 6 Enemy Camps with turrets
    const camps = CAMP_SPECS.map((spec, idx) => {
      const cy = getHeight(spec.x, spec.z);
      const turrets = [];
      for (let t = 0; t < spec.turretCount; t++) {
        const ang = (t / spec.turretCount) * Math.PI * 2 + idx * 0.55;
        const rad = 22 + (t % 2) * 5;
        const tx = spec.x + Math.cos(ang) * rad;
        const tz = spec.z + Math.sin(ang) * rad;
        turrets.push({
          id: `${spec.id}_t${t}`,
          x: tx,
          y: getHeight(tx, tz),
          z: tz,
          hp: 150 + spec.tier * 45,
          maxHp: 150 + spec.tier * 45,
          yaw: ang,
          fireCd: 0.4 + rand() * 0.9,
          alive: true,
        });
      }
      return {
        ...spec,
        y: cy,
        maxCoreHp: spec.coreHp,
        coreHp: spec.coreHp,
        cleared: false,
        activated: false,
        turrets,
      };
    });

    const isClearOfKeySites = (x, z, minBase, minCamp) => {
      if (Math.hypot(x, z) < minBase) return false;
      for (const c of camps) {
        if (Math.hypot(x - c.x, z - c.z) < minCamp) return false;
      }
      return true;
    };

    // 2. Natural 3D Trees (clustered forest groves + probabilistic biome intermixing)
    const trees = [];
    let attempts = 0;
    while (trees.length < 260 && attempts < 2400) {
      attempts++;
      const x = (rand() * 2 - 1) * (HALF_WORLD - 65);
      const z = (rand() * 2 - 1) * (HALF_WORLD - 65);
      if (!isClearOfKeySites(x, z, 54, 48)) continue;
      if (getRoadFactor(x, z) > 0.22) continue;

      const h = getHeight(x, z);
      if (h < WATER_LEVEL + 1.4 || h > 27) continue;
      const norm = getNormal(x, z);
      if (norm[1] < 0.84) continue;

      // Forest clustering noise
      const grove = fbm(x * 0.008 + 7.2, z * 0.008 - 3.9, 2);
      if (grove < 0.42 && rand() > 0.25) continue;

      // Probabilistic biome tree species selection so borders intermix naturally!
      const w = getBiomeWeights(x, z);
      const rPick = rand();
      let kind = 'pine';
      if (rPick < w.tundra) {
        kind = 'snow_pine';
      } else if (rPick < w.tundra + w.canyon) {
        if (rand() > 0.48) continue; // sparser canyon scrub
        kind = 'arid';
      } else if (rPick < w.tundra + w.canyon + w.volcanic) {
        if (rand() > 0.38) continue; // sparse scorched pines
        kind = 'burnt';
      } else if (rPick < w.tundra + w.canyon + w.volcanic + w.ruins) {
        kind = rand() < 0.72 ? 'moss_pine' : 'pine';
      } else {
        kind = 'pine';
      }

      // Avoid overlapping other trees
      let tooClose = false;
      for (let i = Math.max(0, trees.length - 60); i < trees.length; i++) {
        if (Math.hypot(x - trees[i].x, z - trees[i].z) < 9.5) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      trees.push({
        x,
        y: h,
        z,
        kind,
        scale: 0.78 + rand() * 0.65,
        rotY: rand() * Math.PI * 2,
      });
    }

    // 3. Natural 3D Boulders (biome-colored rock outcrops)
    const boulders = [];
    attempts = 0;
    while (boulders.length < 95 && attempts < 1200) {
      attempts++;
      const x = (rand() * 2 - 1) * (HALF_WORLD - 60);
      const z = (rand() * 2 - 1) * (HALF_WORLD - 60);
      if (!isClearOfKeySites(x, z, 52, 46)) continue;
      if (getRoadFactor(x, z) > 0.25) continue;
      const h = getHeight(x, z);
      if (h < WATER_LEVEL - 0.4) continue;

      const dom = getDominantBiome(x, z);
      let color = [0.43, 0.44, 0.42];
      if (dom === 'canyon') color = [0.60, 0.34, 0.22];
      else if (dom === 'volcanic') color = [0.23, 0.22, 0.24];
      else if (dom === 'tundra') color = [0.58, 0.64, 0.70];
      else if (dom === 'ruins') color = [0.36, 0.42, 0.35];

      const radius = 2.6 + rand() * 3.8;
      boulders.push({
        x,
        y: h,
        z,
        radius,
        height: radius * (0.65 + rand() * 0.55),
        rotY: rand() * Math.PI * 2,
        color,
      });
    }

    // 4. Harvestable 3D Scrap Crystal Spires
    const crystals = [];
    attempts = 0;
    while (crystals.length < 44 && attempts < 900) {
      attempts++;
      const x = (rand() * 2 - 1) * (HALF_WORLD - 95);
      const z = (rand() * 2 - 1) * (HALF_WORLD - 95);
      if (!isClearOfKeySites(x, z, 36, 38)) continue;
      const h = getHeight(x, z);
      if (h < WATER_LEVEL + 0.8) continue;

      crystals.push({
        id: `crys_${crystals.length}`,
        x,
        y: h,
        z,
        hp: 45,
        maxHp: 45,
        scrap: 28 + Math.floor(rand() * 20),
        rotY: rand() * Math.PI * 2,
        alive: true,
      });
    }

    // 5. Orbital Supply Drops (reward exploration!)
    const dropCoords = [
      [-125, 65],
      [155, 195],
      [-210, -210],
      [285, -245],
      [-285, 255],
      [355, 275],
    ];
    const supplyDrops = dropCoords.map(([x, z], i) => ({
      id: `drop_${i}`,
      x,
      y: getHeight(x, z),
      z,
      scrap: 120 + i * 25,
      claimed: false,
    }));

    // 6. Tactical Steel Bridge spanning the meandering 3D River at x = 0!
    const bridgeZ = getRiverCenterZ(0);
    const bridge = {
      x: 0,
      y: WATER_LEVEL + 4.4,
      z: bridgeZ,
      length: 62,
      width: 14,
    };

    // 7. Scenic 3D Biome Landmarks (Crashed Starship, Ruin Pillars, Canyon Spires, Lava Vents!)
    const landmarks = [];
    landmarks.push({
      kind: 'starship',
      x: -148,
      y: getHeight(-148, -138),
      z: -138,
      rotY: 0.65,
      scale: 1.0,
    });

    // Ancient Monolith Pillars in Overgrown Ruins (East)
    for (let i = 0; i < 14; i++) {
      const x = 140 + rand() * 340;
      const z = -160 + rand() * 320;
      if (!isClearOfKeySites(x, z, 65, 50)) continue;
      const h = getHeight(x, z);
      if (h < WATER_LEVEL + 1.5) continue;
      landmarks.push({
        kind: 'ruin_pillar',
        x,
        y: h,
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.8 + rand() * 0.85,
      });
    }

    // Layered Sandstone Spires in Red-Rock Canyon (West)
    for (let i = 0; i < 12; i++) {
      const x = -150 - rand() * 320;
      const z = -190 + rand() * 320;
      if (!isClearOfKeySites(x, z, 70, 52)) continue;
      const h = getHeight(x, z);
      if (h < WATER_LEVEL + 2.0) continue;
      landmarks.push({
        kind: 'canyon_spire',
        x,
        y: h,
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.85 + rand() * 0.9,
      });
    }

    // Glowing Basalt Lava Vents in Volcanic Caldera (North)
    for (let i = 0; i < 10; i++) {
      const x = -280 + rand() * 540;
      const z = -175 - rand() * 290;
      if (!isClearOfKeySites(x, z, 75, 52)) continue;
      const h = getHeight(x, z);
      landmarks.push({
        kind: 'lava_vent',
        x,
        y: h,
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.8 + rand() * 0.8,
      });
    }

    // 8. Ground Foliage Shrubs & Natural Rock Clusters for lush ground detail
    const shrubs = [];
    attempts = 0;
    while (shrubs.length < 220 && attempts < 1400) {
      attempts++;
      const x = (rand() * 2 - 1) * (HALF_WORLD - 55);
      const z = (rand() * 2 - 1) * (HALF_WORLD - 55);
      if (!isClearOfKeySites(x, z, 42, 40)) continue;
      if (getRoadFactor(x, z) > 0.25) continue;
      const h = getHeight(x, z);
      if (h < WATER_LEVEL + 1.0 || h > 29) continue;
      const dom = getDominantBiome(x, z);
      shrubs.push({
        x,
        y: h,
        z,
        biome: dom,
        scale: 0.65 + rand() * 0.85,
        rotY: rand() * Math.PI * 2,
      });
    }

    return {
      camps,
      trees,
      boulders,
      crystals,
      supplyDrops,
      bridge,
      landmarks,
      shrubs,
    };
  }

  // ---- Accurate 3D Raycast Against the Heightmap Terrain ----
  function raycastTerrain(ray, maxDist = 480) {
    let prevT = 0;
    const step = 4.0;
    for (let t = step; t <= maxDist; t += step) {
      const px = ray.ox + ray.dx * t;
      const py = ray.oy + ray.dy * t;
      const pz = ray.oz + ray.dz * t;
      const gh = Math.max(WATER_LEVEL, getHeight(px, pz));
      if (py <= gh) {
        // Binary refine for crisp 3D hillside placement
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 7; k++) {
          const mid = (lo + hi) * 0.5;
          const mx = ray.ox + ray.dx * mid;
          const my = ray.oy + ray.dy * mid;
          const mz = ray.oz + ray.dz * mid;
          const mh = Math.max(WATER_LEVEL, getHeight(mx, mz));
          if (my <= mh) hi = mid;
          else lo = mid;
        }
        const fx = clamp(ray.ox + ray.dx * hi, -HALF_WORLD + 22, HALF_WORLD - 22);
        const fz = clamp(ray.oz + ray.dz * hi, -HALF_WORLD + 22, HALF_WORLD - 22);
        return { x: fx, y: getHeight(fx, fz), z: fz, hit: true };
      }
      prevT = t;
    }
    // Fallback intersection with y = 2.5 plane
    if (Math.abs(ray.dy) > 0.001) {
      const t = clamp((2.5 - ray.oy) / ray.dy, 10, maxDist);
      const fx = clamp(ray.ox + ray.dx * t, -HALF_WORLD + 22, HALF_WORLD - 22);
      const fz = clamp(ray.oz + ray.dz * t, -HALF_WORLD + 22, HALF_WORLD - 22);
      return { x: fx, y: getHeight(fx, fz), z: fz, hit: true };
    }
    return { x: 0, y: getHeight(0, 0), z: 0, hit: false };
  }

  // ---- 3D Height-Aware Solid Collision & Climbable Roof/Top Support Surfaces! ----
  function pushCircle(ent, radius, cx, cz, cRad, topY = 9999) {
    // If entity's feet are above (or landing on) this object's top, let them fly/stand on top!
    if (ent.y !== undefined && ent.y >= topY - 0.85) return false;
    const dx = ent.x - cx;
    const dz = ent.z - cz;
    const minD = radius + cRad;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD && d2 > 0.00001) {
      const d = Math.sqrt(d2);
      const push = (minD - d) / d;
      ent.x += dx * push;
      ent.z += dz * push;
      return true;
    }
    return false;
  }

  function pointInOBB(px, pz, cx, cz, yaw, halfW, halfD) {
    const dx = px - cx;
    const dz = pz - cz;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const lx = dx * cy - dz * sy;
    const lz = dx * sy + dz * cy;
    return Math.abs(lx) <= halfW && Math.abs(lz) <= halfD;
  }

  // Oriented Bounding Box collision for rotated Bastion Walls, Camp Barricades & Starship hull!
  function pushOBB(ent, radius, cx, cz, yaw, halfW, halfD, topY = 9999) {
    if (ent.y !== undefined && ent.y >= topY - 0.85) return false;
    const dx = ent.x - cx;
    const dz = ent.z - cz;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const lx = dx * cy - dz * sy;
    const lz = dx * sy + dz * cy;
    const clx = clamp(lx, -halfW, halfW);
    const clz = clamp(lz, -halfD, halfD);
    let ox = lx - clx;
    let oz = lz - clz;
    const dist2 = ox * ox + oz * oz;
    if (dist2 >= radius * radius) return false;

    if (dist2 > 0.00001) {
      const dist = Math.sqrt(dist2);
      const push = radius - dist;
      ox = (ox / dist) * push;
      oz = (oz / dist) * push;
    } else {
      const penX = halfW + radius - Math.abs(lx);
      const penZ = halfD + radius - Math.abs(lz);
      if (penX < penZ) {
        ox = lx >= 0 ? penX : -penX;
        oz = 0;
      } else {
        ox = 0;
        oz = lz >= 0 ? penZ : -penZ;
      }
    }
    ent.x += ox * cy + oz * sy;
    ent.z += -ox * sy + oz * cy;
    return true;
  }

  // Computes highest valid standable 3D surface under (x, z) reachable from footY (lets you boost-jump on top of everything!)
  function getSupportHeight(x, z, footY, worldData, structures = null, mechs = null, skipEnt = null) {
    let bestY = getHeight(x, z);
    const accept = (topY) => {
      if (topY > bestY && footY >= topY - 1.55) {
        bestY = topY;
      }
    };

    if (!worldData) return bestY;

    // 1. Tactical River Bridge deck
    const br = worldData.bridge;
    if (br && Math.abs(x - br.x) < br.width * 0.48 && Math.abs(z - br.z) < br.length * 0.5 + 9) {
      const dz = Math.abs(z - br.z);
      const deckH = dz <= br.length * 0.5
        ? br.y + 0.7
        : lerp(br.y + 0.7, bestY, clamp((dz - br.length * 0.5) / 9, 0, 1));
      if (deckH > bestY) bestY = deckH;
    }

    // 2. Central Command Citadel Pad & Roofs at (0, 0)
    const baseD = Math.hypot(x, z);
    if (baseD < 13) {
      const by = getHeight(0, 0);
      if (baseD < 12.4) accept(by + 0.9);
      if (baseD < 9.4) accept(by + 1.35);
      if (Math.abs(x) < 5.2 && Math.abs(z) < 5.2) accept(by + 8.3);
      if (baseD < 4.4) accept(by + 10.9);
    }

    // 3. Boulders (jump right up onto rocky outcrops!)
    const boulders = worldData.boulders;
    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      if (Math.abs(x - b.x) > b.radius + 1.5 || Math.abs(z - b.z) > b.radius + 1.5) continue;
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < b.radius * 0.96) {
        const crown = 1 - 0.35 * (d / (b.radius * 0.96));
        accept(b.y + b.height * 1.08 * crown);
      }
    }

    // 4. Tree Tops (boost-jump into sturdy pine boughs!)
    const trees = worldData.trees;
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.kind === 'burnt') continue;
      if (Math.abs(x - t.x) > 4.5 || Math.abs(z - t.z) > 4.5) continue;
      const d = Math.hypot(x - t.x, z - t.z);
      if (d < 2.8 * t.scale) {
        const crownY = t.kind === 'arid' ? t.y + 5.7 * t.scale : t.y + 11.2 * t.scale;
        accept(crownY);
      }
    }

    // 5. Scenic 3D Landmarks (Crashed Starship, Ruin Pillars, Canyon Spires, Lava Vents!)
    const landmarks = worldData.landmarks;
    if (landmarks) {
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        if (lm.kind === 'starship') {
          if (Math.abs(x - lm.x) < 38 && Math.abs(z - lm.z) < 38 && pointInOBB(x, z, lm.x, lm.z, lm.rotY, 7.6, 18.8)) {
            accept(lm.y + 9.4);
          }
        } else if (lm.kind === 'ruin_pillar') {
          if (Math.hypot(x - lm.x, z - lm.z) < 2.9 * lm.scale) accept(lm.y + 11.75 * lm.scale);
        } else if (lm.kind === 'canyon_spire') {
          if (Math.hypot(x - lm.x, z - lm.z) < 4.5 * lm.scale) accept(lm.y + 18.2 * lm.scale);
        } else if (lm.kind === 'lava_vent') {
          if (Math.hypot(x - lm.x, z - lm.z) < 4.4 * lm.scale) accept(lm.y + 6.4 * lm.scale);
        }
      }
    }

    // 6. Enemy Camp Platforms, Barricade Walls, Turrets & Command Towers
    const camps = worldData.camps;
    for (let i = 0; i < camps.length; i++) {
      const c = camps[i];
      if (Math.abs(x - c.x) > 35 || Math.abs(z - c.z) > 35) continue;
      const dc = Math.hypot(x - c.x, z - c.z);
      if (dc < 8.4) accept(c.y + 2.2);
      if (dc < 4.6) accept(c.y + 9.3);
      for (let k = 0; k < 4; k++) {
        const wa = (k / 4) * Math.PI * 2 + Math.PI * 0.5;
        const wx = c.x + Math.cos(wa) * 16.5;
        const wz = c.z + Math.sin(wa) * 16.5;
        if (pointInOBB(x, z, wx, wz, -wa, 1.8, 5.6)) accept(c.y + 3.6);
      }
      for (let ti = 0; ti < c.turrets.length; ti++) {
        const et = c.turrets[ti];
        if (et.alive && Math.hypot(x - et.x, z - et.z) < 3.1) accept(et.y + 4.9);
      }
    }

    // 7. Player-Built 3D Structures (Bastion Walls, Turrets, Tesla Pylons, Repair Bays!)
    if (structures) {
      for (let i = 0; i < structures.length; i++) {
        const st = structures[i];
        if (Math.abs(x - st.x) > 10 || Math.abs(z - st.z) > 10) continue;
        if (st.type === 'bastion_wall') {
          if (pointInOBB(x, z, st.x, st.z, st.yaw || 0, 4.3, 2.0)) accept(st.y + 5.2);
        } else if (st.type === 'repair_bay') {
          if (Math.hypot(x - st.x, z - st.z) < 4.5) accept(st.y + 1.15);
        } else if (st.type === 'rail_turret') {
          if (Math.hypot(x - st.x, z - st.z) < 3.3) accept(st.y + 5.6);
        } else if (st.type === 'tesla_pylon') {
          if (Math.hypot(x - st.x, z - st.z) < 2.8) accept(st.y + 2.4);
        } else {
          if (Math.hypot(x - st.x, z - st.z) < 3.1) accept(st.y + 4.9);
        }
      }
    }

    // 8. Parked Vanguard Mechs (boost-jump right onto your own Mech's shoulders!)
    if (mechs) {
      for (let i = 0; i < mechs.length; i++) {
        const m = mechs[i];
        if (m === skipEnt) continue;
        if (Math.hypot(x - m.x, z - m.z) < 3.8) accept(m.y + 8.3);
      }
    }

    return bestY;
  }

  function resolveObstacles(ent, radius, worldData, structures = null, mechs = null, skipEnt = null) {
    const limit = HALF_WORLD - 24;
    ent.x = clamp(ent.x, -limit, limit);
    ent.z = clamp(ent.z, -limit, limit);

    if (!worldData) return;

    // 1. Central Command Citadel Core Tower at (0, 0)
    const baseY = getHeight(0, 0);
    pushCircle(ent, radius, 0, 0, 7.2, baseY + 8.3);

    // 2. Solid 3D Trees (trunks — jumpable above canopy!)
    const trees = worldData.trees;
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (Math.abs(ent.x - t.x) > 12 || Math.abs(ent.z - t.z) > 12) continue;
      const topY = t.kind === 'arid' ? t.y + 5.7 * t.scale : t.y + 11.2 * t.scale;
      pushCircle(ent, radius, t.x, t.z, 1.15 * t.scale, topY);
    }

    // 3. Solid 3D Boulders (jumpable on top!)
    const boulders = worldData.boulders;
    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      if (Math.abs(ent.x - b.x) > 16 || Math.abs(ent.z - b.z) > 16) continue;
      pushCircle(ent, radius, b.x, b.z, b.radius * 0.92, b.y + b.height * 0.95);
    }

    // 4. Solid 3D Landmarks (all boost-jumpable on top!)
    const landmarks = worldData.landmarks;
    if (landmarks) {
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        if (lm.kind === 'starship') {
          if (Math.abs(ent.x - lm.x) < 42 && Math.abs(ent.z - lm.z) < 42) {
            pushOBB(ent, radius, lm.x, lm.z, lm.rotY, 7.2, 18.5, lm.y + 9.4);
          }
        } else if (lm.kind === 'ruin_pillar') {
          if (Math.abs(ent.x - lm.x) < 18 && Math.abs(ent.z - lm.z) < 18) {
            pushCircle(ent, radius, lm.x, lm.z, 2.8 * lm.scale, lm.y + 11.75 * lm.scale);
          }
        } else if (lm.kind === 'canyon_spire') {
          if (Math.abs(ent.x - lm.x) < 18 && Math.abs(ent.z - lm.z) < 18) {
            pushCircle(ent, radius, lm.x, lm.z, 4.3 * lm.scale, lm.y + 18.2 * lm.scale);
          }
        } else {
          if (Math.abs(ent.x - lm.x) < 18 && Math.abs(ent.z - lm.z) < 18) {
            pushCircle(ent, radius, lm.x, lm.z, 4.6 * lm.scale, lm.y + 6.4 * lm.scale);
          }
        }
      }
    }

    // 5. Solid Harvestable Scrap Crystals
    const crystals = worldData.crystals;
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      if (!c.alive || Math.abs(ent.x - c.x) > 10 || Math.abs(ent.z - c.z) > 10) continue;
      pushCircle(ent, radius, c.x, c.z, 1.9, c.y + 4.8);
    }

    // 6. Enemy Camp Command Towers, Outer Barricades & Hostile Turrets (jump right onto Camp walls & turrets!)
    const camps = worldData.camps;
    for (let i = 0; i < camps.length; i++) {
      const c = camps[i];
      if (Math.abs(ent.x - c.x) > 45 || Math.abs(ent.z - c.z) > 45) continue;
      pushCircle(ent, radius, c.x, c.z, 7.6, c.y + 9.3);
      for (let k = 0; k < 4; k++) {
        const wa = (k / 4) * Math.PI * 2 + Math.PI * 0.5;
        const wx = c.x + Math.cos(wa) * 16.5;
        const wz = c.z + Math.sin(wa) * 16.5;
        pushOBB(ent, radius, wx, wz, -wa, 1.4, 5.4, c.y + 3.6);
      }
      for (let ti = 0; ti < c.turrets.length; ti++) {
        const et = c.turrets[ti];
        if (et.alive) pushCircle(ent, radius, et.x, et.z, 3.1, et.y + 4.9);
      }
    }

    // 7. Player-Built 3D Structures (boost-jump right onto Bastion Walls & Turrets!)
    if (structures) {
      for (let i = 0; i < structures.length; i++) {
        const st = structures[i];
        if (Math.abs(ent.x - st.x) > 16 || Math.abs(ent.z - st.z) > 16) continue;
        if (st.type === 'bastion_wall') {
          pushOBB(ent, radius, st.x, st.z, st.yaw || 0, 4.0, 1.85, st.y + 5.2);
        } else if (st.type === 'repair_bay') {
          pushCircle(ent, radius, st.x, st.z, 1.6, st.y + 5.5);
        } else if (st.type === 'rail_turret') {
          pushCircle(ent, radius, st.x, st.z, 3.0, st.y + 5.6);
        } else {
          pushCircle(ent, radius, st.x, st.z, 3.0, st.y + 4.9);
        }
      }
    }

    // 8. Solid Unpiloted Vanguard Mechs (jumpable on top!)
    if (mechs) {
      for (let i = 0; i < mechs.length; i++) {
        const m = mechs[i];
        if (m === ent || m === skipEnt) continue;
        if (Math.abs(ent.x - m.x) > 14 || Math.abs(ent.z - m.z) > 14) continue;
        pushCircle(ent, radius, m.x, m.z, 3.6, m.y + 8.3);
      }
    }
  }

  // Fast point-vs-solid-obstacle check so bullets & enemy lasers stop on Bastion Walls, Trees & Boulders!
  function checkProjectileObstacle(x, y, z, worldData, structures) {
    if (worldData) {
      for (let i = 0; i < worldData.boulders.length; i++) {
        const b = worldData.boulders[i];
        if (Math.abs(x - b.x) < b.radius + 1 && Math.abs(z - b.z) < b.radius + 1) {
          if (Math.hypot(x - b.x, z - b.z) < b.radius * 0.9 && y < b.y + b.height * 1.15) return 'world';
        }
      }
      for (let i = 0; i < worldData.trees.length; i++) {
        const t = worldData.trees[i];
        if (Math.abs(x - t.x) < 2 && Math.abs(z - t.z) < 2) {
          if (Math.hypot(x - t.x, z - t.z) < 0.95 * t.scale && y < t.y + 6.5 * t.scale) return 'world';
        }
      }
    }
    if (structures) {
      for (let i = 0; i < structures.length; i++) {
        const st = structures[i];
        if (st.type === 'bastion_wall' && Math.abs(x - st.x) < 5.5 && Math.abs(z - st.z) < 5.5 && y < st.y + 5.2) {
          const cy = Math.cos(st.yaw || 0), sy = Math.sin(st.yaw || 0);
          const lx = (x - st.x) * cy - (z - st.z) * sy;
          const lz = (x - st.x) * sy + (z - st.z) * cy;
          if (Math.abs(lx) < 4.1 && Math.abs(lz) < 1.9) return st;
        }
      }
    }
    return null;
  }

  global.Titan3DWorld = {
    WORLD_SIZE,
    HALF_WORLD,
    WATER_LEVEL,
    getHeight,
    getNormal,
    getBiomeWeights,
    getDominantBiome,
    getRiverInfo,
    getRoadFactor,
    buildTerrainMeshData,
    buildWaterMeshData,
    createWorldData,
    raycastTerrain,
    getSupportHeight,
    resolveObstacles,
    checkProjectileObstacle,
  };
})(window);
