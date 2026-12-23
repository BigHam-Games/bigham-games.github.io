// Aegis Titan: Frontline 2240 - Realistic Weathered Military Robots, Articulated Soldier, Mechs & Structures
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

  function hexPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // Sunlit NW -> shaded SE metallic gradient matching the terrain's sun angle!
  function metalGrad(ctx, r, cTop, cMid, cBot) {
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, cTop);
    if (cBot) {
      g.addColorStop(0.5, cMid);
      g.addColorStop(1, cBot);
    } else {
      g.addColorStop(1, cMid);
    }
    return g;
  }

  // Soft realistic directional cast shadow + tight contact shadow
  function drawGroundedShadow(ctx, rx, ry, ox = 7, oy = 9) {
    const sg = ctx.createRadialGradient(ox, oy, rx * 0.15, ox, oy, rx * 1.15);
    sg.addColorStop(0, 'rgba(6, 10, 12, 0.56)');
    sg.addColorStop(0.65, 'rgba(6, 10, 12, 0.28)');
    sg.addColorStop(1, 'rgba(6, 10, 12, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx * 1.15, ry * 1.05, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Tight contact AO shadow directly underneath
    ctx.fillStyle = 'rgba(4, 8, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(1, 2, rx * 0.78, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw crisp steel rivets at array of [x, y] points
  function drawRivets(ctx, pts) {
    ctx.fillStyle = 'rgba(220, 226, 232, 0.42)';
    for (const [rx, ry] of pts) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMuzzleStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.32;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const BUILD_DEFS = {
    bastion_wall: {
      name: 'Bastion Wall',
      cost: 20,
      hp: 380,
      radius: 26,
      blocksPlayer: true,
      blocksEnemy: true,
      desc: 'Heavy 2.5D beveled titanium barrier with hazard plating',
    },
    shield_gate: {
      name: 'Shield Gate',
      cost: 35,
      hp: 290,
      radius: 26,
      blocksPlayer: false,
      blocksEnemy: true,
      desc: 'Hard-light energy barrier — you walk through, stops war machines!',
    },
    gatling_turret: {
      name: 'Gatling Turret',
      cost: 55,
      hp: 210,
      radius: 24,
      blocksPlayer: true,
      blocksEnemy: true,
      turret: true,
      range: 395,
      fireRate: 0.18,
      damage: 14,
      projSpeed: 820,
      desc: 'Rapid dual rotary autocannon for shredding drones & striders',
    },
    rail_turret: {
      name: 'Railgun Turret',
      cost: 85,
      hp: 230,
      radius: 25,
      blocksPlayer: true,
      blocksEnemy: true,
      turret: true,
      rail: true,
      range: 570,
      fireRate: 1.5,
      damage: 82,
      desc: 'Electromagnetic sniper cannon that pierces tanks & enemy camp cores!',
    },
    tesla_pylon: {
      name: 'Tesla Arc Pylon',
      cost: 75,
      hp: 220,
      radius: 23,
      blocksPlayer: true,
      blocksEnemy: true,
      tesla: true,
      range: 300,
      fireRate: 0.7,
      damage: 26,
      chains: 3,
      desc: 'High-voltage coil that arcs lightning & slows 3+ war machines',
    },
    missile_pod: {
      name: 'Missile Battery',
      cost: 95,
      hp: 220,
      radius: 25,
      blocksPlayer: true,
      blocksEnemy: true,
      missile: true,
      range: 560,
      fireRate: 1.7,
      damage: 54,
      desc: 'Fires twin homing micro-missiles with explosive blast radius',
    },
    repair_bay: {
      name: 'Nano-Repair Bay',
      cost: 65,
      hp: 220,
      radius: 25,
      blocksPlayer: false,
      blocksEnemy: false,
      repair: true,
      range: 255,
      healRate: 28,
      desc: 'Nanite repair beams heal your Exosuit, Mechs & forward turrets',
    },
    fusion_core: {
      name: 'Fusion Generator',
      cost: 80,
      hp: 250,
      radius: 26,
      blocksPlayer: true,
      blocksEnemy: true,
      generator: true,
      scrapPerSec: 5.5,
      desc: 'Produces Alloy Scrap over time to fuel your war effort',
    },
    combat_mech: {
      name: 'Vanguard Mech',
      cost: 150,
      hp: 500,
      radius: 28,
      mech: true,
      desc: 'Deployable heavy Mech (Press E to pilot) — twin cannons + 4x homing rockets!',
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

  const ENEMY_DEFS = {
    drone: {
      name: 'MQ-99 Hunter-Drone',
      hp: 62,
      speed: 158,
      radius: 18,
      range: 290,
      fireRate: 1.0,
      damage: 9,
      scrap: 18,
      score: 60,
      color: '#f43f5e',
    },
    strider: {
      name: 'AT-42 Strider Mech',
      hp: 168,
      speed: 104,
      radius: 25,
      range: 330,
      fireRate: 1.1,
      damage: 14,
      scrap: 36,
      score: 140,
      color: '#fb923c',
    },
    siege_tank: {
      name: 'M-88 Grav-Tank',
      hp: 370,
      speed: 74,
      radius: 32,
      range: 450,
      fireRate: 2.3,
      damage: 28,
      scrap: 70,
      score: 280,
      color: '#c084fc',
    },
    dreadnought: {
      name: 'TITAN-09 Hex-Walker',
      hp: 1380,
      speed: 54,
      radius: 50,
      range: 510,
      fireRate: 0.42,
      damage: 19,
      scrap: 250,
      score: 1200,
      boss: true,
      color: '#ef4444',
    },
  };

  // ---- Realistic Articulated Military Exosuit Soldier ----
  function drawHeroSoldier(ctx, h, elapsed, glowAtlas, drawBloom) {
    for (const ai of h.afterimages) {
      ctx.save();
      ctx.globalAlpha = ai.life * 1.8;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ai.x, ai.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(h.x, h.y);

    // Subtle tactical weapon flashlight cone
    ctx.save();
    ctx.rotate(h.angle);
    const lg = ctx.createLinearGradient(14, 0, 210, 0);
    lg.addColorStop(0, 'rgba(220, 245, 255, 0.16)');
    lg.addColorStop(1, 'rgba(140, 220, 255, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(14, -7);
    ctx.lineTo(210, -64);
    ctx.lineTo(210, 64);
    ctx.lineTo(14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawGroundedShadow(ctx, 16, 13, 5, 7);

    // Lower body: independent combat boots & greaves oriented to travel direction
    const spd = Math.hypot(h.vx, h.vy);
    const stride = spd > 18 ? Math.sin(h.walkCycle) * 8.5 : 0;
    ctx.save();
    ctx.rotate(h.legAngle !== undefined ? h.legAngle : h.angle);
    ctx.fillStyle = '#1b2026';
    roundRect(ctx, -5 + stride, -10.5, 13, 6.2, 2.5);
    ctx.fill();
    roundRect(ctx, -5 - stride, 4.3, 13, 6.2, 2.5);
    ctx.fill();
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(2 + stride, -9.5, 4.5, 4.2);
    ctx.fillRect(2 - stride, 5.3, 4.5, 4.2);
    ctx.restore();

    // Upper body: independently aimed toward mouse
    ctx.save();
    ctx.rotate(h.angle);

    // Weathered graphite Jump-Pack
    ctx.fillStyle = metalGrad(ctx, 14, '#5a636e', '#2d343d', '#14181e');
    roundRect(ctx, -16, -11, 10, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#0c1015';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#11161c';
    ctx.fillRect(-18, -8, 3, 5);
    ctx.fillRect(-18, 3, 3, 5);
    if (spd > 75 || h.dashTimer > 0) {
      const fl = (h.dashTimer > 0 ? 25 : 10) + Math.sin(elapsed * 38) * 3;
      ctx.fillStyle = 'rgba(100, 200, 255, 0.8)';
      ctx.beginPath();
      ctx.moveTo(-18, -8);
      ctx.lineTo(-18 - fl, -5.5);
      ctx.lineTo(-18, -3);
      ctx.moveTo(-18, 3);
      ctx.lineTo(-18 - fl, 5.5);
      ctx.lineTo(-18, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-18, -6.8);
      ctx.lineTo(-18 - fl * 0.5, -5.5);
      ctx.lineTo(-18, -4.2);
      ctx.moveTo(-18, 4.2);
      ctx.lineTo(-18 - fl * 0.5, 5.5);
      ctx.lineTo(-18, 6.8);
      ctx.fill();
    }

    // Military olive-drab & charcoal composite tactical vest
    ctx.fillStyle = metalGrad(ctx, 16, '#647064', '#3d473e', '#1e241f');
    roundRect(ctx, -9, -15.5, 18, 31, 7);
    ctx.fill();
    ctx.strokeStyle = '#0c1014';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Armored shoulder pauldrons + sunlit rim + subtle IFF micro-LED
    ctx.fillStyle = metalGrad(ctx, 12, '#7d8a7e', '#455047');
    roundRect(ctx, -6, -17.5, 13, 8, 4);
    ctx.fill();
    roundRect(ctx, -6, 9.5, 13, 8, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -16.5);
    ctx.lineTo(5, -16.5);
    ctx.stroke();
    ctx.fillStyle = '#38f2ff';
    ctx.fillRect(-2, -15, 3.5, 1.5);
    ctx.fillRect(-2, 13.5, 3.5, 1.5);

    // Articulated arms holding realistic Bullpup Rifle
    const rec = h.recoil * 5.5;
    ctx.strokeStyle = '#3a443c';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -12);
    ctx.lineTo(13 - rec * 0.6, -4);
    ctx.lineTo(18 - rec, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, 12);
    ctx.lineTo(9 - rec * 0.8, 7.5);
    ctx.stroke();
    ctx.fillStyle = '#1f2429';
    ctx.beginPath();
    ctx.arc(18 - rec, 3.2, 3, 0, Math.PI * 2);
    ctx.arc(10 - rec * 0.8, 7.2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Gunmetal bullpup pulse rifle
    ctx.fillStyle = '#232a32';
    roundRect(ctx, 3 - rec, 3, 22, 6, 1.6);
    ctx.fill();
    ctx.fillStyle = '#7e8a96';
    ctx.fillRect(23 - rec, 4.4, 11, 3.2);
    ctx.fillStyle = '#38f2ff';
    ctx.fillRect(15 - rec, 4.8, 7, 1.8);
    ctx.fillStyle = '#3c4550';
    ctx.fillRect(10 - rec, 2.2, 7, 2.2);
    if (h.recoil > 0.45) {
      drawMuzzleStar(ctx, 36 - rec, 6, 9, '#fef08a');
    }

    // Matte composite tactical helmet + realistic curved glass visor
    ctx.fillStyle = metalGrad(ctx, 11, '#7c858c', '#434b52', '#1b2026');
    ctx.beginPath();
    ctx.arc(1, 0, 10.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1015';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,252,240,0.2)';
    ctx.fillRect(-5, -2.5, 9, 3.5);
    ctx.fillStyle = '#145873';
    ctx.beginPath();
    ctx.arc(3.5, 0, 7.1, -0.72, 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(4.8, -1.8, 4.5, -0.65, 0.15);
    ctx.stroke();
    // Tactical comms whip
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2, -9.5);
    ctx.lineTo(-9, -14);
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.cyan, h.x, h.y, 26, 0.14);

    if (h.shieldFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(120, 235, 255, ${(h.shieldFlash * 2.4).toFixed(2)})`;
      ctx.fillStyle = `rgba(56, 210, 255, ${(h.shieldFlash * 0.35).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.translate(h.x, h.y);
      ctx.rotate(elapsed * 2);
      hexPath(ctx, 26);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- Photorealistic Military Vanguard Combat Mech (Weathered Olive-Titanium Armor!) ----
  function drawCombatMech(ctx, mech, elapsed, isPiloted, glowAtlas, drawBloom) {
    ctx.save();
    ctx.translate(mech.x, mech.y);

    if (isPiloted) {
      ctx.save();
      ctx.rotate(mech.angle || 0);
      const lg = ctx.createLinearGradient(20, 0, 260, 0);
      lg.addColorStop(0, 'rgba(225, 248, 255, 0.20)');
      lg.addColorStop(1, 'rgba(130, 220, 255, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(20, -14);
      ctx.lineTo(260, -90);
      ctx.lineTo(260, 90);
      ctx.lineTo(20, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawGroundedShadow(ctx, 32, 26, 8, 11);

    // 1. Lower Chassis: Heavy Hydraulic Biped Walker Legs with Individual Foot Shadows
    const legA = mech.legAngle !== undefined ? mech.legAngle : mech.angle || 0;
    const stride = Math.sin(mech.walkCycle || 0) * 14;
    ctx.save();
    ctx.rotate(legA);
    ctx.fillStyle = '#1b2027';
    roundRect(ctx, -10, -18, 20, 36, 4);
    ctx.fill();

    for (const [side, stOff] of [[-25, stride], [14, -stride]]) {
      // Foot contact shadow
      ctx.fillStyle = 'rgba(4, 8, 10, 0.5)';
      roundRect(ctx, -9 + stOff, side + 2, 27, 11, 3);
      ctx.fill();
      // Heavy gunmetal armored foot pad
      ctx.fillStyle = metalGrad(ctx, 14, '#66717d', '#3a424c', '#1c2128');
      roundRect(ctx, -11 + stOff, side, 26, 11, 3);
      ctx.fill();
      ctx.strokeStyle = '#0c1015';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Chrome hydraulic shin cylinder
      ctx.strokeStyle = '#2b323b';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(0, side > 0 ? 13 : -13);
      ctx.lineTo(2 + stOff, side + 5.5);
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, side > 0 ? 13 : -13);
      ctx.lineTo(2 + stOff, side + 5.5);
      ctx.stroke();
      // Armored knee guard plate
      ctx.fillStyle = '#4c5750';
      ctx.fillRect(6 + stOff, side + 1.5, 6.5, 8);
    }
    ctx.restore();

    // 2. Upper Armored Torso (Weathered Military Olive-Drab & Gunmetal Titanium)
    ctx.save();
    ctx.rotate(mech.angle || 0);

    // Shoulder 6-tube rocket launchers (muted dark steel + red warhead tips)
    for (const py of [-31, 18]) {
      ctx.fillStyle = metalGrad(ctx, 16, '#616b68', '#333b39', '#181d1c');
      roundRect(ctx, -18, py, 22, 13, 3);
      ctx.fill();
      ctx.strokeStyle = '#0c1014';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#11161b';
      ctx.fillRect(1, py + 2, 3, 9);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(2, py + 2.5, 2.5, 3);
      ctx.fillRect(2, py + 7.5, 2.5, 3);
    }

    // Twin Heavy Rotary Autocannons (brushed steel + heat-blued muzzle tips!)
    const rec = (mech.recoil || 0) * 8;
    for (const gy of [-22, 15]) {
      ctx.fillStyle = metalGrad(ctx, 12, '#525b66', '#262c34');
      roundRect(ctx, -4 - rec * 0.4, gy - 1, 18, 9, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#0c1015';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#aeb8c2';
      ctx.fillRect(12 - rec, gy, 27, 2.3);
      ctx.fillRect(12 - rec, gy + 4.4, 27, 2.3);
      ctx.fillStyle = '#525b66';
      ctx.fillRect(12 - rec, gy + 2.3, 27, 2.1);
      // Heat-blued steel muzzle clamp
      ctx.fillStyle = '#475569';
      ctx.fillRect(31 - rec, gy - 0.5, 6, 7.6);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(35 - rec, gy, 3.5, 6.6);
    }
    if (mech.recoil > 0.45) {
      drawMuzzleStar(ctx, 42 - rec, -18.5, 11, '#fde047');
      drawMuzzleStar(ctx, 42 - rec, 18.5, 11, '#fde047');
    }

    // Main Beveled Military Carapace (Olive-Slate Composite Armor — NO cartoon neon border!)
    ctx.fillStyle = metalGrad(ctx, 24, '#6b7a6c', '#3d4941', '#1a211d');
    roundRect(ctx, -21, -20, 42, 40, 9);
    ctx.fill();
    ctx.strokeStyle = '#0b0f13';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Sunlit NW top-bevel catchlight
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, -18.5);
    ctx.lineTo(15, -18.5);
    ctx.stroke();

    // Recessed armor panel lines, vents, rivets & faded amber caution stripes
    ctx.strokeStyle = 'rgba(10, 14, 18, 0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -19);
    ctx.lineTo(-6, 19);
    ctx.moveTo(-20, -6);
    ctx.lineTo(-6, -6);
    ctx.moveTo(-20, 6);
    ctx.lineTo(-6, 6);
    ctx.stroke();
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(-18, -17, 3.5, 9);
    ctx.fillRect(-18, 8, 3.5, 9);
    drawRivets(ctx, [[-14, -14], [-14, 14], [14, -15], [14, 15], [-3, -15], [-3, 15]]);

    // Recessed Armored Glass Cockpit Canopy with subtle sky glare
    ctx.fillStyle = isPiloted ? '#134e6f' : '#1b222a';
    roundRect(ctx, 3, -11, 14, 22, 4.5);
    ctx.fill();
    ctx.strokeStyle = '#0c1015';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (isPiloted) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.fillRect(8, -8, 3, 16);
      const fl = 11 + Math.sin(elapsed * 30) * 3.5;
      ctx.fillStyle = 'rgba(120, 210, 255, 0.78)';
      ctx.beginPath();
      ctx.moveTo(-21, -10);
      ctx.lineTo(-21 - fl, -5.5);
      ctx.lineTo(-21, -1);
      ctx.moveTo(-21, 1);
      ctx.lineTo(-21 - fl, 5.5);
      ctx.lineTo(-21, 10);
      ctx.fill();
    }
    ctx.restore();

    if (isPiloted && glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.cyan, 0, 0, 38, 0.18);

    if (mech.hp < mech.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(-28, -40, 56, 5);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(-28, -40, 56 * Math.max(0, mech.hp / mech.maxHp), 5);
    }
    ctx.restore();
  }

  // ---- Photorealistic Weathered Hostile Military War Machines (Matches Terrain Realism!) ----
  function drawWarMachine(ctx, en, elapsed, glowAtlas, drawBloom) {
    ctx.save();
    ctx.translate(en.x, en.y);

    const zapped = en.slowTimer > 0;
    const hit = en.hurtTimer > 0;

    switch (en.kind) {
      case 'drone': {
        // MQ-99 Matte Carbon-Graphite Military Recon Quad-Rotor!
        // Elevated soft ground shadow (further offset SE because it hovers high!)
        drawGroundedShadow(ctx, 16, 13, 10, 14);

        const hover = Math.sin(elapsed * 8 + en.id) * 2.2;
        ctx.translate(0, hover);

        // Subtle laser designator + pinpoint red dot
        const lx = Math.cos(en.angle) * 145;
        const ly = Math.sin(en.angle) * 145;
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(en.angle);

        // Brushed carbon-fiber X-frame spars
        ctx.strokeStyle = '#272b30';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(14, 14);
        ctx.moveTo(-14, 14);
        ctx.lineTo(14, -14);
        ctx.stroke();

        // 4 Ducted Rotor Shrouds + translucent dark motion-blur blades + brushed hubs
        for (const [rx, ry] of [[-14, -14], [-14, 14], [14, -14], [14, 14]]) {
          ctx.fillStyle = 'rgba(20, 24, 28, 0.28)';
          ctx.beginPath();
          ctx.arc(rx, ry, 8.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3c424a';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          // High-RPM spinning prop blur
          ctx.strokeStyle = 'rgba(180, 190, 200, 0.45)';
          ctx.lineWidth = 1.5;
          const sp = elapsed * 32 + rx;
          ctx.beginPath();
          ctx.moveTo(rx + Math.cos(sp) * 7, ry + Math.sin(sp) * 7);
          ctx.lineTo(rx - Math.cos(sp) * 7, ry - Math.sin(sp) * 7);
          ctx.stroke();
          ctx.fillStyle = '#9ca3af';
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Matte stealth graphite fuselage (realistic military shading, no cartoon neon outline!)
        ctx.fillStyle = hit ? '#f8fafc' : metalGrad(ctx, 14, '#545b64', '#2c3138', '#14171c');
        roundRect(ctx, -13, -8.5, 26, 17, 6);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#0b0e12';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Subtle sunlit ridge & aviation strobe micro-LEDs
        ctx.fillStyle = 'rgba(255,250,235,0.22)';
        ctx.fillRect(-8, -6.5, 14, 2.2);
        const blink = Math.sin(elapsed * 8 + en.id) > 0.3;
        if (blink) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-11, -5, 2.5, 2.5);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(-11, 2.5, 2.5, 2.5);
        }

        // Gimbaled FLIR optical camera sphere
        ctx.fillStyle = '#111418';
        ctx.beginPath();
        ctx.arc(9.5, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(11, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.red, 11, 0, 14, 0.24);
        break;
      }

      case 'strider': {
        // AT-42 Weathered Desert-Ochre & Gunmetal Reverse-Joint Bipedal War Walker!
        drawGroundedShadow(ctx, 25, 21, 7, 10);

        // 1. Independent striding hydraulic legs with individual foot contact shadows
        const stride = Math.sin(en.walkCycle) * 13;
        ctx.save();
        ctx.rotate(en.bodyAngle || en.angle);
        for (const [ly, st] of [[-24, stride], [16, -stride]]) {
          ctx.fillStyle = 'rgba(4, 8, 10, 0.45)';
          roundRect(ctx, -8 + st, ly + 2, 23, 8.5, 3);
          ctx.fill();
          ctx.fillStyle = metalGrad(ctx, 12, '#575c63', '#2d3138');
          roundRect(ctx, -10 + st, ly, 23, 8.5, 3);
          ctx.fill();
          ctx.strokeStyle = '#0d1014';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          // Oil-darkened hydraulic linkage + chrome piston rod
          ctx.strokeStyle = '#9ca3af';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(0, ly > 0 ? 12 : -12);
          ctx.lineTo(2 + st, ly + 4);
          ctx.stroke();
        }
        ctx.restore();

        // 2. Independently rotating weathered armored torso & dual heavy autocannons
        ctx.save();
        ctx.rotate(en.angle);
        for (const gy of [-21, 15]) {
          ctx.fillStyle = '#3a3e45';
          roundRect(ctx, -4, gy - 1, 16, 8, 2);
          ctx.fill();
          ctx.fillStyle = '#8b95a1';
          ctx.fillRect(10, gy + 1, 22, 4.5);
          // Perforated heat-shield muzzle tip
          ctx.fillStyle = '#474c54';
          ctx.fillRect(25, gy + 0.5, 7, 5.5);
        }

        // Weathered charcoal-and-ochre composite military hull
        ctx.fillStyle = hit ? '#f8fafc' : metalGrad(ctx, 20, '#786c5e', '#46413d', '#1c1a1a');
        roundRect(ctx, -18, -17, 36, 34, 7);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#0b0e12';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Sunlit NW bevel highlight + faded crimson enemy squadron stripe
        ctx.strokeStyle = 'rgba(255, 248, 230, 0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-14, -15.5);
        ctx.lineTo(13, -15.5);
        ctx.stroke();
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-12, -16, 6, 32);
        drawRivets(ctx, [[-14, -12], [-14, 12], [3, -12], [3, 12]]);

        // Rear armored radiator exhaust grille
        ctx.fillStyle = '#111316';
        ctx.fillRect(-16, -10, 5, 20);
        ctx.fillStyle = 'rgba(234, 88, 12, 0.65)';
        ctx.fillRect(-15, -8, 2.2, 16);

        // Recessed heavy-armored optical sensor bar (small, menacing, realistic!)
        ctx.fillStyle = '#121417';
        roundRect(ctx, 7, -10, 8, 20, 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(9.5, -7.5, 3.2, 15);
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(10.5, -4, 1.4, 8);
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.red, 11, 0, 16, 0.22);
        ctx.restore();
        break;
      }

      case 'siege_tank': {
        // M-88 Heavy Weathered Steel Composite Main Battle Hover-Tank!
        drawGroundedShadow(ctx, 35, 27, 9, 12);

        ctx.save();
        ctx.rotate(en.bodyAngle || en.angle);

        // Subtle heat-blue/violet anti-grav thruster underglow (grounded, not neon!)
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.blue, -18, 0, 34, 0.24);
        const fl = 9 + Math.sin(elapsed * 26) * 3;
        ctx.fillStyle = 'rgba(130, 185, 255, 0.72)';
        ctx.fillRect(-35 - fl, -16, fl, 8);
        ctx.fillRect(-35 - fl, 8, fl, 8);

        // Heavy sloped gunmetal composite MBT hull
        ctx.fillStyle = hit ? '#f8fafc' : metalGrad(ctx, 36, '#69707a', '#3b414a', '#171a20');
        roundRect(ctx, -35, -25, 70, 50, 7);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Sunlit NW glacis catchlight + muted crimson battalion chevron
        ctx.strokeStyle = 'rgba(255, 250, 236, 0.24)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-30, -23.5);
        ctx.lineTo(28, -23.5);
        ctx.stroke();
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(20, -22, 6, 44);

        // Bolted Explosive Reactive Armor (ERA) bricks along both flanks!
        ctx.fillStyle = '#2d323a';
        ctx.strokeStyle = '#0e1116';
        ctx.lineWidth = 1;
        for (let bx = -24; bx <= 15; bx += 13) {
          ctx.fillRect(bx, -27.5, 11.5, 5.5);
          ctx.strokeRect(bx, -27.5, 11.5, 5.5);
          ctx.fillRect(bx, 22, 11.5, 5.5);
          ctx.strokeRect(bx, 22, 11.5, 5.5);
        }

        // Recessed rear turbine engine grille
        ctx.fillStyle = '#111418';
        ctx.fillRect(-31, -16, 14, 32);
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1.5;
        for (let gy = -12; gy <= 12; gy += 5) {
          ctx.beginPath();
          ctx.moveTo(-30, gy);
          ctx.lineTo(-18, gy);
          ctx.stroke();
        }
        ctx.restore();

        // Independently Rotating Asymmetric Heavy MBT Turret!
        ctx.save();
        ctx.rotate(en.angle);
        // Long rifled main cannon + cylindrical bore evacuator + slotted muzzle brake
        ctx.fillStyle = '#525a64';
        ctx.fillRect(10, -5, 38, 10);
        ctx.fillStyle = '#6c7580';
        roundRect(ctx, 22, -6.5, 11, 13, 3); // bore evacuator
        ctx.fill();
        ctx.fillStyle = '#2b3038';
        ctx.fillRect(45, -7, 8, 14); // heavy muzzle brake
        ctx.fillStyle = '#111418';
        ctx.fillRect(47, -5, 2, 10);

        // Angular sloped composite turret armor
        ctx.fillStyle = hit ? '#f8fafc' : metalGrad(ctx, 22, '#737b86', '#3d434c', '#1c2026');
        ctx.beginPath();
        ctx.moveTo(19, -11);
        ctx.lineTo(19, 11);
        ctx.lineTo(-4, 18);
        ctx.lineTo(-22, 15);
        ctx.lineTo(-22, -15);
        ctx.lineTo(-4, -18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Commander cupola hatch, optical periscope, smoke launchers & radio whip
        ctx.fillStyle = '#262b32';
        ctx.beginPath();
        ctx.arc(-5, -6, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0e1116';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(11, -7.5, 4, 3); // gunner optic sight
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-16, 10);
        ctx.lineTo(-36, 17);
        ctx.stroke();
        drawRivets(ctx, [[12, -8], [12, 8], [-15, -11], [-15, 11]]);
        ctx.restore();
        break;
      }

      case 'dreadnought': {
        // TITAN-09 COLOSSAL 6-LEGGED HEAVY INDUSTRIAL SPIDER-TANK BOSS!
        drawGroundedShadow(ctx, 56, 48, 12, 15);

        ctx.rotate(en.angle);

        // 6 Heavy Articulated Hydraulic Steel Legs with Ground Footpad Shadows!
        const legConfigs = [
          { bx: -24, by: -26, ax: -48, ay: -56, ph: 0 },
          { bx: 0, by: -30, ax: 0, ay: -62, ph: Math.PI },
          { bx: 24, by: -26, ax: 48, ay: -56, ph: 0 },
          { bx: -24, by: 26, ax: -48, ay: 56, ph: Math.PI },
          { bx: 0, by: 30, ax: 0, ay: 62, ph: 0 },
          { bx: 24, by: 26, ax: 48, ay: 56, ph: Math.PI },
        ];
        for (const L of legConfigs) {
          const step = Math.sin(en.walkCycle + L.ph) * 11;
          const fx = L.ax + step;
          const fy = L.ay;
          const kx = (L.bx + fx) * 0.5;
          const ky = (L.by + fy) * 0.5 + (L.by < 0 ? -7 : 7);

          // Ground footpad contact shadow
          ctx.fillStyle = 'rgba(4, 8, 10, 0.55)';
          ctx.beginPath();
          ctx.arc(fx + 3, fy + 4, 8.5, 0, Math.PI * 2);
          ctx.fill();

          // Dark heavy outer armored leg beam
          ctx.strokeStyle = '#181c22';
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(L.bx, L.by);
          ctx.lineTo(kx, ky);
          ctx.lineTo(fx, fy);
          ctx.stroke();

          // Weathered steel upper armor guard
          ctx.strokeStyle = '#525a64';
          ctx.lineWidth = 7.5;
          ctx.beginPath();
          ctx.moveTo(L.bx, L.by);
          ctx.lineTo(kx, ky);
          ctx.lineTo(fx, fy);
          ctx.stroke();

          // Brushed chrome hydraulic actuator rod
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(L.bx, L.by);
          ctx.lineTo(kx, ky);
          ctx.stroke();

          // Heavy bolted knee joint housing
          ctx.fillStyle = '#272c34';
          ctx.beginPath();
          ctx.arc(kx, ky, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.arc(kx, ky, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Twin Armored Side-Sponson 6-Barrel Rotary Cannons
        for (const sy of [-40, 26]) {
          ctx.fillStyle = metalGrad(ctx, 16, '#5c646e', '#262b32');
          roundRect(ctx, -6, sy, 28, 14, 3);
          ctx.fill();
          ctx.strokeStyle = '#0b0e12';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#a3adb8';
          ctx.fillRect(20, sy + 1.5, 36, 3.2);
          ctx.fillRect(20, sy + 5.6, 36, 3.2);
          ctx.fillRect(20, sy + 9.7, 36, 3.2);
          ctx.fillStyle = '#3c424a';
          ctx.fillRect(46, sy + 0.8, 8, 12.4);
        }

        // Colossal Layered Dark-Iron Armor Carapace (weathered gunmetal, bolted plates!)
        ctx.fillStyle = hit ? '#f8fafc' : metalGrad(ctx, 44, '#5e636c', '#2c3038', '#12151a');
        roundRect(ctx, -43, -36, 86, 72, 15);
        ctx.fill();
        ctx.strokeStyle = zapped ? '#38f2ff' : '#0a0d11';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Inner raised upper deck armor plate + weathered crimson squadron stripes
        ctx.fillStyle = metalGrad(ctx, 32, '#4c515a', '#23272e');
        roundRect(ctx, -34, -27, 68, 54, 10);
        ctx.fill();
        ctx.strokeStyle = '#0e1116';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-31, -24, 9, 48);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(20, -24, 5, 12);
        ctx.fillRect(20, 12, 5, 12);
        drawRivets(ctx, [[-37, -30], [-37, 30], [36, -30], [36, 30], [0, -31], [0, 31]]);

        // Heavily Caged Molten Reactor Core Dome (glowing vents through dark steel baffles!)
        const glow = 0.78 + 0.22 * Math.sin(elapsed * 9);
        ctx.fillStyle = '#0e1014';
        ctx.beginPath();
        ctx.arc(-4, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(220, 38, 38, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-4, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffedd5';
        ctx.beginPath();
        ctx.arc(-4, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        // Protective dark steel cage bars over reactor
        ctx.strokeStyle = '#272c34';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(16, 0);
        ctx.moveTo(-4, -20);
        ctx.lineTo(-4, 20);
        ctx.stroke();

        // Forward recessed red scanner array
        ctx.fillStyle = '#0e1116';
        ctx.fillRect(29, -17, 10, 34);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(32, -13, 4, 26);

        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.red, -4, 0, 68, 0.45);
        break;
      }
    }

    ctx.restore();

    if (en.hp < en.maxHp || en.kind === 'dreadnought') {
      const bw = en.kind === 'dreadnought' ? 96 : en.radius * 2;
      const by = en.y - en.radius - 15;
      ctx.fillStyle = 'rgba(0,0,0,0.84)';
      ctx.fillRect(en.x - bw / 2, by, bw, en.kind === 'dreadnought' ? 7 : 4);
      ctx.fillStyle = en.kind === 'dreadnought' ? '#dc2626' : '#f43f5e';
      ctx.fillRect(en.x - bw / 2, by, bw * Math.max(0, en.hp / en.maxHp), en.kind === 'dreadnought' ? 7 : 4);
    }
  }

  // ---- Enemy Camp Stronghold Core & Bunkers (Grounded Industrial Realism) ----
  function drawCampCore(ctx, camp, elapsed, enemyTurrets, glowAtlas, drawBloom) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5);
    const col = camp.conquered ? '#38bdf8' : '#dc2626';

    ctx.save();
    ctx.translate(camp.x, camp.y);

    // Scorched gravel/concrete perimeter apron
    const deckGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, camp.radius);
    deckGrad.addColorStop(0, camp.conquered ? 'rgba(22, 44, 54, 0.72)' : 'rgba(42, 24, 24, 0.72)');
    deckGrad.addColorStop(0.7, 'rgba(26, 28, 30, 0.42)');
    deckGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.arc(0, 0, camp.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = camp.conquered ? 'rgba(56, 189, 248, 0.4)' : 'rgba(220, 38, 38, 0.42)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([28, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, camp.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Armored power conduits feeding camp bunkers
    if (enemyTurrets && !camp.conquered) {
      for (const et of enemyTurrets) {
        if (et.campId !== camp.id) continue;
        const dx = et.x - camp.x;
        const dy = et.y - camp.y;
        ctx.strokeStyle = '#1b1d22';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dx, dy);
        ctx.stroke();
        ctx.strokeStyle = `rgba(220, 50, 60, ${(0.5 + 0.3 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -elapsed * 40;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dx, dy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    drawGroundedShadow(ctx, 72, 66, 9, 12);

    ctx.fillStyle = '#13171e';
    ctx.save();
    ctx.translate(0, 7);
    hexPath(ctx, 70);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = metalGrad(ctx, 70, '#5a636e', '#2d343d', '#14181f');
    hexPath(ctx, 68);
    ctx.fill();
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0c0f14';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(elapsed * (camp.conquered ? 0.7 : 2.0));
    ctx.strokeStyle = '#6c7580';
    ctx.lineWidth = 6.5;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, 17 * (0.9 + 0.12 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -3, 6, 0, Math.PI * 2);
    ctx.fill();

    if (glowAtlas && drawBloom) {
      drawBloom(ctx, camp.conquered ? glowAtlas.cyan : glowAtlas.red, 0, 0, 84, 0.52);
    }

    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(camp.conquered ? `${camp.name} [LIBERATED]` : `${camp.name} · TIER ${camp.tier}`, 1, -55);
    ctx.fillStyle = camp.conquered ? '#7dd3fc' : '#fecaca';
    ctx.fillText(camp.conquered ? `${camp.name} [LIBERATED]` : `${camp.name} · TIER ${camp.tier}`, 0, -56);

    if (!camp.conquered) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(-52, 48, 104, 9);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-52, 48, 104 * Math.max(0, camp.coreHp / camp.coreMaxHp), 9);
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-52, 48, 104, 9);
    }
    ctx.restore();
  }

  function drawEnemyTurret(ctx, et, elapsed, glowAtlas, drawBloom) {
    ctx.save();
    ctx.translate(et.x, et.y);
    drawGroundedShadow(ctx, 25, 22, 6, 9);
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.arc(0, 5, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = metalGrad(ctx, 24, '#5a4e50', '#312b2d', '#161416');
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(et.angle) * 145, Math.sin(et.angle) * 145);
    ctx.stroke();

    ctx.save();
    ctx.rotate(et.angle);
    const rec = (et.recoil || 0) * 6.5;
    ctx.fillStyle = '#8b95a1';
    ctx.fillRect(6 - rec, -10, 27, 5.5);
    ctx.fillRect(6 - rec, 4.5, 27, 5.5);
    ctx.fillStyle = '#3f454e';
    ctx.fillRect(25 - rec, -10.5, 7, 6.5);
    ctx.fillRect(25 - rec, 4, 7, 6.5);
    ctx.fillStyle = et.hurtTimer > 0 ? '#f8fafc' : metalGrad(ctx, 16, '#5c626b', '#2f343c', '#16191e');
    roundRect(ctx, -15, -14, 28, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10, -12, 4, 24);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(5, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    if (et.recoil > 0.4) {
      drawMuzzleStar(ctx, 35 - rec, -7, 8, '#fbbf24');
      drawMuzzleStar(ctx, 35 - rec, 7, 8, '#fbbf24');
    }
    ctx.restore();

    if (et.hp < et.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(-20, 29, 40, 4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-20, 29, 40 * Math.max(0, et.hp / et.maxHp), 4);
    }
    ctx.restore();
  }

  // ---- Realistic Weathered 2.5D Player Base Structures ----
  function drawStructure(ctx, st, elapsed, isHovered, glowAtlas, drawBloom) {
    const def = BUILD_DEFS[st.kind];
    if (!def) return;
    const lv = st.level || 1;
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 5 + st.x * 0.05);

    ctx.save();
    ctx.translate(st.x, st.y);
    drawGroundedShadow(ctx, def.radius + 2, def.radius * 0.9, 6, 9);

    if (st.buildAnim > 0) ctx.globalAlpha = 1 - st.buildAnim * 0.45;

    switch (st.kind) {
      case 'bastion_wall': {
        ctx.fillStyle = '#14181e';
        roundRect(ctx, -25, -19, 50, 50, 7);
        ctx.fill();
        ctx.fillStyle = metalGrad(ctx, 25, '#8a949e', '#4c5560', '#20262e');
        roundRect(ctx, -25, -25, 50, 48, 7);
        ctx.fill();
        ctx.fillStyle = metalGrad(ctx, 18, '#66707a', '#39414a', '#1e242b');
        roundRect(ctx, -18, -19, 36, 36, 4);
        ctx.fill();
        ctx.fillStyle = lv >= 2 ? '#38bdf8' : '#ca8a04';
        ctx.fillRect(-16, -22, 32, 3.5);
        ctx.fillRect(-16, 16, 32, 3.5);
        ctx.strokeStyle = lv >= 3 ? '#38f2ff' : '#0b0e12';
        ctx.lineWidth = 1.8;
        roundRect(ctx, -25, -25, 50, 48, 7);
        ctx.stroke();
        drawRivets(ctx, [[-20, -20], [20, -20], [-20, 17], [20, 17]]);
        break;
      }
      case 'shield_gate': {
        ctx.fillStyle = `rgba(56, 220, 255, ${(0.2 + 0.12 * pulse).toFixed(2)})`;
        roundRect(ctx, -24, -18, 48, 36, 6);
        ctx.fill();
        ctx.strokeStyle = `rgba(165, 240, 255, ${(0.62 + 0.24 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2;
        for (const ly of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(-18, ly);
          ctx.lineTo(18, ly);
          ctx.stroke();
        }
        for (const sx of [-21, 21]) {
          ctx.fillStyle = metalGrad(ctx, 12, '#7d8792', '#303740');
          ctx.fillRect(sx - 4, -23, 8, 44);
          ctx.strokeStyle = '#0b0e12';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx - 4, -23, 8, 44);
          ctx.fillStyle = '#38f2ff';
          ctx.beginPath();
          ctx.arc(sx, -1, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.cyan, 0, 0, 36, 0.28);
        break;
      }
      case 'gatling_turret': {
        ctx.fillStyle = '#14181e';
        ctx.beginPath();
        ctx.arc(0, 5, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = metalGrad(ctx, 24, '#6e7882', '#3a424b', '#181c22');
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.save();
        ctx.rotate(st.angle || 0);
        const rec = (st.recoil || 0) * 6;
        ctx.fillStyle = '#aeb8c2';
        ctx.fillRect(8 - rec, -10.5, 25, 2.5);
        ctx.fillRect(8 - rec, -7, 25, 2.5);
        ctx.fillRect(8 - rec, 4.5, 25, 2.5);
        ctx.fillRect(8 - rec, 8, 25, 2.5);
        ctx.fillStyle = '#47505a';
        ctx.fillRect(26 - rec, -10.8, 4.5, 6.6);
        ctx.fillRect(26 - rec, 4.2, 4.5, 6.6);
        ctx.fillStyle = metalGrad(ctx, 16, '#647064', '#384239', '#191f1a');
        roundRect(ctx, -16, -14, 29, 28, 6);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(6, -3, 5.5, 6);
        if (st.recoil > 0.35) {
          drawMuzzleStar(ctx, 36 - rec, -7.5, 9, '#fde047');
          drawMuzzleStar(ctx, 36 - rec, 7.5, 9, '#fde047');
        }
        ctx.restore();
        break;
      }
      case 'rail_turret': {
        ctx.fillStyle = '#14181e';
        roundRect(ctx, -23, -18, 46, 46, 10);
        ctx.fill();
        ctx.fillStyle = metalGrad(ctx, 24, '#6e7882', '#384049', '#161b21');
        roundRect(ctx, -23, -23, 46, 46, 10);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.save();
        ctx.rotate(st.angle || 0);
        const rec = (st.recoil || 0) * 10;
        ctx.fillStyle = '#8b95a1';
        ctx.fillRect(4 - rec, -9, 38, 4.5);
        ctx.fillRect(4 - rec, 4.5, 38, 4.5);
        ctx.fillStyle = '#334155';
        for (let rx = 10; rx <= 32; rx += 7) ctx.fillRect(rx - rec, -10.5, 3, 21);
        ctx.fillStyle = `rgba(56, 220, 255, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
        ctx.fillRect(6 - rec, -2.5, 32, 5);
        ctx.fillStyle = metalGrad(ctx, 15, '#545e68', '#272e36', '#12161b');
        roundRect(ctx, -18, -14, 27, 28, 6);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.cyan, 0, 0, 30, 0.24);
        break;
      }
      case 'tesla_pylon': {
        ctx.fillStyle = metalGrad(ctx, 22, '#6c7580', '#353d46', '#161a20');
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.strokeStyle = '#92400e'; // real copper coil winding!
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, 0, 6 * (0.9 + 0.16 * pulse), 0, Math.PI * 2);
        ctx.fill();
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.blue, 0, 0, 38, 0.36);
        break;
      }
      case 'missile_pod': {
        ctx.fillStyle = metalGrad(ctx, 23, '#6c7580', '#384049', '#161b21');
        roundRect(ctx, -23, -23, 46, 46, 9);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.save();
        ctx.rotate(st.angle || 0);
        ctx.fillStyle = metalGrad(ctx, 16, '#5c665d', '#313832');
        roundRect(ctx, -17, -16, 34, 32, 6);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        for (const [mx, my] of [[7, -8], [7, 8], [-4, -8], [-4, 8]]) {
          ctx.fillStyle = '#0c1015';
          ctx.beginPath();
          ctx.arc(mx, my, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#c2410c';
          ctx.beginPath();
          ctx.arc(mx + 1, my, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'repair_bay': {
        ctx.fillStyle = 'rgba(20, 48, 38, 0.72)';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.save();
        ctx.rotate(elapsed * 1.4);
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        ctx.fillStyle = '#6ee7b7';
        ctx.fillRect(-10, -3.5, 20, 7);
        ctx.fillRect(-3.5, -10, 7, 20);
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.green, 0, 0, 36, 0.34);
        break;
      }
      case 'fusion_core': {
        ctx.fillStyle = metalGrad(ctx, 24, '#6c7580', '#384049', '#161b21');
        roundRect(ctx, -24, -24, 48, 48, 10);
        ctx.fill();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#0c1015';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.rotate(elapsed * 2.6);
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(16, 0);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, 8 * (0.9 + 0.14 * pulse), 0, Math.PI * 2);
        ctx.fill();
        if (glowAtlas && drawBloom) drawBloom(ctx, glowAtlas.gold, 0, 0, 40, 0.36);
        break;
      }
    }

    if (lv > 1) {
      ctx.fillStyle = lv >= 3 ? '#38f2ff' : '#fbbf24';
      for (let i = 0; i < lv; i++) ctx.fillRect(-9 + i * 7, -32, 5, 3);
    }

    if (st.hp < st.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(-20, 28, 40, 4);
      const pct = Math.max(0, st.hp / st.maxHp);
      ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(-20, 28, 40 * pct, 4);
    }

    if (isHovered) {
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, def.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      if (def.range) {
        ctx.strokeStyle = 'rgba(56, 242, 255, 0.24)';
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

  global.TitanEntities = {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ENEMY_DEFS,
    drawHeroSoldier,
    drawCampCore,
    drawEnemyTurret,
    drawStructure,
    drawCombatMech,
    drawWarMachine,
    drawMuzzleStar,
    roundRect,
  };
})(window);
