// Aegis Titan 3D - Photo-Grounded Weathered Military 3D Units, Realistic Trees, Boulders & Fortifications
(function (global) {
  'use strict';

  // Muted, grounded military & natural palette (realistic matte earth/foliage + weathered parkerized steel)
  const C = {
    olive: [0.25, 0.29, 0.21],
    oliveDark: [0.16, 0.19, 0.14],
    slate: [0.22, 0.25, 0.29],
    gunmetal: [0.13, 0.15, 0.17],
    steel: [0.46, 0.49, 0.53],
    chrome: [0.64, 0.68, 0.72],
    tan: [0.48, 0.42, 0.31],
    sandbag: [0.44, 0.39, 0.30],
    concrete: [0.42, 0.43, 0.41],
    concreteDark: [0.31, 0.32, 0.31],
    charcoal: [0.12, 0.13, 0.14],
    weatheredGrey: [0.28, 0.29, 0.28],
    hostileRed: [0.48, 0.14, 0.12],
    hostileRust: [0.34, 0.22, 0.17],
    copper: [0.56, 0.36, 0.19],
    bark: [0.22, 0.16, 0.11],
    barkDark: [0.15, 0.11, 0.08],
    // Controlled realistic emissives (optics, thrusters, molten vents, reactors)
    cyanGlow: [0.20, 0.84, 0.96],
    visorGlass: [0.14, 0.56, 0.68],
    amberGlow: [0.96, 0.62, 0.16],
    lavaGlow: [1.0, 0.34, 0.06],
    redGlow: [0.96, 0.20, 0.12],
    greenGlow: [0.20, 0.86, 0.44],
    blueArc: [0.40, 0.76, 0.98],
  };

  const BUILD_DEFS = {
    bastion_wall: {
      id: 'bastion_wall',
      name: 'Bastion Wall',
      short: 'Wall',
      cost: 20,
      hp: 440,
      radius: 4.2,
      desc: 'Reinforced concrete-steel cover wall',
    },
    gatling_turret: {
      id: 'gatling_turret',
      name: 'Gatling Turret',
      short: 'Gatling',
      cost: 45,
      hp: 250,
      radius: 3.4,
      range: 98,
      fireRate: 0.24,
      damage: 15,
      desc: 'Armored twin-barrel autocannon',
    },
    rail_turret: {
      id: 'rail_turret',
      name: 'Rail Cannon',
      short: 'Railgun',
      cost: 85,
      hp: 290,
      radius: 3.8,
      range: 158,
      fireRate: 1.5,
      damage: 82,
      desc: 'Long-range armor-piercing railgun',
    },
    tesla_pylon: {
      id: 'tesla_pylon',
      name: 'Tesla Pylon',
      short: 'Tesla',
      cost: 75,
      hp: 260,
      radius: 3.2,
      range: 68,
      fireRate: 0.62,
      damage: 34,
      desc: 'High-voltage chain arc tower',
    },
    repair_bay: {
      id: 'repair_bay',
      name: 'Repair Bay',
      short: 'Repair',
      cost: 90,
      hp: 310,
      radius: 4.5,
      range: 46,
      desc: 'Repairs hero, mechs & nearby base',
    },
    combat_mech: {
      id: 'combat_mech',
      name: 'Vanguard Mech',
      short: 'Mech (E)',
      cost: 150,
      hp: 480,
      radius: 4.4,
      isMech: true,
      desc: 'Deploy a pilotable 3D War Mech',
    },
  };

  const HOTBAR_KEYS = [
    'bastion_wall',
    'gatling_turret',
    'rail_turret',
    'tesla_pylon',
    'repair_bay',
    'combat_mech',
  ];

  const ENEMY_DEFS = {
    drone: {
      id: 'drone',
      name: 'MQ-99 Quad-Drone',
      hp: 68,
      speed: 29,
      range: 72,
      damage: 9,
      fireRate: 0.95,
      scrap: 18,
      radius: 2.6,
      hoverY: 7.8,
    },
    strider: {
      id: 'strider',
      name: 'AT-42 Strider',
      hp: 165,
      speed: 19,
      range: 84,
      damage: 17,
      fireRate: 1.05,
      scrap: 38,
      radius: 3.4,
      hoverY: 0,
    },
    siege_tank: {
      id: 'siege_tank',
      name: 'M-88 Grav-Tank',
      hp: 330,
      speed: 15,
      range: 112,
      damage: 34,
      fireRate: 1.9,
      scrap: 68,
      radius: 5.0,
      hoverY: 1.3,
    },
    dreadnought: {
      id: 'dreadnought',
      name: 'TITAN-09 Hex-Walker',
      hp: 900,
      speed: 11.5,
      range: 124,
      damage: 44,
      fireRate: 1.38,
      scrap: 200,
      radius: 7.4,
      hoverY: 0,
    },
  };

  function drawLocal(engine, kind, bx, by, bz, yaw, lx, ly, lz, rx, ry, rz, sx, sy, sz, color, emissive = 0, alpha = 1, matMode = 0.0) {
    const cy = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const wx = bx + lx * cy + lz * syaw;
    const wy = by + ly;
    const wz = bz - lx * syaw + lz * cy;
    engine.drawPart(kind, wx, wy, wz, rx, yaw + ry, rz, sx, sy, sz, color, emissive, alpha, matMode > 3.5 ? 10.0 : 34.0, matMode);
  }

  // ---- Realistic Multi-Layered Mountain Conifers, Desert Junipers & Volcanic Snags (Matte mode 4.0) ----
  function drawTree3D(engine, t, drawShadows = true) {
    const s = t.scale;
    const x = t.x, y = t.y, z = t.z;

    if (drawShadows) {
      engine.drawShadow(x, y, z, 4.1 * s, 0.38);
    }

    if (t.kind === 'arid') {
      // Multi-branched gnarled desert juniper
      engine.drawPart('cone', x, y + 0.9 * s, z, 0, t.rotY, 0, 1.55 * s, 2.0 * s, 1.55 * s, C.barkDark, 0, 1, 8, 4.0);
      engine.drawPart('cyl', x, y + 2.3 * s, z, 0.08, t.rotY, 0.12, 0.78 * s, 4.6 * s, 0.78 * s, C.bark, 0, 1, 8, 4.0);
      engine.drawPart('cyl', x - 1.1 * s, y + 2.9 * s, z + 0.5 * s, 0.15, t.rotY, 0.55, 0.45 * s, 2.8 * s, 0.45 * s, C.bark, 0, 1, 8, 4.0);
      engine.drawPart('sphere', x + 0.5 * s, y + 4.8 * s, z, 0, t.rotY, 0, 5.0 * s, 2.2 * s, 4.5 * s, [0.27, 0.33, 0.18], 0, 1, 8, 4.0);
      engine.drawPart('sphere', x - 1.6 * s, y + 3.9 * s, z + 0.8 * s, 0, t.rotY + 1.1, 0, 3.6 * s, 1.8 * s, 3.4 * s, [0.31, 0.36, 0.20], 0, 1, 8, 4.0);
      engine.drawPart('sphere', x + 1.6 * s, y + 4.2 * s, z - 0.8 * s, 0, t.rotY + 2.1, 0, 2.9 * s, 1.6 * s, 2.8 * s, [0.24, 0.30, 0.16], 0, 1, 8, 4.0);
      return;
    }

    if (t.kind === 'burnt') {
      // Charred volcanic pine snag with broken limbs
      engine.drawPart('cone', x, y + 1.1 * s, z, 0, t.rotY, 0, 1.7 * s, 2.4 * s, 1.7 * s, C.charcoal, 0, 1, 8, 4.0);
      engine.drawPart('cyl', x, y + 3.8 * s, z, 0.06, t.rotY, -0.05, 0.75 * s, 7.6 * s, 0.75 * s, [0.14, 0.13, 0.13], 0, 1, 8, 4.0);
      engine.drawPart('cyl', x + 0.8 * s, y + 5.1 * s, z, 0.25, t.rotY, 0.85, 0.32 * s, 2.9 * s, 0.32 * s, [0.13, 0.12, 0.12], 0, 1, 8, 4.0);
      engine.drawPart('cyl', x - 0.7 * s, y + 3.9 * s, z + 0.4 * s, -0.25, t.rotY + 1.2, -0.9, 0.28 * s, 2.2 * s, 0.28 * s, [0.13, 0.12, 0.12], 0, 1, 8, 4.0);
      return;
    }

    // Realistic 6-tier deep alpine spruce/fir with root flare & natural asymmetric bough offsets
    let c0 = [0.09, 0.18, 0.10];
    let c1 = [0.11, 0.22, 0.12];
    let c2 = [0.13, 0.26, 0.14];
    let c3 = [0.16, 0.30, 0.16];
    let c4 = [0.19, 0.34, 0.18];
    let c5 = [0.22, 0.37, 0.20];
    if (t.kind === 'snow_pine') {
      c0 = [0.14, 0.22, 0.21];
      c1 = [0.20, 0.30, 0.31];
      c2 = [0.34, 0.44, 0.48];
      c3 = [0.56, 0.66, 0.72];
      c4 = [0.76, 0.82, 0.88];
      c5 = [0.88, 0.92, 0.96];
    } else if (t.kind === 'moss_pine') {
      c0 = [0.10, 0.21, 0.13];
      c1 = [0.13, 0.26, 0.15];
      c2 = [0.16, 0.30, 0.17];
      c3 = [0.19, 0.34, 0.19];
      c4 = [0.22, 0.38, 0.21];
      c5 = [0.25, 0.41, 0.23];
    }

    // Root flare + bark trunk
    engine.drawPart('cone', x, y + 1.0 * s, z, 0, t.rotY, 0, 1.9 * s, 2.2 * s, 1.9 * s, C.barkDark, 0, 1, 8, 4.0);
    engine.drawPart('cyl', x, y + 3.2 * s, z, 0, t.rotY, 0, 0.96 * s, 6.4 * s, 0.96 * s, C.bark, 0, 1, 8, 4.0);

    // 6 overlapping asymmetric bough tiers (subtle lean breaks up synthetic cone silhouette!)
    const lx = Math.cos(t.rotY) * 0.22 * s;
    const lz = Math.sin(t.rotY) * 0.22 * s;
    engine.drawPart('cone', x + lx, y + 4.8 * s, z + lz, 0.04, t.rotY, -0.03, 7.2 * s, 3.8 * s, 6.8 * s, c0, 0, 1, 8, 4.0);
    engine.drawPart('cone', x - lx * 0.7, y + 6.8 * s, z + lz * 0.6, -0.03, t.rotY + 0.5, 0.04, 6.3 * s, 3.6 * s, 6.0 * s, c1, 0, 1, 8, 4.0);
    engine.drawPart('cone', x + lx * 0.5, y + 8.7 * s, z - lz * 0.8, 0.03, t.rotY + 1.1, 0.02, 5.2 * s, 3.4 * s, 5.0 * s, c2, 0, 1, 8, 4.0);
    engine.drawPart('cone', x - lx * 0.4, y + 10.5 * s, z + lz * 0.5, -0.02, t.rotY + 1.7, -0.03, 4.1 * s, 3.2 * s, 4.0 * s, c3, 0, 1, 8, 4.0);
    engine.drawPart('cone', x + lx * 0.3, y + 12.1 * s, z - lz * 0.3, 0.02, t.rotY + 2.3, 0.02, 3.0 * s, 2.9 * s, 2.9 * s, c4, 0, 1, 8, 4.0);
    engine.drawPart('cone', x, y + 13.6 * s, z, 0, t.rotY + 2.9, 0, 1.9 * s, 2.6 * s, 1.9 * s, c5, 0, 1, 8, 4.0);
  }

  function drawShrub3D(engine, sh) {
    const s = sh.scale;
    const x = sh.x, y = sh.y, z = sh.z;
    if (sh.biome === 'volcanic') {
      engine.drawPart('oct', x, y + 0.7 * s, z, 0.2, sh.rotY, 0.15, 1.8 * s, 2.1 * s, 1.5 * s, [0.16, 0.15, 0.17], 0, 1, 8, 4.0);
    } else if (sh.biome === 'canyon') {
      engine.drawPart('sphere', x, y + 0.65 * s, z, 0, sh.rotY, 0, 2.4 * s, 1.2 * s, 2.1 * s, [0.32, 0.35, 0.18], 0, 1, 8, 4.0);
    } else if (sh.biome === 'tundra') {
      engine.drawPart('sphere', x, y + 0.6 * s, z, 0, sh.rotY, 0, 2.5 * s, 1.15 * s, 2.2 * s, [0.72, 0.78, 0.84], 0, 1, 8, 4.0);
    } else {
      engine.drawPart('sphere', x, y + 0.8 * s, z, 0, sh.rotY, 0, 2.6 * s, 1.55 * s, 2.3 * s, [0.15, 0.28, 0.14], 0, 1, 8, 4.0);
      engine.drawPart('sphere', x + 0.9 * s, y + 0.6 * s, z + 0.5 * s, 0, sh.rotY, 0, 1.8 * s, 1.2 * s, 1.7 * s, [0.19, 0.33, 0.16], 0, 1, 8, 4.0);
    }
  }

  // ---- Realistic Embedded Rock Outcrops + Base Scree Stones (Matte mode 4.0) ----
  function drawBoulder3D(engine, b, drawShadows = true) {
    if (drawShadows) engine.drawShadow(b.x, b.y, b.z, b.radius * 1.25, 0.35);
    const dark = [b.color[0] * 0.78, b.color[1] * 0.78, b.color[2] * 0.80];
    const light = [Math.min(1, b.color[0] * 1.1), Math.min(1, b.color[1] * 1.1), Math.min(1, b.color[2] * 1.08)];
    engine.drawPart('oct', b.x, b.y + b.height * 0.38, b.z, 0.22, b.rotY, 0.12, b.radius * 2.05, b.height * 1.42, b.radius * 1.88, b.color, 0, 1, 8, 4.0);
    engine.drawPart('oct', b.x + Math.cos(b.rotY) * b.radius * 0.58, b.y + b.height * 0.25, b.z + Math.sin(b.rotY) * b.radius * 0.58, -0.18, b.rotY + 1.2, 0.25, b.radius * 1.32, b.height * 0.92, b.radius * 1.25, dark, 0, 1, 8, 4.0);
    engine.drawPart('oct', b.x - Math.cos(b.rotY) * b.radius * 0.78, b.y + b.height * 0.16, b.z - Math.sin(b.rotY) * b.radius * 0.62, 0.14, b.rotY + 2.3, -0.2, b.radius * 0.88, b.height * 0.58, b.radius * 0.82, light, 0, 1, 8, 4.0);
  }

  // ---- Realistic Tactical Steel-and-Concrete River Bridge ----
  function drawBridge3D(engine, br, elapsed) {
    const x = br.x, y = br.y, z = br.z;
    engine.drawPart('box', x, y, z, 0, 0, 0, br.width, 1.25, br.length, C.concrete, 0, 1, 10, 4.0);
    engine.drawPart('box', x, y + 0.68, z, 0, 0, 0, br.width - 2.6, 0.22, br.length - 1, C.gunmetal);
    // Painted dashed center road stripe
    for (let pz = -22; pz <= 22; pz += 9) {
      engine.drawPart('box', x, y + 0.82, z + pz, 0, 0, 0, 0.45, 0.06, 4.2, C.tan, 0, 1, 8, 4.0);
    }
    engine.drawPart('wedge', x, y - 0.9, z - br.length * 0.5 - 5.5, 0, Math.PI, 0, br.width - 0.4, 2.2, 11.5, C.concrete, 0, 1, 10, 4.0);
    engine.drawPart('wedge', x, y - 0.9, z + br.length * 0.5 + 5.5, 0, 0, 0, br.width - 0.4, 2.2, 11.5, C.concrete, 0, 1, 10, 4.0);
    for (const pz of [-20, 0, 20]) {
      engine.drawPart('cyl', x - 4.8, y - 4.5, z + pz, 0, 0, 0, 2.3, 8.6, 2.3, C.concreteDark, 0, 1, 10, 4.0);
      engine.drawPart('cyl', x + 4.8, y - 4.5, z + pz, 0, 0, 0, 2.3, 8.6, 2.3, C.concreteDark, 0, 1, 10, 4.0);
    }
    for (const side of [-1, 1]) {
      engine.drawPart('box', x + side * (br.width * 0.5 - 0.45), y + 1.45, z, 0, 0, 0, 0.72, 1.3, br.length, C.slate);
      for (const pz of [-24, -8, 8, 24]) {
        engine.drawPart('box', x + side * (br.width * 0.5 - 0.45), y + 2.3, z + pz, 0, 0, 0, 0.92, 2.0, 0.92, C.gunmetal);
        const pulse = 0.70 + 0.30 * Math.sin(elapsed * 3.5 + pz);
        engine.drawPart('sphere', x + side * (br.width * 0.5 - 0.45), y + 3.45, z + pz, 0, 0, 0, 0.58, 0.58, 0.58, C.amberGlow, pulse);
      }
    }
  }

  // ---- Realistic 3D Biome Landmarks ----
  function drawLandmark3D(engine, lm, elapsed) {
    const x = lm.x, y = lm.y, z = lm.z, s = lm.scale;
    if (lm.kind === 'starship') {
      engine.drawShadow(x, y, z, 23, 0.48);
      drawLocal(engine, 'box', x, y, z, lm.rotY, 0, 5.2, 0, 0.22, 0, 0.18, 12, 8.5, 34, C.slate);
      drawLocal(engine, 'wedge', x, y, z, lm.rotY, 0, 6.2, 22, 0.22, 0, 0.18, 10.5, 7.2, 14, C.steel);
      drawLocal(engine, 'box', x, y, z, lm.rotY, 0, 9.6, 4, 0.22, 0, 0.18, 4.8, 2.4, 14, C.gunmetal);
      drawLocal(engine, 'box', x, y, z, lm.rotY, 13.5, 4.8, -3, 0.15, -0.35, -0.22, 18, 1.8, 11, C.weatheredGrey);
      drawLocal(engine, 'box', x, y, z, lm.rotY, -9.5, 4.2, -2, 0.1, 0.4, 0.3, 9, 1.6, 8, C.gunmetal);
      drawLocal(engine, 'ring', x, y, z, lm.rotY, 3.6, 5.8, -17.5, Math.PI * 0.5 + 0.22, 0, 0, 5.8, 5.8, 5.8, C.gunmetal);
      drawLocal(engine, 'ring', x, y, z, lm.rotY, -3.6, 5.8, -17.5, Math.PI * 0.5 + 0.22, 0, 0, 5.8, 5.8, 5.8, C.gunmetal);
      const flk = 0.55 + 0.45 * Math.sin(elapsed * 9.5);
      drawLocal(engine, 'sphere', x, y, z, lm.rotY, 0, 7.5, -5, 0, 0, 0, 3.8, 3.8, 3.8, C.cyanGlow, flk);
      return;
    }

    if (lm.kind === 'ruin_pillar') {
      engine.drawShadow(x, y, z, 4.2 * s, 0.35);
      engine.drawPart('box', x, y + 1.2 * s, z, 0, lm.rotY, 0, 5.2 * s, 2.4 * s, 5.2 * s, [0.34, 0.38, 0.33], 0, 1, 8, 4.0);
      engine.drawPart('box', x, y + 6.5 * s, z, 0.05, lm.rotY, -0.04, 3.2 * s, 9.2 * s, 3.2 * s, [0.39, 0.43, 0.38], 0, 1, 8, 4.0);
      engine.drawPart('box', x, y + 11.2 * s, z, 0.05, lm.rotY, -0.04, 4.0 * s, 1.1 * s, 4.0 * s, [0.32, 0.37, 0.31], 0, 1, 8, 4.0);
      engine.drawPart('box', x, y + 8.5 * s, z, 0.05, lm.rotY, -0.04, 3.4 * s, 0.45 * s, 3.4 * s, C.visorGlass, 0.52);
      return;
    }

    if (lm.kind === 'canyon_spire') {
      engine.drawShadow(x, y, z, 6.4 * s, 0.38);
      engine.drawPart('cyl', x, y + 5.0 * s, z, 0, lm.rotY, 0, 8.4 * s, 10.5 * s, 7.8 * s, [0.56, 0.31, 0.20], 0, 1, 8, 4.0);
      engine.drawPart('cyl', x, y + 12.2 * s, z, 0, lm.rotY + 0.4, 0, 6.2 * s, 5.4 * s, 5.8 * s, [0.64, 0.38, 0.24], 0, 1, 8, 4.0);
      engine.drawPart('cyl', x, y + 16.5 * s, z, 0, lm.rotY + 0.8, 0, 7.4 * s, 3.4 * s, 6.8 * s, [0.52, 0.28, 0.18], 0, 1, 8, 4.0);
      return;
    }

    if (lm.kind === 'lava_vent') {
      engine.drawPart('cone', x, y + 3.2 * s, z, 0, lm.rotY, 0, 9.8 * s, 6.8 * s, 9.8 * s, [0.16, 0.15, 0.17], 0, 1, 8, 4.0);
      const pulse = 0.75 + 0.25 * Math.sin(elapsed * 4.2 + x);
      engine.drawPart('sphere', x, y + 5.8 * s, z, 0, 0, 0, 3.0 * s, 1.4 * s, 3.0 * s, C.lavaGlow, pulse);
    }
  }

  function drawCrystal3D(engine, c, elapsed) {
    if (!c.alive) return;
    engine.drawShadow(c.x, c.y, c.z, 2.5, 0.32);
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 3.0 + c.x * 0.1);
    const col = [0.14, 0.76 * pulse + 0.16, 0.88 * pulse + 0.08];
    engine.drawPart('oct', c.x, c.y + 0.5, c.z, 0, c.rotY, 0, 3.5, 1.3, 3.5, C.concreteDark, 0, 1, 8, 4.0);
    engine.drawPart('oct', c.x, c.y + 2.7, c.z, 0.12, c.rotY, 0.08, 1.45, 5.2, 1.45, col, 0.75);
    engine.drawPart('oct', c.x + 1.0, c.y + 1.9, c.z - 0.6, -0.25, c.rotY + 1.0, -0.35, 1.05, 3.6, 1.05, col, 0.68);
    engine.drawPart('oct', c.x - 0.9, c.y + 1.6, c.z + 0.7, 0.28, c.rotY + 2.2, 0.28, 0.95, 2.9, 0.95, col, 0.68);
  }

  function drawSupplyDrop3D(engine, sd, elapsed) {
    if (sd.claimed) return;
    const x = sd.x, y = sd.y, z = sd.z;
    const pulse = 0.58 + 0.42 * Math.sin(elapsed * 4.5 + x);
    engine.drawShadow(x, y, z, 3.4, 0.40);
    engine.drawPart('cyl', x, y + 1.9, z, 0, elapsed * 0.25, 0, 3.8, 3.6, 3.8, C.slate);
    engine.drawPart('cone', x, y + 4.5, z, 0, elapsed * 0.25, 0, 3.6, 2.0, 3.6, C.tan);
    engine.drawPart('ring', x, y + 1.8, z, 0, 0, 0, 4.6, 1.2, 4.6, C.gunmetal);
    engine.drawPart('cyl', x, y + 18, z, 0, 0, 0, 0.48, 28, 0.48, C.amberGlow, 0.95, 0.22 * pulse);
    engine.drawPart('sphere', x, y + 6.4 + Math.sin(elapsed * 3) * 0.5, z, 0, 0, 0, 1.2, 1.2, 1.2, C.amberGlow, 0.95);
  }

  // ---- Central Command Citadel (Player's Home Base at 0, 0) ----
  function drawCommandBase3D(engine, base, elapsed) {
    const x = base.x, y = base.y, z = base.z;
    engine.drawPart('cyl', x, y + 0.45, z, 0, 0, 0, 24.5, 0.9, 24.5, C.concrete, 0, 1, 10, 4.0);
    engine.drawPart('cyl', x, y + 1.0, z, 0, 0, 0, 18.8, 0.65, 18.8, C.slate);
    engine.drawPart('ring', x, y + 1.35, z, 0, 0, 0, 21.8, 0.7, 21.8, C.visorGlass, 0.55);

    engine.drawPart('box', x, y + 4.6, z, 0, 0, 0, 9.6, 7.2, 9.6, C.oliveDark);
    engine.drawPart('box', x, y + 9.2, z, 0, Math.PI * 0.25, 0, 7.0, 3.4, 7.0, C.slate);

    const pulse = 0.80 + 0.20 * Math.sin(elapsed * 3.5);
    engine.drawPart('cyl', x, y + 13.0, z, 0, 0, 0, 2.2, 5.6, 2.2, C.cyanGlow, 0.88 * pulse);
    engine.drawPart('ring', x, y + 13.0, z, 0.35, elapsed * 1.4, 0, 6.2, 1.0, 6.2, C.steel);
    engine.drawPart('ring', x, y + 13.0, z, -0.35, -elapsed * 1.1, 0, 5.2, 0.8, 5.2, C.cyanGlow, 0.8);

    const radarY = elapsed * 1.1;
    engine.drawPart('cyl', x, y + 16.8, z, 0, 0, 0, 0.65, 2.8, 0.65, C.chrome);
    engine.drawPart('box', x, y + 18.2, z, 0.25, radarY, 0, 7.0, 1.6, 0.55, C.chrome);
    engine.drawPart('sphere', x, y + 18.3, z, 0, 0, 0, 0.95, 0.95, 0.95, C.cyanGlow, 0.9);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bx = x + Math.cos(a) * 7.2;
      const bz = z + Math.sin(a) * 7.2;
      engine.drawPart('wedge', bx, y + 3.6, bz, 0, -a + Math.PI * 0.5, 0, 3.0, 6.4, 4.2, C.gunmetal);
      engine.drawPart('sphere', bx, y + 7.2, bz, 0, 0, 0, 0.8, 0.8, 0.8, C.cyanGlow, 0.88);
    }
  }

  // ---- Realistic Articulated Military Exosuit Soldier ----
  function drawHero3D(engine, h, elapsed, groundY) {
    const x = h.x, y = h.y, z = h.z;
    const alt = Math.max(0, y - groundY);
    if (groundY > -3.4) {
      engine.drawShadow(x, groundY, z, Math.max(0.9, 2.0 - alt * 0.04), Math.max(0.14, 0.44 - alt * 0.015));
    }

    const moving = h.moveSpeed > 2.5;
    const stride = moving ? Math.sin(h.walkPhase) * 0.68 : 0;
    const bob = moving && h.onGround ? Math.abs(Math.sin(h.walkPhase)) * 0.22 : 0;
    const legYaw = h.legYaw;
    const aimYaw = h.yaw;

    // Articulated Tactical Legs (thighs, holsters, armored knee caps, shin greaves & combat boots)
    for (const side of [1, -1]) {
      const s = side === 1 ? stride : -stride;
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 0.56, 1.52, Math.sin(s) * 0.42, s * 0.85, 0, 0, 0.58, 1.24, 0.66, C.oliveDark, 0, 1, 4.0);
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 0.86, 1.58, Math.sin(s) * 0.40, s * 0.85, 0, 0, 0.22, 0.62, 0.46, C.tan, 0, 1, 4.0);
      drawLocal(engine, 'sphere', x, y + bob, z, legYaw, side * 0.56, 1.0, Math.sin(s) * 0.58 + 0.16, 0, 0, 0, 0.52, 0.48, 0.52, C.gunmetal);
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 0.56, 0.58, Math.sin(s) * 0.64, s * 0.45, 0, 0, 0.54, 0.92, 0.64, C.slate);
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 0.56, 0.22, Math.sin(s) * 0.72 + 0.22, 0, 0, 0, 0.68, 0.40, 1.12, C.charcoal);
    }

    // Tactical Utility Belt, Pelvis & Plate Carrier Chest Rig with Mag Pouches
    drawLocal(engine, 'box', x, y + bob, z, legYaw, 0, 2.25, 0, 0, 0, 0, 1.58, 0.56, 1.06, C.gunmetal);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, 0, 3.35, -0.05, 0, 0, 0, 1.78, 1.72, 1.12, C.olive, 0, 1, 4.0);
    drawLocal(engine, 'wedge', x, y + bob, z, aimYaw, 0, 3.48, 0.46, 0, 0, 0, 1.48, 1.22, 0.62, C.slate);
    // 3 MOLLE Magazine Pouches across lower chest
    for (const px of [-0.42, 0, 0.42]) {
      drawLocal(engine, 'box', x, y + bob, z, aimYaw, px, 2.88, 0.68, 0, 0, 0, 0.30, 0.46, 0.26, C.tan, 0, 1, 4.0);
    }

    // Armored Shoulder Pauldrons
    drawLocal(engine, 'sphere', x, y + bob, z, aimYaw, 1.18, 3.88, 0, 0, 0, 0, 0.84, 0.76, 1.0, C.oliveDark);
    drawLocal(engine, 'sphere', x, y + bob, z, aimYaw, -1.18, 3.88, 0, 0, 0, 0, 0.84, 0.76, 1.0, C.oliveDark);

    // Jump-Pack + Steel Thruster Nozzles + Plasma Plumes when sprinting/airborne
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, 0, 3.46, -0.82, 0, 0, 0, 1.36, 1.46, 0.66, C.gunmetal);
    drawLocal(engine, 'cyl', x, y + bob, z, aimYaw, 0.44, 2.78, -0.94, 0.15, 0, 0, 0.40, 0.75, 0.40, C.steel);
    drawLocal(engine, 'cyl', x, y + bob, z, aimYaw, -0.44, 2.78, -0.94, 0.15, 0, 0, 0.40, 0.75, 0.40, C.steel);
    if (!h.onGround || h.sprinting) {
      const fLen = (!h.onGround ? 2.0 : 1.0) + Math.sin(elapsed * 45) * 0.3;
      drawLocal(engine, 'cone', x, y + bob, z, aimYaw, 0.44, 2.1 - fLen * 0.35, -1.04, Math.PI + 0.15, 0, 0, 0.48, fLen, 0.48, C.cyanGlow, 1.0, 0.88);
      drawLocal(engine, 'cone', x, y + bob, z, aimYaw, -0.44, 2.1 - fLen * 0.35, -1.04, Math.PI + 0.15, 0, 0, 0.48, fLen, 0.48, C.cyanGlow, 1.0, 0.88);
    }

    // Tactical Combat Helmet + Brim + Recessed Ballistic Visor + Comms Whip Antenna
    drawLocal(engine, 'sphere', x, y + bob, z, aimYaw, 0, 4.78, 0.02, 0, 0, 0, 1.18, 1.14, 1.28, C.olive);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, 0, 5.10, 0.48, 0.15, 0, 0, 0.96, 0.18, 0.44, C.gunmetal);
    drawLocal(engine, 'sphere', x, y + bob, z, aimYaw, 0, 4.74, 0.44, 0, 0, 0, 0.90, 0.44, 0.58, C.visorGlass, 0.55);
    drawLocal(engine, 'cyl', x, y + bob, z, aimYaw, 0.52, 5.42, -0.24, -0.15, 0, 0, 0.06, 1.05, 0.06, C.chrome);

    // Arms, Forearm Bracers & Detailed Multi-Part Tactical Assault Rifle
    const recoil = h.recoil || 0;
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -1.10, 3.25, 0.52, 0.45, 0, 0, 0.44, 1.15, 0.44, C.oliveDark, 0, 1, 4.0);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, 0.82, 3.15, 0.78, 0.65, -0.35, 0, 0.42, 1.12, 0.42, C.oliveDark, 0, 1, 4.0);
    // Rifle Stock + Receiver + Magazine + Barrel Shroud + Optic Sight + Muzzle Brake
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -0.76, 3.18, 0.75 - recoil, 0, 0, 0, 0.28, 0.46, 0.95, C.charcoal);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -0.76, 3.22, 1.85 - recoil, 0, 0, 0, 0.36, 0.50, 1.85, C.gunmetal);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -0.76, 2.82, 1.75 - recoil, 0.2, 0, 0, 0.22, 0.58, 0.32, C.charcoal);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -0.76, 3.58, 1.75 - recoil, 0, 0, 0, 0.22, 0.24, 0.62, C.slate);
    drawLocal(engine, 'cyl', x, y + bob, z, aimYaw, -0.76, 3.28, 3.2 - recoil, Math.PI * 0.5, 0, 0, 0.18, 1.35, 0.18, C.chrome);
    drawLocal(engine, 'box', x, y + bob, z, aimYaw, -0.76, 3.48, 2.25 - recoil, 0, 0, 0, 0.12, 0.10, 1.0, C.cyanGlow, 0.82);
    if (recoil > 0.22) {
      drawLocal(engine, 'sphere', x, y + bob, z, aimYaw, -0.76, 3.28, 4.0, 0, 0, 0, 0.85, 0.85, 1.35, C.amberGlow, 1.0, 0.88);
    }
  }

  // ---- Realistic Heavy Military Vanguard Combat Mech ----
  function drawMech3D(engine, m, elapsed, isPiloted, groundY) {
    const x = m.x, y = m.y, z = m.z;
    const alt = Math.max(0, y - groundY);
    if (groundY > -3.4) {
      engine.drawShadow(x, groundY, z, Math.max(2.4, 4.9 - alt * 0.06), Math.max(0.18, 0.50 - alt * 0.015));
    }

    const moving = (m.moveSpeed || 0) > 1.8;
    const stride = moving ? Math.sin(m.walkPhase || 0) * 0.55 : 0;
    const bob = moving ? Math.abs(Math.sin(m.walkPhase || 0)) * 0.40 : 0;
    const legYaw = m.legYaw !== undefined ? m.legYaw : m.yaw;
    const yaw = m.yaw || 0;

    // Industrial Hydraulic Bipedal Legs (armored thighs, chrome actuator rods, knee drums, wide steel footpads)
    for (const side of [1, -1]) {
      const s = side === 1 ? stride : -stride;
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 1.95, 3.25, Math.sin(s) * 0.8, s * 0.75, 0, 0, 1.38, 2.3, 1.58, C.oliveDark);
      drawLocal(engine, 'cyl', x, y + bob, z, legYaw, side * 1.95, 2.95, Math.sin(s) * 0.85 - 0.85, s * 0.65, 0, 0, 0.34, 2.2, 0.34, C.chrome);
      drawLocal(engine, 'cyl', x, y + bob, z, legYaw, side * 1.95, 2.2, Math.sin(s) * 1.05 + 0.15, 0, 0, Math.PI * 0.5, 1.18, 1.62, 1.18, C.steel);
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 1.95, 1.25, Math.sin(s) * 1.25, s * 0.4, 0, 0, 1.28, 1.95, 1.55, C.slate);
      drawLocal(engine, 'wedge', x, y + bob, z, legYaw, side * 1.95, 0.52, Math.sin(s) * 1.45 + 0.55, 0, 0, 0, 1.95, 1.0, 2.95, C.gunmetal);
      drawLocal(engine, 'box', x, y + bob, z, legYaw, side * 1.95, 0.42, Math.sin(s) * 1.45 - 0.95, 0, 0, 0, 1.5, 0.72, 1.1, C.charcoal);
    }

    // Heavy Turntable + Sloped Armored Glacis Cockpit
    drawLocal(engine, 'cyl', x, y + bob, z, legYaw, 0, 4.45, 0, 0, 0, 0, 3.45, 1.1, 3.45, C.gunmetal);
    drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 6.4, -0.25, 0.06, 0, 0, 4.75, 3.4, 3.7, C.olive);
    drawLocal(engine, 'wedge', x, y + bob, z, yaw, 0, 6.45, 2.4, 0, 0, 0, 4.25, 2.9, 2.25, C.slate);

    const visorCol = isPiloted ? C.visorGlass : C.amberGlow;
    drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 6.85, 2.8, 0.34, 0, 0, 2.4, 0.70, 0.52, visorCol, isPiloted ? 0.72 : 0.45);
    // Roll-cage brow bar over cockpit glass
    drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 7.38, 2.55, 0.2, 0, 0, 2.65, 0.26, 0.6, C.gunmetal);

    // Twin 6-Tube Shoulder Rocket Pods + Dorsal Tactical Radar
    for (const side of [1, -1]) {
      drawLocal(engine, 'box', x, y + bob, z, yaw, side * 2.42, 8.7, -0.45, -0.1, 0, 0, 1.72, 1.62, 2.28, C.tan);
      for (const ox of [-0.36, 0.36]) {
        for (const oy of [-0.32, 0.32]) {
          drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 2.42 + ox, 8.7 + oy, 0.72, Math.PI * 0.5, 0, 0, 0.34, 0.3, 0.34, C.charcoal);
        }
      }
    }
    drawLocal(engine, 'ring', x, y + bob, z, yaw, 0, 8.75, -0.8, 0.25, elapsed * 1.8, 0, 2.0, 0.55, 2.0, C.chrome);

    // Twin Heavy Autocannon Arms with Ammo Drums & Cooling Jackets
    const rec = m.recoil || 0;
    for (const side of [1, -1]) {
      drawLocal(engine, 'sphere', x, y + bob, z, yaw, side * 2.9, 6.5, 0.1, 0, 0, 0, 1.68, 1.68, 1.68, C.slate);
      drawLocal(engine, 'box', x, y + bob, z, yaw, side * 3.25, 6.1, 0.9, 0, 0, 0, 1.38, 1.6, 2.65, C.gunmetal);
      drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 3.25, 5.15, 0.4, 0, 0, Math.PI * 0.5, 1.15, 1.0, 1.15, C.tan);
      drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 3.25, 6.0, 3.6 - rec, Math.PI * 0.5, 0, 0, 0.68, 4.1, 0.68, C.chrome);
      drawLocal(engine, 'ring', x, y + bob, z, yaw, side * 3.25, 6.0, 5.2 - rec, Math.PI * 0.5, 0, 0, 0.95, 0.95, 0.95, C.charcoal);
      if (rec > 0.35) {
        drawLocal(engine, 'sphere', x, y + bob, z, yaw, side * 3.25, 6.0, 5.9, 0, 0, 0, 1.2, 1.2, 1.6, C.amberGlow, 1.0, 0.88);
      }
    }

    drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 6.4, -2.35, 0, 0, 0, 2.95, 2.3, 1.28, C.gunmetal);
    drawLocal(engine, 'ring', x, y + bob, z, yaw, 0.9, 5.2, -2.6, 0.15, 0, 0, 1.05, 0.7, 1.05, C.steel);
    drawLocal(engine, 'ring', x, y + bob, z, yaw, -0.9, 5.2, -2.6, 0.15, 0, 0, 1.05, 0.7, 1.05, C.steel);
    if (!m.onGround) {
      const fLen = 3.5 + Math.sin(elapsed * 42) * 0.55;
      drawLocal(engine, 'cone', x, y + bob, z, yaw, 0.9, 4.2 - fLen * 0.3, -2.7, Math.PI + 0.12, 0, 0, 0.95, fLen, 0.95, C.cyanGlow, 1.0, 0.88);
      drawLocal(engine, 'cone', x, y + bob, z, yaw, -0.9, 4.2 - fLen * 0.3, -2.7, Math.PI + 0.12, 0, 0, 0.95, fLen, 0.95, C.cyanGlow, 1.0, 0.88);
    }
  }

  // ---- Realistic Hostile 3D Military War Machines ----
  function drawWarMachine3D(engine, en, elapsed, groundY) {
    const x = en.x, y = en.y, z = en.z;
    const yaw = en.yaw;
    const flash = (en.hitFlash || 0) > 0;
    const hull = flash ? [0.92, 0.88, 0.85] : C.charcoal;
    const plate = flash ? [1.0, 0.76, 0.70] : C.hostileRed;
    const trim = flash ? [0.92, 0.92, 0.92] : C.weatheredGrey;

    if (en.type === 'drone') {
      if (groundY > -3.4) engine.drawShadow(x, groundY, z, 2.3, 0.26);
      const hover = Math.sin(elapsed * 5.2 + en.phase) * 0.52;
      const dy = y + hover;
      drawLocal(engine, 'wedge', x, dy, z, yaw, 0, 0.12, 0.2, 0, 0, 0, 2.25, 1.05, 3.25, hull);
      drawLocal(engine, 'box', x, dy, z, yaw, 0, 0.38, -0.35, 0, 0, 0, 1.45, 0.48, 1.75, plate);
      // Landing skids + belly FLIR targeting ball
      drawLocal(engine, 'box', x, dy, z, yaw, 0.85, -0.68, 0, 0, 0, 0, 0.16, 0.16, 2.4, trim);
      drawLocal(engine, 'box', x, dy, z, yaw, -0.85, -0.68, 0, 0, 0, 0, 0.16, 0.16, 2.4, trim);
      drawLocal(engine, 'sphere', x, dy, z, yaw, 0, -0.45, 1.15, 0, 0, 0, 0.85, 0.76, 0.85, C.gunmetal);
      drawLocal(engine, 'sphere', x, dy, z, yaw, 0, -0.45, 1.48, 0, 0, 0, 0.36, 0.36, 0.36, C.redGlow, 0.95);
      const arms = [[2.0, 1.65], [-2.0, 1.65], [2.0, -1.65], [-2.0, -1.65]];
      for (let i = 0; i < 4; i++) {
        const [ax, az] = arms[i];
        drawLocal(engine, 'box', x, dy, z, yaw, ax * 0.52, 0.15, az * 0.52, 0, i % 2 === 0 ? 0.75 : -0.75, 0, 0.28, 0.22, 2.6, trim);
        drawLocal(engine, 'ring', x, dy, z, yaw, ax, 0.32, az, 0, 0, 0, 2.0, 0.65, 2.0, hull);
        drawLocal(engine, 'cyl', x, dy, z, yaw, ax, 0.34, az, 0, elapsed * 22 + i, 0, 1.7, 0.06, 1.7, [0.48, 0.52, 0.56], 0.08, 0.42);
      }
      return;
    }

    if (en.type === 'strider') {
      if (groundY > -3.4) engine.drawShadow(x, groundY, z, 3.2, 0.44);
      const stride = Math.sin(en.walkPhase || 0) * 0.62;
      const bob = Math.abs(Math.sin(en.walkPhase || 0)) * 0.30;
      for (const side of [1, -1]) {
        const s = side === 1 ? stride : -stride;
        drawLocal(engine, 'box', x, y + bob, z, yaw, side * 1.48, 3.1, Math.sin(s) * 0.75, s * 0.85, 0, 0, 0.84, 2.1, 1.1, trim);
        drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 1.48, 2.8, Math.sin(s) * 0.8 - 0.6, s * 0.7, 0, 0, 0.24, 1.8, 0.24, C.chrome);
        drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 1.48, 2.05, Math.sin(s) * 0.95 - 0.15, 0, 0, Math.PI * 0.5, 0.88, 1.18, 0.88, C.steel);
        drawLocal(engine, 'box', x, y + bob, z, yaw, side * 1.48, 1.15, Math.sin(s) * 1.1, s * 0.45, 0, 0, 0.76, 1.85, 0.98, hull);
        drawLocal(engine, 'wedge', x, y + bob, z, yaw, side * 1.48, 0.4, Math.sin(s) * 1.2 + 0.38, 0, 0, 0, 1.38, 0.78, 2.28, hull);
      }
      drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 4.9, -0.1, 0.08, 0, 0, 3.2, 2.3, 2.8, hull);
      drawLocal(engine, 'wedge', x, y + bob, z, yaw, 0, 5.1, 1.85, 0, 0, 0, 3.0, 2.0, 1.8, plate);
      drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 5.05, 2.35, 0, 0, 0, 1.65, 0.42, 0.48, C.charcoal);
      drawLocal(engine, 'sphere', x, y + bob, z, yaw, 0, 5.05, 2.52, 0, 0, 0, 0.58, 0.42, 0.42, C.redGlow, 0.96);
      drawLocal(engine, 'cyl', x, y + bob, z, yaw, 2.15, 4.55, 2.0, Math.PI * 0.5, 0, 0, 0.42, 3.3, 0.42, C.chrome);
      drawLocal(engine, 'cyl', x, y + bob, z, yaw, -2.15, 4.55, 2.0, Math.PI * 0.5, 0, 0, 0.42, 3.3, 0.42, C.chrome);
      return;
    }

    if (en.type === 'siege_tank') {
      if (groundY > -3.4) engine.drawShadow(x, groundY, z, 5.6, 0.50);
      const hover = Math.sin(elapsed * 3.4 + en.phase) * 0.25;
      const ty = y + hover;
      drawLocal(engine, 'box', x, ty, z, yaw, 0, 1.65, -0.5, 0, 0, 0, 5.6, 1.9, 6.4, hull);
      drawLocal(engine, 'wedge', x, ty, z, yaw, 0, 1.65, 3.8, 0, 0, 0, 5.4, 1.85, 2.7, hull);
      // Segmented ERA reactive armor blocks along both flanks
      for (const side of [1, -1]) {
        for (const ez of [-2.4, -0.8, 0.8, 2.4]) {
          drawLocal(engine, 'box', x, ty, z, yaw, side * 3.12, 1.4, ez, 0, 0, -side * 0.16, 0.78, 1.35, 1.42, trim);
        }
      }
      drawLocal(engine, 'box', x, ty, z, yaw, 0, 2.35, -2.7, 0, 0, 0, 4.3, 0.85, 1.9, plate);
      for (const [gx, gz] of [[2.2, 2.4], [-2.2, 2.4], [2.2, -2.4], [-2.2, -2.4]]) {
        drawLocal(engine, 'ring', x, ty, z, yaw, gx, 0.50, gz, 0, 0, 0, 1.65, 0.55, 1.65, C.amberGlow, 0.82);
      }

      const tYaw = en.turretYaw !== undefined ? en.turretYaw : yaw;
      drawLocal(engine, 'box', x, ty, z, tYaw, 0, 3.35, -0.4, 0, 0, 0, 3.7, 1.5, 3.6, trim);
      drawLocal(engine, 'wedge', x, ty, z, tYaw, 0, 3.35, 2.0, 0, 0, 0, 3.4, 1.48, 1.65, plate);
      // Commander cupola + red optical sight + cannon with bore evacuator & muzzle brake
      drawLocal(engine, 'cyl', x, ty, z, tYaw, -0.85, 4.35, -0.7, 0, 0, 0, 1.35, 0.55, 1.35, hull);
      drawLocal(engine, 'sphere', x, ty, z, tYaw, 0.9, 4.2, 0.5, 0, 0, 0, 0.56, 0.52, 0.56, C.redGlow, 0.94);
      drawLocal(engine, 'cyl', x, ty, z, tYaw, 0, 3.35, 4.9, Math.PI * 0.5, 0, 0, 0.62, 6.7, 0.62, C.chrome);
      drawLocal(engine, 'cyl', x, ty, z, tYaw, 0, 3.35, 4.6, Math.PI * 0.5, 0, 0, 0.92, 1.6, 0.92, C.gunmetal);
      drawLocal(engine, 'box', x, ty, z, tYaw, 0, 3.35, 8.1, 0, 0, 0, 1.05, 0.92, 1.15, C.gunmetal);
      return;
    }

    // TITAN-09 6-Legged Hex-Walker Boss Dreadnought
    if (groundY > -3.4) engine.drawShadow(x, groundY, z, 9.2, 0.54);
    const bob = Math.abs(Math.sin(en.walkPhase || 0)) * 0.42;
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 1 : -1;
      const idx = i % 3;
      const zOff = (1 - idx) * 3.6;
      const phase = (en.walkPhase || 0) + (i % 2 === 0 ? 0 : Math.PI);
      const lift = Math.max(0, Math.sin(phase)) * 1.45;
      const sweep = Math.cos(phase) * 0.95;
      drawLocal(engine, 'box', x, y + bob, z, yaw, side * 4.5, 4.3 + lift * 0.4, zOff + sweep * 0.5, 0, 0, side * 0.52, 4.3, 1.15, 1.25, trim);
      drawLocal(engine, 'cyl', x, y + bob, z, yaw, side * 4.6, 3.6 + lift * 0.3, zOff + sweep * 0.5, 0, 0, side * 0.52, 0.42, 3.4, 0.42, C.chrome);
      drawLocal(engine, 'sphere', x, y + bob, z, yaw, side * 6.2, 4.8 + lift * 0.7, zOff + sweep * 0.85, 0, 0, 0, 1.35, 1.35, 1.35, C.hostileRed);
      drawLocal(engine, 'box', x, y, z, yaw, side * 6.5, 2.3 + lift, zOff + sweep, 0, 0, -side * 0.14, 1.25, 4.6, 1.25, hull);
      drawLocal(engine, 'wedge', x, y, z, yaw, side * 6.8, 0.55 + lift, zOff + sweep, 0, side * Math.PI * 0.5, 0, 2.0, 1.0, 2.2, C.hostileRust);
    }

    drawLocal(engine, 'cyl', x, y + bob, z, yaw, 0, 5.2, 0, 0, 0, 0, 9.2, 3.4, 9.8, hull);
    drawLocal(engine, 'box', x, y + bob, z, yaw, 0, 7.2, -0.3, 0, 0, 0, 7.0, 2.2, 7.8, plate);
    const rPulse = 0.82 + 0.18 * Math.sin(elapsed * 6.5);
    drawLocal(engine, 'sphere', x, y + bob, z, yaw, 0, 9.4, -0.4, 0, 0, 0, 3.0, 3.0, 3.0, C.redGlow, rPulse);
    drawLocal(engine, 'ring', x, y + bob, z, yaw, 0, 9.4, -0.4, 0.45, elapsed * 2.2, 0, 5.4, 1.0, 5.4, C.chrome);
    drawLocal(engine, 'ring', x, y + bob, z, yaw, 0, 9.4, -0.4, -0.45, -elapsed * 1.8, 0, 4.4, 0.85, 4.4, C.redGlow, 0.88);

    const tYaw = en.turretYaw !== undefined ? en.turretYaw : yaw;
    for (const side of [1, -1]) {
      drawLocal(engine, 'box', x, y + bob, z, tYaw, side * 4.5, 6.8, 1.4, 0, 0, 0, 2.2, 2.2, 4.6, trim);
      drawLocal(engine, 'cyl', x, y + bob, z, tYaw, side * 4.5, 6.8, 6.0, Math.PI * 0.5, 0, 0, 0.88, 6.5, 0.88, C.chrome);
      drawLocal(engine, 'ring', x, y + bob, z, tYaw, side * 4.5, 6.8, 8.6, Math.PI * 0.5, 0, 0, 1.2, 1.2, 1.2, C.charcoal);
    }
  }

  // ---- Realistic Military Fortifications & Buildable 3D Structures ----
  function drawStructure3D(engine, st, elapsed, ghostMode = null) {
    const x = st.x, y = st.y, z = st.z;
    const yaw = st.yaw || 0;
    const isGhost = ghostMode !== null;
    const alpha = isGhost ? 0.48 : 1.0;
    const em = isGhost ? 0.65 : 0.0;
    const gCol = ghostMode === 'invalid' ? C.redGlow : C.cyanGlow;
    const pick = (col) => (isGhost ? gCol : col);
    const stoneMode = isGhost ? 0.0 : 4.0;

    if (!isGhost) {
      const def = BUILD_DEFS[st.type] || { radius: 4 };
      engine.drawShadow(x, y, z, def.radius * 1.2, 0.40);
    }

    if (st.type === 'bastion_wall') {
      // Realistic weathered Jersey-barrier poured concrete wall with steel buttress ribs & sandbag footing!
      drawLocal(engine, 'box', x, y, z, yaw, 0, 2.4, 0, 0, 0, 0, 7.8, 4.8, 2.2, pick(C.concrete), em, alpha, stoneMode);
      drawLocal(engine, 'wedge', x, y, z, yaw, 0, 1.6, 1.55, 0, 0, 0, 7.6, 3.2, 1.4, pick(C.concreteDark), em, alpha, stoneMode);
      drawLocal(engine, 'box', x, y, z, yaw, 0, 0.55, -1.35, 0, 0, 0, 7.4, 1.1, 0.9, pick(C.sandbag), em, alpha, stoneMode);
      drawLocal(engine, 'box', x, y, z, yaw, 0, 4.95, 0, 0, 0, 0, 8.0, 0.55, 2.6, pick(C.gunmetal), em, alpha);
      for (const rx of [-2.8, 0, 2.8]) {
        drawLocal(engine, 'box', x, y, z, yaw, rx, 2.4, 0, 0, 0, 0, 0.55, 4.7, 2.75, pick(C.slate), em, alpha);
      }
      return;
    }

    if (st.type === 'gatling_turret') {
      engine.drawPart('cyl', x, y + 1.1, z, 0, 0, 0, 5.4, 2.2, 5.4, pick(C.concreteDark), em, alpha, 10, stoneMode);
      engine.drawPart('cyl', x, y + 2.6, z, 0, 0, 0, 2.9, 1.2, 2.9, pick(C.gunmetal), em, alpha);
      drawLocal(engine, 'box', x, y, z, yaw, 0, 3.9, 0, 0, 0, 0, 3.2, 1.95, 3.4, pick(C.olive), em, alpha);
      // Angled front ballistic gun shield!
      drawLocal(engine, 'wedge', x, y, z, yaw, 0, 4.1, 1.85, 0, 0, 0, 3.5, 2.1, 0.85, pick(C.slate), em, alpha);
      drawLocal(engine, 'cyl', x, y, z, yaw, 1.9, 3.8, -0.3, 0, 0, Math.PI * 0.5, 1.35, 0.9, 1.35, pick(C.tan), em, alpha);
      drawLocal(engine, 'cyl', x, y, z, yaw, 0.72, 3.9, 3.0, Math.PI * 0.5, 0, 0, 0.42, 3.6, 0.42, pick(C.chrome), em, alpha);
      drawLocal(engine, 'cyl', x, y, z, yaw, -0.72, 3.9, 3.0, Math.PI * 0.5, 0, 0, 0.42, 3.6, 0.42, pick(C.chrome), em, alpha);
      if (!isGhost) {
        drawLocal(engine, 'sphere', x, y, z, yaw, 0, 4.95, 0.9, 0, 0, 0, 0.68, 0.52, 0.68, C.cyanGlow, 0.88);
      }
      return;
    }

    if (st.type === 'rail_turret') {
      engine.drawPart('box', x, y + 1.3, z, 0, 0, 0, 6.0, 2.6, 6.0, pick(C.concreteDark), em, alpha, 10, stoneMode);
      engine.drawPart('cyl', x, y + 3.0, z, 0, 0, 0, 3.4, 1.2, 3.4, pick(C.slate), em, alpha);
      drawLocal(engine, 'box', x, y, z, yaw, 0, 4.6, -0.5, 0, 0, 0, 3.3, 2.1, 4.8, pick(C.slate), em, alpha);
      drawLocal(engine, 'box', x, y, z, yaw, 0.58, 4.65, 4.3, 0, 0, 0, 0.38, 0.75, 7.0, pick(C.chrome), em, alpha);
      drawLocal(engine, 'box', x, y, z, yaw, -0.58, 4.65, 4.3, 0, 0, 0, 0.38, 0.75, 7.0, pick(C.chrome), em, alpha);
      drawLocal(engine, 'ring', x, y, z, yaw, 0, 4.65, 2.8, Math.PI * 0.5, 0, 0, 1.65, 1.1, 1.65, pick(C.cyanGlow), 0.85, alpha);
      drawLocal(engine, 'ring', x, y, z, yaw, 0, 4.65, 5.2, Math.PI * 0.5, 0, 0, 1.45, 1.1, 1.45, pick(C.cyanGlow), 0.85, alpha);
      drawLocal(engine, 'box', x, y, z, yaw, 0, 4.65, 4.0, 0, 0, 0, 0.34, 0.34, 6.2, pick(C.cyanGlow), 0.92, alpha);
      return;
    }

    if (st.type === 'tesla_pylon') {
      engine.drawPart('cyl', x, y + 1.2, z, 0, 0, 0, 5.0, 2.4, 5.0, pick(C.gunmetal), em, alpha);
      engine.drawPart('cyl', x, y + 5.2, z, 0, 0, 0, 1.65, 6.4, 1.65, pick(C.copper), em, alpha);
      engine.drawPart('ring', x, y + 4.4, z, 0, 0, 0, 4.0, 0.9, 4.0, pick(C.chrome), em, alpha);
      engine.drawPart('ring', x, y + 6.2, z, 0, 0, 0, 3.3, 0.9, 3.3, pick(C.chrome), em, alpha);
      engine.drawPart('ring', x, y + 7.8, z, 0, 0, 0, 2.7, 0.9, 2.7, pick(C.chrome), em, alpha);
      const pulse = 0.78 + 0.22 * Math.sin(elapsed * 9 + x);
      engine.drawPart('sphere', x, y + 9.8, z, 0, 0, 0, 2.2, 2.2, 2.2, pick(C.blueArc), isGhost ? 0.65 : pulse, alpha);
      return;
    }

    if (st.type === 'repair_bay') {
      engine.drawPart('cyl', x, y + 0.55, z, 0, 0, 0, 9.0, 1.1, 9.0, pick(C.concreteDark), em, alpha, 10, stoneMode);
      engine.drawPart('ring', x, y + 1.2, z, 0, elapsed * 0.9, 0, 8.2, 0.75, 8.2, pick(C.greenGlow), isGhost ? 0.6 : 0.82, alpha);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + elapsed * 0.4;
        engine.drawPart('box', x + Math.cos(a) * 3.8, y + 2.8, z + Math.sin(a) * 3.8, 0, -a, 0, 1.1, 4.2, 1.1, pick(C.gunmetal), em, alpha);
      }
      engine.drawPart('sphere', x, y + 5.4 + Math.sin(elapsed * 3) * 0.4, z, 0, 0, 0, 1.65, 1.65, 1.65, pick(C.greenGlow), 0.9, alpha);
      return;
    }

    if (st.type === 'combat_mech') {
      engine.drawPart('box', x, y + 4.4, z, 0, yaw, 0, 4.8, 7.6, 4.4, gCol, 0.65, 0.46);
    }
  }

  // ---- Fortified Enemy Camp Command Reactor & Hostile Turrets ----
  function drawCampCore3D(engine, camp, elapsed) {
    const x = camp.x, y = camp.y, z = camp.z;
    const cleared = camp.cleared;
    const coreCol = cleared ? C.cyanGlow : C.redGlow;
    const pulse = cleared ? 0.68 : 0.76 + 0.24 * Math.sin(elapsed * 5.0 + camp.tier);

    engine.drawPart('cyl', x, y + 1.1, z, 0, 0, 0, 16.5, 2.2, 16.5, C.charcoal);
    engine.drawPart('cyl', x, y + 5.5, z, 0, 0, 0, 8.4, 7.6, 8.4, C.weatheredGrey);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      engine.drawPart('wedge', x + Math.cos(a) * 6.0, y + 6.4, z + Math.sin(a) * 6.0, 0, -a + Math.PI * 0.5, 0, 3.0, 11.0, 4.5, C.charcoal);
      engine.drawPart('box', x + Math.cos(a) * 6.2, y + 9.2, z + Math.sin(a) * 6.2, 0, -a, 0, 2.6, 1.8, 1.3, cleared ? C.slate : C.hostileRed);
      const wa = a + Math.PI * 0.25;
      engine.drawPart('box', x + Math.cos(wa) * 16.5, y + 1.8, z + Math.sin(wa) * 16.5, 0, -wa, 0, 2.4, 3.6, 10.5, C.concreteDark, 0, 1, 10, 4.0);
    }

    engine.drawPart('cyl', x, y + 12.2, z, 0, 0, 0, 3.4, 8.4, 3.4, coreCol, pulse);
    engine.drawPart('sphere', x, y + 18.4, z, 0, 0, 0, 4.4, 4.4, 4.4, coreCol, pulse);
    engine.drawPart('ring', x, y + 18.4, z, 0.45, elapsed * 1.6, 0, 8.2, 1.2, 8.2, C.chrome);
    engine.drawPart('ring', x, y + 18.4, z, -0.45, -elapsed * 1.3, 0, 6.8, 1.0, 6.8, coreCol, pulse);

    if (!cleared) {
      engine.drawPart('cyl', x, y + 52, z, 0, 0, 0, 1.0, 72, 1.0, C.redGlow, 0.95, 0.18);
    }
  }

  function drawEnemyTurret3D(engine, et, elapsed) {
    if (!et.alive) return;
    const x = et.x, y = et.y, z = et.z;
    engine.drawShadow(x, y, z, 3.6, 0.38);
    engine.drawPart('cyl', x, y + 1.4, z, 0, 0, 0, 5.6, 2.8, 5.6, C.charcoal);
    drawLocal(engine, 'box', x, y, z, et.yaw, 0, 3.8, -0.2, 0, 0, 0, 3.4, 2.0, 3.6, C.hostileRed);
    drawLocal(engine, 'wedge', x, y, z, et.yaw, 0, 3.9, 2.1, 0, 0, 0, 3.0, 1.8, 1.4, C.charcoal);
    drawLocal(engine, 'cyl', x, y, z, et.yaw, 0.78, 3.8, 3.0, Math.PI * 0.5, 0, 0, 0.44, 3.6, 0.44, C.chrome);
    drawLocal(engine, 'cyl', x, y, z, et.yaw, -0.78, 3.8, 3.0, Math.PI * 0.5, 0, 0, 0.44, 3.6, 0.44, C.chrome);
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 8 + x);
    drawLocal(engine, 'sphere', x, y, z, et.yaw, 0, 4.95, 1.1, 0, 0, 0, 0.9, 0.65, 0.9, C.redGlow, pulse);
  }

  global.Titan3DModels = {
    COLORS: C,
    BUILD_DEFS,
    HOTBAR_KEYS,
    ENEMY_DEFS,
    drawTree3D,
    drawShrub3D,
    drawBoulder3D,
    drawBridge3D,
    drawLandmark3D,
    drawCrystal3D,
    drawSupplyDrop3D,
    drawCommandBase3D,
    drawHero3D,
    drawMech3D,
    drawWarMachine3D,
    drawStructure3D,
    drawCampCore3D,
    drawEnemyTurret3D,
  };
})(window);
