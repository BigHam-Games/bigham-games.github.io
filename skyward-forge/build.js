// Skyward Forge 2D - Gravhand Fusing, Aether Devices, Contraption Physics & Quickbuild Engine
(function (global) {
  'use strict';

  const PART_DEFS = {
    timber_deck: {
      name: 'Timber Deck',
      category: 'structure',
      w: 76,
      h: 48,
      buoyant: true,
      walkable: true,
      solid: false,
      cost: 5,
      desc: 'Buoyant wooden hull & floor for rafts, rovers, and houses',
    },
    wooden_bridge: {
      name: 'Bridge Span',
      category: 'structure',
      w: 112,
      h: 44,
      buoyant: true,
      walkable: true,
      solid: false,
      cost: 8,
      desc: 'Wide plank bridge to walk or drive over lakes',
    },
    timber_wall: {
      name: 'Timber Wall',
      category: 'structure',
      w: 68,
      h: 22,
      buoyant: false,
      walkable: false,
      solid: true,
      cost: 6,
      desc: 'Sturdy timber & plaster cottage wall',
    },
    cottage_roof: {
      name: 'Tiled Roof',
      category: 'structure',
      w: 84,
      h: 56,
      buoyant: false,
      walkable: false,
      solid: false,
      overhead: true,
      cost: 8,
      desc: 'Layered terracotta shingle roof canopy',
    },
    stone_arch: {
      name: 'Aether Arch',
      category: 'structure',
      w: 84,
      h: 28,
      buoyant: false,
      walkable: true,
      solid: false,
      cost: 10,
      desc: 'Ancient carved Aether stone archway with glowing runes',
    },
    aether_wheel: {
      name: 'Aether Wheel',
      category: 'aether',
      w: 30,
      h: 20,
      aether: true,
      drive: true,
      energyUse: 2.2,
      cost: 10,
      desc: 'Motorized ancient stone wheel — fuse to decks to build cars!',
    },
    aether_fan: {
      name: 'Aether Fan',
      category: 'aether',
      w: 34,
      h: 30,
      aether: true,
      thrust: true,
      energyUse: 3.0,
      cost: 10,
      desc: 'High-powered wind turbine — propels boats & rovers!',
    },
    steering_stick: {
      name: 'Steering Stick',
      category: 'aether',
      w: 26,
      h: 26,
      aether: true,
      steerable: true,
      energyUse: 0.5,
      cost: 12,
      desc: 'Press E to ride & steer any fused Aether creation!',
    },
    flame_emitter: {
      name: 'Flame Emitter',
      category: 'aether',
      w: 34,
      h: 24,
      aether: true,
      flamethrower: true,
      energyUse: 4.0,
      cost: 14,
      desc: 'Aether dragon head that blasts scorching fire forward!',
    },
    aether_spring: {
      name: 'Aether Spring',
      category: 'aether',
      w: 36,
      h: 36,
      aether: true,
      spring: true,
      energyUse: 0,
      cost: 10,
      desc: 'Step on or strike to launch sky-high & glide with your Paraglider!',
    },
    wooden_sail: {
      name: 'Skyreach Sail',
      category: 'structure',
      w: 22,
      h: 58,
      buoyant: true,
      sail: true,
      cost: 8,
      desc: 'Billowing cloth sail that glides rafts gently across lakes',
    },
    aether_lamp: {
      name: 'Aether Lantern',
      category: 'aether',
      w: 24,
      h: 24,
      aether: true,
      light: 185,
      energyUse: 0.2,
      cost: 6,
      desc: 'Warm glowing ancient lamp for cottages, vehicles, and camps',
    },
  };

  const HOTBAR_DEFAULT = [
    'timber_deck',
    'aether_wheel',
    'aether_fan',
    'steering_stick',
    'flame_emitter',
    'aether_spring',
    'timber_wall',
    'cottage_roof',
    'aether_lamp',
  ];

  // Quickbuild blueprints (local offsets in assembly space, angle = 0 points right/+X)
  const BLUEPRINTS = [
    {
      id: 'skyreach_rover',
      name: 'Skyreach Aether Rover',
      desc: '4-wheel all-terrain explorer with Steering Stick & glowing headlight',
      cost: 30,
      parts: [
        { kind: 'timber_deck', lx: 0, ly: 0, lrot: 0 },
        { kind: 'aether_wheel', lx: 28, ly: -28, lrot: 0 },
        { kind: 'aether_wheel', lx: 28, ly: 28, lrot: 0 },
        { kind: 'aether_wheel', lx: -28, ly: -28, lrot: 0 },
        { kind: 'aether_wheel', lx: -28, ly: 28, lrot: 0 },
        { kind: 'steering_stick', lx: 4, ly: 0, lrot: 0 },
        { kind: 'aether_lamp', lx: 38, ly: 0, lrot: 0 },
      ],
    },
    {
      id: 'lake_airboat',
      name: 'Mirror Lake Airboat',
      desc: 'Twin-fan buoyant raft with Steering Stick — sail right to the Sky Beacon island!',
      cost: 28,
      parts: [
        { kind: 'timber_deck', lx: 0, ly: 0, lrot: 0 },
        { kind: 'timber_deck', lx: 64, ly: 0, lrot: 0 },
        { kind: 'aether_fan', lx: -42, ly: -16, lrot: 0 },
        { kind: 'aether_fan', lx: -42, ly: 16, lrot: 0 },
        { kind: 'steering_stick', lx: 28, ly: 0, lrot: 0 },
        { kind: 'aether_lamp', lx: 94, ly: 0, lrot: 0 },
      ],
    },
    {
      id: 'flame_chariot',
      name: 'Dragon Flame Chariot',
      desc: 'Armored Aether battle rover with twin Flame Emitters and turbo fan!',
      cost: 42,
      parts: [
        { kind: 'timber_deck', lx: 0, ly: 0, lrot: 0 },
        { kind: 'aether_wheel', lx: 26, ly: -28, lrot: 0 },
        { kind: 'aether_wheel', lx: 26, ly: 28, lrot: 0 },
        { kind: 'aether_wheel', lx: -26, ly: -28, lrot: 0 },
        { kind: 'aether_wheel', lx: -26, ly: 28, lrot: 0 },
        { kind: 'flame_emitter', lx: 44, ly: -16, lrot: 0 },
        { kind: 'flame_emitter', lx: 44, ly: 16, lrot: 0 },
        { kind: 'aether_fan', lx: -44, ly: 0, lrot: 0 },
        { kind: 'steering_stick', lx: 0, ly: 0, lrot: 0 },
      ],
    },
    {
      id: 'cozy_cottage',
      name: 'Cozy Cottage',
      desc: 'Handcrafted timber sanctuary with tiled roof & glowing lantern',
      cost: 24,
      parts: [
        { kind: 'timber_deck', lx: 0, ly: 0, lrot: 0 },
        { kind: 'timber_deck', lx: 74, ly: 0, lrot: 0 },
        { kind: 'timber_wall', lx: 37, ly: -32, lrot: 0 },
        { kind: 'timber_wall', lx: -38, ly: 0, lrot: Math.PI / 2 },
        { kind: 'timber_wall', lx: 112, ly: 0, lrot: Math.PI / 2 },
        { kind: 'cottage_roof', lx: 37, ly: -8, lrot: 0 },
        { kind: 'aether_lamp', lx: -24, ly: 34, lrot: 0 },
        { kind: 'aether_lamp', lx: 98, ly: 34, lrot: 0 },
      ],
    },
    {
      id: 'sky_launcher',
      name: 'Sky Spring Launchpad',
      desc: 'Aether Spring platform — step on to soar across Skyreach on your Paraglider!',
      cost: 18,
      parts: [
        { kind: 'timber_deck', lx: 0, ly: 0, lrot: 0 },
        { kind: 'aether_spring', lx: 0, ly: 0, lrot: 0 },
        { kind: 'aether_lamp', lx: -32, ly: -18, lrot: 0 },
        { kind: 'aether_lamp', lx: 32, ly: -18, lrot: 0 },
      ],
    },
  ];

  let nextAssemblyId = 1;

  function partWorldPos(asm, part) {
    const c = Math.cos(asm.angle);
    const s = Math.sin(asm.angle);
    return {
      x: asm.x + part.lx * c - part.ly * s,
      y: asm.y + part.lx * s + part.ly * c,
      rot: asm.angle + part.lrot,
    };
  }

  function createSingleAssembly(kind, x, y, angle = 0) {
    return {
      id: nextAssemblyId++,
      x,
      y,
      angle,
      vx: 0,
      vy: 0,
      vAngle: 0,
      active: kind === 'aether_lamp',
      spawnGlow: 1.0,
      parts: [
        {
          kind,
          lx: 0,
          ly: 0,
          lrot: 0,
          spin: 0,
          springBounce: 0,
        },
      ],
      joints: [],
    };
  }

  function createBlueprintAssembly(bp, x, y, angle = 0) {
    const asm = {
      id: nextAssemblyId++,
      x,
      y,
      angle,
      vx: 0,
      vy: 0,
      vAngle: 0,
      active: false,
      spawnGlow: 1.4,
      parts: bp.parts.map((p) => ({
        kind: p.kind,
        lx: p.lx,
        ly: p.ly,
        lrot: p.lrot || 0,
        spin: 0,
        springBounce: 0,
      })),
      joints: [],
    };
    recomputeJoints(asm);
    return asm;
  }

  function recomputeJoints(asm) {
    asm.joints = [];
    for (let i = 1; i < asm.parts.length; i++) {
      let bestJ = 0;
      let bestD = Infinity;
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(asm.parts[i].lx - asm.parts[j].lx, asm.parts[i].ly - asm.parts[j].ly);
        if (d < bestD) {
          bestD = d;
          bestJ = j;
        }
      }
      if (bestD < 110) {
        asm.joints.push({
          ax: asm.parts[i].lx,
          ay: asm.parts[i].ly,
          bx: asm.parts[bestJ].lx,
          by: asm.parts[bestJ].ly,
        });
      }
    }
  }

  function mergeAssemblies(target, source) {
    // Convert every part of source into target's local coordinate frame
    const cosT = Math.cos(-target.angle);
    const sinT = Math.sin(-target.angle);
    for (const sp of source.parts) {
      const wp = partWorldPos(source, sp);
      const dx = wp.x - target.x;
      const dy = wp.y - target.y;
      target.parts.push({
        kind: sp.kind,
        lx: dx * cosT - dy * sinT,
        ly: dx * sinT + dy * cosT,
        lrot: wp.rot - target.angle,
        spin: sp.spin || 0,
        springBounce: 0,
      });
    }
    target.spawnGlow = 0.85;
    recomputeJoints(target);
  }

  function unfuseLastPart(asm) {
    if (asm.parts.length <= 1) return null;
    const removed = asm.parts.pop();
    const wp = partWorldPos(asm, removed);
    recomputeJoints(asm);
    const detached = createSingleAssembly(removed.kind, wp.x + 14, wp.y + 14, wp.rot);
    detached.vx = (Math.random() - 0.5) * 60;
    detached.vy = (Math.random() - 0.5) * 60;
    return detached;
  }

  // Painterly rendering of each individual part in its local coordinate space (centered at 0,0)
  function drawPartVisual(ctx, part, asm, elapsed) {
    const def = PART_DEFS[part.kind];
    if (!def) return;
    const w = def.w;
    const h = def.h;
    const active = asm.active;

    ctx.save();
    switch (part.kind) {
      case 'timber_deck':
      case 'wooden_bridge': {
        // Warm handcrafted Skyreach timber deck with beveled planks & rope lashings
        ctx.fillStyle = '#8b5a2b';
        roundRect(ctx, -w / 2, -h / 2, w, h, 6);
        ctx.fill();
        ctx.strokeStyle = '#4f3116';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Plank slats
        const slats = part.kind === 'wooden_bridge' ? 6 : 4;
        const step = (w - 8) / slats;
        for (let i = 0; i < slats; i++) {
          const sx = -w / 2 + 4 + i * step;
          ctx.fillStyle = i % 2 === 0 ? '#a9713b' : '#9c6432';
          ctx.fillRect(sx + 1, -h / 2 + 4, step - 2, h - 8);
          ctx.fillStyle = '#c48b52';
          ctx.fillRect(sx + 1, -h / 2 + 4, step - 2, 3);
        }

        // Cross timber rails & iron nails
        ctx.fillStyle = '#6b421f';
        ctx.fillRect(-w / 2 + 3, -h / 2 + 7, w - 6, 4);
        ctx.fillRect(-w / 2 + 3, h / 2 - 11, w - 6, 4);
        ctx.fillStyle = '#d4af37';
        for (const nx of [-w / 2 + 10, w / 2 - 10]) {
          for (const ny of [-h / 2 + 9, h / 2 - 9]) {
            ctx.beginPath();
            ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }

      case 'timber_wall': {
        // Timber plaster-and-beam wall with subtle 2.5D top edge
        ctx.fillStyle = '#5c3c1e';
        roundRect(ctx, -w / 2, -h / 2, w, h, 4);
        ctx.fill();
        ctx.fillStyle = '#e7dcc6';
        ctx.fillRect(-w / 2 + 5, -h / 2 + 4, w - 10, h - 8);
        // Timber framing posts
        ctx.fillStyle = '#7c4d26';
        ctx.fillRect(-w / 2 + 2, -h / 2 + 2, 8, h - 4);
        ctx.fillRect(w / 2 - 10, -h / 2 + 2, 8, h - 4);
        ctx.fillRect(-4, -h / 2 + 2, 8, h - 4);
        ctx.strokeStyle = '#3b2410';
        ctx.lineWidth = 1.8;
        roundRect(ctx, -w / 2, -h / 2, w, h, 4);
        ctx.stroke();
        break;
      }

      case 'cottage_roof': {
        // Layered painted terracotta roof with ridge beam
        ctx.fillStyle = '#8a3228';
        roundRect(ctx, -w / 2, -h / 2, w, h, 8);
        ctx.fill();
        // Shingle tiers
        for (let row = 0; row < 4; row++) {
          const ry = -h / 2 + 5 + row * 12;
          ctx.fillStyle = row % 2 === 0 ? '#b84839' : '#a63d30';
          ctx.fillRect(-w / 2 + 4, ry, w - 8, 9);
          ctx.fillStyle = '#d46353';
          ctx.fillRect(-w / 2 + 4, ry, w - 8, 2);
        }
        // Central timber ridge beam
        ctx.fillStyle = '#d6a45e';
        ctx.fillRect(-w / 2 - 2, -3, w + 4, 6);
        ctx.strokeStyle = '#4a1b15';
        ctx.lineWidth = 2;
        roundRect(ctx, -w / 2, -h / 2, w, h, 8);
        ctx.stroke();
        break;
      }

      case 'stone_arch': {
        // Ancient Aether carved limestone with turquoise rune etching
        ctx.fillStyle = '#75827f';
        roundRect(ctx, -w / 2, -h / 2, w, h, 6);
        ctx.fill();
        ctx.fillStyle = '#9aa8a3';
        ctx.fillRect(-w / 2 + 4, -h / 2 + 3, w - 8, 6);
        // Glowing emerald Aether band
        ctx.fillStyle = '#38f2c2';
        ctx.globalAlpha = 0.65 + 0.25 * Math.sin(elapsed * 3);
        ctx.fillRect(-w / 2 + 12, -2, w - 24, 4);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#3d4745';
        ctx.lineWidth = 2;
        roundRect(ctx, -w / 2, -h / 2, w, h, 6);
        ctx.stroke();
        break;
      }

      case 'aether_wheel': {
        // Motorized stone-and-gold Aether Big Wheel with animated treads!
        ctx.fillStyle = '#3e4749';
        roundRect(ctx, -w / 2, -h / 2, w, h, 5);
        ctx.fill();
        // Animated rotating treads
        const treadShift = ((part.spin || 0) * 14) % 8;
        ctx.fillStyle = '#627073';
        for (let tx = -w / 2 + 2 + treadShift; tx < w / 2 - 2; tx += 8) {
          ctx.fillRect(tx, -h / 2 + 2, 4, h - 4);
        }
        // Gold axle & glowing Aether hub
        ctx.fillStyle = '#d9b44a';
        ctx.fillRect(-6, -h / 2 - 2, 12, h + 4);
        ctx.fillStyle = active ? '#42ffd4' : '#2a6b60';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f2627';
        ctx.lineWidth = 1.6;
        roundRect(ctx, -w / 2, -h / 2, w, h, 5);
        ctx.stroke();
        break;
      }

      case 'aether_fan': {
        // Ornate emerald-and-gold Aether Turbine with rapidly spinning blades!
        // Outer casing (points forward +X, blows air backward -X)
        ctx.fillStyle = '#4b5a59';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Inner turbine chamber
        ctx.fillStyle = '#1f2c2c';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        // Spinning blades
        ctx.save();
        ctx.rotate(part.spin || 0);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = active ? '#49f7cc' : '#6f8784';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(10, -3);
          ctx.lineTo(11, 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Center glowing eye + forward directional chevron
        ctx.fillStyle = active ? '#a8fff0' : '#33524d';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(13, -4);
        ctx.lineTo(13, 4);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'steering_stick': {
        // Iconic Aether Control Stick pedestal with emerald orb & handlebars
        ctx.fillStyle = '#4b5856';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Handlebar crossbar
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(3, -10);
        ctx.lineTo(3, 10);
        ctx.stroke();

        // Glowing Aether crest
        ctx.fillStyle = active ? '#49ffd0' : '#35b89a';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(1.5, -1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'flame_emitter': {
        // Sculpted Aether Dragon Head nozzle pointing +X
        ctx.fillStyle = '#52615e';
        roundRect(ctx, -16, -11, 30, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Dragon snout & glowing ruby eyes
        ctx.fillStyle = '#333d3b';
        ctx.fillRect(10, -7, 8, 14);
        ctx.fillStyle = active ? '#ff6b35' : '#a83c28';
        ctx.beginPath();
        ctx.arc(4, -5, 2.5, 0, Math.PI * 2);
        ctx.arc(4, 5, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Live animated fire cone when active!
        if (active) {
          const flick = 0.85 + 0.3 * Math.sin(elapsed * 26);
          const len = 72 * flick;
          const grad = ctx.createLinearGradient(16, 0, 16 + len, 0);
          grad.addColorStop(0, 'rgba(255, 250, 180, 0.95)');
          grad.addColorStop(0.35, 'rgba(255, 145, 35, 0.85)');
          grad.addColorStop(1, 'rgba(255, 50, 15, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(16, -5);
          ctx.lineTo(16 + len, -22 * flick);
          ctx.lineTo(16 + len * 1.12, 0);
          ctx.lineTo(16 + len, 22 * flick);
          ctx.lineTo(16, 5);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'aether_spring': {
        const bounceScale = 1 + (part.springBounce || 0) * 0.35;
        ctx.scale(bounceScale, bounceScale);
        // Octagonal Aether Spring pad
        ctx.fillStyle = '#475957';
        roundRect(ctx, -17, -17, 34, 34, 8);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Glowing concentric turquoise coil rings
        ctx.strokeStyle = '#3ef5c8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#b5fff0';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'wooden_sail': {
        // Billowing canvas sail with wind sway
        const billow = 7 + Math.sin(elapsed * 4.2) * 3;
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(-3, -h / 2, 6, h);
        ctx.fillStyle = '#f7efe0';
        ctx.beginPath();
        ctx.moveTo(2, -h / 2 + 4);
        ctx.quadraticCurveTo(2 + billow * 2.2, 0, 2, h / 2 - 4);
        ctx.lineTo(2, -h / 2 + 4);
        ctx.fill();
        ctx.strokeStyle = '#c49b5a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // golden crest triangle on sail
        ctx.fillStyle = '#e0b341';
        ctx.beginPath();
        ctx.moveTo(7 + billow * 0.6, 0);
        ctx.lineTo(3 + billow * 0.4, -5);
        ctx.lineTo(3 + billow * 0.4, 5);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'aether_lamp': {
        // Sculpted Aether glowing lantern pedestal
        ctx.fillStyle = '#4a5756';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2;
        ctx.stroke();

        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 5);
        ctx.fillStyle = `rgba(255, 224, 110, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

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

  function drawAssembly(ctx, asm, elapsed, isHeld = false, isHovered = false) {
    ctx.save();
    ctx.translate(asm.x, asm.y);
    ctx.rotate(asm.angle);

    // Ground drop shadow (deeper when lifted by Gravhand!)
    ctx.save();
    ctx.translate(isHeld ? 12 : 4, isHeld ? 18 : 6);
    ctx.fillStyle = isHeld ? 'rgba(8, 22, 18, 0.35)' : 'rgba(10, 20, 14, 0.25)';
    for (const p of asm.parts) {
      const def = PART_DEFS[p.kind];
      if (!def) continue;
      ctx.save();
      ctx.translate(p.lx, p.ly);
      ctx.rotate(p.lrot);
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 6);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Draw base/walkable parts first, then walls/devices, then overhead roofs last
    const ordered = [...asm.parts].sort((a, b) => {
      const da = PART_DEFS[a.kind] || {};
      const db = PART_DEFS[b.kind] || {};
      const pa = da.overhead ? 3 : da.walkable ? 0 : 1;
      const pb = db.overhead ? 3 : db.walkable ? 0 : 1;
      return pa - pb;
    });

    for (const p of ordered) {
      ctx.save();
      ctx.translate(p.lx, p.ly);
      ctx.rotate(p.lrot);
      drawPartVisual(ctx, p, asm, elapsed);
      ctx.restore();
    }

    // Iconic Sky-building glowing emerald Gravhand glue blobs between fused parts!
    for (const j of asm.joints) {
      const mx = (j.ax + j.bx) * 0.5;
      const my = (j.ay + j.by) * 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(42, 232, 165, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(j.ax, j.ay);
      ctx.lineTo(j.bx, j.by);
      ctx.stroke();

      ctx.fillStyle = '#25d997';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9ffdf';
      ctx.beginPath();
      ctx.arc(mx - 1.5, my - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Gravhand / Quickbuild emerald aura outline when held, hovered, or freshly fused!
    if (isHeld || isHovered || asm.spawnGlow > 0) {
      const alpha = isHeld ? 0.85 : isHovered ? 0.5 : Math.min(0.85, asm.spawnGlow);
      ctx.strokeStyle = `rgba(65, 255, 190, ${alpha.toFixed(2)})`;
      ctx.lineWidth = isHeld ? 3 : 2;
      for (const p of asm.parts) {
        const def = PART_DEFS[p.kind];
        if (!def) continue;
        ctx.save();
        ctx.translate(p.lx, p.ly);
        ctx.rotate(p.lrot);
        roundRect(ctx, -def.w / 2 - 3, -def.h / 2 - 3, def.w + 6, def.h + 6, 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  global.SkyreachBuild = {
    PART_DEFS,
    HOTBAR_DEFAULT,
    BLUEPRINTS,
    partWorldPos,
    createSingleAssembly,
    createBlueprintAssembly,
    mergeAssemblies,
    unfuseLastPart,
    recomputeJoints,
    drawPartVisual,
    drawAssembly,
  };
})(window);
