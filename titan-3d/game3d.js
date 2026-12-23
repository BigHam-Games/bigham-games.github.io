// Aegis Titan 3D: Frontier 2245 — Main 3D Simulation, Combat, Building, Camera, Minimap & Cooling Loop
(function (global) {
  'use strict';

  const CFG = global.TITAN3D_CONFIG || {};
  const { Mat4, Engine3D } = global.Titan3DEngine;
  const World = global.Titan3DWorld;
  const Models = global.Titan3DModels;
  const { Audio3D } = global.Titan3DAudio;

  const SAVE_KEY = 'bigham_titan_3d_v1';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep01(x, e0, e1) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  class Game3D {
    constructor() {
      this.canvas = document.getElementById('glCanvas');
      this.minimapCanvas = document.getElementById('minimapCanvas');
      this.minimapCtx = this.minimapCanvas.getContext('2d');
      this.audio = new Audio3D();

      try {
        this.engine = new Engine3D(this.canvas);
      } catch (err) {
        const errBox = document.getElementById('webglError');
        if (errBox) {
          errBox.style.display = 'flex';
          errBox.textContent = 'WebGL 3D could not initialize in this browser: ' + err.message;
        }
        throw err;
      }

      // Build and upload 3D terrain & water GPU meshes once
      this.terrainMesh = this.engine.uploadMesh(World.buildTerrainMeshData());
      this.waterMesh = this.engine.uploadMesh(World.buildWaterMeshData());
      this.identityMat = Mat4.create();

      // Cooling & Quality settings
      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.gfxMode = CFG.DEFAULT_GFX_MODE || 'balanced';
      this.paused = false;
      this.freeBuild = !!CFG.FREE_BUILD_DEFAULT;
      this.trackpadMode = false;
      this.mouseLookEnabled = true;
      this.pointerLocked = false;
      this.selectedSlot = 0;
      this.showBuildPreview = true;

      // Rolling Raid Limit: Max 10 raids per 2 minutes (120 seconds)
      this.maxRaidsPerWindow = CFG.MAX_RAIDS_PER_WINDOW || 10;
      this.raidWindowSeconds = CFG.RAID_LIMIT_WINDOW_SECONDS || 120;
      this.raidSpawnTimes = [];

      // Third-person over-the-shoulder 3D camera state
      this.camYaw = 0.0;       // Radians around hero (controlled smoothly by mouse!)
      this.camPitch = 0.34;    // Over-the-shoulder elevation angle (~20 deg)
      this.camDist = 36;       // Crisp third-person follow distance (= / - to zoom)
      this.camEye = [0, 24, 42];
      this.camTarget = [0, 5, 0];

      // Input state
      this.keys = Object.create(null);
      this.mouse = {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.46,
        left: false,
        middle: false,
        lastX: 0,
        lastY: 0,
        hasLast: false,
        inCanvas: false,
      };
      this.aimPoint = { x: 0, y: World.getHeight(0, 0), z: 12, hit: true, onEnemy: false };
      this.buildPoint = { x: 0, y: World.getHeight(0, 0), z: 12, hit: true };

      // Visual effects: dynamic point light, shockwaves, camera shake & biome atmosphere
      this.flashLight = { x: 0, y: 12, z: 0, color: [0.22, 0.9, 1.0], radius: 42, life: 0, maxLife: 0.4 };
      this.shockwaves = [];
      this.camShake = 0;
      this.waterSplashTimer = 0;
      this.wasInWater = false;
      this.ambientParticles = [];
      for (let i = 0; i < 36; i++) {
        this.ambientParticles.push({
          ox: (Math.random() - 0.5) * 140,
          oy: 3 + Math.random() * 28,
          oz: (Math.random() - 0.5) * 140,
          phase: Math.random() * 6.28,
          speed: 0.8 + Math.random() * 1.6,
        });
      }

      // Runtime timing
      this.elapsed = 0;
      this.hudTimer = 0;
      this.fpsCounter = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.toastTimer = 0;
      this.victoryShown = false;

      // Initialize world & entities
      this.initNewWorld();
      this.loadGame();
      this.bakeMinimapBackground();
      this.buildHotbarUI();
      this.bindUI();
      this.bindInput();
      this.resizeCanvas();
      this.updateHUD();
      this.drawMinimap();

      this.toast('Arrow Keys (or WASD) to Move • Move Mouse to change 3D view • Left-Click to Shoot!', 5.8);

      // Start thermally-paced game loop
      this.lastFrameTs = performance.now();
      this.scheduleNextFrame();
    }

    initNewWorld() {
      this.world = World.createWorldData(2245);
      const baseH = World.getHeight(0, 0);
      this.base = {
        x: 0,
        y: baseH,
        z: 0,
        hp: 1200,
        maxHp: 1200,
      };

      const startH = World.getHeight(0, 22);
      this.hero = {
        x: 0,
        y: startH,
        z: 22,
        vy: 0,
        onGround: true,
        yaw: 0,
        legYaw: 0,
        walkPhase: 0,
        moveSpeed: 0,
        sprinting: false,
        hp: CFG.HERO_MAX_HP || 160,
        maxHp: CFG.HERO_MAX_HP || 160,
        shield: CFG.HERO_MAX_SHIELD || 120,
        maxShield: CFG.HERO_MAX_SHIELD || 120,
        shieldDelay: 0,
        fireCd: 0,
        railCd: 0,
        recoil: 0,
        jumpsLeft: 2,
        pilotingMechId: null,
      };

      this.scrap = CFG.STARTING_SCRAP || 360;
      this.wave = 1;
      this.raidTimer = CFG.RAID_INTERVAL_SECONDS || 45;
      this.raidSpawnTimes = [];
      this.autoRaids = CFG.AUTO_RAIDS_DEFAULT !== false;
      this.kills = 0;

      // Starter base perimeter + complimentary 3D Vanguard Mech parked beside the Command Citadel!
      this.structures = [];
      this.mechs = [];
      this.enemies = [];
      this.projectiles = [];
      this.beams = [];
      this.particles = [];
      this.nextId = 1;

      this.spawnStructure('gatling_turret', -22, -16, 0, true);
      this.spawnStructure('gatling_turret', 22, -16, 0, true);
      this.spawnStructure('bastion_wall', -10, -24, 0, true);
      this.spawnStructure('bastion_wall', 10, -24, 0, true);
      this.spawnMech(16, 16);
    }

    spawnStructure(type, x, z, yaw = 0, free = false) {
      const def = Models.BUILD_DEFS[type];
      if (!def) return null;
      if (!free && !this.freeBuild) {
        if (this.scrap < def.cost) {
          this.toast(`Need ${def.cost} Scrap for ${def.name} (press C for Free-Build)!`, 2.6);
          return null;
        }
        this.scrap -= def.cost;
      }
      const st = {
        id: 'st_' + this.nextId++,
        type,
        x,
        y: World.getHeight(x, z),
        z,
        yaw,
        level: 1,
        hp: def.hp,
        maxHp: def.hp,
        fireCd: 0.25,
        healTimer: 0,
      };
      this.structures.push(st);
      return st;
    }

    spawnMech(x, z) {
      const def = Models.BUILD_DEFS.combat_mech;
      const m = {
        id: 'mech_' + this.nextId++,
        x,
        y: World.getHeight(x, z),
        z,
        vy: 0,
        onGround: true,
        jumpsLeft: 2,
        yaw: Math.PI,
        legYaw: Math.PI,
        walkPhase: 0,
        moveSpeed: 0,
        hp: def.hp,
        maxHp: def.hp,
        fireCd: 0,
        missileCd: 0,
        recoil: 0,
      };
      this.mechs.push(m);
      return m;
    }

    spawnEnemy(type, x, z, campId = null) {
      const def = Models.ENEMY_DEFS[type];
      if (!def) return null;
      const gh = World.getHeight(x, z);
      const en = {
        id: 'en_' + this.nextId++,
        type,
        x,
        y: gh + def.hoverY,
        z,
        yaw: Math.random() * Math.PI * 2,
        turretYaw: 0,
        walkPhase: Math.random() * 6.28,
        phase: Math.random() * 6.28,
        hp: def.hp,
        maxHp: def.hp,
        fireCd: 0.5 + Math.random() * 0.8,
        hitFlash: 0,
        campId,
        homeX: x,
        homeZ: z,
      };
      this.enemies.push(en);
      return en;
    }

    // True 3D standable surface height: terrain, bridge, walls, boulders, roofs, starship, turrets & parked mechs!
    getSurfaceHeight(x, z, footY = null, skipEnt = null) {
      if (footY === null) {
        const gh = World.getHeight(x, z);
        const br = this.world && this.world.bridge;
        if (br && Math.abs(x - br.x) < br.width * 0.48 && Math.abs(z - br.z) < br.length * 0.5 + 9) {
          const dz = Math.abs(z - br.z);
          const deckH = dz <= br.length * 0.5
            ? br.y + 0.7
            : lerp(br.y + 0.7, gh, clamp((dz - br.length * 0.5) / 9, 0, 1));
          return Math.max(gh, deckH);
        }
        return gh;
      }
      return World.getSupportHeight(x, z, footY, this.world, this.structures, this.mechs, skipEnt);
    }

    triggerFlash(x, y, z, color, radius = 58, duration = 0.35, shake = 0) {
      this.flashLight.x = x;
      this.flashLight.y = y;
      this.flashLight.z = z;
      this.flashLight.color = color;
      this.flashLight.radius = radius;
      this.flashLight.life = duration;
      this.flashLight.maxLife = duration;
      if (shake > this.camShake) this.camShake = shake;
    }

    spawnShockwave(x, y, z, color, maxRadius = 18, duration = 0.42) {
      if (this.shockwaves.length > 18) return;
      this.shockwaves.push({ x, y: y + 0.5, z, color, maxRadius, life: duration, maxLife: duration });
    }

    getPilotedMech() {
      if (!this.hero.pilotingMechId) return null;
      return this.mechs.find((m) => m.id === this.hero.pilotingMechId) || null;
    }

    getActiveActor() {
      return this.getPilotedMech() || this.hero;
    }

    // ---- Pre-render High-Detail Hillshaded Topographic Military Radar Background ----
    bakeMinimapBackground() {
      const size = this.minimapCanvas.width;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const ctx = off.getContext('2d');
      const img = ctx.createImageData(size, size);
      const d = img.data;
      const sunX = -0.58, sunY = 0.62, sunZ = -0.52;

      for (let py = 0; py < size; py++) {
        const z = ((py / size) - 0.5) * World.WORLD_SIZE;
        for (let px = 0; px < size; px++) {
          const x = ((px / size) - 0.5) * World.WORLD_SIZE;
          const h = World.getHeight(x, z);
          const idx = (py * size + px) * 4;
          if (h <= World.WATER_LEVEL) {
            const depth = clamp((World.WATER_LEVEL - h) / 4.8, 0, 1);
            const shore = 1 - smoothstep01(World.WATER_LEVEL - h, 0, 0.75);
            d[idx] = clamp(lerp(42, 14, depth) + shore * 42, 0, 255);
            d[idx + 1] = clamp(lerp(112, 54, depth) + shore * 46, 0, 255);
            d[idx + 2] = clamp(lerp(136, 78, depth) + shore * 40, 0, 255);
            d[idx + 3] = 255;
          } else {
            const w = World.getBiomeWeights(x, z);
            const n = World.getNormal(x, z);
            // Directional hillshade relief so mountains, ridges & canyon mesas pop crisply!
            const shade = clamp(0.46 + (n[0] * sunX + n[1] * sunY + n[2] * sunZ) * 0.78, 0.32, 1.32);
            // Subtle topographic elevation contour bands every 6 meters
            const contourDist = Math.abs(((h + 100) % 6.0) - 3.0);
            const contour = contourDist < 0.24 ? 0.84 : 1.0;

            let r = (56 * w.highlands + 50 * w.volcanic + 178 * w.tundra + 146 * w.canyon + 48 * w.ruins) * shade * contour;
            let g = (84 * w.highlands + 44 * w.volcanic + 190 * w.tundra + 86 * w.canyon + 78 * w.ruins) * shade * contour;
            let b = (48 * w.highlands + 48 * w.volcanic + 206 * w.tundra + 54 * w.canyon + 56 * w.ruins) * shade * contour;

            // Subtle frontier roads & riverbanks
            const road = World.getRoadFactor ? World.getRoadFactor(x, z) : 0;
            if (road > 0.25) {
              r = lerp(r, 128 * shade, road * 0.45);
              g = lerp(g, 118 * shade, road * 0.45);
              b = lerp(b, 98 * shade, road * 0.45);
            }
            if (h > 25 && w.volcanic < 0.4) {
              const sn = clamp((h - 25) / 11, 0, 1);
              r = lerp(r, 224 * shade, sn);
              g = lerp(g, 232 * shade, sn);
              b = lerp(b, 242 * shade, sn);
            }

            d[idx] = clamp(r, 0, 255);
            d[idx + 1] = clamp(g, 0, 255);
            d[idx + 2] = clamp(b, 0, 255);
            d[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);

      // Draw Tactical River Bridge onto topographic map
      if (this.world.bridge) {
        const br = this.world.bridge;
        const bx = ((br.x / World.WORLD_SIZE) + 0.5) * size;
        const bz = ((br.z / World.WORLD_SIZE) + 0.5) * size;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(bx - 2.2, bz - 6.5, 4.4, 13);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bx - 2.2, bz - 6.5, 4.4, 13);
      }

      // Faint topographic gridlines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      const step = size / 4;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0); ctx.lineTo(i * step, size);
        ctx.moveTo(0, i * step); ctx.lineTo(size, i * step);
        ctx.stroke();
      }

      this.minimapBg = off;
    }

    // ---- UI Setup & Event Bindings ----
    buildHotbarUI() {
      const bar = document.getElementById('hotbar');
      if (!bar) return;
      bar.innerHTML = '';
      Models.HOTBAR_KEYS.forEach((key, idx) => {
        const def = Models.BUILD_DEFS[key];
        const btn = document.createElement('button');
        btn.className = 'slot-btn' + (idx === this.selectedSlot ? ' active' : '');
        btn.dataset.idx = String(idx);
        btn.innerHTML = `<span class="slot-num">${idx + 1}</span><span class="slot-name">${def.short}</span><span class="slot-cost">${def.cost}</span>`;
        btn.title = `${def.name}: ${def.desc} (${def.cost} Scrap)`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectSlot(idx);
        });
        bar.appendChild(btn);
      });
    }

    selectSlot(idx) {
      this.selectedSlot = clamp(idx, 0, Models.HOTBAR_KEYS.length - 1);
      this.showBuildPreview = true;
      document.querySelectorAll('.slot-btn').forEach((el, i) => {
        el.classList.toggle('active', i === this.selectedSlot);
      });
    }

    bindUI() {
      const fpsSel = document.getElementById('fpsSelect');
      if (fpsSel) {
        fpsSel.value = String(this.targetFps);
        fpsSel.addEventListener('change', () => {
          this.targetFps = parseInt(fpsSel.value, 10) || 30;
          this.toast(`FPS limit set to ${this.targetFps} FPS`, 1.8);
        });
      }

      const gfxSel = document.getElementById('gfxSelect');
      if (gfxSel) {
        gfxSel.value = this.gfxMode;
        gfxSel.addEventListener('change', () => {
          this.gfxMode = gfxSel.value;
          this.resizeCanvas();
          this.toast(`Graphics set to ${this.gfxMode.toUpperCase()}`, 1.8);
        });
      }

      const bindClick = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      };

      bindClick('pauseBtn', () => this.togglePause());
      bindClick('soundBtn', () => {
        this.audio.muted = !this.audio.muted;
        const el = document.getElementById('soundBtn');
        if (el) el.textContent = this.audio.muted ? 'SFX: Off' : 'SFX: On';
      });
      bindClick('freeBuildBtn', () => this.toggleFreeBuild());
      bindClick('trackpadBtn', () => this.toggleTrackpadMode());
      bindClick('mouseLookBtn', () => this.toggleMouseLook());
      bindClick('autoRaidBtn', () => this.toggleAutoRaids());
      bindClick('raidBtn', () => this.launchRaidWave(true));
      bindClick('outpostBtn', () => this.deployForwardOutpost());
      bindClick('upgradeBtn', () => this.upgradeOrRepairAtCursor());
      bindClick('salvageBtn', () => this.salvageAtCursor());
      bindClick('helpBtn', () => this.toggleHelp(true));
      bindClick('closeHelpBtn', () => this.toggleHelp(false));
      bindClick('saveBtn', () => {
        this.saveGame();
        this.toast('3D Frontier Progress Saved!', 2.2);
      });
      bindClick('resetBtn', () => {
        if (confirm('Start a fresh 3D frontier world? Current base & camps will reset.')) {
          localStorage.removeItem(SAVE_KEY);
          this.victoryShown = false;
          this.initNewWorld();
          this.toast('Fresh 3D Frontier deployed!', 2.4);
        }
      });
      bindClick('continueBtn', () => {
        const m = document.getElementById('victoryModal');
        if (m) m.style.display = 'none';
        this.paused = false;
      });
      bindClick('restartBtn', () => {
        localStorage.removeItem(SAVE_KEY);
        const m = document.getElementById('victoryModal');
        if (m) m.style.display = 'none';
        this.victoryShown = false;
        this.paused = false;
        this.initNewWorld();
      });

      window.addEventListener('resize', () => this.resizeCanvas());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && !this.paused) {
          this.paused = true;
          this.updatePauseBtn();
        }
      });
    }

    bindInput() {
      // Track Pointer Lock changes for seamless third-person Mouse-Look angling + shooting!
      const syncCrosshair = () => {
        const ch = document.getElementById('crosshair');
        if (ch) ch.style.display = this.mouseLookEnabled ? 'block' : 'none';
        const hint = document.getElementById('lockBanner');
        if (hint) hint.style.display = (!this.pointerLocked && this.mouseLookEnabled && !this.paused) ? 'block' : 'none';
      };
      syncCrosshair();

      document.addEventListener('pointerlockchange', () => {
        this.pointerLocked = document.pointerLockElement === this.canvas;
        syncCrosshair();
        if (!this.pointerLocked) {
          this.mouse.left = false;
          this.mouse.hasLast = false;
        }
      });

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
        const k = e.key.toLowerCase();
        const code = e.code;
        if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
          e.preventDefault();
        }
        this.keys[k] = true;

        if (k === 'p') {
          this.togglePause();
          return;
        }
        if (k === 'i' || k === 'h') {
          const modal = document.getElementById('helpModal');
          this.toggleHelp(!modal || modal.style.display === 'none');
          return;
        }
        if (k === 'escape') {
          this.toggleHelp(false);
          return;
        }
        if (k === 'v') {
          this.toggleMouseLook();
          return;
        }
        if (this.paused) return;

        if (k >= '1' && k <= '6') {
          this.selectSlot(parseInt(k, 10) - 1);
        } else if (k === ' ') {
          e.preventDefault();
          if (!e.repeat) this.triggerJump();
        } else if (k === 'q') {
          this.fireSpecial();
        } else if (k === 'f') {
          e.preventDefault();
          this.placeSelectedAtCursor();
        } else if (k === 'u') {
          this.upgradeOrRepairAtCursor();
        } else if (k === 'b' || code === 'Tab') {
          e.preventDefault();
          this.deployForwardOutpost();
        } else if (k === 'x' || code === 'Delete' || code === 'Backspace') {
          this.salvageAtCursor();
        } else if (k === 'e') {
          this.interactNearest();
        } else if (k === 'c') {
          this.toggleFreeBuild();
        } else if (k === 'm') {
          this.toggleTrackpadMode();
        } else if (k === 'n') {
          this.launchRaidWave(true);
        } else if (code === 'Equal' || code === 'NumpadAdd') {
          this.camDist = clamp(this.camDist - 5, 18, 96);
        } else if (code === 'Minus' || code === 'NumpadSubtract') {
          this.camDist = clamp(this.camDist + 5, 18, 96);
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = Object.create(null);
        this.mouse.left = false;
        this.mouse.middle = false;
      });

      this.canvas.addEventListener('mouseenter', (e) => {
        this.mouse.inCanvas = true;
        this.mouse.lastX = e.clientX;
        this.mouse.lastY = e.clientY;
        this.mouse.hasLast = true;
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.mouse.inCanvas = false;
        this.mouse.hasLast = false;
      });

      // Mouse changes 3D view smoothly (both in Pointer-Lock AND immediately on hover over canvas!)
      document.addEventListener('mousemove', (e) => {
        if (this.paused) return;
        const sens = CFG.MOUSE_SENSITIVITY || 0.0032;

        if (this.pointerLocked) {
          const mx = clamp(e.movementX || 0, -140, 140);
          const my = clamp(e.movementY || 0, -140, 140);
          this.camYaw -= mx * sens;
          this.camPitch = clamp(this.camPitch + my * sens * 0.82, 0.04, 1.15);
          return;
        }

        const dx = this.mouse.hasLast ? (e.clientX - this.mouse.lastX) : 0;
        const dy = this.mouse.hasLast ? (e.clientY - this.mouse.lastY) : 0;
        this.mouse.lastX = e.clientX;
        this.mouse.lastY = e.clientY;
        this.mouse.hasLast = true;
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;

        if ((this.mouseLookEnabled && e.target === this.canvas) || this.mouse.middle || (e.altKey && this.mouse.left)) {
          this.camYaw -= clamp(dx, -90, 90) * sens * 1.45;
          this.camPitch = clamp(this.camPitch + clamp(dy, -90, 90) * sens * 1.1, 0.04, 1.15);
        }
      });

      this.canvas.addEventListener('mousedown', (e) => {
        this.audio.ensure();
        this.mouse.lastX = e.clientX;
        this.mouse.lastY = e.clientY;
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;

        if (this.paused) return;

        // Clicking the 3D viewport engages seamless Pointer-Lock Mouse-Look (unless Free-Cursor mode is chosen)
        if (this.mouseLookEnabled && !this.pointerLocked && this.canvas.requestPointerLock) {
          try {
            this.canvas.requestPointerLock();
          } catch (err) {
            // Ignore pointer lock rejection
          }
        }

        if (e.button === 1) {
          e.preventDefault();
          this.mouse.middle = true;
          return;
        }
        if (e.button === 2) {
          e.preventDefault();
          this.placeSelectedAtCursor();
          return;
        }
        if (e.button === 0) {
          if (e.altKey && !this.pointerLocked) {
            this.mouse.left = true;
            return;
          }
          if (this.trackpadMode) {
            this.placeSelectedAtCursor();
            return;
          }
          this.mouse.left = true;
          this.firePrimary();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.left = false;
        if (e.button === 1) this.mouse.middle = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Match 2D game: Mouse Wheel cycles build hotbar slots (Ctrl+Wheel zooms 3D camera!)
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.ctrlKey || e.shiftKey) {
          this.camDist = clamp(this.camDist + Math.sign(e.deltaY) * 5, 18, 96);
        } else {
          const count = Models.HOTBAR_KEYS.length;
          const next = (this.selectedSlot + (e.deltaY > 0 ? 1 : -1) + count) % count;
          this.selectSlot(next);
        }
      }, { passive: false });
    }

    resizeCanvas() {
      const dpr = window.devicePixelRatio || 1;
      let scale = 1.0;
      if (this.gfxMode === 'eco') scale = 0.72;
      else if (this.gfxMode === 'balanced') scale = 1.0;
      else scale = Math.min(dpr, 1.5);

      const w = Math.max(320, Math.floor(window.innerWidth * scale));
      const h = Math.max(240, Math.floor(window.innerHeight * scale));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    togglePause() {
      this.paused = !this.paused;
      if (this.paused && document.pointerLockElement === this.canvas && document.exitPointerLock) {
        document.exitPointerLock();
      }
      this.updatePauseBtn();
    }

    updatePauseBtn() {
      const btn = document.getElementById('pauseBtn');
      if (btn) btn.textContent = this.paused ? 'Resume (P)' : 'Pause (P)';
    }

    toggleFreeBuild() {
      this.freeBuild = !this.freeBuild;
      const btn = document.getElementById('freeBuildBtn');
      if (btn) btn.classList.toggle('active-toggle', this.freeBuild);
      this.toast(this.freeBuild ? 'Free-Build Sandbox ON (0 Scrap cost!)' : 'Free-Build Sandbox OFF', 2.2);
      this.updateHUD();
    }

    toggleTrackpadMode() {
      this.trackpadMode = !this.trackpadMode;
      if (this.trackpadMode) this.showBuildPreview = true;
      const btn = document.getElementById('trackpadBtn');
      if (btn) {
        btn.classList.toggle('active-toggle', this.trackpadMode);
        btn.textContent = this.trackpadMode ? 'Left-Click: Build (M)' : 'Left-Click: Fire (M)';
      }
      this.toast(
        this.trackpadMode
          ? 'Left-Click now BUILDS selected structure (matches 2D Trackpad Mode!)'
          : 'Left-Click now FIRES weapons (Right-Click / F to build)',
        2.8
      );
    }

    toggleMouseLook() {
      this.mouseLookEnabled = !this.mouseLookEnabled;
      const btn = document.getElementById('mouseLookBtn');
      if (btn) {
        btn.classList.toggle('active-toggle', this.mouseLookEnabled);
        btn.textContent = this.mouseLookEnabled ? 'Mouse Aim: Lock (V)' : 'Mouse Aim: Free (V)';
      }
      if (!this.mouseLookEnabled && document.pointerLockElement === this.canvas && document.exitPointerLock) {
        document.exitPointerLock();
      }
      const ch = document.getElementById('crosshair');
      if (ch) ch.style.display = this.mouseLookEnabled ? 'block' : 'none';
      const hint = document.getElementById('lockBanner');
      if (hint) hint.style.display = (!this.pointerLocked && this.mouseLookEnabled && !this.paused) ? 'block' : 'none';
      this.toast(
        this.mouseLookEnabled
          ? 'Mouse-Look ON: Click viewport to angle 3D camera & shoot with mouse!'
          : 'Free-Cursor Mode: Use Arrows or Alt+Drag to turn camera',
        2.8
      );
    }

    toggleAutoRaids() {
      this.autoRaids = !this.autoRaids;
      const btn = document.getElementById('autoRaidBtn');
      if (btn) {
        btn.classList.toggle('active-toggle', this.autoRaids);
        btn.textContent = this.autoRaids ? 'Auto-Raids: On' : 'Auto-Raids: Off';
      }
      this.toast(this.autoRaids ? 'Enemy Camp Auto-Raids: ACTIVE' : 'Enemy Camp Auto-Raids: PAUSED (Explore & Build freely)', 2.4);
      this.updateHUD();
    }

    toggleHelp(show) {
      const m = document.getElementById('helpModal');
      if (m) m.style.display = show ? 'flex' : 'none';
      if (show && document.pointerLockElement === this.canvas && document.exitPointerLock) {
        document.exitPointerLock();
      }
    }

    toast(msg, dur = 2.6) {
      const box = document.getElementById('toastBox');
      if (!box) return;
      box.textContent = msg;
      box.style.opacity = '1';
      this.toastTimer = dur;
    }

    // ---- Player Actions ----
    triggerJump() {
      // Forward camera-relative jet-dash burst (matches 2D Space Dash + 3D Jetpack Jump!)
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      let dx = 0, dz = 0;
      if (this.keys['arrowup'] || this.keys['w']) { dx += fwdX; dz += fwdZ; }
      if (this.keys['arrowdown'] || this.keys['s']) { dx -= fwdX; dz -= fwdZ; }
      if (this.keys['arrowright'] || this.keys['d']) { dx += rightX; dz += rightZ; }
      if (this.keys['arrowleft'] || this.keys['a']) { dx -= rightX; dz -= rightZ; }
      const dLen = Math.hypot(dx, dz);
      if (dLen > 0.01) { dx /= dLen; dz /= dLen; } else { dx = fwdX; dz = fwdZ; }

      const mech = this.getPilotedMech();
      if (mech) {
        const inWater = mech.y < World.WATER_LEVEL - 0.15;
        if (mech.jumpsLeft === undefined) mech.jumpsLeft = 2;
        if (mech.onGround || inWater || mech.jumpsLeft > 0) {
          mech.vy = (CFG.HERO_JUMP_FORCE || 28) * 1.12;
          mech.x += dx * 6.5;
          mech.z += dz * 6.5;
          mech.onGround = false;
          if (!inWater) mech.jumpsLeft = Math.max(0, mech.jumpsLeft - 1);
          this.audio.jetpack();
          this.spawnBurst(mech.x, mech.y + 2.0, mech.z, inWater ? [0.75, 0.92, 0.98] : [0.3, 0.9, 1.0], 12, 16);
        }
        return;
      }
      const heroInWater = this.hero.y < World.WATER_LEVEL - 0.1;
      if (this.hero.jumpsLeft > 0 || heroInWater) {
        // Strong vertical jet-boost so single jump clears walls/rocks & double-jump reaches roofs/spires!
        this.hero.vy = heroInWater ? 26 : (CFG.HERO_JUMP_FORCE || 28) * 1.16;
        this.hero.x += dx * (heroInWater ? 6.0 : 5.5);
        this.hero.z += dz * (heroInWater ? 6.0 : 5.5);
        this.hero.onGround = false;
        if (!heroInWater) this.hero.jumpsLeft--;
        this.audio.jetpack();
        this.spawnBurst(this.hero.x, this.hero.y + 1.2, this.hero.z, heroInWater ? [0.78, 0.94, 1.0] : [0.3, 0.9, 1.0], 9, 13);
      }
    }

    canPlaceAt(x, z, radius) {
      const gh = World.getHeight(x, z);
      if (gh < World.WATER_LEVEL + 0.25) return false;
      if (Math.hypot(x, z) < 15) return false;
      for (const c of this.world.camps) {
        if (!c.cleared && Math.hypot(x - c.x, z - c.z) < 26) return false;
      }
      for (const st of this.structures) {
        const sr = (Models.BUILD_DEFS[st.type] || { radius: 4 }).radius;
        if (Math.hypot(x - st.x, z - st.z) < radius + sr - 0.8) return false;
      }
      for (const b of this.world.boulders) {
        if (Math.hypot(x - b.x, z - b.z) < radius + b.radius * 0.8) return false;
      }
      for (const t of this.world.trees) {
        if (Math.hypot(x - t.x, z - t.z) < radius + 1.2 * t.scale) return false;
      }
      return true;
    }

    placeSelectedAtCursor() {
      this.showBuildPreview = true;
      const type = Models.HOTBAR_KEYS[this.selectedSlot];
      const def = Models.BUILD_DEFS[type];
      if (!def) return;
      const px = this.buildPoint.x;
      const pz = this.buildPoint.z;

      if (!this.canPlaceAt(px, pz, def.radius)) {
        this.toast('Cannot build here (water, base pad, or blocked).', 1.8);
        return;
      }
      if (!this.freeBuild && this.scrap < def.cost) {
        this.toast(`Need ${def.cost} Scrap for ${def.name}!`, 2.0);
        return;
      }

      if (def.isMech) {
        if (!this.freeBuild) this.scrap -= def.cost;
        this.spawnMech(px, pz);
        this.audio.build();
        const py = World.getHeight(px, pz);
        this.spawnBurst(px, py + 3, pz, [0.25, 0.9, 1.0], 14, 16);
        this.spawnShockwave(px, py, pz, [0.25, 0.92, 1.0], 16, 0.45);
        this.triggerFlash(px, py + 5, pz, [0.25, 0.92, 1.0], 48, 0.35, 0.4);
        this.toast('3D Vanguard Mech deployed! Walk near it and press E to pilot.', 3.2);
      } else {
        const actor = this.getActiveActor();
        const yaw = Math.atan2(px - actor.x, pz - actor.z);
        this.spawnStructure(type, px, pz, yaw, false);
        this.audio.build();
        const py = World.getHeight(px, pz);
        this.spawnBurst(px, py + 2, pz, [0.25, 0.9, 1.0], 10, 12);
        this.spawnShockwave(px, py, pz, [0.25, 0.92, 1.0], 11, 0.32);
      }
      this.updateHUD();
    }

    upgradeOrRepairAtCursor() {
      const px = this.buildPoint.x;
      const pz = this.buildPoint.z;
      let best = null;
      let bestD = 18;
      for (const st of this.structures) {
        const d = Math.hypot(st.x - px, st.z - pz);
        if (d < bestD) {
          bestD = d;
          best = st;
        }
      }
      if (!best) {
        this.toast('Aim at one of your structures and press U to repair or upgrade.', 2.0);
        return;
      }
      const def = Models.BUILD_DEFS[best.type] || { name: 'Structure', cost: 40, hp: 250 };
      if (best.hp < best.maxHp * 0.98) {
        const repCost = this.freeBuild ? 0 : Math.max(5, Math.round(def.cost * 0.25));
        if (this.scrap < repCost) {
          this.toast(`Need ${repCost} Scrap to repair ${def.name}.`, 1.8);
          return;
        }
        this.scrap -= repCost;
        best.hp = best.maxHp;
        this.audio.build();
        this.spawnShockwave(best.x, best.y, best.z, [0.22, 0.94, 0.55], 10, 0.3);
        this.toast(`Repaired ${def.name} to full HP!`, 1.8);
        this.updateHUD();
        return;
      }
      const lvl = best.level || 1;
      if (lvl >= 3) {
        this.toast(`${def.name} is already MAX Level 3!`, 1.8);
        return;
      }
      const upCost = this.freeBuild ? 0 : Math.round(def.cost * 0.65 * lvl);
      if (this.scrap < upCost) {
        this.toast(`Need ${upCost} Scrap to upgrade ${def.name} to Lv.${lvl + 1}.`, 2.0);
        return;
      }
      this.scrap -= upCost;
      best.level = lvl + 1;
      best.maxHp = Math.round(def.hp * (1 + (best.level - 1) * 0.45));
      best.hp = best.maxHp;
      this.audio.build();
      this.spawnShockwave(best.x, best.y, best.z, [0.22, 0.94, 1.0], 13, 0.35);
      this.toast(`Upgraded ${def.name} to Level ${best.level}! (+45% HP & +25% Firepower)`, 2.4);
      this.updateHUD();
    }

    deployForwardOutpost() {
      const cost = 125;
      if (!this.freeBuild && this.scrap < cost) {
        this.toast(`Forward Outpost costs ${cost} Scrap (or press C for Free-Build)!`, 2.4);
        return;
      }
      const cx = this.buildPoint.x;
      const cz = this.buildPoint.z;
      if (!this.canPlaceAt(cx, cz, 5)) {
        this.toast('Pick clear ground to deploy a 3D Forward Outpost.', 2.0);
        return;
      }
      if (!this.freeBuild) this.scrap -= cost;
      const actor = this.getActiveActor();
      const yaw = Math.atan2(cx - actor.x, cz - actor.z);
      this.spawnStructure('repair_bay', cx, cz, yaw, true);
      this.spawnStructure('gatling_turret', cx + Math.cos(yaw) * 10, cz - Math.sin(yaw) * 10, yaw, true);
      this.spawnStructure('bastion_wall', cx + Math.sin(yaw) * 9, cz + Math.cos(yaw) * 9, yaw, true);
      this.spawnStructure('bastion_wall', cx - Math.cos(yaw) * 10, cz + Math.sin(yaw) * 10, yaw, true);
      this.audio.build();
      this.spawnBurst(cx, World.getHeight(cx, cz) + 4, cz, [0.25, 0.95, 0.6], 18, 22);
      this.toast('3D Forward Firebase deployed!', 2.6);
      this.updateHUD();
    }

    salvageAtCursor() {
      const px = this.buildPoint.x;
      const pz = this.buildPoint.z;
      let bestIdx = -1;
      let bestD = 16;
      for (let i = 0; i < this.structures.length; i++) {
        const d = Math.hypot(this.structures[i].x - px, this.structures[i].z - pz);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const st = this.structures.splice(bestIdx, 1)[0];
        const refund = Math.round(((Models.BUILD_DEFS[st.type] || { cost: 20 }).cost) * 0.75);
        this.scrap += refund;
        this.audio.build();
        this.spawnBurst(st.x, st.y + 2, st.z, [1.0, 0.75, 0.25], 10, 12);
        this.toast(`Salvaged for +${refund} Scrap`, 1.8);
        this.updateHUD();
        return;
      }
      this.toast('Point mouse at one of your structures and press X to salvage.', 2.0);
    }

    interactNearest() {
      // If currently piloting a Vanguard Mech, eject!
      const piloted = this.getPilotedMech();
      if (piloted) {
        this.hero.pilotingMechId = null;
        this.hero.x = piloted.x + Math.cos(piloted.yaw) * 6.5;
        this.hero.z = piloted.z - Math.sin(piloted.yaw) * 6.5;
        this.hero.y = World.getHeight(this.hero.x, this.hero.z);
        this.hero.vy = 10;
        this.hero.onGround = false;
        this.audio.jetpack();
        this.toast('Exited Vanguard Mech (Exosuit active)', 2.0);
        this.updateHUD();
        return;
      }

      // Check Orbital Supply Drops first
      for (const sd of this.world.supplyDrops) {
        if (!sd.claimed && Math.hypot(this.hero.x - sd.x, this.hero.z - sd.z) < 16) {
          sd.claimed = true;
          this.scrap += sd.scrap;
          this.hero.hp = this.hero.maxHp;
          this.hero.shield = this.hero.maxShield;
          this.audio.campWin();
          this.spawnBurst(sd.x, sd.y + 4, sd.z, [1.0, 0.75, 0.2], 22, 22);
          this.toast(`Orbital Supply Drop claimed! +${sd.scrap} Scrap & Full Suit Restore`, 3.2);
          this.updateHUD();
          return;
        }
      }

      // Check nearby Vanguard Combat Mechs
      let best = null;
      let bestD = 16;
      for (const m of this.mechs) {
        const d = Math.hypot(this.hero.x - m.x, this.hero.z - m.z);
        if (d < bestD) {
          bestD = d;
          best = m;
        }
      }
      if (best) {
        this.hero.pilotingMechId = best.id;
        this.audio.build();
        this.toast('Piloting 3D Vanguard Mech! Left-Click: Dual Autocannons | Q: 4× Homing Missiles | E: Exit', 3.6);
        this.updateHUD();
        return;
      }

      this.toast('Walk closer to a Vanguard Mech or amber Supply Drop and press E.', 2.2);
    }

    firePrimary() {
      this.showBuildPreview = false;
      const mech = this.getPilotedMech();
      if (mech) {
        if (mech.fireCd > 0) return;
        mech.fireCd = 0.14;
        mech.recoil = 0.65;
        this.audio.turret();
        const tx = this.aimPoint.x;
        const ty = this.aimPoint.onEnemy ? this.aimPoint.y : this.aimPoint.y + 1.8;
        const tz = this.aimPoint.z;
        for (const side of [1, -1]) {
          const sx = mech.x + Math.cos(mech.yaw) * side * 3.15 + Math.sin(mech.yaw) * 4.8;
          const sy = mech.y + 6.2;
          const sz = mech.z - Math.sin(mech.yaw) * side * 3.15 + Math.cos(mech.yaw) * 4.8;
          this.spawnProjectile(sx, sy, sz, tx, ty, tz, 175, 22, 'player', [0.35, 0.92, 1.0], 0.55);
        }
        return;
      }

      if (this.hero.fireCd > 0) return;
      this.hero.fireCd = CFG.RIFLE_FIRE_RATE || 0.14;
      this.hero.recoil = 0.42;
      this.audio.plasma();

      const sx = this.hero.x - Math.cos(this.hero.yaw) * 0.78 + Math.sin(this.hero.yaw) * 3.2;
      const sy = this.hero.y + 3.35;
      const sz = this.hero.z + Math.sin(this.hero.yaw) * 0.78 + Math.cos(this.hero.yaw) * 3.2;
      const tx = this.aimPoint.x;
      const ty = this.aimPoint.onEnemy ? this.aimPoint.y : this.aimPoint.y + 1.8;
      const tz = this.aimPoint.z;
      this.spawnProjectile(sx, sy, sz, tx, ty, tz, 165, CFG.RIFLE_DAMAGE || 20, 'player', [0.22, 0.95, 1.0], 0.45);
    }

    fireSpecial() {
      this.showBuildPreview = false;
      const mech = this.getPilotedMech();
      if (mech) {
        if (mech.missileCd > 0) {
          this.toast(`Missiles recharging (${mech.missileCd.toFixed(1)}s)`, 1.2);
          return;
        }
        mech.missileCd = 4.2;
        this.audio.missile();
        for (let i = 0; i < 4; i++) {
          const side = i % 2 === 0 ? 1 : -1;
          const sx = mech.x + Math.cos(mech.yaw) * side * 2.4;
          const sy = mech.y + 9.2;
          const sz = mech.z - Math.sin(mech.yaw) * side * 2.4;
          const spreadX = (Math.random() - 0.5) * 14;
          const spreadZ = (Math.random() - 0.5) * 14;
          this.spawnProjectile(sx, sy, sz, this.aimPoint.x + spreadX, this.aimPoint.y + 2.5, this.aimPoint.z + spreadZ, 95, 58, 'player', [1.0, 0.65, 0.18], 0.85, true);
        }
        return;
      }

      if (this.hero.railCd > 0) {
        this.toast(`Railgun charging (${this.hero.railCd.toFixed(1)}s)`, 1.2);
        return;
      }
      this.hero.railCd = 3.2;
      this.hero.recoil = 0.85;
      this.audio.railgun();

      const sx = this.hero.x + Math.sin(this.hero.yaw) * 2.6;
      const sy = this.hero.y + 3.4;
      const sz = this.hero.z + Math.cos(this.hero.yaw) * 2.6;
      const dx = this.aimPoint.x - sx;
      const dy = (this.aimPoint.onEnemy ? this.aimPoint.y : this.aimPoint.y + 1.8) - sy;
      const dz = this.aimPoint.z - sz;
      const len = Math.hypot(dx, dy, dz) || 1;
      const ux = dx / len, uy = dy / len, uz = dz / len;
      const range = 195;
      const ex = sx + ux * range;
      const ey = sy + uy * range;
      const ez = sz + uz * range;

      this.beams.push({ x1: sx, y1: sy, z1: sz, x2: ex, y2: ey, z2: ez, color: [0.35, 0.96, 1.0], thickness: 0.72, life: 0.28, maxLife: 0.28 });
      this.triggerFlash(sx, sy + 1.5, sz, [0.3, 0.95, 1.0], 55, 0.28, 0.65);
      this.spawnShockwave(sx, this.hero.y, sz, [0.35, 0.96, 1.0], 12, 0.3);

      // Pierce all enemies, enemy turrets, and camp cores along the 3D railgun line!
      const dmg = CFG.RAILGUN_DAMAGE || 105;
      const hitLine = (tx, ty, tz, rad) => {
        const vx = tx - sx, vy = ty - sy, vz = tz - sz;
        const proj = vx * ux + vy * uy + vz * uz;
        if (proj < 0 || proj > range) return false;
        const cx = sx + ux * proj - tx;
        const cy = sy + uy * proj - ty;
        const cz = sz + uz * proj - tz;
        return cx * cx + cy * cy + cz * cz <= rad * rad;
      };

      for (const en of this.enemies) {
        const def = Models.ENEMY_DEFS[en.type];
        if (hitLine(en.x, en.y + 3.0, en.z, def.radius + 3.0)) {
          this.damageEnemy(en, dmg);
        }
      }
      for (const camp of this.world.camps) {
        if (camp.cleared) continue;
        if (hitLine(camp.x, camp.y + 7.5, camp.z, 9.5)) {
          this.damageCampCore(camp, dmg);
        }
        for (const et of camp.turrets) {
          if (et.alive && hitLine(et.x, et.y + 3.5, et.z, 4.8)) {
            this.damageEnemyTurret(et, dmg);
          }
        }
      }
      for (const c of this.world.crystals) {
        if (c.alive && hitLine(c.x, c.y + 2.5, c.z, 4.0)) {
          this.damageCrystal(c, dmg);
        }
      }
    }

    spawnProjectile(sx, sy, sz, tx, ty, tz, speed, damage, team, color, size = 0.5, homing = false) {
      const dx = tx - sx;
      const dy = ty - sy;
      const dz = tz - sz;
      const len = Math.hypot(dx, dy, dz) || 1;
      this.projectiles.push({
        x: sx,
        y: sy,
        z: sz,
        vx: (dx / len) * speed,
        vy: (dy / len) * speed,
        vz: (dz / len) * speed,
        speed,
        damage,
        team,
        color,
        size,
        homing,
        life: 2.8,
      });
    }

    spawnBurst(x, y, z, color, count = 12, speed = 18) {
      if (this.particles.length > 260) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const up = 0.3 + Math.random() * 0.9;
        const sp = speed * (0.4 + Math.random() * 0.8);
        this.particles.push({
          x,
          y,
          z,
          vx: Math.cos(a) * sp,
          vy: up * sp,
          vz: Math.sin(a) * sp,
          color,
          size: 0.45 + Math.random() * 0.95,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
        });
      }
    }

    getRaidQuota() {
      const cutoff = this.elapsed - this.raidWindowSeconds;
      this.raidSpawnTimes = this.raidSpawnTimes.filter((t) => t > cutoff);
      const used = this.raidSpawnTimes.length;
      const remaining = Math.max(0, this.maxRaidsPerWindow - used);
      const nextResetSec = used > 0 ? Math.max(1, Math.ceil(this.raidWindowSeconds - (this.elapsed - this.raidSpawnTimes[0]))) : 0;
      return { used, max: this.maxRaidsPerWindow, remaining, nextResetSec };
    }

    launchRaidWave(isManual = true) {
      const activeCamps = this.world.camps.filter((c) => !c.cleared);
      if (activeCamps.length === 0) {
        if (isManual) this.toast('All 6 Enemy Camps are already liberated! Frontier is secure.', 2.8);
        return;
      }

      // Enforce max 10 raids per rolling 2-minute window!
      const quota = this.getRaidQuota();
      if (quota.remaining <= 0) {
        if (isManual) {
          this.audio.shieldHit();
          this.toast(`Raid limit reached (${quota.max}/${quota.max} in 2 min)! Next raid slot opens in ${quota.nextResetSec}s.`, 3.0);
        } else {
          this.raidTimer = Math.max(5, quota.nextResetSec);
        }
        this.updateHUD();
        return;
      }

      this.raidSpawnTimes.push(this.elapsed);
      const camp = activeCamps[Math.floor(Math.random() * activeCamps.length)];
      const count = Math.min(7, 2 + this.wave);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sx = camp.x + Math.cos(ang) * 28;
        const sz = camp.z + Math.sin(ang) * 28;
        let type = 'drone';
        const r = Math.random();
        if (this.wave >= 4 && i === 0) type = 'dreadnought';
        else if (this.wave >= 2 && r < 0.32) type = 'siege_tank';
        else if (r < 0.65) type = 'strider';
        this.spawnEnemy(type, sx, sz, null); // null campId => marches toward Command Base!
      }
      this.wave++;
      this.raidTimer = CFG.RAID_INTERVAL_SECONDS || 45;
      this.audio.raidAlert();
      const left = Math.max(0, this.maxRaidsPerWindow - this.raidSpawnTimes.length);
      this.toast(`RAID WAVE ${this.wave - 1} launched from ${camp.name}! (${left}/${this.maxRaidsPerWindow} raids left in 2 min)`, 3.4);
      this.updateHUD();
    }

    // ---- Damage Helpers ----
    damageEnemy(en, dmg) {
      en.hp -= dmg;
      en.hitFlash = 0.14;
      if (en.hp <= 0 && !en._dead) {
        en._dead = true;
        const def = Models.ENEMY_DEFS[en.type];
        this.scrap += def.scrap;
        this.kills++;
        this.audio.explosion(en.type === 'dreadnought' || en.type === 'siege_tank');
        const big = en.type === 'dreadnought' || en.type === 'siege_tank';
        this.spawnBurst(en.x, en.y + 3, en.z, [1.0, 0.48, 0.15], en.type === 'dreadnought' ? 32 : 16, 24);
        this.spawnShockwave(en.x, World.getHeight(en.x, en.z), en.z, [1.0, 0.55, 0.18], big ? 26 : 14, 0.45);
        this.triggerFlash(en.x, en.y + 5, en.z, [1.0, 0.52, 0.16], big ? 82 : 52, 0.42, big ? 1.15 : 0.45);
      }
    }

    damageEnemyTurret(et, dmg) {
      if (!et.alive) return;
      et.hp -= dmg;
      if (et.hp <= 0) {
        et.alive = false;
        this.scrap += 35;
        this.audio.explosion(false);
        this.spawnBurst(et.x, et.y + 3.2, et.z, [1.0, 0.45, 0.12], 16, 20);
      }
    }

    damageCampCore(camp, dmg) {
      if (camp.cleared) return;
      camp.coreHp -= dmg;
      if (camp.coreHp <= 0) {
        camp.coreHp = 0;
        camp.cleared = true;
        for (const et of camp.turrets) et.alive = false;
        this.scrap += camp.rewardScrap;
        this.audio.campWin();
        this.spawnBurst(camp.x, camp.y + 10, camp.z, [1.0, 0.45, 0.12], 38, 34);
        this.spawnBurst(camp.x, camp.y + 12, camp.z, [0.22, 0.92, 1.0], 22, 26);
        this.spawnShockwave(camp.x, camp.y, camp.z, [1.0, 0.52, 0.16], 42, 0.75);
        this.spawnShockwave(camp.x, camp.y + 1.5, camp.z, [0.22, 0.94, 1.0], 34, 0.65);
        this.triggerFlash(camp.x, camp.y + 12, camp.z, [1.0, 0.55, 0.18], 125, 0.75, 1.8);
        this.toast(`LIBERATED ${camp.name}! +${camp.rewardScrap} Scrap`, 4.2);
        this.saveGame();
        this.checkVictory();
      }
    }

    damageCrystal(c, dmg) {
      if (!c.alive) return;
      c.hp -= dmg;
      this.spawnBurst(c.x, c.y + 2.2, c.z, [0.22, 0.92, 1.0], 5, 10);
      if (c.hp <= 0) {
        c.alive = false;
        this.scrap += c.scrap;
        this.audio.build();
        this.toast(`Harvested +${c.scrap} Scrap Crystal!`, 1.8);
      }
    }

    damagePlayerActor(dmg) {
      const mech = this.getPilotedMech();
      if (mech) {
        mech.hp -= dmg;
        this.audio.shieldHit();
        if (mech.hp <= 0) {
          this.audio.explosion(true);
          this.spawnBurst(mech.x, mech.y + 5, mech.z, [1.0, 0.5, 0.15], 24, 24);
          this.hero.pilotingMechId = null;
          this.hero.x = mech.x;
          this.hero.z = mech.z;
          this.hero.y = World.getHeight(mech.x, mech.z) + 4;
          this.hero.vy = 16;
          this.mechs = this.mechs.filter((m) => m.id !== mech.id);
          this.toast('Vanguard Mech destroyed! Emergency eject to Exosuit!', 3.2);
        }
        return;
      }

      this.hero.shieldDelay = 3.8;
      if (this.hero.shield > 0) {
        const absorb = Math.min(this.hero.shield, dmg);
        this.hero.shield -= absorb;
        dmg -= absorb;
        this.audio.shieldHit();
      }
      if (dmg > 0) {
        this.hero.hp -= dmg;
        if (this.hero.hp <= 0) {
          // Emergency respawn back at Command Citadel!
          this.hero.hp = this.hero.maxHp;
          this.hero.shield = this.hero.maxShield;
          this.hero.x = 0;
          this.hero.z = 22;
          this.hero.y = World.getHeight(0, 22);
          this.hero.vy = 0;
          this.audio.explosion(true);
          this.toast('Suit critically damaged — emergency teleported to Command Citadel!', 3.6);
        }
      }
    }

    checkVictory() {
      if (this.victoryShown) return;
      const cleared = this.world.camps.filter((c) => c.cleared).length;
      if (cleared >= this.world.camps.length) {
        this.victoryShown = true;
        const m = document.getElementById('victoryModal');
        if (m) m.style.display = 'flex';
      }
    }

    // ---- Main Fixed-Safe Simulation Update ----
    update(dt) {
      this.elapsed += dt;
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          const box = document.getElementById('toastBox');
          if (box) box.style.opacity = '0';
        }
      }

      // 1. Raycast 3D Crosshair (center screen in Mouse-Look, or cursor if Free-Cursor mode) onto Enemies & Terrain!
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const useCenterAim = this.mouseLookEnabled || this.pointerLocked;
        const aimScreenX = useCenterAim ? rect.left + rect.width * 0.5 : this.mouse.x;
        const aimScreenY = useCenterAim ? rect.top + rect.height * 0.46 : this.mouse.y;
        const ray = this.engine.screenToRay(aimScreenX, aimScreenY, rect);
        this.buildPoint = World.raycastTerrain(ray, 520);

        // Check direct 3D ray hit on War Machines (including flying Quad-Drones!), Turrets, Camp Cores & Crystals
        let bestT = 420;
        let hitPt = null;
        const checkSphere = (sx, sy, sz, rad) => {
          const vx = sx - ray.ox, vy = sy - ray.oy, vz = sz - ray.oz;
          const proj = vx * ray.dx + vy * ray.dy + vz * ray.dz;
          if (proj < 4 || proj > bestT) return;
          const cx = ray.ox + ray.dx * proj - sx;
          const cy = ray.oy + ray.dy * proj - sy;
          const cz = ray.oz + ray.dz * proj - sz;
          if (cx * cx + cy * cy + cz * cz <= rad * rad) {
            bestT = proj;
            hitPt = { x: sx, y: sy, z: sz, hit: true, onEnemy: true };
          }
        };

        for (const en of this.enemies) {
          if (en._dead) continue;
          const def = Models.ENEMY_DEFS[en.type];
          const cy = en.type === 'drone' ? en.y : en.type === 'dreadnought' ? en.y + 6.0 : en.y + 3.2;
          checkSphere(en.x, cy, en.z, def.radius + 2.4);
        }
        for (const camp of this.world.camps) {
          if (camp.cleared) continue;
          checkSphere(camp.x, camp.y + 10, camp.z, 9.5);
          for (const et of camp.turrets) {
            if (et.alive) checkSphere(et.x, et.y + 3.8, et.z, 4.6);
          }
        }
        for (const c of this.world.crystals) {
          if (c.alive) checkSphere(c.x, c.y + 2.5, c.z, 3.8);
        }

        if (hitPt) {
          this.aimPoint = hitPt;
        } else if (this.buildPoint.hit) {
          this.aimPoint = { x: this.buildPoint.x, y: this.buildPoint.y, z: this.buildPoint.z, hit: true, onEnemy: false };
        } else {
          this.aimPoint = {
            x: ray.ox + ray.dx * 240,
            y: ray.oy + ray.dy * 240,
            z: ray.oz + ray.dz * 240,
            hit: true,
            onEnemy: false,
          };
        }

        const ch = document.getElementById('crosshair');
        if (ch) ch.classList.toggle('locked-enemy', !!this.aimPoint.onEnemy);
      }

      // 3. Camera-Relative Arrow Keys (and WASD) Movement while Mouse changes 3D View!
      let inX = 0, inZ = 0;
      if (this.keys['arrowup'] || this.keys['w']) inZ += 1;
      if (this.keys['arrowdown'] || this.keys['s']) inZ -= 1;
      if (this.keys['arrowright'] || this.keys['d']) inX += 1;
      if (this.keys['arrowleft'] || this.keys['a']) inX -= 1;

      // Forward vector on XZ plane from camera eye to target
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      let mvX = fwdX * inZ + rightX * inX;
      let mvZ = fwdZ * inZ + rightZ * inX;
      const mvLen = Math.hypot(mvX, mvZ);
      if (mvLen > 0.001) {
        mvX /= mvLen;
        mvZ /= mvLen;
      }

      const mech = this.getPilotedMech();
      const actor = mech || this.hero;
      const sprinting = !!this.keys['shift'];
      if (this.waterSplashTimer > 0) this.waterSplashTimer -= dt;

      if (mech) {
        const inWater = mech.y < World.WATER_LEVEL - 0.15;
        const spd = (sprinting ? 38 : 28) * (inWater ? 0.68 : 1.0);
        mech.x += mvX * spd * dt;
        mech.z += mvZ * spd * dt;
        mech.moveSpeed = mvLen > 0.01 ? spd : 0;
        if (mvLen > 0.01) {
          mech.legYaw = lerpAngle(mech.legYaw, Math.atan2(mvX, mvZ), Math.min(1, dt * 10));
          mech.walkPhase += dt * (sprinting ? 9.5 : 7.0) * (inWater ? 0.72 : 1.0);
        }
        const aimAngle = Math.atan2(this.aimPoint.x - mech.x, this.aimPoint.z - mech.z);
        mech.yaw = lerpAngle(mech.yaw, aimAngle, Math.min(1, dt * 12));

        // 3D Gravity, Water Sinking & Climbable Surface Landing (Walls, Rocks, Roofs, Bridge!)
        mech.vy -= (inWater ? 26 : 56) * dt;
        if (inWater && mech.vy < -10) mech.vy = -10;
        const prevY = mech.y;
        mech.y += mech.vy * dt;
        World.resolveObstacles(mech, 4.4, this.world, this.structures, this.mechs, mech);
        const gh = this.getSurfaceHeight(mech.x, mech.z, Math.max(prevY, mech.y), mech);
        if (mech.y <= gh) {
          mech.y = gh;
          mech.vy = 0;
          mech.onGround = true;
          mech.jumpsLeft = 2;
        } else {
          mech.onGround = false;
        }
        if (inWater && (mvLen > 0.01 || !this.wasInWater) && this.waterSplashTimer <= 0) {
          this.waterSplashTimer = 0.34;
          this.spawnShockwave(mech.x, World.WATER_LEVEL - 0.35, mech.z, [0.76, 0.92, 0.98], 10, 0.6);
          this.spawnBurst(mech.x, World.WATER_LEVEL + 0.4, mech.z, [0.80, 0.94, 1.0], 6, 9);
        }
        this.wasInWater = inWater;
        mech.fireCd = Math.max(0, mech.fireCd - dt);
        mech.missileCd = Math.max(0, mech.missileCd - dt);
        mech.recoil = Math.max(0, mech.recoil - dt * 3.5);

        // Sync hero position inside cockpit
        this.hero.x = mech.x;
        this.hero.y = mech.y + 4;
        this.hero.z = mech.z;
      } else {
        const inWater = this.hero.y < World.WATER_LEVEL - 0.1;
        const waterDepth = Math.max(0, World.WATER_LEVEL - this.hero.y);
        const waterDrag = inWater ? clamp(1 - waterDepth * 0.12, 0.46, 0.88) : 1.0;
        const spd = (sprinting ? (CFG.HERO_SPRINT_SPEED || 52) : (CFG.HERO_SPEED || 34)) * waterDrag;
        this.hero.sprinting = sprinting && mvLen > 0.01 && !inWater;
        this.hero.x += mvX * spd * dt;
        this.hero.z += mvZ * spd * dt;
        this.hero.moveSpeed = mvLen > 0.01 ? spd : 0;
        if (mvLen > 0.01) {
          this.hero.legYaw = lerpAngle(this.hero.legYaw, Math.atan2(mvX, mvZ), Math.min(1, dt * 12));
          this.hero.walkPhase += dt * (sprinting ? 14.5 : 10.5) * waterDrag;
        }
        const aimAngle = Math.atan2(this.aimPoint.x - this.hero.x, this.aimPoint.z - this.hero.z);
        this.hero.yaw = lerpAngle(this.hero.yaw, aimAngle, Math.min(1, dt * 16));

        // 3D Gravity, Water Sinking & Climbable Surface Landing (boost-jump right onto Walls, Rocks, Roofs, Starship, Mechs!)
        if (inWater) {
          this.hero.vy -= 18 * dt;
          if (this.hero.vy < -7.5) this.hero.vy = -7.5;
          this.hero.jumpsLeft = 2;
        } else {
          this.hero.vy -= 56 * dt;
        }
        const prevY = this.hero.y;
        this.hero.y += this.hero.vy * dt;
        World.resolveObstacles(this.hero, 2.2, this.world, this.structures, this.mechs, null);
        const gh = this.getSurfaceHeight(this.hero.x, this.hero.z, Math.max(prevY, this.hero.y), null);
        if (this.hero.y <= gh) {
          this.hero.y = gh;
          this.hero.vy = 0;
          this.hero.onGround = true;
          this.hero.jumpsLeft = 2;
        } else {
          this.hero.onGround = false;
        }
        if (inWater && (!this.wasInWater || mvLen > 0.01 || Math.abs(this.hero.vy) > 1.5) && this.waterSplashTimer <= 0) {
          this.waterSplashTimer = 0.28;
          this.spawnShockwave(this.hero.x, World.WATER_LEVEL - 0.35, this.hero.z, [0.76, 0.92, 0.98], 7.0, 0.55);
          this.spawnBurst(this.hero.x, World.WATER_LEVEL + 0.3, this.hero.z, [0.82, 0.95, 1.0], 5, 8);
        }
        this.wasInWater = inWater;
        this.hero.fireCd = Math.max(0, this.hero.fireCd - dt);
        this.hero.railCd = Math.max(0, this.hero.railCd - dt);
        this.hero.recoil = Math.max(0, this.hero.recoil - dt * 4.0);
      }

      // Underwater screen tint when character's head sinks below the river surface!
      const wOverlay = document.getElementById('waterOverlay');
      if (wOverlay) {
        const submerged = !mech && (this.hero.y + 3.8 < World.WATER_LEVEL);
        wOverlay.style.opacity = submerged ? '1' : '0';
      }

      // Passive Shield Regeneration & Command Citadel healing aura
      if (this.hero.shieldDelay > 0) {
        this.hero.shieldDelay -= dt;
      } else if (this.hero.shield < this.hero.maxShield) {
        this.hero.shield = Math.min(this.hero.maxShield, this.hero.shield + 18 * dt);
      }
      if (Math.hypot(actor.x, actor.z) < 32) {
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 10 * dt);
        if (mech) mech.hp = Math.min(mech.maxHp, mech.hp + 18 * dt);
      }

      // Continuous Left-Click Firing (matches 2D game: fires unless Trackpad Left-Click Build is ON)
      if (this.mouse.left && !this.trackpadMode) {
        this.firePrimary();
      }

      // 4. Update Smooth Over-the-Shoulder 3D Follow Camera (clears Mech's right shoulder missile pod!)
      const shoulder = (this.mouseLookEnabled || this.pointerLocked) ? (mech ? 6.6 : 2.6) : 0;
      const targetY = actor.y + (mech ? 11.2 : 5.2);
      const tgtX = actor.x + rightX * shoulder;
      const tgtZ = actor.z + rightZ * shoulder;
      this.camTarget[0] = lerp(this.camTarget[0], tgtX, Math.min(1, dt * 14));
      this.camTarget[1] = lerp(this.camTarget[1], targetY, Math.min(1, dt * 14));
      this.camTarget[2] = lerp(this.camTarget[2], tgtZ, Math.min(1, dt * 14));

      const effectiveDist = mech ? Math.max(this.camDist, 44) : this.camDist;
      const horizD = Math.cos(this.camPitch) * effectiveDist;
      const vertD = Math.sin(this.camPitch) * effectiveDist;
      let eyeX = this.camTarget[0] + Math.sin(this.camYaw) * horizD;
      let eyeZ = this.camTarget[2] + Math.cos(this.camYaw) * horizD;
      let eyeY = this.camTarget[1] + vertD;
      const eyeFloor = World.getHeight(eyeX, eyeZ) + 3.2;
      if (eyeY < eyeFloor) eyeY = eyeFloor;
      this.camEye[0] = eyeX;
      this.camEye[1] = eyeY;
      this.camEye[2] = eyeZ;

      // 5. Activate Enemy Camp Garrisons when Player Approaches
      for (const camp of this.world.camps) {
        if (camp.cleared) continue;
        const dHero = Math.hypot(actor.x - camp.x, actor.z - camp.z);
        if (!camp.activated && dHero < 165) {
          camp.activated = true;
          camp.garrison.forEach((etype, idx) => {
            const a = (idx / camp.garrison.length) * Math.PI * 2;
            this.spawnEnemy(etype, camp.x + Math.cos(a) * 26, camp.z + Math.sin(a) * 26, camp.id);
          });
          this.toast(`Approaching ${camp.name} (Tier ${camp.tier}) — War Machines alert!`, 3.0);
        }
        // Enemy Camp Turrets fire at player / structures in range
        for (const et of camp.turrets) {
          if (!et.alive) continue;
          et.fireCd -= dt;
          const tInfo = this.findNearestFriendly(et.x, et.z, 92);
          if (tInfo) {
            et.yaw = lerpAngle(et.yaw, Math.atan2(tInfo.x - et.x, tInfo.z - et.z), Math.min(1, dt * 7));
            if (et.fireCd <= 0) {
              et.fireCd = 0.85;
              this.audio.enemyLaser();
              this.spawnProjectile(et.x, et.y + 4.0, et.z, tInfo.x, tInfo.y + 2.5, tInfo.z, 108, 12 + camp.tier * 2, 'enemy', [1.0, 0.25, 0.16], 0.55);
            }
          }
        }
      }

      // 6. Auto Raid Timer (respects 10-raids-per-2-minutes rolling limit!)
      if (this.autoRaids) {
        this.raidTimer -= dt;
        if (this.raidTimer <= 0) {
          this.launchRaidWave(false);
        }
      }

      // 7. Update Friendly Defense Structures
      for (const st of this.structures) {
        const def = Models.BUILD_DEFS[st.type];
        if (!def) continue;
        if (st.type === 'repair_bay') {
          st.healTimer -= dt;
          if (st.healTimer <= 0) {
            st.healTimer = 0.5;
            if (Math.hypot(actor.x - st.x, actor.z - st.z) < def.range) {
              this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 9);
              this.hero.shield = Math.min(this.hero.maxShield, this.hero.shield + 14);
              if (mech) mech.hp = Math.min(mech.maxHp, mech.hp + 18);
            }
            for (const other of this.structures) {
              if (other.hp < other.maxHp && Math.hypot(other.x - st.x, other.z - st.z) < def.range) {
                other.hp = Math.min(other.maxHp, other.hp + 12);
              }
            }
          }
          continue;
        }
        if (!def.range) continue;

        st.fireCd -= dt;
        const target = this.findNearestHostile(st.x, st.z, def.range);
        if (target) {
          st.yaw = lerpAngle(st.yaw, Math.atan2(target.x - st.x, target.z - st.z), Math.min(1, dt * 9));
          if (st.fireCd <= 0) {
            const dmgMult = 1 + ((st.level || 1) - 1) * 0.25;
            st.fireCd = def.fireRate;
            if (st.type === 'gatling_turret') {
              this.audio.turret();
              this.spawnProjectile(st.x, st.y + 4.1, st.z, target.x, target.y + 2.6, target.z, 155, def.damage * dmgMult, 'player', [0.35, 0.92, 1.0], 0.42);
            } else if (st.type === 'rail_turret') {
              this.audio.railgun();
              this.beams.push({ x1: st.x, y1: st.y + 4.7, z1: st.z, x2: target.x, y2: target.y + 3.0, z2: target.z, color: [0.32, 0.95, 1.0], thickness: 0.52, life: 0.22, maxLife: 0.22 });
              this.applyDamageToHostileTarget(target, def.damage * dmgMult);
            } else if (st.type === 'tesla_pylon') {
              this.audio.tesla();
              // Chain lightning up to 3 enemies!
              const hitSet = new Set();
              let prevX = st.x, prevY = st.y + 9.4, prevZ = st.z;
              let cur = target;
              for (let bounce = 0; bounce < 3 && cur; bounce++) {
                this.beams.push({ x1: prevX, y1: prevY, z1: prevZ, x2: cur.x, y2: cur.y + 3.0, z2: cur.z, color: [0.46, 0.82, 1.0], thickness: 0.42, life: 0.18, maxLife: 0.18 });
                this.applyDamageToHostileTarget(cur, def.damage * dmgMult * (1 - bounce * 0.2));
                hitSet.add(cur.ref);
                prevX = cur.x; prevY = cur.y + 3.0; prevZ = cur.z;
                // Find next chain target
                cur = null;
                let bestD = 32;
                for (const en of this.enemies) {
                  if (en._dead || hitSet.has(en)) continue;
                  const d = Math.hypot(en.x - prevX, en.z - prevZ);
                  if (d < bestD) {
                    bestD = d;
                    cur = { kind: 'enemy', ref: en, x: en.x, y: en.y, z: en.z };
                  }
                }
              }
            }
          }
        }
      }

      // 8. Update Hostile 3D War Machines AI
      for (const en of this.enemies) {
        if (en._dead) continue;
        const def = Models.ENEMY_DEFS[en.type];
        if (en.hitFlash > 0) en.hitFlash -= dt;

        // Target nearest friendly (hero/mech/structure) or march toward Command Citadel
        let target = this.findNearestFriendly(en.x, en.z, en.campId ? 135 : 175);
        if (!target && !en.campId) {
          target = { kind: 'base', ref: this.base, x: this.base.x, y: this.base.y, z: this.base.z };
        }

        if (target) {
          const dx = target.x - en.x;
          const dz = target.z - en.z;
          const dist = Math.hypot(dx, dz) || 1;
          const desiredYaw = Math.atan2(dx, dz);
          en.turretYaw = lerpAngle(en.turretYaw, desiredYaw, Math.min(1, dt * 6));

          if (dist > def.range * 0.72) {
            en.yaw = lerpAngle(en.yaw, desiredYaw, Math.min(1, dt * 5));
            en.x += (dx / dist) * def.speed * dt;
            en.z += (dz / dist) * def.speed * dt;
            en.walkPhase += dt * (en.type === 'dreadnought' ? 4.5 : 8.5);
          }

          en.fireCd -= dt;
          if (dist <= def.range && en.fireCd <= 0) {
            en.fireCd = def.fireRate;
            this.audio.enemyLaser();
            const muzzleY = en.y + (en.type === 'drone' ? 0 : en.type === 'dreadnought' ? 6.8 : 3.8);
            this.spawnProjectile(en.x, muzzleY, en.z, target.x, target.y + 2.4, target.z, en.type === 'siege_tank' ? 115 : 95, def.damage, 'enemy', [1.0, 0.24, 0.14], en.type === 'dreadnought' ? 0.85 : 0.52);
          }
        }

        // Soft separation from other enemies
        for (const other of this.enemies) {
          if (other === en || other._dead) continue;
          const dx = en.x - other.x;
          const dz = en.z - other.z;
          const minSep = def.radius + Models.ENEMY_DEFS[other.type].radius;
          const d2 = dx * dx + dz * dz;
          if (d2 < minSep * minSep && d2 > 0.001) {
            const d = Math.sqrt(d2);
            en.x += (dx / d) * (minSep - d) * 0.35;
            en.z += (dz / d) * (minSep - d) * 0.35;
          }
        }

        // Grounded war machines collide with walls, trees, boulders & landmarks, and wade down into the riverbed!
        if (en.type !== 'drone') {
          World.resolveObstacles(en, def.radius, this.world, this.structures, this.mechs, null);
        }
        const rawG = this.getSurfaceHeight(en.x, en.z);
        const gh = def.hoverY > 0.5 ? Math.max(World.WATER_LEVEL + 0.1, rawG) : rawG;
        en.y = lerp(en.y, gh + def.hoverY, Math.min(1, dt * 10));
      }
      this.enemies = this.enemies.filter((e) => !e._dead);

      // 9. Update 3D Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        // Homing missiles gently curve toward nearest enemy!
        if (p.homing && p.team === 'player') {
          const nearest = this.findNearestHostile(p.x, p.z, 130);
          if (nearest) {
            const dx = nearest.x - p.x;
            const dy = (nearest.y + 3.0) - p.y;
            const dz = nearest.z - p.z;
            const d = Math.hypot(dx, dy, dz) || 1;
            p.vx = lerp(p.vx, (dx / d) * p.speed, Math.min(1, dt * 7));
            p.vy = lerp(p.vy, (dy / d) * p.speed, Math.min(1, dt * 7));
            p.vz = lerp(p.vz, (dz / d) * p.speed, Math.min(1, dt * 7));
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        // Terrain & Solid Cover (Bastion Walls, Trees, Boulders) impact!
        if (p.y <= World.getHeight(p.x, p.z)) {
          this.spawnBurst(p.x, p.y + 0.5, p.z, p.color, 4, 8);
          this.projectiles.splice(i, 1);
          continue;
        }
        const coverHit = World.checkProjectileObstacle(p.x, p.y, p.z, this.world, this.structures);
        if (coverHit) {
          if (coverHit !== 'world' && p.team === 'enemy') {
            coverHit.hp -= p.damage;
            if (coverHit.hp <= 0) {
              this.audio.explosion(false);
              this.spawnBurst(coverHit.x, coverHit.y + 2.5, coverHit.z, [1.0, 0.5, 0.15], 12, 16);
              const si = this.structures.indexOf(coverHit);
              if (si >= 0) this.structures.splice(si, 1);
            }
          }
          this.spawnBurst(p.x, p.y, p.z, [0.85, 0.82, 0.76], 4, 8);
          this.projectiles.splice(i, 1);
          continue;
        }

        let hit = false;
        if (p.team === 'player') {
          for (const en of this.enemies) {
            const def = Models.ENEMY_DEFS[en.type];
            const d = Math.hypot(p.x - en.x, p.z - en.z);
            if (d < def.radius + 1.8 && Math.abs(p.y - (en.y + 2.8)) < 6.5) {
              this.damageEnemy(en, p.damage);
              hit = true;
              break;
            }
          }
          if (!hit) {
            for (const camp of this.world.camps) {
              if (camp.cleared) continue;
              if (Math.hypot(p.x - camp.x, p.z - camp.z) < 8.5 && p.y < camp.y + 20) {
                this.damageCampCore(camp, p.damage);
                hit = true;
                break;
              }
              for (const et of camp.turrets) {
                if (et.alive && Math.hypot(p.x - et.x, p.z - et.z) < 4.2 && p.y < et.y + 7) {
                  this.damageEnemyTurret(et, p.damage);
                  hit = true;
                  break;
                }
              }
              if (hit) break;
            }
          }
          if (!hit) {
            for (const c of this.world.crystals) {
              if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 3.4) {
                this.damageCrystal(c, p.damage);
                hit = true;
                break;
              }
            }
          }
        } else {
          // Enemy projectile hits player / mech / structures / Command Base
          const aRad = mech ? 4.8 : 2.6;
          if (Math.hypot(p.x - actor.x, p.z - actor.z) < aRad && Math.abs(p.y - (actor.y + 3.0)) < 6.0) {
            this.damagePlayerActor(p.damage);
            hit = true;
          }
          if (!hit) {
            for (let si = this.structures.length - 1; si >= 0; si--) {
              const st = this.structures[si];
              const sr = (Models.BUILD_DEFS[st.type] || { radius: 4 }).radius;
              if (Math.hypot(p.x - st.x, p.z - st.z) < sr + 1.0) {
                st.hp -= p.damage;
                if (st.hp <= 0) {
                  this.audio.explosion(false);
                  this.spawnBurst(st.x, st.y + 2.5, st.z, [1.0, 0.5, 0.15], 12, 16);
                  this.structures.splice(si, 1);
                }
                hit = true;
                break;
              }
            }
          }
          if (!hit && Math.hypot(p.x - this.base.x, p.z - this.base.z) < 11) {
            this.base.hp = Math.max(100, this.base.hp - p.damage * 0.5);
            hit = true;
          }
        }

        if (hit) {
          this.spawnBurst(p.x, p.y, p.z, p.color, p.homing ? 12 : 5, p.homing ? 18 : 10);
          this.projectiles.splice(i, 1);
        }
      }

      // 10. Update Beams, Shockwaves, Dynamic Light, Camera Shake & 3D Particles
      if (this.flashLight.life > 0) this.flashLight.life = Math.max(0, this.flashLight.life - dt);
      if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 3.4);

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        this.shockwaves[i].life -= dt;
        if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
      }

      // Smooth biome-reactive atmospheric fog & sky horizon tint!
      const bw = World.getBiomeWeights(actor.x, actor.z);
      const tgtFogR = 0.62 * bw.highlands + 0.56 * bw.volcanic + 0.76 * bw.tundra + 0.80 * bw.canyon + 0.56 * bw.ruins;
      const tgtFogG = 0.75 * bw.highlands + 0.45 * bw.volcanic + 0.84 * bw.tundra + 0.67 * bw.canyon + 0.70 * bw.ruins;
      const tgtFogB = 0.86 * bw.highlands + 0.41 * bw.volcanic + 0.92 * bw.tundra + 0.55 * bw.canyon + 0.72 * bw.ruins;
      this.engine.fogColor[0] = lerp(this.engine.fogColor[0], tgtFogR, Math.min(1, dt * 1.8));
      this.engine.fogColor[1] = lerp(this.engine.fogColor[1], tgtFogG, Math.min(1, dt * 1.8));
      this.engine.fogColor[2] = lerp(this.engine.fogColor[2], tgtFogB, Math.min(1, dt * 1.8));

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy -= 26 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
      }

      // 11. Throttled HUD + 2D Radar Minimap Updates (~5 Hz to keep laptop cool!)
      this.hudTimer += dt;
      if (this.hudTimer >= 0.2) {
        this.hudTimer = 0;
        this.updateHUD();
        this.drawMinimap();
      }
    }

    findNearestHostile(x, z, maxRange) {
      let best = null;
      let bestD = maxRange;
      for (const en of this.enemies) {
        if (en._dead) continue;
        const d = Math.hypot(en.x - x, en.z - z);
        if (d < bestD) {
          bestD = d;
          best = { kind: 'enemy', ref: en, x: en.x, y: en.y, z: en.z };
        }
      }
      for (const camp of this.world.camps) {
        if (camp.cleared) continue;
        for (const et of camp.turrets) {
          if (!et.alive) continue;
          const d = Math.hypot(et.x - x, et.z - z);
          if (d < bestD) {
            bestD = d;
            best = { kind: 'turret', ref: et, x: et.x, y: et.y, z: et.z };
          }
        }
        const dc = Math.hypot(camp.x - x, camp.z - z);
        if (dc < bestD) {
          bestD = dc;
          best = { kind: 'camp', ref: camp, x: camp.x, y: camp.y + 4, z: camp.z };
        }
      }
      return best;
    }

    applyDamageToHostileTarget(t, dmg) {
      if (t.kind === 'enemy') this.damageEnemy(t.ref, dmg);
      else if (t.kind === 'turret') this.damageEnemyTurret(t.ref, dmg);
      else if (t.kind === 'camp') this.damageCampCore(t.ref, dmg);
    }

    findNearestFriendly(x, z, maxRange) {
      const actor = this.getActiveActor();
      let best = null;
      let bestD = maxRange;

      const da = Math.hypot(actor.x - x, actor.z - z);
      if (da < bestD) {
        bestD = da;
        best = { kind: 'actor', ref: actor, x: actor.x, y: actor.y, z: actor.z };
      }
      for (const st of this.structures) {
        const d = Math.hypot(st.x - x, st.z - z);
        if (d < bestD) {
          bestD = d;
          best = { kind: 'structure', ref: st, x: st.x, y: st.y, z: st.z };
        }
      }
      return best;
    }

    // ---- 3D WebGL Render Pass ----
    render() {
      const eng = this.engine;
      const gl = eng.gl;

      // Update dynamic point light (explosions/railgun override ambient base glow)
      if (this.flashLight.life > 0) {
        const f = this.flashLight.life / Math.max(0.01, this.flashLight.maxLife);
        eng.setPointLight(this.flashLight.x, this.flashLight.y, this.flashLight.z, this.flashLight.color, this.flashLight.radius * (0.4 + 0.6 * f));
      } else {
        eng.setPointLight(this.base.x, this.base.y + 13, this.base.z, [0.22, 0.86, 1.0], 46);
      }

      // Subtle camera shake on big explosions & railgun blasts
      let eye = this.camEye;
      let tgt = this.camTarget;
      if (this.camShake > 0.01) {
        const s = this.camShake * 1.4;
        const sx = (Math.random() - 0.5) * s;
        const sy = (Math.random() - 0.5) * s;
        const sz = (Math.random() - 0.5) * s;
        eye = [eye[0] + sx, eye[1] + sy, eye[2] + sz];
        tgt = [tgt[0] + sx * 0.5, tgt[1] + sy * 0.5, tgt[2] + sz * 0.5];
      }

      eng.beginFrame(eye, tgt, 50, this.elapsed);

      // 1. Opaque 3D Blended-Biome Terrain Mesh (materialMode 1.0 = GPU procedural grain & cliff strata!)
      eng.drawMesh(this.terrainMesh, this.identityMat, [1, 1, 1], 0.0, 1.0, 14.0, 1.0);

      // Distance culling radius by GFX mode so integrated laptop GPUs stay super cool!
      const cullDist = this.gfxMode === 'eco' ? 215 : this.gfxMode === 'balanced' ? 300 : 420;
      const cullD2 = cullDist * cullDist;
      const shrubCullD2 = (cullDist * 0.52) * (cullDist * 0.52);
      const drawPropShadows = this.gfxMode !== 'eco';
      const cx = this.camTarget[0];
      const cz = this.camTarget[2];

      // 2. Central Command Citadel & Tactical Steel River Bridge
      Models.drawCommandBase3D(eng, this.base, this.elapsed);
      if (this.world.bridge) {
        Models.drawBridge3D(eng, this.world.bridge, this.elapsed);
      }

      // 3. Scenic 3D Biome Landmarks (Crashed Starship, Ruin Pillars, Canyon Spires, Lava Vents!)
      if (this.world.landmarks) {
        for (let i = 0; i < this.world.landmarks.length; i++) {
          const lm = this.world.landmarks[i];
          const dx = lm.x - cx, dz = lm.z - cz;
          if (lm.kind === 'starship' || dx * dx + dz * dz < cullD2 * 1.55) {
            Models.drawLandmark3D(eng, lm, this.elapsed);
          }
        }
      }

      // 4. Static 3D Trees, Ground Shrubs, Boulders, Scrap Crystals & Supply Drops (distance culled)
      for (let i = 0; i < this.world.trees.length; i++) {
        const t = this.world.trees[i];
        const dx = t.x - cx, dz = t.z - cz;
        if (dx * dx + dz * dz < cullD2) Models.drawTree3D(eng, t, drawPropShadows);
      }
      if (this.world.shrubs && this.gfxMode !== 'eco') {
        for (let i = 0; i < this.world.shrubs.length; i++) {
          const sh = this.world.shrubs[i];
          const dx = sh.x - cx, dz = sh.z - cz;
          if (dx * dx + dz * dz < shrubCullD2) Models.drawShrub3D(eng, sh);
        }
      }
      for (let i = 0; i < this.world.boulders.length; i++) {
        const b = this.world.boulders[i];
        const dx = b.x - cx, dz = b.z - cz;
        if (dx * dx + dz * dz < cullD2) Models.drawBoulder3D(eng, b, drawPropShadows);
      }
      for (let i = 0; i < this.world.crystals.length; i++) {
        const c = this.world.crystals[i];
        if (!c.alive) continue;
        const dx = c.x - cx, dz = c.z - cz;
        if (dx * dx + dz * dz < cullD2) Models.drawCrystal3D(eng, c, this.elapsed);
      }
      for (const sd of this.world.supplyDrops) {
        if (!sd.claimed) Models.drawSupplyDrop3D(eng, sd, this.elapsed);
      }

      // 5. 6 Enemy Camp Command Towers & Hostile Turrets (always visible across valleys!)
      for (const camp of this.world.camps) {
        Models.drawCampCore3D(eng, camp, this.elapsed);
        if (!camp.cleared && camp.coreHp < camp.maxCoreHp) {
          this.drawWorldBar(camp.x, camp.y + 23.5, camp.z, 12, camp.coreHp / camp.maxCoreHp, [1.0, 0.22, 0.16]);
        }
        for (const et of camp.turrets) {
          if (!et.alive) continue;
          const dx = et.x - cx, dz = et.z - cz;
          if (dx * dx + dz * dz < cullD2 * 1.4) {
            Models.drawEnemyTurret3D(eng, et, this.elapsed);
            if (et.hp < et.maxHp) {
              this.drawWorldBar(et.x, et.y + 6.8, et.z, 4.5, et.hp / et.maxHp, [1.0, 0.35, 0.18]);
            }
          }
        }
      }

      // 6. Player Built 3D Structures
      for (const st of this.structures) {
        Models.drawStructure3D(eng, st, this.elapsed, null);
        if (st.hp < st.maxHp) {
          this.drawWorldBar(st.x, st.y + 7.2, st.z, 5.2, st.hp / st.maxHp, [0.22, 0.92, 0.56]);
        }
      }

      // 7. Vanguard Mechs & Player Tactical Exosuit Soldier (with grounded contact shadows)
      const piloted = this.getPilotedMech();
      for (const m of this.mechs) {
        Models.drawMech3D(eng, m, this.elapsed, piloted && piloted.id === m.id, this.getSurfaceHeight(m.x, m.z, m.y, m));
        if (m.hp < m.maxHp) {
          this.drawWorldBar(m.x, m.y + 11.4, m.z, 6.2, m.hp / m.maxHp, [0.22, 0.92, 1.0]);
        }
      }
      if (!piloted) {
        Models.drawHero3D(eng, this.hero, this.elapsed, this.getSurfaceHeight(this.hero.x, this.hero.z, this.hero.y, null));
      }

      // 8. Hostile 3D War Machines
      for (const en of this.enemies) {
        Models.drawWarMachine3D(eng, en, this.elapsed, Math.max(World.WATER_LEVEL + 0.1, World.getHeight(en.x, en.z)));
        if (en.hp < en.maxHp) {
          const barY = en.type === 'dreadnought' ? en.y + 13.2 : en.type === 'drone' ? en.y + 2.4 : en.y + 7.4;
          const barW = en.type === 'dreadnought' ? 10.5 : 4.8;
          this.drawWorldBar(en.x, barY, en.z, barW, en.hp / en.maxHp, [1.0, 0.24, 0.16]);
        }
      }

      // 9. 3D Projectiles, Glowing Beams, Shockwave Rings & Explosion Particles
      for (const p of this.projectiles) {
        eng.drawPart('sphere', p.x, p.y, p.z, 0, 0, 0, p.size * 1.35, p.size * 1.35, p.size * 2.2, p.color, 1.0);
      }
      for (const b of this.beams) {
        const frac = clamp(b.life / b.maxLife, 0, 1);
        eng.drawBeam(b.x1, b.y1, b.z1, b.x2, b.y2, b.z2, b.thickness * frac, b.color);
      }
      for (const pt of this.particles) {
        const s = pt.size * clamp(pt.life / pt.maxLife, 0.15, 1);
        eng.drawPart('sphere', pt.x, pt.y, pt.z, 0, 0, 0, s, s, s, pt.color, 0.9, clamp(pt.life * 2, 0, 1));
      }

      // 10. Translucent Pass (Animated Shimmering 3D River Water + Shockwaves + Ambient Atmosphere + 3D Reticle)
      gl.depthMask(false);
      // materialMode 2.0 = Animated Rippling 3D Water with Fresnel Sky Reflection & Sun Sparkle!
      eng.drawMesh(this.waterMesh, this.identityMat, [1, 1, 1], 0.04, 0.72, 96.0, 2.0);

      for (const sw of this.shockwaves) {
        const progress = 1 - sw.life / sw.maxLife;
        const rad = lerp(2.0, sw.maxRadius, progress);
        eng.drawPart('ring', sw.x, sw.y, sw.z, 0, 0, 0, rad * 2, 1.2, rad * 2, sw.color, 1.0, (1 - progress) * 0.85);
      }

      // Ambient biome atmospheric particles (snow in Tundra, rising embers in Volcanic, sunlit dust in Highlands/Canyon!)
      if (this.gfxMode !== 'eco') {
        const dom = World.getDominantBiome(cx, cz);
        const isSnow = dom === 'tundra';
        const isVolc = dom === 'volcanic';
        const pCol = isSnow ? [0.95, 0.97, 1.0] : isVolc ? [1.0, 0.48, 0.14] : [0.95, 0.92, 0.80];
        const pEm = isVolc ? 1.0 : 0.6;
        const pAlpha = isSnow ? 0.65 : isVolc ? 0.8 : 0.36;
        for (let i = 0; i < this.ambientParticles.length; i++) {
          const ap = this.ambientParticles[i];
          const px = cx + ap.ox + Math.sin(this.elapsed * 0.6 + ap.phase) * 8;
          const pz = cz + ap.oz + Math.cos(this.elapsed * 0.5 + ap.phase) * 8;
          const yCycle = isSnow
            ? 28 - ((this.elapsed * 4.5 * ap.speed + ap.oy) % 28)
            : isVolc
              ? ((this.elapsed * 5.2 * ap.speed + ap.oy) % 30)
              : ap.oy + Math.sin(this.elapsed * ap.speed + ap.phase) * 2.5;
          const py = World.getHeight(px, pz) + 1.5 + yCycle;
          const ps = isSnow ? 0.38 : isVolc ? 0.34 : 0.28;
          eng.drawPart('sphere', px, py, pz, 0, 0, 0, ps, ps, ps, pCol, pEm, pAlpha);
        }
      }

      // 3D Terrain Build Reticle (crisp glowing ring) + Selected Structure Hologram Ghost Preview
      const selType = Models.HOTBAR_KEYS[this.selectedSlot];
      const selDef = Models.BUILD_DEFS[selType];
      if (this.showBuildPreview && this.buildPoint.hit && selDef) {
        const valid = this.canPlaceAt(this.buildPoint.x, this.buildPoint.z, selDef.radius);
        const actor = this.getActiveActor();
        const yaw = Math.atan2(this.buildPoint.x - actor.x, this.buildPoint.z - actor.z);
        const rCol = valid ? [0.22, 0.94, 1.0] : [1.0, 0.24, 0.18];
        eng.drawPart('ring', this.buildPoint.x, this.buildPoint.y + 0.4, this.buildPoint.z, 0, this.elapsed * 1.4, 0, selDef.radius * 2.1, 0.75, selDef.radius * 2.1, rCol, 1.0, 0.85);
        Models.drawStructure3D(
          eng,
          { type: selType, x: this.buildPoint.x, y: this.buildPoint.y, z: this.buildPoint.z, yaw },
          this.elapsed,
          valid ? 'valid' : 'invalid'
        );
      }
      gl.depthMask(true);
    }

    drawWorldBar(x, y, z, width, frac, color) {
      frac = clamp(frac, 0, 1);
      const yaw = this.camYaw;
      this.engine.drawPart('box', x, y, z, 0, yaw, 0, width + 0.3, 0.72, 0.24, [0.08, 0.10, 0.14], 0.5, 0.85);
      if (frac > 0.01) {
        const fillW = width * frac;
        const off = -(width - fillW) * 0.5;
        const fx = x + Math.cos(yaw) * off;
        const fz = z - Math.sin(yaw) * off;
        this.engine.drawPart('box', fx, y, fz, 0, yaw, 0, fillW, 0.52, 0.3, color, 0.95, 0.95);
      }
    }

    // ---- HUD & 2D Radar Minimap ----
    updateHUD() {
      const mech = this.getPilotedMech();
      const shPct = clamp((this.hero.shield / this.hero.maxShield) * 100, 0, 100);
      const hpCur = mech ? mech.hp : this.hero.hp;
      const hpMax = mech ? mech.maxHp : this.hero.maxHp;
      const hpPct = clamp((hpCur / hpMax) * 100, 0, 100);

      const setBar = (id, pct) => {
        const el = document.getElementById(id);
        if (el) el.style.width = pct.toFixed(0) + '%';
      };
      const setTxt = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };

      setBar('shieldBar', shPct);
      setTxt('shieldText', `${Math.round(this.hero.shield)}/${this.hero.maxShield}`);
      setBar('hpBar', hpPct);
      setTxt('hpText', mech ? `MECH ${Math.round(hpCur)}/${hpMax}` : `${Math.round(hpCur)}/${hpMax}`);
      setTxt('scrapVal', this.freeBuild ? '∞ (Free)' : String(Math.floor(this.scrap)));

      const cleared = this.world.camps.filter((c) => c.cleared).length;
      setTxt('campsVal', `${cleared} / ${this.world.camps.length}`);
      const quota = this.getRaidQuota();
      setTxt('waveVal', this.autoRaids ? `W${this.wave} (${Math.max(0, Math.ceil(this.raidTimer))}s) • ${quota.remaining}/${quota.max}` : `Paused • ${quota.remaining}/${quota.max}`);

      const raidBtn = document.getElementById('raidBtn');
      if (raidBtn) {
        raidBtn.textContent = quota.remaining > 0
          ? `Raid (N) ${quota.remaining}/${quota.max}`
          : `Raid Limit (${quota.nextResetSec}s)`;
        raidBtn.disabled = quota.remaining <= 0;
      }

      const actor = mech || this.hero;
      const biomeNames = {
        highlands: 'Alpine Highlands',
        volcanic: 'Volcanic Caldera',
        tundra: 'Glacial Tundra',
        canyon: 'Red-Rock Canyon',
        ruins: 'Overgrown Ruins',
      };
      setTxt('biomeVal', biomeNames[World.getDominantBiome(actor.x, actor.z)] || 'Frontier');
      setTxt('fpsVal', `${Math.round(this.measuredFps)} FPS`);
      setTxt('modePill', mech ? 'PILOTING VANGUARD MECH (E to Exit)' : 'EXOSUIT ON FOOT');

      // Contextual E prompt
      const promptEl = document.getElementById('mechPrompt');
      if (promptEl) {
        let promptTxt = '';
        if (!mech) {
          for (const sd of this.world.supplyDrops) {
            if (!sd.claimed && Math.hypot(this.hero.x - sd.x, this.hero.z - sd.z) < 16) {
              promptTxt = 'Press [E] to claim Orbital Supply Drop (+Scrap & Full Restore)';
              break;
            }
          }
          if (!promptTxt) {
            for (const m of this.mechs) {
              if (Math.hypot(this.hero.x - m.x, this.hero.z - m.z) < 16) {
                promptTxt = 'Press [E] to pilot 3D Vanguard Combat Mech';
                break;
              }
            }
          }
        }
        promptEl.textContent = promptTxt;
        promptEl.style.display = promptTxt ? 'block' : 'none';
      }
    }

    drawMinimap() {
      const ctx = this.minimapCtx;
      const size = this.minimapCanvas.width;
      const half = size * 0.5;
      ctx.clearRect(0, 0, size, size);

      // Clip inside crisp chamfered tactical radar frame
      ctx.save();
      if (this.minimapBg) ctx.drawImage(this.minimapBg, 0, 0);

      // Subtle dark radial vignette & concentric tactical range rings
      const vig = ctx.createRadialGradient(half, half, size * 0.25, half, half, size * 0.62);
      vig.addColorStop(0, 'rgba(6, 12, 22, 0.0)');
      vig.addColorStop(1, 'rgba(4, 10, 20, 0.48)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(56, 242, 255, 0.18)';
      ctx.lineWidth = 1;
      for (const frac of [0.22, 0.42]) {
        ctx.beginPath();
        ctx.arc(half, half, size * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating translucent tactical radar sweep line
      const sweepAng = (this.elapsed * 0.85) % (Math.PI * 2);
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(sweepAng);
      ctx.fillStyle = 'rgba(56, 242, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.65, -0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 242, 255, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.65, 0);
      ctx.stroke();
      ctx.restore();

      const toM = (wx, wz) => [
        ((wx / World.WORLD_SIZE) + 0.5) * size,
        ((wz / World.WORLD_SIZE) + 0.5) * size,
      ];

      // Crashed Starship Wreck landmark icon
      if (this.world.landmarks && this.world.landmarks[0]) {
        const lm = this.world.landmarks[0];
        const [lx, lz] = toM(lm.x, lm.z);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.fillRect(lx - 2.5, lz - 2.5, 5, 5);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - 2.5, lz - 2.5, 5, 5);
      }

      // Central Command Citadel Diamond
      const [bx, bz] = toM(0, 0);
      ctx.fillStyle = '#38f2ff';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, bz - 5.5);
      ctx.lineTo(bx + 5.5, bz);
      ctx.lineTo(bx, bz + 5.5);
      ctx.lineTo(bx - 5.5, bz);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Supply Drops (gold diamonds)
      ctx.fillStyle = '#fbbf24';
      for (const sd of this.world.supplyDrops) {
        if (sd.claimed) continue;
        const [sx, sz] = toM(sd.x, sd.z);
        ctx.beginPath();
        ctx.moveTo(sx, sz - 3.2);
        ctx.lineTo(sx + 3.2, sz);
        ctx.lineTo(sx, sz + 3.2);
        ctx.lineTo(sx - 3.2, sz);
        ctx.closePath();
        ctx.fill();
      }

      // Player Structures (walls vs turrets)
      for (const st of this.structures) {
        const [sx, sz] = toM(st.x, st.z);
        ctx.fillStyle = st.type === 'repair_bay' ? '#4ade80' : '#7dd3fc';
        ctx.fillRect(sx - 1.6, sz - 1.6, 3.2, 3.2);
      }

      // Parked Vanguard Mechs
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1;
      for (const m of this.mechs) {
        const [mx, mz] = toM(m.x, m.z);
        ctx.fillRect(mx - 2.4, mz - 2.4, 4.8, 4.8);
        ctx.strokeRect(mx - 2.4, mz - 2.4, 4.8, 4.8);
      }

      // 6 Enemy Camps with pulsing threat rings & Tier labels
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 4.5);
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const camp of this.world.camps) {
        const [cx, cz] = toM(camp.x, camp.z);
        if (!camp.cleared) {
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 * pulse})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cz, 8.5 + pulse * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = camp.cleared ? '#0ea5e9' : '#dc2626';
        ctx.beginPath();
        ctx.arc(cx, cz, camp.cleared ? 4.4 : 6.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(camp.cleared ? '✓' : String(camp.tier), cx, cz + 0.5);
      }

      // Hostile War Machines
      ctx.fillStyle = '#fb7185';
      for (const en of this.enemies) {
        const [ex, ez] = toM(en.x, en.z);
        const r = en.type === 'dreadnought' ? 3.2 : 2.0;
        ctx.beginPath();
        ctx.arc(ex, ez, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hero / Mech Camera Field-of-View Cone + Crisp Directional Arrow!
      const actor = this.getActiveActor();
      const [hx, hz] = toM(actor.x, actor.z);
      const camFwdX = -Math.sin(this.camYaw);
      const camFwdZ = -Math.cos(this.camYaw);
      const camHeading = Math.atan2(camFwdZ, camFwdX);

      ctx.fillStyle = 'rgba(56, 242, 255, 0.20)';
      ctx.beginPath();
      ctx.moveTo(hx, hz);
      ctx.arc(hx, hz, 24, camHeading - 0.44, camHeading + 0.44);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(hx, hz);
      ctx.rotate(camHeading + Math.PI * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(4.6, 4.6);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-4.6, 4.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Compass Cardinal Markers (N / E / S / W)
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.fillText('N', half, 9);
      ctx.fillText('S', half, size - 8);
      ctx.fillText('W', 8, half);
      ctx.fillText('E', size - 8, half);

      ctx.restore();
    }

    // ---- Save / Load (localStorage) ----
    saveGame() {
      try {
        const payload = {
          scrap: this.scrap,
          wave: this.wave,
          hero: { x: this.hero.x, z: this.hero.z, hp: this.hero.hp, shield: this.hero.shield },
          structures: this.structures.map((s) => ({ type: s.type, x: s.x, z: s.z, yaw: s.yaw, hp: s.hp })),
          mechs: this.mechs.map((m) => ({ x: m.x, z: m.z, hp: m.hp })),
          clearedCamps: this.world.camps.filter((c) => c.cleared).map((c) => c.id),
          claimedDrops: this.world.supplyDrops.filter((d) => d.claimed).map((d) => d.id),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (e) {
        // Ignore storage quota errors
      }
    }

    loadGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.scrap === 'number') this.scrap = data.scrap;
        if (typeof data.wave === 'number') this.wave = data.wave;
        if (data.hero) {
          this.hero.x = data.hero.x;
          this.hero.z = data.hero.z;
          this.hero.y = World.getHeight(this.hero.x, this.hero.z);
          this.hero.hp = clamp(data.hero.hp || this.hero.maxHp, 20, this.hero.maxHp);
          this.hero.shield = clamp(data.hero.shield || this.hero.maxShield, 0, this.hero.maxShield);
        }
        if (Array.isArray(data.structures)) {
          this.structures = [];
          for (const s of data.structures) {
            const st = this.spawnStructure(s.type, s.x, s.z, s.yaw || 0, true);
            if (st && s.hp) st.hp = s.hp;
          }
        }
        if (Array.isArray(data.mechs)) {
          this.mechs = [];
          for (const m of data.mechs) {
            const nm = this.spawnMech(m.x, m.z);
            if (nm && m.hp) nm.hp = m.hp;
          }
        }
        if (Array.isArray(data.clearedCamps)) {
          for (const camp of this.world.camps) {
            if (data.clearedCamps.includes(camp.id)) {
              camp.cleared = true;
              camp.coreHp = 0;
              camp.turrets.forEach((t) => (t.alive = false));
            }
          }
        }
        if (Array.isArray(data.claimedDrops)) {
          for (const sd of this.world.supplyDrops) {
            if (data.claimedDrops.includes(sd.id)) sd.claimed = true;
          }
        }
      } catch (e) {
        // Ignore corrupted save
      }
    }

    // ---- Thermally-Paced Frame Loop (Real setTimeout Sleep for Cool Laptops!) ----
    scheduleNextFrame() {
      if (this.targetFps >= 58) {
        requestAnimationFrame((ts) => this.tick(ts));
      } else {
        const delayMs = Math.max(8, Math.round(1000 / this.targetFps));
        setTimeout(() => requestAnimationFrame((ts) => this.tick(ts)), delayMs);
      }
    }

    tick(now) {
      const rawDt = (now - this.lastFrameTs) / 1000;
      this.lastFrameTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.fpsCounter++;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.6) {
        this.measuredFps = this.fpsCounter / this.fpsAccum;
        this.fpsCounter = 0;
        this.fpsAccum = 0;
      }

      if (!this.paused) {
        this.update(dt);
        this.render();
      }
      this.scheduleNextFrame();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.titan3DGame = new Game3D();
  });
})(window);
