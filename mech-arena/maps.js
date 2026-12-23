// Iron Clash: Iron Clash — 6 Fast-Action Tactical Arenas (3000 x 1900!)
// Symmetric multi-lane battlefields with 3 Control Beacons (A/B/C), 4 Repair Pads,
// and 5 Interactive Map Terminals (Drone Uplinks, Overcharge Cores, Shield Relays & Orbital Strikes)!
(function (global) {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  const W = 3000;
  const H = 1900;

  const ARENA_MAPS = {
    skybridge: {
      id: 'skybridge',
      name: 'Skybridge Foundry',
      subtitle: 'Steel Industrial Deck with Drone Uplinks & Flank Catwalks',
      theme: 'steel',
      width: W, height: H,
      bgCol: '#121820',
      floorA: '#27313c',
      floorB: '#1d252e',
      accentCol: '#f59e0b',
      wallTop: '#5e6b78',
      wallBot: '#29323c',
      blueSpawns: [{ x: 200, y: 950 }, { x: 225, y: 740 }, { x: 225, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2775, y: 740 }, { x: 2775, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 880,  y: 440,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 2120, y: 1460, r: 106 },
      ],
      repairPads: [
        { x: 840,  y: 1460, r: 34 }, { x: 2160, y: 440,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1160, y: 250,  r: 36 },
        { id: 't4', kind: 'overcharge', x: 1880, y: 950,  r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'lava', x: 1500, y: 1290, r: 74, period: 11, phase: 0 },
        { id: 'h2', kind: 'emp',  x: 1500, y: 690,  r: 68, period: 12, phase: 4.5 },
      ],
      walls: [
        { x: 450,  y: 720,  w: 52, h: 460, kind: 'bunker' },
        { x: 2498, y: 720,  w: 52, h: 460, kind: 'bunker' },
        { x: 700,  y: 190,  w: 240, h: 56, kind: 'wall' },
        { x: 2060, y: 190,  w: 240, h: 56, kind: 'wall' },
        { x: 700,  y: 1654, w: 240, h: 56, kind: 'wall' },
        { x: 2060, y: 1654, w: 240, h: 56, kind: 'wall' },
        { x: 1110, y: 390,  w: 64, h: 240, kind: 'bunker' },
        { x: 1826, y: 390,  w: 64, h: 240, kind: 'bunker' },
        { x: 1110, y: 1270, w: 64, h: 240, kind: 'bunker' },
        { x: 1826, y: 1270, w: 64, h: 240, kind: 'bunker' },
        { x: 1280, y: 720,  w: 150, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1570, y: 720,  w: 150, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1280, y: 1126, w: 150, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1570, y: 1126, w: 150, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 780,  y: 860,  w: 120, h: 180, kind: 'pillar' },
        { x: 2100, y: 860,  w: 120, h: 180, kind: 'pillar' },
      ],
    },

    neon_hangar: {
      id: 'neon_hangar',
      name: 'Orbital Hangar Bay',
      subtitle: 'Starport Mech-Dock with Combat Drone Bays & Cargo Lanes',
      theme: 'cyber',
      width: W, height: H,
      bgCol: '#09101a',
      floorA: '#172334',
      floorB: '#101927',
      accentCol: '#38f2ff',
      wallTop: '#52647a',
      wallBot: '#1d2a3a',
      blueSpawns: [{ x: 200, y: 950 }, { x: 220, y: 730 }, { x: 220, y: 1170 }, { x: 320, y: 840 }, { x: 320, y: 1060 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2780, y: 730 }, { x: 2780, y: 1170 }, { x: 2680, y: 840 }, { x: 2680, y: 1060 }],
      beacons: [
        { id: 'A', x: 1500, y: 350,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 1500, y: 1550, r: 106 },
      ],
      repairPads: [
        { x: 960,  y: 350,  r: 34 }, { x: 2040, y: 1550, r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 920,  y: 950,  r: 36 },
        { id: 't4', kind: 'shield',     x: 1500, y: 1250, r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'emp',  x: 1140, y: 950, r: 72, period: 11, phase: 0 },
        { id: 'h2', kind: 'emp',  x: 1860, y: 950, r: 72, period: 11, phase: 5.5 },
      ],
      walls: [
        { x: 460,  y: 580,  w: 58, h: 250, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 460,  y: 1070, w: 58, h: 250, kind: 'crate' },
        { x: 2482, y: 580,  w: 58, h: 250, kind: 'crate' },
        { x: 2482, y: 1070, w: 58, h: 250, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 980,  y: 540,  w: 220, h: 58, kind: 'bunker' },
        { x: 1800, y: 540,  w: 220, h: 58, kind: 'bunker' },
        { x: 980,  y: 1302, w: 220, h: 58, kind: 'bunker' },
        { x: 1800, y: 1302, w: 220, h: 58, kind: 'bunker' },
        { x: 1220, y: 760,  w: 82, h: 82, kind: 'pillar' },
        { x: 1698, y: 760,  w: 82, h: 82, kind: 'pillar' },
        { x: 1220, y: 1058, w: 82, h: 82, kind: 'pillar' },
        { x: 1698, y: 1058, w: 82, h: 82, kind: 'pillar' },
        { x: 740,  y: 220,  w: 170, h: 60, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 2090, y: 220,  w: 170, h: 60, kind: 'crate' },
        { x: 740,  y: 1620, w: 170, h: 60, kind: 'crate' },
        { x: 2090, y: 1620, w: 170, h: 60, kind: 'crate', destructible: true, maxHp: 380 },
      ],
    },

    redrock: {
      id: 'redrock',
      name: 'Red-Rock Proving Grounds',
      subtitle: 'Desert Canyon with Tactical Uplinks & Sniper Mesas',
      theme: 'desert',
      width: W, height: H,
      bgCol: '#241710',
      floorA: '#6c4934',
      floorB: '#543624',
      accentCol: '#fb923c',
      wallTop: '#9c6344',
      wallBot: '#4c2b1a',
      blueSpawns: [{ x: 200, y: 950 }, { x: 220, y: 740 }, { x: 220, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2780, y: 740 }, { x: 2780, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 920,  y: 470,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 2080, y: 1430, r: 106 },
      ],
      repairPads: [
        { x: 920,  y: 1430, r: 34 }, { x: 2080, y: 470,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1180, y: 300,  r: 36 },
        { id: 't5', kind: 'strike',     x: 1500, y: 1360, r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'lava', x: 1500, y: 610,  r: 72, period: 10.5, phase: 0 },
        { id: 'h2', kind: 'lava', x: 1500, y: 1180, r: 72, period: 10.5, phase: 5.0 },
      ],
      walls: [
        { x: 480,  y: 760,  w: 58, h: 380, kind: 'bunker' },
        { x: 2462, y: 760,  w: 58, h: 380, kind: 'bunker' },
        { x: 680,  y: 230,  w: 150, h: 140, kind: 'pillar' },
        { x: 2170, y: 230,  w: 150, h: 140, kind: 'pillar' },
        { x: 680,  y: 1530, w: 150, h: 140, kind: 'pillar' },
        { x: 2170, y: 1530, w: 150, h: 140, kind: 'pillar' },
        { x: 1160, y: 520,  w: 250, h: 56, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 1590, y: 1324, w: 250, h: 56, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 1160, y: 850,  w: 62, h: 200, kind: 'bunker' },
        { x: 1778, y: 850,  w: 62, h: 200, kind: 'bunker' },
        { x: 1410, y: 140,  w: 180, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1410, y: 1706, w: 180, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 960,  y: 960,  w: 100, h: 100, kind: 'pillar' },
        { x: 1940, y: 840,  w: 100, h: 100, kind: 'pillar' },
      ],
    },

    cryo_dome: {
      id: 'cryo_dome',
      name: 'Cryo-Dome Complex',
      subtitle: 'Frozen Arctic Research Station with Support Drone Relays',
      theme: 'ice',
      width: W, height: H,
      bgCol: '#0f1b29',
      floorA: '#7892a8',
      floorB: '#577087',
      accentCol: '#7dd3fc',
      wallTop: '#9fb8cc',
      wallBot: '#395269',
      blueSpawns: [{ x: 200, y: 950 }, { x: 220, y: 740 }, { x: 220, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2780, y: 740 }, { x: 2780, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 1040, y: 390,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 1960, y: 1510, r: 106 },
      ],
      repairPads: [
        { x: 1040, y: 1510, r: 34 }, { x: 1960, y: 390,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1500, y: 240,  r: 36 },
        { id: 't3', kind: 'shield',     x: 1120, y: 950,  r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'cryo', x: 1500, y: 630,  r: 78, period: 10, phase: 0 },
        { id: 'h2', kind: 'cryo', x: 1500, y: 1270, r: 78, period: 10, phase: 5.0 },
      ],
      walls: [
        { x: 430,  y: 680,  w: 54, h: 540, kind: 'bunker' },
        { x: 2516, y: 680,  w: 54, h: 540, kind: 'bunker' },
        { x: 1240, y: 690,  w: 114, h: 114, kind: 'pillar' },
        { x: 1646, y: 690,  w: 114, h: 114, kind: 'pillar' },
        { x: 1240, y: 1096, w: 114, h: 114, kind: 'pillar' },
        { x: 1646, y: 1096, w: 114, h: 114, kind: 'pillar' },
        { x: 740,  y: 350,  w: 170, h: 52, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 2090, y: 350,  w: 170, h: 52, kind: 'wall' },
        { x: 740,  y: 1498, w: 170, h: 52, kind: 'wall' },
        { x: 2090, y: 1498, w: 170, h: 52, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 1450, y: 380,  w: 100, h: 150, kind: 'bunker' },
        { x: 1450, y: 1370, w: 100, h: 150, kind: 'bunker' },
        { x: 860,  y: 880,  w: 130, h: 140, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 2010, y: 880,  w: 130, h: 140, kind: 'crate', destructible: true, maxHp: 380 },
      ],
    },

    megacity: {
      id: 'megacity',
      name: 'Shattered Megacity',
      subtitle: 'Interstate Plaza with Drone Stations & Urban Cover',
      theme: 'urban',
      width: W, height: H,
      bgCol: '#14171c',
      floorA: '#444950',
      floorB: '#33383e',
      accentCol: '#eab308',
      wallTop: '#6c727a',
      wallBot: '#32363c',
      blueSpawns: [{ x: 200, y: 950 }, { x: 225, y: 730 }, { x: 225, y: 1170 }, { x: 325, y: 840 }, { x: 325, y: 1060 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2775, y: 730 }, { x: 2775, y: 1170 }, { x: 2675, y: 840 }, { x: 2675, y: 1060 }],
      beacons: [
        { id: 'A', x: 1500, y: 380,  r: 108 },
        { id: 'B', x: 1500, y: 950,  r: 120 },
        { id: 'C', x: 1500, y: 1520, r: 108 },
      ],
      repairPads: [
        { x: 840,  y: 540,  r: 34 }, { x: 2160, y: 1360, r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1140, y: 660,  r: 36 },
        { id: 't3', kind: 'overcharge', x: 1140, y: 1240, r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'emp',  x: 1240, y: 950, r: 72, period: 11.5, phase: 0 },
        { id: 'h2', kind: 'cryo', x: 1760, y: 950, r: 72, period: 11.5, phase: 5.5 },
      ],
      walls: [
        { x: 460,  y: 470,  w: 135, h: 200, kind: 'pillar' },
        { x: 460,  y: 1230, w: 135, h: 200, kind: 'pillar' },
        { x: 2405, y: 470,  w: 135, h: 200, kind: 'pillar' },
        { x: 2405, y: 1230, w: 135, h: 200, kind: 'pillar' },
        { x: 940,  y: 280,  w: 210, h: 98, kind: 'bunker' },
        { x: 1850, y: 280,  w: 210, h: 98, kind: 'bunker' },
        { x: 940,  y: 1522, w: 210, h: 98, kind: 'bunker' },
        { x: 1850, y: 1522, w: 210, h: 98, kind: 'bunker' },
        { x: 880,  y: 910,  w: 220, h: 80, kind: 'wall' },
        { x: 1900, y: 910,  w: 220, h: 80, kind: 'wall' },
        { x: 1310, y: 620,  w: 380, h: 48, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 1310, y: 1232, w: 380, h: 48, kind: 'wall', destructible: true, maxHp: 380 },
        { x: 680,  y: 860,  w: 62, h: 180, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 2258, y: 860,  w: 62, h: 180, kind: 'crate', destructible: true, maxHp: 380 },
      ],
    },

    slag_reactor: {
      id: 'slag_reactor',
      name: 'Volcanic Slag Reactor',
      subtitle: 'Geothermal Foundry with Drone Pads & Plasma Strike Relays',
      theme: 'volcanic',
      width: W, height: H,
      bgCol: '#170d0c',
      floorA: '#362c2b',
      floorB: '#261e1e',
      accentCol: '#f97316',
      wallTop: '#574a48',
      wallBot: '#241c1c',
      blueSpawns: [{ x: 200, y: 950 }, { x: 220, y: 740 }, { x: 220, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2780, y: 740 }, { x: 2780, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 840,  y: 440,  r: 108 },
        { id: 'B', x: 1500, y: 950,  r: 120 },
        { id: 'C', x: 2160, y: 1460, r: 108 },
      ],
      repairPads: [
        { x: 840,  y: 1460, r: 34 }, { x: 2160, y: 440,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1180, y: 270,  r: 36 },
        { id: 't5', kind: 'strike',     x: 1500, y: 580,  r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'lava', x: 1220, y: 950,  r: 76, period: 9.5, phase: 0 },
        { id: 'h2', kind: 'lava', x: 1780, y: 950,  r: 76, period: 9.5, phase: 4.5 },
        { id: 'h3', kind: 'lava', x: 1500, y: 1310, r: 70, period: 11,  phase: 2.5 },
      ],
      walls: [
        { x: 460,  y: 700,  w: 58, h: 500, kind: 'bunker' },
        { x: 2482, y: 700,  w: 58, h: 500, kind: 'bunker' },
        { x: 1100, y: 410,  w: 100, h: 220, kind: 'pillar' },
        { x: 1800, y: 410,  w: 100, h: 220, kind: 'pillar' },
        { x: 1100, y: 1270, w: 100, h: 220, kind: 'pillar' },
        { x: 1800, y: 1270, w: 100, h: 220, kind: 'pillar' },
        { x: 1340, y: 710,  w: 118, h: 56, kind: 'bunker', destructible: true, maxHp: 380 },
        { x: 1542, y: 710,  w: 118, h: 56, kind: 'bunker', destructible: true, maxHp: 380 },
        { x: 1340, y: 1134, w: 118, h: 56, kind: 'bunker' },
        { x: 1542, y: 1134, w: 118, h: 56, kind: 'bunker' },
        { x: 700,  y: 880,  w: 165, h: 140, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 2135, y: 880,  w: 165, h: 140, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1430, y: 420,  w: 140, h: 52, kind: 'wall' },
        { x: 1430, y: 1428, w: 140, h: 52, kind: 'wall' },
      ],
    },

    abyssal_dome: {
      id: 'abyssal_dome',
      name: 'Abyssal Glass Dome',
      subtitle: 'Deep-Sea Marine Facility with Bioluminescent Skylights & Hydro Coils',
      theme: 'abyssal',
      width: W, height: H,
      bgCol: '#04141f',
      floorA: '#133a4f',
      floorB: '#0a2233',
      accentCol: '#22d3ee',
      wallTop: '#4e7a90',
      wallBot: '#163242',
      blueSpawns: [{ x: 200, y: 950 }, { x: 225, y: 740 }, { x: 225, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2775, y: 740 }, { x: 2775, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 960,  y: 400,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 120 },
        { id: 'C', x: 2040, y: 1500, r: 106 },
      ],
      repairPads: [
        { x: 960,  y: 1500, r: 34 }, { x: 2040, y: 400,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',  x: 1500, y: 310,  r: 36 },
        { id: 't4', kind: 'shield', x: 1500, y: 1590, r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'cryo', x: 1180, y: 950, r: 72, period: 10.5, phase: 0 },
        { id: 'h2', kind: 'emp',  x: 1820, y: 950, r: 72, period: 10.5, phase: 5.0 },
      ],
      walls: [
        { x: 460,  y: 660,  w: 56, h: 580, kind: 'bunker' },
        { x: 2484, y: 660,  w: 56, h: 580, kind: 'bunker' },
        { x: 860,  y: 640,  w: 180, h: 54, kind: 'wall' },
        { x: 1960, y: 640,  w: 180, h: 54, kind: 'wall' },
        { x: 860,  y: 1206, w: 180, h: 54, kind: 'wall' },
        { x: 1960, y: 1206, w: 180, h: 54, kind: 'wall' },
        { x: 1270, y: 690,  w: 110, h: 52, kind: 'crate', destructible: true, maxHp: 360 },
        { x: 1620, y: 690,  w: 110, h: 52, kind: 'crate', destructible: true, maxHp: 360 },
        { x: 1270, y: 1158, w: 110, h: 52, kind: 'crate', destructible: true, maxHp: 360 },
        { x: 1620, y: 1158, w: 110, h: 52, kind: 'crate', destructible: true, maxHp: 360 },
        { x: 1380, y: 460,  w: 240, h: 48, kind: 'bunker' },
        { x: 1380, y: 1392, w: 240, h: 48, kind: 'bunker' },
        { x: 740,  y: 890,  w: 110, h: 120, kind: 'pillar' },
        { x: 2150, y: 890,  w: 110, h: 120, kind: 'pillar' },
      ],
    },

    orbital_deck: {
      id: 'orbital_deck',
      name: 'Orbital Zero-G Deck',
      subtitle: 'Outer-Space Starport Deck with Ion Lanes & Starfield Glass Bridges',
      theme: 'orbital',
      width: W, height: H,
      bgCol: '#070614',
      floorA: '#201e3c',
      floorB: '#121126',
      accentCol: '#c084fc',
      wallTop: '#645c8a',
      wallBot: '#211d38',
      blueSpawns: [{ x: 200, y: 950 }, { x: 220, y: 730 }, { x: 220, y: 1170 }, { x: 320, y: 840 }, { x: 320, y: 1060 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2780, y: 730 }, { x: 2780, y: 1170 }, { x: 2680, y: 840 }, { x: 2680, y: 1060 }],
      beacons: [
        { id: 'A', x: 1500, y: 380,  r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 1500, y: 1520, r: 106 },
      ],
      repairPads: [
        { x: 880,  y: 950,  r: 34 }, { x: 2120, y: 950,  r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',      x: 1140, y: 400,  r: 36 },
        { id: 't4', kind: 'overcharge', x: 1860, y: 1500, r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'emp', x: 1500, y: 660,  r: 70, period: 10.0, phase: 0 },
        { id: 'h2', kind: 'emp', x: 1500, y: 1240, r: 70, period: 10.0, phase: 5.0 },
      ],
      walls: [
        { x: 450,  y: 620,  w: 54, h: 240, kind: 'bunker' },
        { x: 450,  y: 1040, w: 54, h: 240, kind: 'bunker' },
        { x: 2496, y: 620,  w: 54, h: 240, kind: 'bunker' },
        { x: 2496, y: 1040, w: 54, h: 240, kind: 'bunker' },
        { x: 980,  y: 560,  w: 210, h: 52, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1810, y: 560,  w: 210, h: 52, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 980,  y: 1288, w: 210, h: 52, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1810, y: 1288, w: 210, h: 52, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1150, y: 840,  w: 76, h: 220, kind: 'pillar' },
        { x: 1774, y: 840,  w: 76, h: 220, kind: 'pillar' },
        { x: 760,  y: 250,  w: 220, h: 54, kind: 'wall' },
        { x: 2020, y: 250,  w: 220, h: 54, kind: 'wall' },
        { x: 760,  y: 1596, w: 220, h: 54, kind: 'wall' },
        { x: 2020, y: 1596, w: 220, h: 54, kind: 'wall' },
      ],
    },

    jungle_ruins: {
      id: 'jungle_ruins',
      name: 'Overgrown Jungle Ruins',
      subtitle: 'Ancient Mossy Temple Pillars Under Tropical Monsoon Lightning',
      theme: 'jungle',
      width: W, height: H,
      bgCol: '#09190f',
      floorA: '#2a4a30',
      floorB: '#19301e',
      accentCol: '#4ade80',
      wallTop: '#5e7355',
      wallBot: '#243322',
      blueSpawns: [{ x: 200, y: 950 }, { x: 225, y: 740 }, { x: 225, y: 1160 }, { x: 325, y: 845 }, { x: 325, y: 1055 }],
      redSpawns:  [{ x: 2800, y: 950 }, { x: 2775, y: 740 }, { x: 2775, y: 1160 }, { x: 2675, y: 845 }, { x: 2675, y: 1055 }],
      beacons: [
        { id: 'A', x: 920,  y: 1460, r: 106 },
        { id: 'B', x: 1500, y: 950,  r: 118 },
        { id: 'C', x: 2080, y: 440,  r: 106 },
      ],
      repairPads: [
        { x: 920,  y: 440,  r: 34 }, { x: 2080, y: 1460, r: 34 },
      ],
      terminals: [
        { id: 't1', kind: 'drone',  x: 1150, y: 950,  r: 36 },
        { id: 't5', kind: 'strike', x: 1850, y: 950,  r: 34 },
      ],
      hazards: [
        { id: 'h1', kind: 'lava', x: 1500, y: 420,  r: 72, period: 10.5, phase: 0 },
        { id: 'h2', kind: 'cryo', x: 1500, y: 1480, r: 72, period: 10.5, phase: 5.2 },
      ],
      walls: [
        { x: 460,  y: 700,  w: 58, h: 500, kind: 'bunker' },
        { x: 2482, y: 700,  w: 58, h: 500, kind: 'bunker' },
        { x: 760,  y: 660,  w: 120, h: 120, kind: 'pillar' },
        { x: 2120, y: 660,  w: 120, h: 120, kind: 'pillar' },
        { x: 760,  y: 1120, w: 120, h: 120, kind: 'pillar' },
        { x: 2120, y: 1120, w: 120, h: 120, kind: 'pillar' },
        { x: 1190, y: 620,  w: 170, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1640, y: 620,  w: 170, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1190, y: 1226, w: 170, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1640, y: 1226, w: 170, h: 54, kind: 'crate', destructible: true, maxHp: 380 },
        { x: 1440, y: 200,  w: 120, h: 90, kind: 'pillar' },
        { x: 1440, y: 1610, w: 120, h: 90, kind: 'pillar' },
        { x: 1080, y: 260,  w: 190, h: 52, kind: 'wall' },
        { x: 1730, y: 1588, w: 190, h: 52, kind: 'wall' },
      ],
    },

    testrange: {
      id: 'testrange',
      name: 'Combat Test Range',
      subtitle: 'Sandbox Firing Gallery with Dummies, Cracked Cover & Hazards',
      theme: 'cyber',
      width: 2400, height: 1500,
      bgCol: '#0d1522',
      floorA: '#1f2b3b',
      floorB: '#16202e',
      accentCol: '#38f2ff',
      wallTop: '#58697c',
      wallBot: '#212d3b',
      blueSpawns: [{ x: 320, y: 750 }, { x: 320, y: 600 }, { x: 320, y: 900 }, { x: 420, y: 680 }, { x: 420, y: 820 }],
      redSpawns:  [{ x: 1340, y: 450 }, { x: 1340, y: 750 }, { x: 1340, y: 1050 }, { x: 1760, y: 750 }, { x: 1960, y: 500 }],
      beacons: [],
      repairPads: [{ x: 640, y: 750, r: 36 }],
      terminals: [
        { id: 'tr_drone', kind: 'drone', x: 640, y: 440, r: 36 },
        { id: 'tr_over',  kind: 'overcharge', x: 640, y: 1060, r: 34 },
      ],
      hazards: [
        { id: 'th1', kind: 'lava', x: 960, y: 310, r: 64, period: 8, phase: 0 },
        { id: 'th2', kind: 'cryo', x: 960, y: 1190, r: 64, period: 8, phase: 2.5 },
        { id: 'th3', kind: 'emp',  x: 1960, y: 1140, r: 64, period: 8, phase: 5.0 },
      ],
      walls: [
        { x: 940,  y: 590, w: 58, h: 140, kind: 'crate', destructible: true, maxHp: 300 },
        { x: 940,  y: 770, w: 58, h: 140, kind: 'crate', destructible: true, maxHp: 300 },
        { x: 1520, y: 460, w: 64, h: 170, kind: 'bunker' },
        { x: 1520, y: 870, w: 64, h: 170, kind: 'bunker' },
        { x: 1150, y: 200, w: 200, h: 52, kind: 'wall' },
        { x: 1150, y: 1248, w: 200, h: 52, kind: 'wall' },
      ],
    },
  };

  const MAP_ORDER = ['skybridge', 'neon_hangar', 'redrock', 'cryo_dome', 'megacity', 'slag_reactor', 'abyssal_dome', 'orbital_deck', 'jungle_ruins'];

  function createLiveMap(mapId) {
    const src = ARENA_MAPS[mapId] || ARENA_MAPS.skybridge;
    const live = {
      ...src,
      walls: src.walls.map((w) => ({
        ...w,
        hp: w.destructible ? (w.maxHp || 380) : Infinity,
        maxHp: w.destructible ? (w.maxHp || 380) : Infinity,
        destroyed: false,
      })),
      hazards: (src.hazards || []).map((h) => ({ ...h })),
      barrels: [],
    };

    // Place Volatile Chokepoint Explosive Barrels near Beacons, Cracked Cover & Mid Lanes!
    const rawBarrels = mapId === 'testrange'
      ? [
          { x: 1055, y: 650 }, { x: 1110, y: 690 },
          { x: 1055, y: 860 }, { x: 1410, y: 750 },
        ]
      : [
          // Flanking mid chokepoints (pairs allow satisfying chain detonations!)
          { x: live.width * 0.5 - 240, y: live.height * 0.5 - 110 },
          { x: live.width * 0.5 + 240, y: live.height * 0.5 + 110 },
          { x: live.width * 0.5 - 210, y: live.height * 0.5 + 175 },
          { x: live.width * 0.5 + 210, y: live.height * 0.5 - 175 },
          // Outer lane ambush corners
          { x: live.width * 0.32, y: live.height * 0.30 },
          { x: live.width * 0.68, y: live.height * 0.70 },
        ];
    live.barrels = rawBarrels.map((b, idx) => {
      const obj = {
        id: 'brl_' + idx,
        x: b.x, y: b.y,
        homeX: b.x, homeY: b.y,
        r: 17,
        hp: 105, maxHp: 105,
        alive: true,
        respawnTimer: 0,
        fuseTimer: 0,
        lastAttacker: null,
      };
      resolveCircleWalls(obj, obj.r + 16, live);
      obj.homeX = obj.x; obj.homeY = obj.y;
      return obj;
    });

    return live;
  }

  // ---- Fast Geometry Collision & Reflection Helpers ----
  function resolveCircleWalls(ent, radius, map) {
    const pad = radius + 26;
    ent.x = clamp(ent.x, pad, map.width - pad);
    ent.y = clamp(ent.y, pad, map.height - pad);

    for (let i = 0; i < map.walls.length; i++) {
      const w = map.walls[i];
      if (w.destroyed) continue;
      const cx = clamp(ent.x, w.x, w.x + w.w);
      const cy = clamp(ent.y, w.y, w.y + w.h);
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius * radius) {
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          ent.x += (dx / d) * (radius - d);
          ent.y += (dy / d) * (radius - d);
        } else {
          const dl = Math.abs(ent.x - w.x);
          const dr = Math.abs(w.x + w.w - ent.x);
          const dt = Math.abs(ent.y - w.y);
          const db = Math.abs(w.y + w.h - ent.y);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) ent.x = w.x - radius;
          else if (m === dr) ent.x = w.x + w.w + radius;
          else if (m === dt) ent.y = w.y - radius;
          else ent.y = w.y + w.h + radius;
        }
      }
    }
  }

  // Returns null if clear, or { nx, ny, wallIdx } bounce normal & wall index (-1 = arena border)
  function pointHitWallNormal(x, y, radius, map) {
    if (x < 22 + radius) return { nx: 1, ny: 0, wallIdx: -1 };
    if (x > map.width - 22 - radius) return { nx: -1, ny: 0, wallIdx: -1 };
    if (y < 22 + radius) return { nx: 0, ny: 1, wallIdx: -1 };
    if (y > map.height - 22 - radius) return { nx: 0, ny: -1, wallIdx: -1 };
    for (let i = 0; i < map.walls.length; i++) {
      const w = map.walls[i];
      if (w.destroyed) continue;
      if (x + radius > w.x && x - radius < w.x + w.w && y + radius > w.y && y - radius < w.y + w.h) {
        const dl = Math.abs(x - w.x);
        const dr = Math.abs(w.x + w.w - x);
        const dt = Math.abs(y - w.y);
        const db = Math.abs(w.y + w.h - y);
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) return { nx: -1, ny: 0, wallIdx: i };
        if (m === dr) return { nx: 1, ny: 0, wallIdx: i };
        if (m === dt) return { nx: 0, ny: -1, wallIdx: i };
        return { nx: 0, ny: 1, wallIdx: i };
      }
    }
    return null;
  }

  function pointHitsWall(x, y, radius, map) {
    return pointHitWallNormal(x, y, radius, map) !== null;
  }

  function hasLineOfSight(x1, y1, x2, y2, map) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.ceil(dist / 42));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      for (let j = 0; j < map.walls.length; j++) {
        const w = map.walls[j];
        if (w.destroyed) continue;
        if (px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h) return false;
      }
    }
    return true;
  }

  global.MechArenaMaps = {
    ARENA_MAPS,
    MAP_ORDER,
    createLiveMap,
    resolveCircleWalls,
    pointHitsWall,
    pointHitWallNormal,
    hasLineOfSight,
  };
})(window);
