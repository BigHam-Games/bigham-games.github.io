// Aegis Forge 2199 - Detailed Sci-Fi Structures & Enemy War Machines
(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ---- 9 Buildable Futuristic Base & Defense Structures ----
  const BUILD_DEFS = {
    bastion_wall: {
      name: 'Bastion Wall',
      cost: 20,
      hp: 340,
      radius: 25,
      blocksPlayer: true,
      blocksEnemy: true,
      blocksBullets: true,
      desc: 'Reinforced titanium armor barrier with hazard plating',
    },
    shield_gate: {
      name: 'Shield Gate',
      cost: 35,
      hp: 260,
      radius: 25,
      blocksPlayer: false, // You pass right through!
      blocksEnemy: true,
      blocksBullets: true,
      desc: 'Hard-light energy barrier — you walk through, blocks war machines!',
    },
    gatling_turret: {
      name: 'Gatling Turret',
      cost: 55,
      hp: 190,
      radius: 23,
      blocksPlayer: true,
      blocksEnemy: true,
      turret: true,
      range: 370,
      fireRate: 0.19,
      damage: 13,
      projSpeed: 760,
      desc: 'Rapid-fire dual rotary autocannon that shreds drones & striders',
    },
    rail_turret: {
      name: 'Railgun Turret',
      cost: 85,
      hp: 210,
      radius: 24,
      blocksPlayer: true,
      blocksEnemy: true,
      turret: true,
      rail: true,
      range: 540,
      fireRate: 1.55,
      damage: 72,
      desc: 'Long-range electromagnetic sniper cannon — pierces heavy tank armor!',
    },
    tesla_pylon: {
      name: 'Tesla Arc Pylon',
      cost: 75,
      hp: 200,
      radius: 22,
      blocksPlayer: true,
      blocksEnemy: true,
      tesla: true,
      range: 280,
      fireRate: 0.72,
      damage: 24,
      chains: 3,
      desc: 'Crackling high-voltage tower that zaps & slows up to 3 war machines!',
    },
    missile_pod: {
      name: 'Missile Battery',
      cost: 95,
      hp: 200,
      radius: 24,
      blocksPlayer: true,
      blocksEnemy: true,
      missile: true,
      range: 520,
      fireRate: 1.8,
      damage: 48,
      desc: 'Launches twin homing micro-missiles with splash explosions!',
    },
    repair_bay: {
      name: 'Nano-Repair Bay',
      cost: 65,
      hp: 210,
      radius: 24,
      blocksPlayer: false,
      blocksEnemy: false,
      repair: true,
      range: 240,
      healRate: 24,
      desc: 'Emits green nanite beams that repair your Exosuit & nearby structures!',
    },
    fusion_core: {
      name: 'Fusion Generator',
      cost: 80,
      hp: 240,
      radius: 25,
      blocksPlayer: true,
      blocksEnemy: true,
      generator: true,
      scrapPerSec: 4.5,
      desc: 'Generates Alloy Scrap over time to fund your fortress & upgrades',
    },
    combat_mech: {
      name: 'Vanguard Mech',
      cost: 150,
      hp: 420,
      radius: 26,
      mech: true,
      desc: 'Deployable heavy Combat Mech! Press E to pilot twin cannons & rockets!',
    },
  };

  const HOTBAR_KEYS = [
    'bastion_wall',
    'shield_gate',
    'gatling_turret',
    'rail_turret',
    'tesla_pylon',
    'missile_pod',
    'repair_bay',
    'fusion_core',
    'combat_mech',
  ];

  // ---- 4 Hostile Futuristic War Machine Classes ----
  const ENEMY_DEFS = {
    drone: {
      name: 'Hunter-Drone',
      hp: 58,
      speed: 148,
      radius: 17,
      range: 270,
      fireRate: 1.05,
      damage: 9,
      scrap: 16,
      score: 50,
      color: '#f43f5e',
    },
    strider: {
      name: 'Strider Mech',
      hp: 155,
      speed: 96,
      radius: 23,
      range: 310,
      fireRate: 1.15,
      damage: 14,
      scrap: 32,
      score: 120,
      color: '#fb923c',
    },
    siege_tank: {
      name: 'Siege Hover-Tank',
      hp: 340,
      speed: 68,
      radius: 30,
      range: 420,
      fireRate: 2.35,
      damage: 28,
      scrap: 60,
      score: 260,
      color: '#a855f7',
    },
    dreadnought: {
      name: 'Goliath Dreadnought',
      hp: 1150,
      speed: 48,
      radius: 46,
      range: 480,
      fireRate: 0.45,
      damage: 18,
      scrap: 180,
      score: 1000,
      boss: true,
      color: '#ef4444',
    },
  };

  // ---- High-Detail Rendering for Structures ----
  function drawStructure(ctx, st, elapsed, isHovered = false) {
    const def = BUILD_DEFS[st.kind];
    if (!def) return;
    const lv = st.level || 1;
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * 5 + st.x * 0.05);

    ctx.save();
    ctx.translate(st.x, st.y);

    // Ground drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(4, 6, def.radius + 3, def.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nanite materialize fade if freshly built
    if (st.buildAnim > 0) {
      ctx.globalAlpha = 1 - st.buildAnim * 0.5;
    }

    switch (st.kind) {
      case 'bastion_wall': {
        ctx.fillStyle = '#334155';
        roundRect(ctx, -24, -24, 48, 48, 6);
        ctx.fill();
        ctx.fillStyle = '#475569';
        roundRect(ctx, -19, -19, 38, 38, 4);
        ctx.fill();
        // Diagonal industrial hazard stripes
        ctx.fillStyle = lv >= 2 ? '#38bdf8' : '#f59e0b';
        ctx.fillRect(-16, -21, 32, 4);
        ctx.fillRect(-16, 17, 32, 4);
        // Armor X brace & bolts
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(14, 14);
        ctx.moveTo(14, -14);
        ctx.lineTo(-14, 14);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        for (const [bx, by] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = lv >= 3 ? '#38f2ff' : '#0f172a';
        ctx.lineWidth = 2;
        roundRect(ctx, -24, -24, 48, 48, 6);
        ctx.stroke();
        break;
      }

      case 'shield_gate': {
        // Twin emitter pylons + glowing hard-light plasma field
        ctx.fillStyle = `rgba(56, 242, 255, ${(0.22 + 0.14 * pulse).toFixed(2)})`;
        roundRect(ctx, -23, -18, 46, 36, 5);
        ctx.fill();
        ctx.strokeStyle = `rgba(125, 249, 255, ${(0.65 + 0.3 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-18, -8);
        ctx.lineTo(18, -8);
        ctx.moveTo(-18, 0);
        ctx.lineTo(18, 0);
        ctx.moveTo(-18, 8);
        ctx.lineTo(18, 8);
        ctx.stroke();
        // Side anchor pylons
        for (const sx of [-20, 20]) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(sx - 4, -22, 8, 44);
          ctx.fillStyle = '#38f2ff';
          ctx.beginPath();
          ctx.arc(sx, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'gatling_turret': {
        // Octagonal armored tripod base
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lv >= 2 ? '#38bdf8' : '#64748b';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Rotating turret head + twin barrels with recoil!
        ctx.save();
        ctx.rotate(st.angle || 0);
        const rec = (st.recoil || 0) * 6;
        // Dual rotary barrels
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(8 - rec, -9, 22, 5);
        ctx.fillRect(8 - rec, 4, 22, 5);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(24 - rec, -9, 4, 5);
        ctx.fillRect(24 - rec, 4, 4, 5);
        // Armored turret housing
        ctx.fillStyle = '#334155';
        roundRect(ctx, -15, -13, 28, 26, 5);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Cyan targeting optics
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(6, -3, 7, 6);
        if (st.recoil > 0.35) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(33, -6.5, 5, 0, Math.PI * 2);
          ctx.arc(33, 6.5, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        break;
      }

      case 'rail_turret': {
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, -22, -22, 44, 44, 9);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.rotate(st.angle || 0);
        const rec = (st.recoil || 0) * 9;
        // Twin magnetic rail prongs
        ctx.fillStyle = '#475569';
        ctx.fillRect(4 - rec, -8, 34, 4);
        ctx.fillRect(4 - rec, 4, 34, 4);
        // Glowing plasma accelerator core between rails
        ctx.fillStyle = `rgba(56, 242, 255, ${(0.55 + 0.4 * pulse).toFixed(2)})`;
        ctx.fillRect(6 - rec, -3, 28, 6);
        // Breech housing
        ctx.fillStyle = '#0f172a';
        roundRect(ctx, -18, -13, 26, 26, 6);
        ctx.fill();
        ctx.strokeStyle = '#38f2ff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'tesla_pylon': {
        // Hexagonal insulator pad
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Copper induction rings
        ctx.strokeStyle = '#38f2ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#a5b4fc';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.stroke();

        // Crackling energy orb in center
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5 * (0.9 + 0.2 * pulse), 0, Math.PI * 2);
        ctx.fill();
        // Mini ambient static arcs
        ctx.strokeStyle = 'rgba(125, 249, 255, 0.8)';
        ctx.lineWidth = 1.4;
        const a = elapsed * 8 + st.x;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
        break;
      }

      case 'missile_pod': {
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, -22, -22, 44, 44, 8);
        ctx.fill();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.rotate(st.angle || 0);
        ctx.fillStyle = '#334155';
        roundRect(ctx, -16, -15, 32, 30, 5);
        ctx.fill();
        // 4 missile launch tubes with red warhead tips
        for (const [mx, my] of [[6, -8], [6, 8], [-4, -8], [-4, 8]]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(mx + 1, my, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        break;
      }

      case 'repair_bay': {
        // Flat glowing green holographic nanite pad
        ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.save();
        ctx.rotate(elapsed * 1.4);
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Cross icon
        ctx.fillStyle = '#6ee7b7';
        ctx.fillRect(-9, -3, 18, 6);
        ctx.fillRect(-3, -9, 6, 18);
        break;
      }

      case 'fusion_core': {
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, -23, -23, 46, 46, 10);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Rotating plasma containment turbine
        ctx.save();
        ctx.rotate(elapsed * 2.5);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(15, 0);
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = `rgba(253, 224, 71, ${(0.75 + 0.25 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    // Level stars / chevrons
    if (lv > 1) {
      ctx.fillStyle = lv >= 3 ? '#38f2ff' : '#fbbf24';
      for (let i = 0; i < lv; i++) {
        ctx.fillRect(-8 + i * 7, -29, 5, 3);
      }
    }

    // Health bar when damaged
    if (st.hp < st.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-20, 26, 40, 4);
      const pct = Math.max(0, st.hp / st.maxHp);
      ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(-20, 26, 40 * pct, 4);
    }

    // Hover outline + range ring
    if (isHovered) {
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, def.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      if (def.range) {
        ctx.strokeStyle = 'rgba(56, 242, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, def.range * (1 + (lv - 1) * 0.1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  // ---- High-Detail Rendering for Friendly Deployable Combat Mech ----
  function drawCombatMech(ctx, mech, elapsed, isPiloted) {
    ctx.save();
    ctx.translate(mech.x, mech.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(5, 8, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated mechanical walking legs!
    const stride = Math.sin(mech.walkCycle || 0) * 10;
    ctx.save();
    ctx.rotate(mech.angle || 0);
    ctx.fillStyle = '#334155';
    roundRect(ctx, -10 + stride, -26, 22, 10, 3);
    ctx.fill();
    roundRect(ctx, -10 - stride, 16, 22, 10, 3);
    ctx.fill();

    // Twin shoulder rocket pods
    ctx.fillStyle = '#475569';
    roundRect(ctx, -16, -24, 18, 10, 3);
    ctx.fill();
    roundRect(ctx, -16, 14, 18, 10, 3);
    ctx.fill();

    // Heavy twin forearm autocannons
    const rec = (mech.recoil || 0) * 6;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(10 - rec, -19, 24, 6);
    ctx.fillRect(10 - rec, 13, 24, 6);

    // Armored Torso Hull
    ctx.fillStyle = '#0f766e';
    roundRect(ctx, -18, -17, 36, 34, 8);
    ctx.fill();
    ctx.strokeStyle = '#38f2ff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Glowing cockpit visor
    ctx.fillStyle = isPiloted ? '#38f2ff' : '#334155';
    roundRect(ctx, 2, -9, 12, 18, 4);
    ctx.fill();
    if (isPiloted) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, -6, 4, 12);
    }

    // Rear thruster glow
    if (isPiloted) {
      const fl = 8 + Math.sin(elapsed * 28) * 3;
      ctx.fillStyle = 'rgba(56, 242, 255, 0.8)';
      ctx.beginPath();
      ctx.moveTo(-18, -7);
      ctx.lineTo(-18 - fl, -3);
      ctx.lineTo(-18, 0);
      ctx.moveTo(-18, 0);
      ctx.lineTo(-18 - fl, 3);
      ctx.lineTo(-18, 7);
      ctx.fill();
    }
    ctx.restore();

    // Hull bar
    if (mech.hp < mech.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-24, -34, 48, 5);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(-24, -34, 48 * Math.max(0, mech.hp / mech.maxHp), 5);
    }

    ctx.restore();
  }

  // ---- High-Detail Rendering for Hostile War Machines ----
  function drawWarMachine(ctx, en, elapsed) {
    ctx.save();
    ctx.translate(en.x, en.y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(5, 8, en.radius + 3, en.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slowed/electrocuted cyan shimmer
    const zapped = en.slowTimer > 0;
    const hit = en.hurtTimer > 0;

    switch (en.kind) {
      case 'drone': {
        // Fast tri-rotor Hunter-Drone with sweeping red laser sight!
        const hover = Math.sin(elapsed * 9 + en.id) * 3;
        ctx.translate(0, hover);

        // Red targeting laser preview
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(en.angle) * 120, Math.sin(en.angle) * 120);
        ctx.stroke();

        ctx.rotate(en.angle);
        // 3 spinning rotors
        for (const [rx, ry] of [[-12, -13], [-12, 13], [12, 0]]) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 7, elapsed * 24, elapsed * 24 + Math.PI * 1.4);
          ctx.stroke();
        }
        // Sleek dark chassis
        ctx.fillStyle = hit ? '#ffffff' : '#1f2937';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, -12);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-10, 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Glowing red cyclops scanner
        ctx.fillStyle = '#ff2a55';
        ctx.beginPath();
        ctx.arc(6, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'strider': {
        // Bipedal Walking Scout War-Mech with animated reciprocating legs!
        ctx.rotate(en.angle);
        const leg = Math.sin(en.walkCycle) * 10;
        // Articulated steel legs
        ctx.fillStyle = '#374151';
        roundRect(ctx, -8 + leg, -22, 18, 8, 3);
        ctx.fill();
        roundRect(ctx, -8 - leg, 14, 18, 8, 3);
        ctx.fill();

        // Dual plasma gun arms
        ctx.fillStyle = '#6b7280';
        ctx.fillRect(6, -18, 18, 5);
        ctx.fillRect(6, 13, 18, 5);

        // Armored Angular Hull
        ctx.fillStyle = hit ? '#ffffff' : '#27272a';
        roundRect(ctx, -16, -15, 30, 30, 6);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#fb923c';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Glowing orange war-visor
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(6, -8, 6, 16);
        break;
      }

      case 'siege_tank': {
        // Heavy Armored Siege Hover-Tank with independently rotating artillery turret!
        ctx.save();
        ctx.rotate(en.bodyAngle || en.angle);
        // Hover plasma thruster vents
        const fl = 6 + Math.sin(elapsed * 22) * 2.5;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.75)';
        ctx.fillRect(-32 - fl, -15, fl, 8);
        ctx.fillRect(-32 - fl, 7, fl, 8);

        // Heavy sloped tank hull
        ctx.fillStyle = hit ? '#ffffff' : '#1e1b2e';
        roundRect(ctx, -30, -22, 60, 44, 7);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Side armor skirts
        ctx.fillStyle = '#3b2d52';
        ctx.fillRect(-24, -24, 48, 6);
        ctx.fillRect(-24, 18, 48, 6);
        ctx.restore();

        // Independently rotating heavy siege cannon turret
        ctx.save();
        ctx.rotate(en.angle);
        ctx.fillStyle = '#4c3b66';
        ctx.fillRect(8, -5, 32, 10);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(32, -4, 6, 8);
        ctx.fillStyle = hit ? '#ffffff' : '#2e2440';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'dreadnought': {
        // MASSIVE 4-Legged Goliath Boss War Machine!
        ctx.rotate(en.angle);
        const leg = Math.sin(en.walkCycle) * 12;
        // 4 heavy spider-mech legs
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        const legPts = [
          [-26, -24, -36 + leg, -46],
          [22, -24, 34 - leg, -46],
          [-26, 24, -36 - leg, 46],
          [22, 24, 34 + leg, 46],
        ];
        for (const [x0, y0, x1, y1] of legPts) {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }

        // Twin heavy rotary autocannon pods
        ctx.fillStyle = '#64748b';
        ctx.fillRect(14, -34, 38, 12);
        ctx.fillRect(14, 22, 38, 12);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(46, -33, 6, 10);
        ctx.fillRect(46, 23, 6, 10);

        // Colossal armored hexagon chassis
        ctx.fillStyle = hit ? '#ffffff' : '#18181b';
        roundRect(ctx, -36, -32, 72, 64, 14);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Pulsing Crimson Fusion Reactor Core
        const glow = 0.75 + 0.25 * Math.sin(elapsed * 10);
        ctx.fillStyle = `rgba(239, 68, 68, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-4, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fecaca';
        ctx.beginPath();
        ctx.arc(-4, 0, 6, 0, Math.PI * 2);
        ctx.fill();

        // Forward visor slit
        ctx.fillStyle = '#ff2a55';
        ctx.fillRect(24, -14, 7, 28);
        break;
      }
    }

    ctx.restore();

    // Unrotated health bar above war machine
    if (en.hp < en.maxHp || en.kind === 'dreadnought') {
      const bw = en.kind === 'dreadnought' ? 84 : en.radius * 2;
      const by = en.y - en.radius - 14;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(en.x - bw / 2, by, bw, en.kind === 'dreadnought' ? 7 : 4);
      ctx.fillStyle = en.kind === 'dreadnought' ? '#ef4444' : '#fb7185';
      ctx.fillRect(en.x - bw / 2, by, bw * Math.max(0, en.hp / en.maxHp), en.kind === 'dreadnought' ? 7 : 4);
    }
  }

  global.AegisEntities = {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ENEMY_DEFS,
    drawStructure,
    drawCombatMech,
    drawWarMachine,
    roundRect,
  };
})(window);
