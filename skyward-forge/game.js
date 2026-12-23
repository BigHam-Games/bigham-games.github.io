// Skyward Forge 2D - 2D Adventure & Gravhand Building Engine
(function (global) {
  'use strict';

  const { WORLD_W, WORLD_H, Overworld } = global.SkyreachWorld;
  const { SoundEngine } = global.SkyreachAudio;
  const {
    PART_DEFS,
    HOTBAR_DEFAULT,
    BLUEPRINTS,
    partWorldPos,
    createSingleAssembly,
    createBlueprintAssembly,
    mergeAssemblies,
    unfuseLastPart,
    drawPartVisual,
    drawAssembly,
  } = global.SkyreachBuild;

  const SAVE_KEY = 'skyward_forge_2d_v1';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function angleDiff(a, b) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.minimap = document.getElementById('minimapCanvas');
      this.mmCtx = this.minimap.getContext('2d');

      this.audio = new SoundEngine();
      this.world = new Overworld(20260512);

      // Game modes & UI state
      this.freeBuild = true; // Generous sandbox building on by default, toggleable to Survival Economy!
      this.buildMenuOpen = false;
      this.activeMenuTab = 'quickbuild'; // 'quickbuild' | 'parts'
      this.helpOpen = false;
      this.trackpadMode = false; // Left-Click = Gravhand/Build toggle for laptop trackpads

      // Performance & thermal controls (default 30 FPS + Eco Mode keeps laptops cool!)
      this.targetFps = 30;
      this.ecoMode = true;
      this.paused = false;
      this.fpsCounterFrames = 0;
      this.fpsCounterTime = 0;
      this.measuredFps = 30;
      this.minimapTimer = 1;
      this.hudSyncTimer = 0;
      this.loopTimerId = null;
      this.rafId = null;

      // Time of day (0.0 = dawn, 0.25 = sunny noon, 0.55 = golden sunset, 0.8 = starry night)
      this.timeOfDay = 0.22;
      this.dayLength = 320;
      this.elapsed = 0;

      // Hero (Champion with Aether Arm & flowing scarf!)
      this.hero = {
        x: this.world.spawnX,
        y: this.world.spawnY,
        vx: 0,
        vy: 0,
        z: 0, // Height above ground (for Aether Spring & Paraglider!)
        vz: 0,
        gliding: false,
        facing: Math.PI * 0.25,
        hp: 10,
        maxHp: 10,
        stamina: 100,
        maxStamina: 100,
        exhausted: false,
        gleams: 120,
        battery: 100,
        maxBattery: 100,
        walkCycle: 0,
        dodgeTimer: 0,
        dodgeVx: 0,
        dodgeVy: 0,
        hurtTimer: 0,
        invulnTimer: 0,
        // Combat
        slashTimer: 0,
        slashDuration: 0.22,
        slashAngle: 0,
        slashCombo: 0,
        comboWindow: 0,
        chargeTime: 0,
        spinTimer: 0,
        // Riding a Steering Stick assembly
        ridingAssemblyId: null,
        // Flowing scarf trail points
        scarf: [],
      };
      for (let i = 0; i < 6; i++) {
        this.hero.scarf.push({ x: this.hero.x, y: this.hero.y });
      }

      // Camera
      this.camera = {
        x: this.hero.x,
        y: this.hero.y,
        zoom: 1.0,
        shake: 0,
      };

      // Hotbar of buildable Aether/Cottage parts
      this.hotbar = [...HOTBAR_DEFAULT];
      this.selectedSlot = 0;

      // Assemblies (player-built & starter Aether contraptions)
      this.assemblies = [];
      this.spawnStarterBuilds();

      // Gravhand state
      this.gravhand = {
        heldId: null,
        snapTargetId: null,
        snapOffsetX: 0,
        snapOffsetY: 0,
        hoverId: null,
        beamPhase: 0,
      };

      // Enemies, pickups, particles, ambient nature
      this.enemies = [];
      this.pickups = [];
      this.particles = [];
      this.ambientMotes = [];
      this.cloudShadows = [];
      this.initWorldLife();

      // Input state
      this.keys = {};
      this.mouse = {
        x: 0,
        y: 0,
        worldX: this.hero.x,
        worldY: this.hero.y,
        left: false,
        right: false,
        inCanvas: false,
      };

      // Toast
      this.toastTimer = 0;
      this.autoSaveTimer = 0;

      // Pre-render static painterly terrain layer for silky 60fps!
      this.terrainCanvas = this.buildTerrainCache();
      this.minimapCanvasCache = this.buildMinimapCache();

      this.tryLoadLocal();
      this.bindEvents();
      this.renderHotbar();
      this.updateHUD();
      this.resize();

      this.lastFrame = performance.now();
      this._boundLoop = (t) => this.loop(t);
      this.scheduleNextFrame();
    }

    spawnStarterBuilds() {
      this.assemblies = [];
      // 1. A ready-to-drive Skyreach Rover parked right near spawn!
      const roverBp = BLUEPRINTS.find((b) => b.id === 'skyreach_rover');
      if (roverBp) {
        this.assemblies.push(createBlueprintAssembly(roverBp, this.world.spawnX + 135, this.world.spawnY - 40, 0.1));
      }
      // 2. A Lake Airboat waiting at the Mirror Lake shore!
      const boatBp = BLUEPRINTS.find((b) => b.id === 'lake_airboat');
      if (boatBp) {
        this.assemblies.push(createBlueprintAssembly(boatBp, 1840, 1525, 0));
      }
      // 3. A Aether Spring Launchpad near the meadow so players can try the Paraglider right away!
      const springBp = BLUEPRINTS.find((b) => b.id === 'sky_launcher');
      if (springBp) {
        this.assemblies.push(createBlueprintAssembly(springBp, this.world.spawnX - 130, this.world.spawnY + 95, 0));
      }
      // 4. Loose parts near the campsite to practice Gravhand fusing immediately!
      this.assemblies.push(createSingleAssembly('timber_deck', this.world.spawnX - 75, this.world.spawnY - 120, 0));
      this.assemblies.push(createSingleAssembly('aether_fan', this.world.spawnX - 10, this.world.spawnY - 145, 0));
      this.assemblies.push(createSingleAssembly('flame_emitter', this.world.spawnX + 45, this.world.spawnY - 135, 0));
    }

    initWorldLife() {
      this.enemies = [];
      // Friendly/exciting Gloop Slimes & Grubkin Camp Warriors
      const spawns = [
        // Grubkin camp in the northwest ruins
        { kind: 'grubkin', x: 960, y: 900 },
        { kind: 'grubkin', x: 1020, y: 970 },
        { kind: 'grubkin', x: 910, y: 970 },
        // Meadow & forest Gloops
        { kind: 'gloop', x: 1210, y: 1470, color: '#3bc9db' },
        { kind: 'gloop', x: 1150, y: 1520, color: '#3bc9db' },
        { kind: 'gloop', x: 1940, y: 980, color: '#ff922b' },
        { kind: 'gloop', x: 2010, y: 1040, color: '#3bc9db' },
        // Eastern ruins guards
        { kind: 'grubkin', x: 2610, y: 1120 },
        { kind: 'grubkin', x: 2680, y: 1220 },
        { kind: 'gloop', x: 2740, y: 1020, color: '#9775fa' },
        // Island guardian near the Sky Beacon
        { kind: 'gloop', x: 2260, y: 1540, color: '#38d9a9' },
        // Western forest
        { kind: 'grubkin', x: 680, y: 1380 },
        { kind: 'gloop', x: 750, y: 1440, color: '#3bc9db' },
      ];
      for (const s of spawns) {
        this.enemies.push({
          kind: s.kind,
          x: s.x,
          y: s.y,
          homeX: s.x,
          homeY: s.y,
          vx: 0,
          vy: 0,
          hp: s.kind === 'grubkin' ? 5 : 3,
          maxHp: s.kind === 'grubkin' ? 5 : 3,
          color: s.color || '#d9534f',
          facing: Math.random() * Math.PI * 2,
          hopPhase: Math.random() * Math.PI * 2,
          alert: 0,
          attackCooldown: 0,
          hurtTimer: 0,
          burnTimer: 0,
        });
      }

      // Drifting pollen motes / fireflies
      this.ambientMotes = [];
      for (let i = 0; i < 95; i++) {
        this.ambientMotes.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          phase: Math.random() * Math.PI * 2,
          speed: 10 + Math.random() * 18,
          size: 2 + Math.random() * 2.5,
        });
      }

      // Soft drifting Skyreach cloud shadows
      this.cloudShadows = [];
      for (let i = 0; i < 12; i++) {
        this.cloudShadows.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          rx: 150 + Math.random() * 180,
          ry: 85 + Math.random() * 95,
          speed: 14 + Math.random() * 12,
        });
      }
    }

    // Pre-bake painterly terrain (meadows, trails, beaches, turquoise lakes, stone plazas)
    buildTerrainCache() {
      const scale = 0.25; // 850x650 smooth painted canvas scaled 4x with linear smoothing = soft watercolor feel!
      const cw = Math.ceil(WORLD_W * scale);
      const ch = Math.ceil(WORLD_H * scale);
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(cw, ch);
      const data = img.data;

      for (let py = 0; py < ch; py++) {
        const wy = py / scale;
        for (let px = 0; px < cw; px++) {
          const wx = px / scale;
          const n1 = this.world.noise(wx * 0.0028, wy * 0.0028);
          const n2 = this.world.noise2(wx * 0.011, wy * 0.011);

          let r, g, b;
          if (this.world.isWater(wx, wy)) {
            // Deep turquoise Mirror Lake gradient
            const depthNoise = n1 * 0.6 + n2 * 0.4;
            r = Math.round(36 + depthNoise * 26);
            g = Math.round(145 + depthNoise * 42);
            b = Math.round(182 + depthNoise * 38);
          } else if (this.world.isShore(wx, wy)) {
            // Warm sunlit sand beach
            r = Math.round(218 + n2 * 22);
            g = Math.round(198 + n2 * 20);
            b = Math.round(142 + n2 * 18);
          } else {
            // Sunlit painterly Skyreach emerald meadow with subtle golden patches near Sky Beacon
            const goldenZone = wy < 1050 && wx > 1750 ? clamp((wx - 1750) / 500, 0, 1) * clamp((1050 - wy) / 450, 0, 1) : 0;
            const pathD = this.world.distToPath(wx, wy);
            const blend = n1 * 0.65 + n2 * 0.35;
            r = lerp(74 + blend * 40, 166 + blend * 30, goldenZone * 0.65);
            g = lerp(146 + blend * 44, 168 + blend * 28, goldenZone * 0.55);
            b = lerp(64 + blend * 24, 72 + blend * 20, goldenZone * 0.4);

            if (pathD < 46) {
              const pt = clamp(1 - (pathD - 18) / 28, 0, 1);
              r = lerp(r, 186 + n2 * 20, pt * 0.85);
              g = lerp(g, 160 + n2 * 18, pt * 0.85);
              b = lerp(b, 114 + n2 * 14, pt * 0.85);
            }
          }

          const o = (py * cw + px) * 4;
          data[o] = clamp(Math.round(r), 0, 255);
          data[o + 1] = clamp(Math.round(g), 0, 255);
          data[o + 2] = clamp(Math.round(b), 0, 255);
          data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);

      // Paint subtle ancient stone plaza rings onto cached terrain
      ctx.save();
      ctx.scale(scale, scale);
      for (const pl of this.world.skyPlatforms) {
        ctx.fillStyle = pl.style === 'camp' ? 'rgba(130, 108, 76, 0.55)' : 'rgba(182, 188, 178, 0.72)';
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pl.style === 'shrine_ring' ? 'rgba(65, 240, 195, 0.65)' : 'rgba(115, 122, 112, 0.65)';
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ctx.restore();

      return c;
    }

    buildMinimapCache() {
      const c = document.createElement('canvas');
      c.width = 210;
      c.height = 160;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.terrainCanvas, 0, 0, c.width, c.height);
      const sx = c.width / WORLD_W;
      const sy = c.height / WORLD_H;

      // Trees dots
      ctx.fillStyle = 'rgba(28, 86, 36, 0.65)';
      for (const t of this.world.trees) {
        ctx.fillRect(t.x * sx - 1, t.y * sy - 1, 2.5, 2.5);
      }
      // Shrines glow markers
      for (const s of this.world.shrines) {
        ctx.fillStyle = '#40ffd0';
        ctx.beginPath();
        ctx.arc(s.x * sx, s.y * sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return c;
    }

    showToast(msg, dur = 2.4) {
      this.toastTimer = dur;
      const el = document.getElementById('toast');
      if (el) {
        el.textContent = msg;
        el.classList.add('visible');
      }
    }

    resize() {
      const dpr = this.ecoMode ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(window.innerWidth * dpr);
      this.canvas.height = Math.floor(window.innerHeight * dpr);
      this.canvas.style.width = window.innerWidth + 'px';
      this.canvas.style.height = window.innerHeight + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        const code = e.code;

        if (code === 'KeyB' || code === 'Tab') {
          e.preventDefault();
          this.toggleBuildMenu();
          return;
        }
        if (code === 'Escape') {
          if (this.gravhand.heldId !== null) {
            this.releaseGravhand(false);
            return;
          }
          if (this.buildMenuOpen) this.toggleBuildMenu(false);
          if (this.helpOpen) this.toggleHelp(false);
          return;
        }
        if (code === 'KeyI' || code === 'KeyH') {
          this.toggleHelp();
          return;
        }
        if (code === 'KeyC') {
          this.freeBuild = !this.freeBuild;
          this.updateHUD();
          if (this.buildMenuOpen) this.renderBuildMenu();
          this.showToast(
            this.freeBuild
              ? 'Free-Build Mode: Unlimited Aether Capsules & Battery!'
              : 'Adventure Mode: Spend Gleams & manage Aether Battery!',
            2.4
          );
          return;
        }
        if (code === 'KeyM') {
          this.trackpadMode = !this.trackpadMode;
          this.updateHUD();
          this.showToast(
            this.trackpadMode
              ? 'Trackpad Mode: Left-Click uses Gravhand / Places Parts!'
              : 'Action Mode: Left-Click = Sword, Right-Click / U = Gravhand',
            2.4
          );
          return;
        }
        if (code === 'KeyT') {
          this.advanceTimeOfDay();
          return;
        }
        if (code === 'KeyP') {
          this.togglePause();
          return;
        }
        if (code === 'KeyU') {
          this.toggleGravhandAtCursor();
          return;
        }
        if (code === 'KeyF') {
          e.preventDefault();
          this.spawnSelectedPartAtCursor();
          return;
        }
        if (code === 'KeyR') {
          this.rotateHeldAssembly(Math.PI / 8);
          return;
        }
        if (code === 'KeyQ') {
          this.unfuseNearCursor();
          return;
        }
        if (code === 'Backspace' || code === 'Delete') {
          this.deleteHeldOrHovered();
          return;
        }
        if (code === 'KeyE') {
          this.interactNearby();
          return;
        }
        if (code === 'KeyG') {
          this.toggleNearbyAetherPower();
          return;
        }
        if (code === 'Space') {
          e.preventDefault();
          if (!this.keys.Space) this.onSpacePressed();
        }
        if (code === 'Equal' || code === 'NumpadAdd') {
          this.camera.zoom = clamp(this.camera.zoom + 0.12, 0.65, 1.65);
          return;
        }
        if (code === 'Minus' || code === 'NumpadSubtract') {
          this.camera.zoom = clamp(this.camera.zoom - 0.12, 0.65, 1.65);
          return;
        }

        if (code.startsWith('Digit')) {
          const n = parseInt(code.slice(5), 10);
          if (n >= 1 && n <= 9) {
            this.selectedSlot = n - 1;
            this.renderHotbar();
            return;
          }
        }

        this.keys[code] = true;
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
        this.mouse.left = false;
        this.mouse.right = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
        this.mouse.inCanvas = true;
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.mouse.inCanvas = false;
        this.mouse.left = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.buildMenuOpen || this.helpOpen) return;
        this.audio.ensure();
        this.updateMouseWorld();

        if (e.button === 0) {
          this.mouse.left = true;
          if (this.gravhand.heldId !== null) {
            this.releaseGravhand(true);
            return;
          }
          if (this.trackpadMode) {
            const hit = this.findAssemblyAt(this.mouse.worldX, this.mouse.worldY);
            if (hit) this.grabAssembly(hit);
            else this.spawnSelectedPartAtCursor();
          } else {
            this.hero.chargeTime = 0;
            this.startSwordSlash();
          }
        } else if (e.button === 2) {
          this.mouse.right = true;
          this.toggleGravhandAtCursor();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          if (this.mouse.left && !this.trackpadMode && this.hero.chargeTime >= 0.45 && this.hero.ridingAssemblyId === null) {
            this.triggerSpinAttack();
          }
          this.hero.chargeTime = 0;
          this.mouse.left = false;
        }
        if (e.button === 2) {
          this.mouse.right = false;
        }
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (this.buildMenuOpen) return;
          e.preventDefault();
          if (this.gravhand.heldId !== null) {
            this.rotateHeldAssembly(e.deltaY > 0 ? Math.PI / 12 : -Math.PI / 12);
          } else {
            const dir = e.deltaY > 0 ? 1 : -1;
            this.selectedSlot = (this.selectedSlot + dir + 9) % 9;
            this.renderHotbar();
          }
        },
        { passive: false }
      );

      // HUD buttons
      const byId = (id) => document.getElementById(id);
      byId('btnQuickbuild').addEventListener('click', () => this.toggleBuildMenu(undefined, 'quickbuild'));
      byId('btnParts').addEventListener('click', () => this.toggleBuildMenu(undefined, 'parts'));
      byId('btnFreeBuild').addEventListener('click', () => {
        this.freeBuild = !this.freeBuild;
        this.updateHUD();
        if (this.buildMenuOpen) this.renderBuildMenu();
      });
      byId('btnTrackpad').addEventListener('click', () => {
        this.trackpadMode = !this.trackpadMode;
        this.updateHUD();
      });
      byId('fpsSelect').addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        if (val >= 15 && val <= 60) {
          this.targetFps = val;
          this.saveLocal(false);
          this.showToast(`Frame rate capped to ${val} FPS`, 1.6);
        }
      });
      byId('btnEco').addEventListener('click', () => {
        this.ecoMode = !this.ecoMode;
        this.resize();
        this.updateHUD();
        this.saveLocal(false);
        this.showToast(
          this.ecoMode
            ? 'Eco Mode On: Lower GPU load to keep laptop cool'
            : 'High Quality Mode: Full HiDPI & cloud shadows',
          1.8
        );
      });
      byId('btnPause').addEventListener('click', () => this.togglePause());
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !this.paused) {
          this.lastFrame = performance.now();
          this.scheduleNextFrame();
        }
      });
      byId('btnTime').addEventListener('click', () => this.advanceTimeOfDay());
      byId('btnMute').addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        byId('btnMute').textContent = this.audio.muted ? 'Sound: Off' : 'Sound: On';
      });
      byId('btnSave').addEventListener('click', () => this.saveLocal(true));
      byId('btnReset').addEventListener('click', () => this.resetWorld());
      byId('btnHelp').addEventListener('click', () => this.toggleHelp());
      byId('btnCloseBuild').addEventListener('click', () => this.toggleBuildMenu(false));
      byId('btnCloseHelp').addEventListener('click', () => this.toggleHelp(false));
      byId('tabQuickbuild').addEventListener('click', () => {
        this.activeMenuTab = 'quickbuild';
        this.renderBuildMenu();
      });
      byId('tabParts').addEventListener('click', () => {
        this.activeMenuTab = 'parts';
        this.renderBuildMenu();
      });
    }

    advanceTimeOfDay() {
      const stops = [0.04, 0.25, 0.54, 0.80];
      const names = ['Golden Dawn', 'Sunlit Noon', 'Amber Sunset', 'Starry Skyreach Night'];
      let idx = 0;
      for (let i = 0; i < stops.length; i++) {
        if (this.timeOfDay < stops[i] - 0.02) {
          idx = i;
          break;
        }
      }
      this.timeOfDay = stops[idx];
      this.showToast(`Time: ${names[idx]}`, 1.4);
    }

    toggleBuildMenu(force, tab) {
      if (tab) this.activeMenuTab = tab;
      this.buildMenuOpen = force !== undefined ? force : !this.buildMenuOpen;
      if (this.buildMenuOpen) {
        this.helpOpen = false;
        document.getElementById('helpModal').classList.remove('open');
        this.renderBuildMenu();
      }
      document.getElementById('buildModal').classList.toggle('open', this.buildMenuOpen);
    }

    toggleHelp(force) {
      this.helpOpen = force !== undefined ? force : !this.helpOpen;
      if (this.helpOpen) {
        this.buildMenuOpen = false;
        document.getElementById('buildModal').classList.remove('open');
      }
      document.getElementById('helpModal').classList.toggle('open', this.helpOpen);
    }

    updateMouseWorld() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      this.mouse.worldX = (this.mouse.x - vw / 2) / this.camera.zoom + this.camera.x;
      this.mouse.worldY = (this.mouse.y - vh / 2) / this.camera.zoom + this.camera.y;
    }

    // ---- Gravhand & Building Actions ----
    findAssemblyAt(wx, wy, ignoreId = null) {
      for (let i = this.assemblies.length - 1; i >= 0; i--) {
        const asm = this.assemblies[i];
        if (asm.id === ignoreId) continue;
        for (const p of asm.parts) {
          const def = PART_DEFS[p.kind];
          if (!def) continue;
          const wp = partWorldPos(asm, p);
          const dx = wx - wp.x;
          const dy = wy - wp.y;
          const c = Math.cos(-wp.rot);
          const s = Math.sin(-wp.rot);
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          if (Math.abs(lx) <= def.w / 2 + 12 && Math.abs(ly) <= def.h / 2 + 12) {
            return asm;
          }
        }
      }
      return null;
    }

    grabAssembly(asm) {
      if (!asm) return;
      if (this.hero.ridingAssemblyId === asm.id) this.hero.ridingAssemblyId = null;
      this.gravhand.heldId = asm.id;
      asm.vx = 0;
      asm.vy = 0;
      asm.vAngle = 0;
      this.audio.gravhandGrab();
      this.showToast('Gravhand: Move near another part to FUSE · R/Wheel to Rotate · Click to Drop', 2.2);
    }

    toggleGravhandAtCursor() {
      this.updateMouseWorld();
      if (this.gravhand.heldId !== null) {
        this.releaseGravhand(true);
        return;
      }
      const hit = this.findAssemblyAt(this.mouse.worldX, this.mouse.worldY);
      if (hit && Math.hypot(hit.x - this.hero.x, hit.y - this.hero.y) < 380) {
        this.grabAssembly(hit);
      } else {
        // If empty ground, conveniently spawn the selected hotbar part right into Gravhand!
        this.spawnSelectedPartAtCursor(true);
      }
    }

    spawnSelectedPartAtCursor(holdImmediately = false) {
      this.updateMouseWorld();
      const kind = this.hotbar[this.selectedSlot];
      const def = PART_DEFS[kind];
      if (!def) return;
      if (!this.freeBuild && this.hero.gleams < def.cost) {
        this.showToast(`Need ${def.cost} Gleams (or press C for Free-Build)!`, 2.0);
        return;
      }
      if (!this.freeBuild) this.hero.gleams -= def.cost;

      // Clamp spawn within reach of hero
      const dx = this.mouse.worldX - this.hero.x;
      const dy = this.mouse.worldY - this.hero.y;
      const dist = Math.hypot(dx, dy);
      const maxD = 240;
      const sx = dist > maxD ? this.hero.x + (dx / dist) * maxD : this.mouse.worldX;
      const sy = dist > maxD ? this.hero.y + (dy / dist) * maxD : this.mouse.worldY;

      const asm = createSingleAssembly(kind, sx, sy, 0);
      this.assemblies.push(asm);
      this.spawnEmeraldParticles(sx, sy, 14);
      this.audio.gravhandGrab();
      this.updateHUD();

      if (holdImmediately) {
        this.gravhand.heldId = asm.id;
      } else {
        // Auto-fuse if spawned right next to another part!
        const snap = this.findSnapTarget(asm);
        if (snap) {
          mergeAssemblies(snap, asm);
          this.assemblies = this.assemblies.filter((a) => a.id !== asm.id);
          this.audio.gravhandFuse();
          this.spawnEmeraldParticles(sx, sy, 20);
          this.showToast(`Fused ${def.name}!`, 1.4);
        }
      }
    }

    spawnBlueprint(bp) {
      if (!this.freeBuild && this.hero.gleams < bp.cost) {
        this.showToast(`Need ${bp.cost} Gleams for ${bp.name} (or press C for Free-Build)!`, 2.2);
        return;
      }
      if (!this.freeBuild) this.hero.gleams -= bp.cost;
      const fx = this.hero.x + Math.cos(this.hero.facing) * 125;
      const fy = this.hero.y + Math.sin(this.hero.facing) * 125;
      const asm = createBlueprintAssembly(bp, fx, fy, this.hero.facing);
      this.assemblies.push(asm);
      this.spawnEmeraldParticles(fx, fy, 36);
      this.audio.quickbuild();
      this.toggleBuildMenu(false);
      this.updateHUD();
      this.showToast(`Autobuilt ${bp.name}! Press E near Steering Stick to ride, or G to power on!`, 3.0);
    }

    rotateHeldAssembly(delta) {
      if (this.gravhand.heldId === null) return;
      const held = this.assemblies.find((a) => a.id === this.gravhand.heldId);
      if (held) {
        held.angle += delta;
        this.audio.tone(520, 620, 0.05, 'sine', 0.04);
      }
    }

    findSnapTarget(held) {
      let bestTarget = null;
      let bestDist = 76;
      for (const other of this.assemblies) {
        if (other.id === held.id) continue;
        for (const hp of held.parts) {
          const hwp = partWorldPos(held, hp);
          for (const op of other.parts) {
            const owp = partWorldPos(other, op);
            const d = Math.hypot(hwp.x - owp.x, hwp.y - owp.y);
            if (d < bestDist) {
              bestDist = d;
              bestTarget = other;
            }
          }
        }
      }
      return bestTarget;
    }

    releaseGravhand(allowFuse = true) {
      const held = this.assemblies.find((a) => a.id === this.gravhand.heldId);
      this.gravhand.heldId = null;
      this.gravhand.snapTargetId = null;
      if (!held) return;

      if (allowFuse) {
        const target = this.findSnapTarget(held);
        if (target) {
          mergeAssemblies(target, held);
          this.assemblies = this.assemblies.filter((a) => a.id !== held.id);
          this.audio.gravhandFuse();
          this.spawnEmeraldParticles(held.x, held.y, 24);
          this.showToast(`Gravhand Fused! (${target.parts.length} parts connected)`, 1.6);
          return;
        }
      }
      this.audio.tone(360, 260, 0.09, 'sine', 0.05);
    }

    unfuseNearCursor() {
      this.updateMouseWorld();
      const target =
        this.gravhand.heldId !== null
          ? this.assemblies.find((a) => a.id === this.gravhand.heldId)
          : this.findAssemblyAt(this.mouse.worldX, this.mouse.worldY);
      if (!target || target.parts.length <= 1) {
        this.showToast('Aim at a fused contraption and press Q to unfuse a part.', 1.8);
        return;
      }
      const detached = unfuseLastPart(target);
      if (detached) {
        this.assemblies.push(detached);
        this.audio.gravhandUnfuse();
        this.spawnEmeraldParticles(detached.x, detached.y, 12);
        this.showToast('Part detached!', 1.2);
      }
    }

    deleteHeldOrHovered() {
      this.updateMouseWorld();
      let target = null;
      if (this.gravhand.heldId !== null) {
        target = this.assemblies.find((a) => a.id === this.gravhand.heldId);
        this.gravhand.heldId = null;
      } else {
        target = this.findAssemblyAt(this.mouse.worldX, this.mouse.worldY);
      }
      if (!target) return;
      if (this.hero.ridingAssemblyId === target.id) this.hero.ridingAssemblyId = null;
      this.assemblies = this.assemblies.filter((a) => a.id !== target.id);
      this.spawnEmeraldParticles(target.x, target.y, 18);
      this.audio.gravhandUnfuse();
      this.showToast('Recalled construct into Aether Capsules.', 1.4);
    }

    toggleNearbyAetherPower() {
      let toggled = 0;
      for (const asm of this.assemblies) {
        if (Math.hypot(asm.x - this.hero.x, asm.y - this.hero.y) < 260) {
          asm.active = !asm.active;
          toggled++;
        }
      }
      if (toggled > 0) {
        this.audio.aetherToggle(true);
        this.showToast('Toggled Aether Power!', 1.1);
      }
    }

    interactNearby() {
      // 1. If riding a Steering Stick, dismount
      if (this.hero.ridingAssemblyId !== null) {
        const asm = this.assemblies.find((a) => a.id === this.hero.ridingAssemblyId);
        this.hero.ridingAssemblyId = null;
        if (asm) {
          asm.active = false;
          this.hero.x = asm.x + Math.cos(asm.angle + Math.PI / 2) * 44;
          this.hero.y = asm.y + Math.sin(asm.angle + Math.PI / 2) * 44;
        }
        this.audio.aetherToggle(false);
        this.showToast('Dismounted Steering Stick', 1.2);
        return;
      }

      // 2. Check nearby Steering Stick to ride!
      for (const asm of this.assemblies) {
        for (const p of asm.parts) {
          if (p.kind !== 'steering_stick') continue;
          const wp = partWorldPos(asm, p);
          if (Math.hypot(wp.x - this.hero.x, wp.y - this.hero.y) < 68) {
            this.hero.ridingAssemblyId = asm.id;
            asm.active = true;
            this.audio.aetherToggle(true);
            this.showToast('Driving Aether Contraption! WASD to Steer · E to Dismount', 2.4);
            return;
          }
        }
      }

      // 3. Check nearby Light Beacon
      for (const s of this.world.shrines) {
        if (Math.hypot(s.x - this.hero.x, s.y - this.hero.y) < 95) {
          s.activated = true;
          this.hero.hp = this.hero.maxHp;
          this.hero.stamina = this.hero.maxStamina;
          this.hero.battery = this.hero.maxBattery;
          this.hero.gleams += 50;
          this.audio.shrineChime();
          this.spawnEmeraldParticles(s.x, s.y, 40);
          this.updateHUD();
          this.showToast(`${s.name} Blessed! Full Hearts, Battery & +50 Gleams!`, 3.0);
          return;
        }
      }

      // 4. Check nearby Treasure Chests
      for (const ch of this.world.chests) {
        if (!ch.opened && Math.hypot(ch.x - this.hero.x, ch.y - this.hero.y) < 70) {
          ch.opened = true;
          this.hero.gleams += ch.gleams;
          this.audio.shrineChime();
          this.spawnGoldParticles(ch.x, ch.y, 28);
          this.updateHUD();
          this.showToast(`Opened ${ch.reward}! +${ch.gleams} Gleams!`, 2.6);
          return;
        }
      }

      // 5. Otherwise toggle nearby Aether power!
      this.toggleNearbyAetherPower();
    }

    // ---- Combat & Hero Actions ----
    onSpacePressed() {
      const h = this.hero;
      if (h.ridingAssemblyId !== null) return;
      // If airborne (launched by Aether Spring), toggle Paraglider!
      if (h.z > 12) {
        h.gliding = !h.gliding;
        if (h.gliding) {
          this.audio.dodge();
          this.showToast('Paraglider Deployed!', 1.2);
        }
        return;
      }
      // Dodge roll!
      if (h.dodgeTimer <= 0 && h.stamina >= 18 && !h.exhausted) {
        h.stamina = Math.max(0, h.stamina - 18);
        h.dodgeTimer = 0.28;
        h.invulnTimer = 0.34;
        const dir = this.getMoveAngle() ?? h.facing;
        h.facing = dir;
        h.dodgeVx = Math.cos(dir) * 430;
        h.dodgeVy = Math.sin(dir) * 430;
        this.audio.dodge();
        for (let i = 0; i < 7; i++) {
          this.particles.push({
            x: h.x + (Math.random() - 0.5) * 14,
            y: h.y + 8,
            vx: -Math.cos(dir) * 60 + (Math.random() - 0.5) * 50,
            vy: -Math.sin(dir) * 60 + (Math.random() - 0.5) * 50,
            size: 4 + Math.random() * 4,
            color: 'rgba(235, 228, 200, 0.75)',
            life: 0.35,
            maxLife: 0.35,
          });
        }
      }
    }

    getMoveAngle() {
      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      if (mx === 0 && my === 0) return null;
      return Math.atan2(my, mx);
    }

    startSwordSlash() {
      const h = this.hero;
      if (h.ridingAssemblyId !== null || h.slashTimer > 0.06) return;
      h.facing = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      h.slashAngle = h.facing;
      h.slashCombo = h.comboWindow > 0 ? (h.slashCombo + 1) % 3 : 0;
      h.slashDuration = h.slashCombo === 2 ? 0.28 : 0.2;
      h.slashTimer = h.slashDuration;
      h.comboWindow = 0.52;
      this.audio.swordSlash(h.slashCombo);
      this.applySwordHit(h.slashAngle, 72, 1.35, h.slashCombo === 2 ? 2 : 1);
    }

    triggerSpinAttack() {
      const h = this.hero;
      if (h.stamina < 20 || h.exhausted) return;
      h.stamina = Math.max(0, h.stamina - 24);
      h.spinTimer = 0.36;
      this.camera.shake = Math.max(this.camera.shake, 7);
      this.audio.spinAttack();
      this.applySwordHit(0, 96, Math.PI * 2, 3);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        this.particles.push({
          x: h.x + Math.cos(a) * 44,
          y: h.y + Math.sin(a) * 44,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          size: 4,
          color: '#6bf5ff',
          life: 0.3,
          maxLife: 0.3,
        });
      }
    }

    applySwordHit(centerAngle, reach, arcHalf, dmg) {
      const h = this.hero;

      // 1. Cut tall grass tufts for classic Gleams & Hearts!
      for (const g of this.world.grassTufts) {
        if (g.cut) continue;
        const d = Math.hypot(g.x - h.x, g.y - h.y);
        if (d > reach) continue;
        if (arcHalf < Math.PI && Math.abs(angleDiff(centerAngle, Math.atan2(g.y - h.y, g.x - h.x))) > arcHalf) continue;
        g.cut = true;
        for (let k = 0; k < 4; k++) {
          this.particles.push({
            x: g.x,
            y: g.y,
            vx: (Math.random() - 0.5) * 90,
            vy: -25 - Math.random() * 55,
            size: 3.5,
            color: g.tint,
            life: 0.4,
            maxLife: 0.4,
          });
        }
        const roll = Math.random();
        if (roll < 0.14) {
          this.pickups.push({ kind: 'gleam', value: roll < 0.03 ? 5 : 1, x: g.x, y: g.y, vy: -45, age: 0 });
        } else if (roll < 0.18 && h.hp < h.maxHp) {
          this.pickups.push({ kind: 'heart', value: 2, x: g.x, y: g.y, vy: -45, age: 0 });
        }
      }

      // 2. Hit Aether assemblies to toggle power
      for (const asm of this.assemblies) {
        if (Math.hypot(asm.x - h.x, asm.y - h.y) < reach + 42) {
          let hasAether = false;
          for (const p of asm.parts) {
            const def = PART_DEFS[p.kind];
            if (def && def.aether) hasAether = true;
            if (p.kind === 'aether_spring') {
              p.springBounce = 1.0;
              this.audio.springBounce();
            }
          }
          if (hasAether) {
            asm.active = !asm.active;
            this.audio.aetherToggle(asm.active);
            this.spawnEmeraldParticles(asm.x, asm.y, 12);
          }
        }
      }

      // 3. Shake trees for falling golden leaves!
      for (const t of this.world.trees) {
        if (Math.hypot(t.x - h.x, t.y - h.y) < reach + t.r) {
          t.shake = 0.35;
          const leafCol = t.kind === 'golden' ? '#f7c948' : '#5ac449';
          for (let k = 0; k < 6; k++) {
            this.particles.push({
              x: t.x + (Math.random() - 0.5) * 44,
              y: t.y - 24 + (Math.random() - 0.5) * 26,
              vx: (Math.random() - 0.5) * 65,
              vy: 15 + Math.random() * 30,
              size: 4.5,
              color: leafCol,
              life: 0.9,
              maxLife: 0.9,
            });
          }
        }
      }

      // 4. Strike enemies!
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        const d = Math.hypot(en.x - h.x, en.y - h.y);
        if (d > reach + 16) continue;
        const ang = Math.atan2(en.y - h.y, en.x - h.x);
        if (arcHalf < Math.PI && Math.abs(angleDiff(centerAngle, ang)) > arcHalf) continue;
        this.damageEnemy(en, dmg, Math.cos(ang) * 260, Math.sin(ang) * 260);
      }
    }

    damageEnemy(en, dmg, kx, ky) {
      en.hp -= dmg;
      en.vx = kx;
      en.vy = ky;
      en.hurtTimer = 0.22;
      en.alert = 6.0;
      this.camera.shake = Math.max(this.camera.shake, 5);
      this.audio.hitEnemy();
      for (let k = 0; k < 8; k++) {
        this.particles.push({
          x: en.x,
          y: en.y,
          vx: (Math.random() - 0.5) * 160,
          vy: (Math.random() - 0.5) * 160,
          size: 4,
          color: '#ffe066',
          life: 0.25,
          maxLife: 0.25,
        });
      }
      if (en.hp <= 0) {
        this.audio.enemyDefeat();
        for (let k = 0; k < 16; k++) {
          this.particles.push({
            x: en.x + (Math.random() - 0.5) * 18,
            y: en.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 120,
            vy: (Math.random() - 0.5) * 120,
            size: 7 + Math.random() * 6,
            color: 'rgba(180, 120, 220, 0.7)',
            life: 0.55,
            maxLife: 0.55,
          });
        }
        // Drop Gleams!
        const drops = en.kind === 'grubkin' ? 3 : 2;
        for (let d = 0; d < drops; d++) {
          this.pickups.push({
            kind: 'gleam',
            value: en.kind === 'grubkin' ? 5 : 1,
            x: en.x + (Math.random() - 0.5) * 24,
            y: en.y + (Math.random() - 0.5) * 24,
            vy: -50,
            age: 0,
          });
        }
        this.enemies = this.enemies.filter((e) => e !== en);
      }
    }

    spawnEmeraldParticles(x, y, count = 16) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 110;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: 3 + Math.random() * 4,
          color: Math.random() < 0.5 ? '#3ef5c8' : '#d9ffea',
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
        });
      }
    }

    spawnGoldParticles(x, y, count = 18) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 120;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          size: 3.5 + Math.random() * 3.5,
          color: Math.random() < 0.5 ? '#ffd166' : '#fff3b0',
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
        });
      }
    }

    // Check if hero is standing on a floating bridge/deck over water
    isPointOnWalkableDeck(x, y) {
      for (const asm of this.assemblies) {
        if (asm.id === this.gravhand.heldId) continue;
        for (const p of asm.parts) {
          const def = PART_DEFS[p.kind];
          if (!def || !def.walkable) continue;
          const wp = partWorldPos(asm, p);
          const dx = x - wp.x;
          const dy = y - wp.y;
          const c = Math.cos(-wp.rot);
          const s = Math.sin(-wp.rot);
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          if (Math.abs(lx) <= def.w / 2 + 8 && Math.abs(ly) <= def.h / 2 + 8) {
            return asm;
          }
        }
      }
      return null;
    }

    // ---- Main Simulation Updates ----
    update(dt) {
      this.timeOfDay = (this.timeOfDay + dt / this.dayLength) % 1;
      if (this.camera.shake > 0) this.camera.shake = Math.max(0, this.camera.shake - dt * 24);
      this.gravhand.beamPhase += dt * 7;

      // Drift cloud shadows
      for (const cl of this.cloudShadows) {
        cl.x += cl.speed * dt;
        cl.y += cl.speed * 0.22 * dt;
        if (cl.x > WORLD_W + 300) cl.x = -300;
        if (cl.y > WORLD_H + 200) cl.y = -200;
      }

      // Drift ambient golden pollen / fireflies
      for (const m of this.ambientMotes) {
        m.x += Math.cos(this.elapsed * 0.7 + m.phase) * m.speed * dt;
        m.y += Math.sin(this.elapsed * 0.9 + m.phase) * m.speed * dt;
      }

      // Tree shake decay
      for (const t of this.world.trees) {
        if (t.shake > 0) t.shake = Math.max(0, t.shake - dt);
      }

      if (!this.buildMenuOpen && !this.helpOpen) {
        this.updateMouseWorld();
        this.updateHero(dt);
        this.updateAssemblies(dt);
        this.updateGravhand(dt);
        this.updateEnemies(dt);
        this.updatePickupsAndParticles(dt);
      }

      // Smooth camera follow
      const targetX = this.hero.x;
      const targetY = this.hero.y - this.hero.z * 0.55;
      this.camera.x = lerp(this.camera.x, targetX, Math.min(1, dt * 7.5));
      this.camera.y = lerp(this.camera.y, targetY, Math.min(1, dt * 7.5));

      const halfW = window.innerWidth / (2 * this.camera.zoom);
      const halfH = window.innerHeight / (2 * this.camera.zoom);
      this.camera.x = clamp(this.camera.x, halfW, WORLD_W - halfW);
      this.camera.y = clamp(this.camera.y, halfH, WORLD_H - halfH);

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          document.getElementById('toast').classList.remove('visible');
        }
      }

      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 30) {
        this.autoSaveTimer = 0;
        this.saveLocal(false);
      }
    }

    updateHero(dt) {
      const h = this.hero;
      if (h.slashTimer > 0) h.slashTimer = Math.max(0, h.slashTimer - dt);
      if (h.comboWindow > 0) h.comboWindow = Math.max(0, h.comboWindow - dt);
      if (h.spinTimer > 0) h.spinTimer = Math.max(0, h.spinTimer - dt);
      if (h.hurtTimer > 0) h.hurtTimer = Math.max(0, h.hurtTimer - dt);
      if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);

      if (this.mouse.left && !this.trackpadMode && h.ridingAssemblyId === null && this.gravhand.heldId === null) {
        h.chargeTime += dt;
      }

      // If riding an Aether Steering Stick, stick hero to the steering stick!
      if (h.ridingAssemblyId !== null) {
        const asm = this.assemblies.find((a) => a.id === h.ridingAssemblyId);
        if (!asm) {
          h.ridingAssemblyId = null;
        } else {
          const stick = asm.parts.find((p) => p.kind === 'steering_stick');
          const wp = stick ? partWorldPos(asm, stick) : { x: asm.x, y: asm.y, rot: asm.angle };
          h.x = wp.x - Math.cos(asm.angle) * 10;
          h.y = wp.y - Math.sin(asm.angle) * 10;
          h.facing = asm.angle;
          h.z = 6;
          h.gliding = false;
          this.updateScarf(dt);
          return;
        }
      }

      // Vertical Z physics (Aether Spring jump + Paraglider!)
      if (h.z > 0 || h.vz !== 0) {
        const grav = h.gliding ? 78 : 520;
        h.vz -= grav * dt;
        if (h.gliding && h.vz < -52) h.vz = -52;
        h.z += h.vz * dt;
        if (h.gliding && !this.freeBuild) {
          h.stamina = Math.max(0, h.stamina - 9 * dt);
          if (h.stamina <= 0) h.gliding = false;
        }
        if (h.z <= 0) {
          h.z = 0;
          h.vz = 0;
          h.gliding = false;
        }
      }

      // Movement input
      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      const moving = mx !== 0 || my !== 0;

      const onDeck = this.isPointOnWalkableDeck(h.x, h.y);
      const inWater = h.z <= 2 && !onDeck && this.world.isWater(h.x, h.y);
      const sprinting = moving && (this.keys.ShiftLeft || this.keys.ShiftRight) && !h.exhausted && !inWater && h.z <= 2;

      if (sprinting) {
        h.stamina = Math.max(0, h.stamina - 26 * dt);
        if (h.stamina <= 0) h.exhausted = true;
      } else if (!h.gliding) {
        h.stamina = Math.min(h.maxStamina, h.stamina + (h.exhausted ? 22 : 34) * dt);
        if (h.exhausted && h.stamina >= 35) h.exhausted = false;
      }

      if (h.dodgeTimer > 0) {
        h.dodgeTimer -= dt;
        h.vx = h.dodgeVx;
        h.vy = h.dodgeVy;
      } else if (moving) {
        const len = Math.hypot(mx, my);
        const speed = h.gliding ? 280 : inWater ? 115 : sprinting ? 295 : 205;
        h.vx = lerp(h.vx, (mx / len) * speed, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, (my / len) * speed, Math.min(1, dt * 14));
        h.facing = Math.atan2(my, mx);
        h.walkCycle += dt * (sprinting ? 14 : 9.5);

        // Sprint dust / water ripples
        if (Math.random() < (sprinting ? 0.45 : inWater ? 0.3 : 0.08)) {
          this.particles.push({
            x: h.x + (Math.random() - 0.5) * 12,
            y: h.y + 10,
            vx: -h.vx * 0.12 + (Math.random() - 0.5) * 24,
            vy: -h.vy * 0.12 + (Math.random() - 0.5) * 24,
            size: inWater ? 5 : 3.5,
            color: inWater ? 'rgba(205, 245, 255, 0.75)' : 'rgba(232, 224, 194, 0.65)',
            life: 0.35,
            maxLife: 0.35,
          });
        }
      } else {
        h.vx = lerp(h.vx, 0, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, 0, Math.min(1, dt * 14));
      }

      // Ride along gently if standing on a moving raft/deck
      if (onDeck && h.z <= 2) {
        h.x += onDeck.vx * dt;
        h.y += onDeck.vy * dt;
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;

      if (h.z < 18) {
        this.world.resolveCircleObstacles(h, 15);
        // Collide with solid built walls
        for (const asm of this.assemblies) {
          if (asm.id === this.gravhand.heldId) continue;
          for (const p of asm.parts) {
            const def = PART_DEFS[p.kind];
            if (!def || !def.solid) continue;
            const wp = partWorldPos(asm, p);
            const dx = h.x - wp.x;
            const dy = h.y - wp.y;
            const r = Math.min(def.w, def.h) * 0.55 + 14;
            const d = Math.hypot(dx, dy);
            if (d < r && d > 0.01) {
              h.x += (dx / d) * (r - d);
              h.y += (dy / d) * (r - d);
            }
          }
        }
      }

      // Check Aether Spring launch pads!
      if (h.z <= 4) {
        for (const asm of this.assemblies) {
          if (asm.id === this.gravhand.heldId) continue;
          for (const p of asm.parts) {
            if (p.kind !== 'aether_spring') continue;
            const wp = partWorldPos(asm, p);
            if (Math.hypot(h.x - wp.x, h.y - wp.y) < 24) {
              h.z = 8;
              h.vz = 330;
              h.gliding = true;
              p.springBounce = 1.0;
              this.audio.springBounce();
              this.spawnEmeraldParticles(wp.x, wp.y, 18);
              this.showToast('Launched! Gliding on Paraglider (Space to drop)', 1.8);
            }
          }
        }
      }

      this.updateScarf(dt);
    }

    updateScarf(dt) {
      const h = this.hero;
      const anchorX = h.x - Math.cos(h.facing) * 6;
      const anchorY = h.y - 12 - h.z;
      h.scarf[0].x = anchorX;
      h.scarf[0].y = anchorY;
      const windX = 24 + Math.sin(this.elapsed * 2.4) * 14;
      const windY = Math.cos(this.elapsed * 1.9) * 8;
      for (let i = 1; i < h.scarf.length; i++) {
        const prev = h.scarf[i - 1];
        const cur = h.scarf[i];
        cur.x += windX * dt * 0.6;
        cur.y += windY * dt * 0.6;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 1;
        const seg = 5.5;
        if (d > seg) {
          cur.x = prev.x + (dx / d) * seg;
          cur.y = prev.y + (dy / d) * seg;
        }
      }
    }

    updateGravhand(dt) {
      this.gravhand.hoverId = null;
      if (this.gravhand.heldId === null) {
        const hit = this.findAssemblyAt(this.mouse.worldX, this.mouse.worldY);
        if (hit && Math.hypot(hit.x - this.hero.x, hit.y - this.hero.y) < 380) {
          this.gravhand.hoverId = hit.id;
        }
        return;
      }

      const held = this.assemblies.find((a) => a.id === this.gravhand.heldId);
      if (!held) {
        this.gravhand.heldId = null;
        return;
      }

      // Gently pull held assembly toward cursor (clamped to Gravhand range)
      const dx = this.mouse.worldX - this.hero.x;
      const dy = this.mouse.worldY - this.hero.y;
      const dist = Math.hypot(dx, dy);
      const maxRange = 290;
      const tx = dist > maxRange ? this.hero.x + (dx / dist) * maxRange : this.mouse.worldX;
      const ty = dist > maxRange ? this.hero.y + (dy / dist) * maxRange : this.mouse.worldY;
      held.x = lerp(held.x, tx, Math.min(1, dt * 16));
      held.y = lerp(held.y, ty, Math.min(1, dt * 16));
      this.hero.facing = Math.atan2(held.y - this.hero.y, held.x - this.hero.x);

      const snap = this.findSnapTarget(held);
      this.gravhand.snapTargetId = snap ? snap.id : null;
    }

    updateAssemblies(dt) {
      let totalBatteryDrain = 0;

      for (const asm of this.assemblies) {
        if (asm.spawnGlow > 0) asm.spawnGlow = Math.max(0, asm.spawnGlow - dt * 1.4);
        if (asm.id === this.gravhand.heldId) continue;

        const isRidden = this.hero.ridingAssemblyId === asm.id;
        const onWater = this.world.isWater(asm.x, asm.y);
        let wheelCount = 0;
        let fanCount = 0;
        let sailCount = 0;
        let buoyant = false;
        let drain = 0;

        for (const p of asm.parts) {
          const def = PART_DEFS[p.kind];
          if (!def) continue;
          if (def.drive) wheelCount++;
          if (def.thrust) fanCount++;
          if (def.sail) sailCount++;
          if (def.buoyant) buoyant = true;
          if (p.springBounce > 0) p.springBounce = Math.max(0, p.springBounce - dt * 3.5);
          if (asm.active && def.energyUse) drain += def.energyUse;
        }

        if (asm.active && !this.freeBuild) {
          totalBatteryDrain += drain;
          if (this.hero.battery <= 0.5 && drain > 0.5) {
            asm.active = false;
          }
        }

        // Steering Stick input!
        let throttle = 0;
        let steer = 0;
        if (isRidden) {
          throttle = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
          steer = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
          if (steer !== 0) {
            asm.angle += steer * 2.2 * dt;
          }
        }

        // Propulsion forces
        if (asm.active) {
          // Fans always push along their facing direction (or controlled when ridden)
          if (fanCount > 0) {
            const thrustPower = isRidden ? (throttle !== 0 ? throttle : 0.15) : 0.75;
            const force = fanCount * (onWater ? 340 : 210) * thrustPower;
            asm.vx += Math.cos(asm.angle) * force * dt;
            asm.vy += Math.sin(asm.angle) * force * dt;
          }
          // Wheels drive smoothly on land!
          if (wheelCount > 0 && !onWater) {
            const driveInput = isRidden ? throttle : 0.45;
            const force = Math.min(4, wheelCount) * 185 * driveInput;
            asm.vx += Math.cos(asm.angle) * force * dt;
            asm.vy += Math.sin(asm.angle) * force * dt;
          }
        }

        // Gentle wind push on wooden sails over water!
        if (sailCount > 0 && onWater) {
          asm.vx += Math.cos(asm.angle) * 75 * sailCount * dt;
          asm.vy += Math.sin(asm.angle) * 75 * sailCount * dt;
        }

        // Damping & max speed
        const drag = onWater ? (buoyant ? 0.965 : 0.88) : wheelCount > 0 ? 0.94 : 0.86;
        asm.vx *= Math.pow(drag, dt * 60);
        asm.vy *= Math.pow(drag, dt * 60);

        const spd = Math.hypot(asm.vx, asm.vy);
        const maxSpd = onWater ? 270 : 310;
        if (spd > maxSpd) {
          asm.vx = (asm.vx / spd) * maxSpd;
          asm.vy = (asm.vy / spd) * maxSpd;
        }

        asm.x += asm.vx * dt;
        asm.y += asm.vy * dt;
        this.world.resolveCircleObstacles(asm, 30);

        // Animate parts (spinning fan blades, rolling wheel treads, flame damage, water wakes!)
        for (const p of asm.parts) {
          const wp = partWorldPos(asm, p);
          if (p.kind === 'aether_fan' && asm.active) {
            p.spin = (p.spin || 0) + dt * 22;
            if (Math.random() < 0.45) {
              const back = wp.rot + Math.PI;
              this.particles.push({
                x: wp.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 10,
                y: wp.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 10,
                vx: Math.cos(back) * 170,
                vy: Math.sin(back) * 170,
                size: 3.5,
                color: 'rgba(130, 255, 225, 0.72)',
                life: 0.28,
                maxLife: 0.28,
              });
            }
          } else if (p.kind === 'aether_wheel') {
            p.spin = (p.spin || 0) + (asm.active ? Math.max(spd * 0.04, 1.8) : spd * 0.04) * dt;
          } else if (p.kind === 'flame_emitter' && asm.active) {
            // Flame cone sparks & scorch enemies!
            if (Math.random() < 0.5) {
              this.particles.push({
                x: wp.x + Math.cos(wp.rot) * 26,
                y: wp.y + Math.sin(wp.rot) * 26,
                vx: Math.cos(wp.rot) * (150 + Math.random() * 80) + (Math.random() - 0.5) * 45,
                vy: Math.sin(wp.rot) * (150 + Math.random() * 80) + (Math.random() - 0.5) * 45,
                size: 5 + Math.random() * 4,
                color: Math.random() < 0.5 ? '#ff922b' : '#ffe066',
                life: 0.34,
                maxLife: 0.34,
              });
            }
            for (const en of this.enemies) {
              const d = Math.hypot(en.x - wp.x, en.y - wp.y);
              if (d < 95 && Math.abs(angleDiff(wp.rot, Math.atan2(en.y - wp.y, en.x - wp.x))) < 0.52) {
                if (en.burnTimer <= 0) {
                  en.burnTimer = 0.35;
                  this.damageEnemy(en, 1, Math.cos(wp.rot) * 120, Math.sin(wp.rot) * 120);
                }
              }
            }
          }
        }

        // Water wake ripples when moving across Mirror Lake
        if (onWater && spd > 28 && Math.random() < 0.55) {
          this.particles.push({
            x: asm.x - Math.cos(asm.angle) * 24 + (Math.random() - 0.5) * 24,
            y: asm.y - Math.sin(asm.angle) * 24 + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 24,
            vy: (Math.random() - 0.5) * 24,
            size: 6,
            color: 'rgba(215, 250, 255, 0.65)',
            life: 0.55,
            maxLife: 0.55,
          });
        }
      }

      // Aether Battery drain / recharge
      if (this.freeBuild) {
        this.hero.battery = this.hero.maxBattery;
      } else if (totalBatteryDrain > 0) {
        this.hero.battery = Math.max(0, this.hero.battery - totalBatteryDrain * dt);
      } else {
        this.hero.battery = Math.min(this.hero.maxBattery, this.hero.battery + 18 * dt);
      }
    }

    updateEnemies(dt) {
      const h = this.hero;
      for (const en of this.enemies) {
        if (en.hurtTimer > 0) en.hurtTimer -= dt;
        if (en.burnTimer > 0) en.burnTimer -= dt;
        if (en.attackCooldown > 0) en.attackCooldown -= dt;
        if (en.alert > 0) en.alert -= dt;

        en.hopPhase += dt * (en.kind === 'gloop' ? 4.8 : 6.5);

        const dist = Math.hypot(h.x - en.x, h.y - en.y);
        if (dist < 240 && h.z < 20) {
          en.alert = 4.0;
        }

        if (en.hurtTimer <= 0) {
          if (en.alert > 0 && dist < 320) {
            const ang = Math.atan2(h.y - en.y, h.x - en.x);
            en.facing = ang;
            const chaseSpd = en.kind === 'grubkin' ? 112 : 76;
            en.vx = lerp(en.vx, Math.cos(ang) * chaseSpd, Math.min(1, dt * 6));
            en.vy = lerp(en.vy, Math.sin(ang) * chaseSpd, Math.min(1, dt * 6));
          } else {
            // Gentle wander around home
            const hd = Math.hypot(en.homeX - en.x, en.homeY - en.y);
            if (hd > 95) {
              en.facing = Math.atan2(en.homeY - en.y, en.homeX - en.x);
            } else if (Math.random() < 0.015) {
              en.facing += (Math.random() - 0.5) * 1.6;
            }
            en.vx = lerp(en.vx, Math.cos(en.facing) * 32, Math.min(1, dt * 4));
            en.vy = lerp(en.vy, Math.sin(en.facing) * 32, Math.min(1, dt * 4));
          }
        } else {
          en.vx *= 0.9;
          en.vy *= 0.9;
        }

        const nx = en.x + en.vx * dt;
        const ny = en.y + en.vy * dt;
        if (!this.world.isWater(nx, ny)) {
          en.x = nx;
          en.y = ny;
        } else {
          en.facing += Math.PI * 0.7;
        }
        this.world.resolveCircleObstacles(en, 15);

        // Contact damage against hero
        if (dist < 28 && h.invulnTimer <= 0 && h.z < 12 && en.attackCooldown <= 0) {
          en.attackCooldown = 1.1;
          h.invulnTimer = 1.0;
          h.hurtTimer = 0.25;
          h.hp = Math.max(1, h.hp - 1);
          const kb = Math.atan2(h.y - en.y, h.x - en.x);
          h.vx = Math.cos(kb) * 260;
          h.vy = Math.sin(kb) * 260;
          this.camera.shake = 7;
          this.audio.hurt();
          this.updateHUD();
        }
      }
    }

    updatePickupsAndParticles(dt) {
      const h = this.hero;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.age += dt;
        const dx = h.x - pk.x;
        const dy = h.y - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < 105 && pk.age > 0.15) {
          pk.x += (dx / Math.max(1, d)) * 310 * dt;
          pk.y += (dy / Math.max(1, d)) * 310 * dt;
        }
        if (d < 24) {
          if (pk.kind === 'gleam') {
            h.gleams += pk.value;
            this.audio.gleam();
          } else if (pk.kind === 'heart') {
            h.hp = Math.min(h.maxHp, h.hp + pk.value);
            this.audio.gleam();
          }
          this.updateHUD();
          this.pickups.splice(i, 1);
        } else if (pk.age > 45) {
          this.pickups.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
      }

      // Ambient campfire sparks & Shrine spirit wisps!
      for (const cf of this.world.campfires) {
        if (Math.random() < 0.28) {
          this.particles.push({
            x: cf.x + (Math.random() - 0.5) * 10,
            y: cf.y - 4,
            vx: (Math.random() - 0.5) * 18,
            vy: -32 - Math.random() * 28,
            size: 3.5,
            color: Math.random() < 0.5 ? '#ff922b' : '#ffe066',
            life: 0.55,
            maxLife: 0.55,
          });
        }
      }
      for (const s of this.world.shrines) {
        if (Math.random() < 0.32) {
          const ang = this.elapsed * 2 + Math.random() * 0.4;
          this.particles.push({
            x: s.x + Math.cos(ang) * 28,
            y: s.y - 16 + Math.sin(ang) * 12,
            vx: Math.cos(ang + 1.4) * 22,
            vy: -42 - Math.random() * 24,
            size: 3.5,
            color: '#42ffd4',
            life: 0.85,
            maxLife: 0.85,
          });
        }
      }
    }

    // ---- Painterly Rendering ----
    render() {
      const ctx = this.ctx;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      ctx.clearRect(0, 0, vw, vh);
      ctx.fillStyle = '#1b5f7a';
      ctx.fillRect(0, 0, vw, vh);

      const shakeX = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      const shakeY = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;

      ctx.save();
      ctx.translate(vw / 2 + shakeX, vh / 2 + shakeY);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));

      const halfW = vw / (2 * this.camera.zoom) + 120;
      const halfH = vh / (2 * this.camera.zoom) + 120;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      // 1. Pre-baked painterly terrain (draw ONLY the visible viewport slice!)
      ctx.imageSmoothingEnabled = true;
      const tScaleX = this.terrainCanvas.width / WORLD_W;
      const tScaleY = this.terrainCanvas.height / WORLD_H;
      const sx = clamp(Math.floor(minX * tScaleX), 0, this.terrainCanvas.width - 1);
      const sy = clamp(Math.floor(minY * tScaleY), 0, this.terrainCanvas.height - 1);
      const sx2 = clamp(Math.ceil(maxX * tScaleX), sx + 1, this.terrainCanvas.width);
      const sy2 = clamp(Math.ceil(maxY * tScaleY), sy + 1, this.terrainCanvas.height);
      const sw = sx2 - sx;
      const sh = sy2 - sy;
      ctx.drawImage(
        this.terrainCanvas,
        sx,
        sy,
        sw,
        sh,
        sx / tScaleX,
        sy / tScaleY,
        sw / tScaleX,
        sh / tScaleY
      );

      // 2. Animated water shimmer ripples & bobbing lily pads
      this.drawWaterDetails(ctx, minX, maxX, minY, maxY);

      // 3. Wind-swept animated grass tufts & Skyreach wildflowers
      this.drawGrassAndFlowers(ctx, minX, maxX, minY, maxY);

      // 4. Campfires & Treasure Chests
      this.drawCampfiresAndChests(ctx, minX, maxX, minY, maxY);

      // 5. Ancient Aether Ruins & Light Beacons
      this.drawRuinsAndShrines(ctx, minX, maxX, minY, maxY);

      // 6. Mossy boulders & Luminous Stones
      this.drawRocks(ctx, minX, maxX, minY, maxY);

      // 7. Player-built Aether Contraptions & Cottage Structures
      for (const asm of this.assemblies) {
        if (asm.x < minX - 200 || asm.x > maxX + 200 || asm.y < minY - 200 || asm.y > maxY + 200) continue;
        drawAssembly(
          ctx,
          asm,
          this.elapsed,
          asm.id === this.gravhand.heldId,
          asm.id === this.gravhand.hoverId
        );
      }

      // 8. Pickups (glinting Gleams & pulsing Hearts)
      this.drawPickups(ctx);

      // 9. Animated Enemies
      this.drawEnemies(ctx, minX, maxX, minY, maxY);

      // 10. Hero (Champion with flowing scarf, Aether arm, sword slashes, paraglider & Stamina Wheel!)
      this.drawHero(ctx);

      // 11. Gravhand Emerald Energy Beam & Snap-Fuse Preview Line!
      this.drawGravhandBeam(ctx);

      // 12. Lush Swaying Trees (drawn above ground with dappled shadows!)
      this.drawTrees(ctx, minX, maxX, minY, maxY);

      // 13. Particles & Drifting Pollen / Fireflies
      this.drawParticlesAndMotes(ctx, minX, maxX, minY, maxY);

      // 14. Soft Drifting Cloud Shadows across Skyreach (skipped in Eco Mode to save GPU)
      if (!this.ecoMode) {
        ctx.fillStyle = 'rgba(18, 36, 48, 0.09)';
        for (const cl of this.cloudShadows) {
          ctx.beginPath();
          ctx.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 15. Context interaction prompt floating over nearby Beacon/Chest/Steering Stick
      this.drawContextPrompt(ctx);

      ctx.restore();

      // 16. Atmospheric Time-of-Day Golden Hour / Starry Night Tint & Dynamic Warm Glows!
      this.drawAtmosphereOverlay(ctx, vw, vh);

      // 17. Minimap (throttled to ~4 FPS to keep CPU cool)
      if (this.minimapTimer >= 0.25) {
        this.minimapTimer = 0;
        this.renderMinimap();
      }
    }

    drawWaterDetails(ctx, minX, maxX, minY, maxY) {
      // Shimmer waves on lakes
      ctx.strokeStyle = 'rgba(210, 250, 255, 0.34)';
      ctx.lineWidth = 2;
      for (const l of this.world.lakes) {
        if (l.x + l.rx < minX || l.x - l.rx > maxX || l.y + l.ry < minY || l.y - l.ry > maxY) continue;
        for (let i = 0; i < 18; i++) {
          const ang = i * 1.7;
          const dist = 0.22 + (i % 5) * 0.15;
          const wx = l.x + Math.cos(ang) * l.rx * dist + Math.sin(this.elapsed * 1.4 + i) * 14;
          const wy = l.y + Math.sin(ang) * l.ry * dist;
          if (!this.world.isWater(wx, wy)) continue;
          ctx.beginPath();
          ctx.moveTo(wx - 14, wy);
          ctx.quadraticCurveTo(wx, wy - 4, wx + 14, wy);
          ctx.stroke();
        }
      }

      // Bobbing lily pads
      for (const lp of this.world.lilyPads) {
        if (lp.x < minX || lp.x > maxX || lp.y < minY || lp.y > maxY) continue;
        const bob = Math.sin(this.elapsed * 2.2 + lp.phase) * 2;
        ctx.save();
        ctx.translate(lp.x, lp.y + bob);
        ctx.rotate(lp.rot + Math.sin(this.elapsed + lp.phase) * 0.08);
        ctx.fillStyle = '#3b9c52';
        ctx.beginPath();
        ctx.arc(0, 0, lp.r, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        if (lp.flower) {
          ctx.fillStyle = '#ffd6e7';
          ctx.beginPath();
          ctx.arc(2, -1, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(2, -1, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawGrassAndFlowers(ctx, minX, maxX, minY, maxY) {
      const windWave = this.elapsed * 2.4;
      ctx.lineWidth = 2;
      for (const g of this.world.grassTufts) {
        if (g.cut || g.x < minX || g.x > maxX || g.y < minY || g.y > maxY) continue;
        const sway = Math.sin(windWave + g.x * 0.015 + g.y * 0.01 + g.phase) * 5.5;
        ctx.strokeStyle = g.tint;
        ctx.beginPath();
        for (let b = 0; b < g.blades; b++) {
          const ox = (b - (g.blades - 1) / 2) * 3.5;
          ctx.moveTo(g.x + ox, g.y);
          ctx.quadraticCurveTo(g.x + ox + sway * 0.5, g.y - g.h * 0.6, g.x + ox + sway, g.y - g.h);
        }
        ctx.stroke();
      }

      for (const f of this.world.flowers) {
        if (f.x < minX || f.x > maxX || f.y < minY || f.y > maxY) continue;
        const sway = Math.sin(windWave * 1.1 + f.phase) * 2.5;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y - 3, f.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y - 3, f.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawCampfiresAndChests(ctx, minX, maxX, minY, maxY) {
      for (const cf of this.world.campfires) {
        if (cf.x < minX || cf.x > maxX || cf.y < minY || cf.y > maxY) continue;
        // Stone ring
        ctx.fillStyle = '#6c757d';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cf.x + Math.cos(a) * 14, cf.y + Math.sin(a) * 10, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crossed logs
        ctx.strokeStyle = '#6e4220';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(cf.x - 10, cf.y - 4);
        ctx.lineTo(cf.x + 10, cf.y + 5);
        ctx.moveTo(cf.x + 10, cf.y - 4);
        ctx.lineTo(cf.x - 10, cf.y + 5);
        ctx.stroke();
        // Flickering flame
        const flick = 1 + Math.sin(this.elapsed * 16 + cf.x) * 0.16;
        ctx.fillStyle = '#ff6b2b';
        ctx.beginPath();
        ctx.arc(cf.x, cf.y - 4, 9 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(cf.x, cf.y - 5, 5.5 * flick, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const ch of this.world.chests) {
        if (ch.x < minX || ch.x > maxX || ch.y < minY || ch.y > maxY) continue;
        ctx.save();
        ctx.translate(ch.x, ch.y);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ch.opened ? '#6c4b2b' : '#9c5a24';
        ctx.fillRect(-15, -10, 30, 20);
        ctx.strokeStyle = '#e6c24c';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-15, -10, 30, 20);
        ctx.fillStyle = ch.opened ? '#3b2410' : '#ffd166';
        ctx.fillRect(-4, -2, 8, 6);
        ctx.restore();
      }
    }

    drawRuinsAndShrines(ctx, minX, maxX, minY, maxY) {
      for (const ru of this.world.ruins) {
        if (ru.x < minX - 80 || ru.x > maxX + 80 || ru.y < minY - 80 || ru.y > maxY + 80) continue;
        ctx.save();
        ctx.translate(ru.x, ru.y);
        ctx.fillStyle = 'rgba(15, 28, 22, 0.25)';
        ctx.fillRect(-ru.w / 2 + 5, -ru.h / 2 + 7, ru.w, ru.h);

        ctx.fillStyle = '#8b9691';
        ctx.fillRect(-ru.w / 2, -ru.h / 2, ru.w, ru.h);
        ctx.fillStyle = '#aeb9b3';
        ctx.fillRect(-ru.w / 2 + 3, -ru.h / 2 + 2, ru.w - 6, 7);
        // Moss accent
        ctx.fillStyle = '#4e9c42';
        ctx.beginPath();
        ctx.arc(-ru.w * 0.25, -ru.h * 0.2, 8, 0, Math.PI * 2);
        ctx.arc(ru.w * 0.2, ru.h * 0.15, 6, 0, Math.PI * 2);
        ctx.fill();
        // Glowing Aether carving
        ctx.strokeStyle = 'rgba(66, 245, 200, 0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-ru.w / 2 + 6, -ru.h / 2 + 6, ru.w - 12, ru.h - 12);
        ctx.restore();
      }

      // Iconic Light Beacons with rotating glowing rings!
      for (const s of this.world.shrines) {
        if (s.x < minX - 100 || s.x > maxX + 100 || s.y < minY - 100 || s.y > maxY + 100) continue;
        ctx.save();
        ctx.translate(s.x, s.y);

        // Soft glowing ground halo
        const pulse = 0.8 + 0.2 * Math.sin(this.elapsed * 3.5);
        const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 74 * pulse);
        halo.addColorStop(0, s.activated ? 'rgba(72, 255, 210, 0.55)' : 'rgba(255, 180, 70, 0.45)');
        halo.addColorStop(1, 'rgba(72, 255, 210, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 74 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Carved stone obelisk base
        ctx.fillStyle = '#3d4a49';
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9b44a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Swirling concentric Aether Light Ring 
        ctx.save();
        ctx.translate(0, -14);
        ctx.rotate(this.elapsed * 1.1);
        ctx.strokeStyle = s.activated ? '#49ffd0' : '#ffb84d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 1.55);
        ctx.stroke();
        ctx.rotate(-this.elapsed * 2.2);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.restore();

        // Glowing core crystal
        ctx.fillStyle = s.activated ? '#b5fff0' : '#ffe099';
        ctx.beginPath();
        ctx.arc(0, -14, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    drawRocks(ctx, minX, maxX, minY, maxY) {
      for (const r of this.world.rocks) {
        if (r.x < minX - 40 || r.x > maxX + 40 || r.y < minY - 40 || r.y > maxY + 40) continue;
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.fillStyle = 'rgba(12, 25, 18, 0.25)';
        ctx.beginPath();
        ctx.ellipse(4, 6, r.r * 1.05, r.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = r.luminous ? '#4b6b73' : '#7a8385';
        ctx.beginPath();
        ctx.ellipse(0, 0, r.r, r.r * 0.8, r.angle * 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = r.luminous ? '#68f2e0' : '#9aa3a6';
        ctx.beginPath();
        ctx.ellipse(-r.r * 0.22, -r.r * 0.22, r.r * 0.45, r.r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawPickups(ctx) {
      for (const pk of this.pickups) {
        const bob = Math.sin(this.elapsed * 6 + pk.x) * 3;
        ctx.save();
        ctx.translate(pk.x, pk.y + bob);
        if (pk.kind === 'gleam') {
          ctx.fillStyle = pk.value >= 5 ? '#3b82f6' : '#22c55e';
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(6, -3);
          ctx.lineTo(6, 4);
          ctx.lineTo(0, 9);
          ctx.lineTo(-6, 4);
          ctx.lineTo(-6, -3);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#d9ffea';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(-3.5, -2, 4.5, 0, Math.PI * 2);
          ctx.arc(3.5, -2, 4.5, 0, Math.PI * 2);
          ctx.lineTo(0, 7);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawEnemies(ctx, minX, maxX, minY, maxY) {
      for (const en of this.enemies) {
        if (en.x < minX - 50 || en.x > maxX + 50 || en.y < minY - 50 || en.y > maxY + 50) continue;
        ctx.save();
        ctx.translate(en.x, en.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (en.kind === 'gloop') {
          // Bouncy squash-and-stretch translucent Gloop Slime!
          const hop = Math.abs(Math.sin(en.hopPhase));
          const sx = 1.15 - hop * 0.22;
          const sy = 0.85 + hop * 0.28;
          ctx.translate(0, -hop * 10);
          ctx.scale(sx, sy);
          ctx.fillStyle = en.hurtTimer > 0 ? '#ffffff' : en.color;
          ctx.beginPath();
          ctx.arc(0, 0, 15, Math.PI, 0);
          ctx.quadraticCurveTo(16, 11, 0, 11);
          ctx.quadraticCurveTo(-16, 11, -15, 0);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          // Cute googly Gloop eyes
          ctx.fillStyle = '#fff59d';
          ctx.beginPath();
          ctx.arc(-5, -2, 3.6, 0, Math.PI * 2);
          ctx.arc(5, -2, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1f2937';
          ctx.beginPath();
          ctx.arc(-5, -2, 1.7, 0, Math.PI * 2);
          ctx.arc(5, -2, 1.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Animated Grubkin Camp Warrior with horn, ears, and wooden club!
          const bob = Math.abs(Math.sin(en.hopPhase)) * 4;
          ctx.translate(0, -bob);
          // Body
          ctx.fillStyle = en.hurtTimer > 0 ? '#ffffff' : '#c84b44';
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fill();
          // Pointed goblin ears & single horn!
          ctx.fillStyle = '#e0665e';
          ctx.beginPath();
          ctx.moveTo(-11, -4);
          ctx.lineTo(-20, -10);
          ctx.lineTo(-9, 2);
          ctx.moveTo(11, -4);
          ctx.lineTo(20, -10);
          ctx.lineTo(9, 2);
          ctx.fill();
          // Curved ivory horn on top
          ctx.fillStyle = '#f1e4c3';
          ctx.beginPath();
          ctx.moveTo(-3, -11);
          ctx.lineTo(2, -23);
          ctx.lineTo(5, -11);
          ctx.closePath();
          ctx.fill();
          // Glowing yellow eyes
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(-4, -2, 2.6, 0, Math.PI * 2);
          ctx.arc(4, -2, 2.6, 0, Math.PI * 2);
          ctx.fill();
          // Wooden club
          ctx.strokeStyle = '#6e421f';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(en.facing) * 8, Math.sin(en.facing) * 8);
          ctx.lineTo(Math.cos(en.facing) * 23, Math.sin(en.facing) * 23);
          ctx.stroke();
        }

        // Alert "!" or mini health bar
        if (en.hp < en.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(-14, -26, 28, 4);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-14, -26, 28 * (en.hp / en.maxHp), 4);
        } else if (en.alert > 3.2) {
          ctx.fillStyle = '#ffd166';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', 0, -24);
        }

        ctx.restore();
      }
    }

    drawHero(ctx) {
      const h = this.hero;

      // 1. Ground shadow (shrinks & softens when gliding high!)
      const shScale = clamp(1 - h.z / 240, 0.35, 1);
      ctx.fillStyle = `rgba(10, 22, 18, ${(0.3 * shScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y + 11, 15 * shScale, 7 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Flowing Champion's Scarf trail!
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(h.scarf[0].x, h.scarf[0].y);
      for (let i = 1; i < h.scarf.length; i++) {
        ctx.lineTo(h.scarf[i].x, h.scarf[i].y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(h.x, h.y - h.z);

      // 3. Spin attack golden-cyan whirl ring
      if (h.spinTimer > 0) {
        const p = h.spinTimer / 0.36;
        ctx.strokeStyle = `rgba(90, 245, 255, ${p.toFixed(2)})`;
        ctx.lineWidth = 10 * p;
        ctx.beginPath();
        ctx.arc(0, 0, 68 * (1.1 - p * 0.25), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Sword Slash glowing crescent arc!
      if (h.slashTimer > 0) {
        const progress = 1 - h.slashTimer / h.slashDuration;
        const swingDir = h.slashCombo % 2 === 0 ? 1 : -1;
        const a0 = h.slashAngle - swingDir * 1.15;
        const a1 = h.slashAngle + swingDir * (-1.15 + progress * 2.45);
        ctx.save();
        ctx.strokeStyle = h.slashCombo === 2 ? 'rgba(255, 225, 110, 0.85)' : 'rgba(115, 240, 255, 0.82)';
        ctx.lineWidth = 14 * (1 - progress * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 48, Math.min(a0, a1), Math.max(a0, a1));
        ctx.stroke();

        // Sword blade itself
        ctx.rotate(a1);
        ctx.fillStyle = '#e2f1ff';
        ctx.fillRect(10, -2.5, 42, 5);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(8, -6, 5, 12);
        ctx.restore();
      }

      // 5. Charge-up Spin Attack sparkle ring
      if (h.chargeTime > 0.16) {
        const pct = clamp(h.chargeTime / 0.45, 0, 1);
        ctx.strokeStyle = pct >= 1 ? '#ffd166' : '#67e8f9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22 + Math.sin(this.elapsed * 20) * 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      // 6. Hero Body (Champion's Tunic + Glowing Aether Right Arm!)
      const stride = Math.sin(h.walkCycle) * 4.5;
      const rollSpin = h.dodgeTimer > 0 ? (1 - h.dodgeTimer / 0.28) * Math.PI * 2 : 0;

      ctx.save();
      ctx.rotate(rollSpin);

      // Boots
      ctx.fillStyle = '#5c3c20';
      ctx.beginPath();
      ctx.arc(-5, 6 + stride * 0.5, 4.5, 0, Math.PI * 2);
      ctx.arc(5, 6 - stride * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Champion's Blue Tunic torso
      ctx.fillStyle = h.hurtTimer > 0 ? '#ffffff' : '#1d84b5';
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f3d59';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Diagonal leather belt + gold buckle
      ctx.strokeStyle = '#7c4b23';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(9, 4);
      ctx.stroke();

      // Iconic Glowing Emerald Aether Right Arm!
      const armAng = h.facing;
      const ax = Math.cos(armAng + 0.55) * 12;
      const ay = Math.sin(armAng + 0.55) * 10 - 3;
      ctx.fillStyle = '#2d3b38';
      ctx.beginPath();
      ctx.arc(ax, ay, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#42ffd4';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Head & Golden Hair
      ctx.fillStyle = '#f6cfa6';
      ctx.beginPath();
      ctx.arc(0, -15, 9.5, 0, Math.PI * 2);
      ctx.fill();
      // Swept blonde Champion hair & sideburns
      ctx.fillStyle = '#e9b949';
      ctx.beginPath();
      ctx.arc(0, -17, 10, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, -15);
      ctx.lineTo(-11, -10);
      ctx.lineTo(-6, -13);
      ctx.moveTo(9, -15);
      ctx.lineTo(11, -10);
      ctx.lineTo(6, -13);
      ctx.fill();

      // Expressive eyes looking in facing direction
      const ex = Math.cos(h.facing) * 3;
      const ey = Math.sin(h.facing) * 1.8 - 14;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(ex - 2.8, ey, 1.5, 0, Math.PI * 2);
      ctx.arc(ex + 2.8, ey, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 7. Animated Cloth Paraglider overhead when gliding!
      if (h.gliding) {
        ctx.save();
        ctx.translate(0, -34);
        ctx.fillStyle = '#f4ebd0';
        ctx.strokeStyle = '#8c5327';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.quadraticCurveTo(32, -8, 34, 8);
        ctx.lineTo(0, 2);
        ctx.lineTo(-34, 8);
        ctx.quadraticCurveTo(-32, -8, 0, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // blue/gold crest accent
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(0, -3, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Iconic Circular Green Stamina Wheel right next to Hero when stamina < 100%!
      if (h.stamina < h.maxStamina - 1) {
        const sx = 28;
        const sy = -18;
        const pct = h.stamina / h.maxStamina;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.exhausted ? '#ef4444' : pct < 0.25 ? '#f59e0b' : '#22c55e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy, 8.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawGravhandBeam(ctx) {
      if (this.gravhand.heldId === null) return;
      const held = this.assemblies.find((a) => a.id === this.gravhand.heldId);
      if (!held) return;

      const h = this.hero;
      const sx = h.x + Math.cos(h.facing + 0.4) * 14;
      const sy = h.y - 8 - h.z;

      // Wavy glowing emerald Gravhand magic tether!
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 255, 195, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      const midX = (sx + held.x) * 0.5 + Math.sin(this.gravhand.beamPhase) * 14;
      const midY = (sy + held.y) * 0.5 + Math.cos(this.gravhand.beamPhase) * 14;
      ctx.quadraticCurveTo(midX, midY, held.x, held.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 255, 240, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // If near another assembly, draw the glowing gold-green SNAP FUSE preview line!
      if (this.gravhand.snapTargetId !== null) {
        const target = this.assemblies.find((a) => a.id === this.gravhand.snapTargetId);
        if (target) {
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(held.x, held.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#3ef5c8';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('RELEASE TO FUSE!', (held.x + target.x) * 0.5, (held.y + target.y) * 0.5 - 12);
        }
      }
      ctx.restore();
    }

    drawTrees(ctx, minX, maxX, minY, maxY) {
      for (const t of this.world.trees) {
        if (t.x < minX - 90 || t.x > maxX + 90 || t.y < minY - 90 || t.y > maxY + 90) continue;
        const sway = Math.sin(this.elapsed * 1.6 + t.phase) * 3.5 + (t.shake > 0 ? Math.sin(this.elapsed * 45) * 5 : 0);

        ctx.save();
        ctx.translate(t.x, t.y);

        // Soft dappled canopy ground shadow
        ctx.fillStyle = 'rgba(12, 32, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(10, 12, t.canopy * 0.95, t.canopy * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trunk
        ctx.fillStyle = t.kind === 'golden' ? '#d8d2c5' : '#6e4524';
        ctx.fillRect(-6, -18, 12, 24);

        // Painterly multi-puff foliage canopy
        const cols =
          t.kind === 'golden'
            ? ['#d99b26', '#f2bd39', '#ffe066']
            : t.kind === 'pine'
              ? ['#1f5e3b', '#2c7a4b', '#3d995c']
              : ['#2d7a36', '#429e44', '#69c255'];

        const puffs = [
          [-t.canopy * 0.36, -24, t.canopy * 0.56, cols[0]],
          [t.canopy * 0.34, -22, t.canopy * 0.52, cols[0]],
          [0, -34, t.canopy * 0.66, cols[1]],
          [-t.canopy * 0.16, -42, t.canopy * 0.44, cols[2]],
        ];
        for (const [px, py, pr, col] of puffs) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px + sway, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawParticlesAndMotes(ctx, minX, maxX, minY, maxY) {
      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const isNight = this.timeOfDay > 0.62 || this.timeOfDay < 0.04;
      for (const m of this.ambientMotes) {
        if (m.x < minX || m.x > maxX || m.y < minY || m.y > maxY) continue;
        const pulse = 0.45 + 0.55 * Math.sin(this.elapsed * 3.5 + m.phase);
        ctx.fillStyle = isNight
          ? `rgba(130, 255, 200, ${(pulse * 0.85).toFixed(2)})`
          : `rgba(255, 248, 195, ${(pulse * 0.6).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawContextPrompt(ctx) {
      const h = this.hero;
      if (h.ridingAssemblyId !== null) return;
      let prompt = null;
      let px = 0;
      let py = 0;

      for (const asm of this.assemblies) {
        for (const p of asm.parts) {
          if (p.kind !== 'steering_stick') continue;
          const wp = partWorldPos(asm, p);
          if (Math.hypot(wp.x - h.x, wp.y - h.y) < 70) {
            prompt = '[E] Drive Aether Vehicle';
            px = wp.x;
            py = wp.y - 34;
          }
        }
      }
      if (!prompt) {
        for (const s of this.world.shrines) {
          if (Math.hypot(s.x - h.x, s.y - h.y) < 95) {
            prompt = `[E] Activate ${s.name}`;
            px = s.x;
            py = s.y - 54;
          }
        }
      }
      if (!prompt) {
        for (const ch of this.world.chests) {
          if (!ch.opened && Math.hypot(ch.x - h.x, ch.y - h.y) < 70) {
            prompt = '[E] Open Treasure Chest';
            px = ch.x;
            py = ch.y - 28;
          }
        }
      }

      if (prompt) {
        ctx.save();
        ctx.font = 'bold 12px sans-serif';
        const tw = ctx.measureText(prompt).width + 18;
        const rx = px - tw / 2;
        const ry = py - 14;
        const rw = tw;
        const rh = 24;
        const rr = 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = '#3ef5c8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx + rr, ry);
        ctx.lineTo(rx + rw - rr, ry);
        ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
        ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
        ctx.lineTo(rx + rr, ry + rh);
        ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rr);
        ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f0fdf4';
        ctx.textAlign = 'center';
        ctx.fillText(prompt, px, py + 2);
        ctx.restore();
      }
    }

    drawAtmosphereOverlay(ctx, vw, vh) {
      const sunSin = Math.sin(this.timeOfDay * Math.PI * 2);
      const sunset = Math.max(0, 1 - Math.abs(sunSin) * 3.5);
      const night = clamp((-sunSin - 0.1) / 0.65, 0, 1);

      if (sunset > 0.05) {
        ctx.fillStyle = `rgba(255, 145, 55, ${(sunset * 0.16).toFixed(3)})`;
        ctx.fillRect(0, 0, vw, vh);
      }

      if (night > 0.03) {
        // Starry twilight veil
        ctx.fillStyle = `rgba(10, 18, 44, ${(night * 0.56).toFixed(3)})`;
        ctx.fillRect(0, 0, vw, vh);

        // Warm glowing light cutouts around campfires, shrines, Aether lamps, and flame emitters!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const toScreen = (wx, wy) => ({
          x: (wx - this.camera.x) * this.camera.zoom + vw / 2,
          y: (wy - this.camera.y) * this.camera.zoom + vh / 2,
        });
        const drawGlow = (wx, wy, rad, col) => {
          const sp = toScreen(wx, wy);
          const r = rad * this.camera.zoom;
          if (sp.x + r < 0 || sp.x - r > vw || sp.y + r < 0 || sp.y - r > vh) return;
          const g = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          ctx.fill();
        };

        // Hero's soft glowing Aether arm aura
        drawGlow(this.hero.x, this.hero.y, 95, `rgba(66, 255, 208, ${(night * 0.18).toFixed(2)})`);
        for (const cf of this.world.campfires) {
          drawGlow(cf.x, cf.y, 175, `rgba(255, 165, 60, ${(night * 0.42).toFixed(2)})`);
        }
        for (const s of this.world.shrines) {
          drawGlow(s.x, s.y, 200, `rgba(66, 255, 210, ${(night * 0.42).toFixed(2)})`);
        }
        for (const asm of this.assemblies) {
          for (const p of asm.parts) {
            if (p.kind === 'aether_lamp' || (p.kind === 'flame_emitter' && asm.active)) {
              const wp = partWorldPos(asm, p);
              drawGlow(wp.x, wp.y, 185, `rgba(255, 215, 95, ${(night * 0.42).toFixed(2)})`);
            }
          }
        }
        ctx.restore();
      }
    }

    renderMinimap() {
      const ctx = this.mmCtx;
      ctx.drawImage(this.minimapCanvasCache, 0, 0);
      const sx = this.minimap.width / WORLD_W;
      const sy = this.minimap.height / WORLD_H;

      // Built constructs (golden dots)
      ctx.fillStyle = '#ffd166';
      for (const asm of this.assemblies) {
        ctx.fillRect(asm.x * sx - 2, asm.y * sy - 2, 4, 4);
      }
      // Hero marker (glowing emerald-white arrow dot)
      ctx.fillStyle = '#3ef5c8';
      ctx.beginPath();
      ctx.arc(this.hero.x * sx, this.hero.y * sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.hero.x * sx, this.hero.y * sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- HUD, Hotbar & Quickbuild Menu ----
    makePartPreviewCanvas(kind, size = 38) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const def = PART_DEFS[kind];
      if (!def) return c;
      const scale = Math.min((size - 8) / Math.max(def.w, 32), (size - 8) / Math.max(def.h, 32), 0.72);
      ctx.translate(size / 2, size / 2);
      ctx.scale(scale, scale);
      drawPartVisual(ctx, { kind, spin: 0.6, springBounce: 0 }, { active: true }, 1.2);
      return c;
    }

    updateHUD() {
      // Hearts
      const heartsEl = document.getElementById('hudHearts');
      if (heartsEl) {
        const full = Math.floor(this.hero.hp / 2);
        const half = this.hero.hp % 2;
        const maxHearts = this.hero.maxHp / 2;
        let out = '';
        for (let i = 0; i < maxHearts; i++) {
          out += i < full ? '♥' : i === full && half ? '♡' : '·';
        }
        heartsEl.textContent = out;
      }

      const rupEl = document.getElementById('hudGleams');
      if (rupEl) rupEl.textContent = String(this.hero.gleams);

      const batFill = document.getElementById('batteryFill');
      if (batFill) batFill.style.width = `${Math.round((this.hero.battery / this.hero.maxBattery) * 100)}%`;

      const fb = document.getElementById('btnFreeBuild');
      if (fb) {
        fb.textContent = this.freeBuild ? 'Free-Build: On' : 'Adventure Costs';
        fb.classList.toggle('active-aether', this.freeBuild);
      }

      const tp = document.getElementById('btnTrackpad');
      if (tp) {
        tp.textContent = this.trackpadMode ? 'Left-Click: Gravhand' : 'Left-Click: Sword';
        tp.classList.toggle('active-gold', this.trackpadMode);
      }

      const fpsSel = document.getElementById('fpsSelect');
      if (fpsSel && String(this.targetFps) !== fpsSel.value) {
        fpsSel.value = String(this.targetFps);
      }

      const ecoBtn = document.getElementById('btnEco');
      if (ecoBtn) {
        ecoBtn.textContent = this.ecoMode ? 'Eco: On' : 'Quality: High';
        ecoBtn.classList.toggle('active-aether', this.ecoMode);
      }

      const pauseBtn = document.getElementById('btnPause');
      if (pauseBtn) {
        pauseBtn.textContent = this.paused ? 'Resume (P)' : 'Pause (P)';
        pauseBtn.classList.toggle('active-gold', this.paused);
      }
    }

    togglePause() {
      this.paused = !this.paused;
      this.updateHUD();
      if (this.paused) {
        this.showToast('Game Paused — CPU/GPU resting (Press P to resume)', 2.4);
      } else {
        this.lastFrame = performance.now();
        this.scheduleNextFrame();
        this.showToast('Resumed!', 1.2);
      }
    }

    renderHotbar() {
      const bar = document.getElementById('hotbar');
      if (!bar) return;
      bar.innerHTML = '';

      for (let i = 0; i < 9; i++) {
        const kind = this.hotbar[i];
        const def = PART_DEFS[kind];
        const slot = document.createElement('div');
        slot.className = 'hotbar-slot' + (i === this.selectedSlot ? ' selected' : '');
        slot.title = def ? `${def.name} — Press F or Right-Click empty ground to spawn` : '';

        const num = document.createElement('span');
        num.className = 'slot-num';
        num.textContent = String(i + 1);
        slot.appendChild(num);

        if (kind && def) {
          slot.appendChild(this.makePartPreviewCanvas(kind, 38));
        }

        slot.addEventListener('click', () => {
          this.selectedSlot = i;
          this.renderHotbar();
        });
        bar.appendChild(slot);
      }

      const sel = PART_DEFS[this.hotbar[this.selectedSlot]];
      const label = document.getElementById('selectedPartLabel');
      if (label && sel) {
        label.textContent = `${sel.name} — ${sel.desc}`;
      }
    }

    renderBuildMenu() {
      document.getElementById('tabQuickbuild').classList.toggle('active', this.activeMenuTab === 'quickbuild');
      document.getElementById('tabParts').classList.toggle('active', this.activeMenuTab === 'parts');
      const body = document.getElementById('buildBody');
      body.innerHTML = '';

      if (this.activeMenuTab === 'quickbuild') {
        const grid = document.createElement('div');
        grid.className = 'bp-grid';
        for (const bp of BLUEPRINTS) {
          const card = document.createElement('div');
          card.className = 'bp-card';
          const costTxt = this.freeBuild ? 'Free' : `${bp.cost} Gleams`;
          card.innerHTML = `
            <div class="bp-title">${bp.name}</div>
            <div class="bp-desc">${bp.desc}</div>
            <div class="bp-meta">${bp.parts.length} Fused Parts · <span class="gold-text">${costTxt}</span></div>
          `;
          const btn = document.createElement('button');
          btn.className = 'aether-btn';
          btn.textContent = 'Quickbuild Right Here';
          btn.addEventListener('click', () => this.spawnBlueprint(bp));
          card.appendChild(btn);
          grid.appendChild(card);
        }
        body.appendChild(grid);
      } else {
        const hint = document.createElement('div');
        hint.className = 'menu-hint';
        hint.textContent = `Click an Aether Device or Structure to spawn it directly into your Gravhand (or equip it into Hotbar Slot #${this.selectedSlot + 1}).`;
        body.appendChild(hint);

        const grid = document.createElement('div');
        grid.className = 'parts-grid';
        for (const [kind, def] of Object.entries(PART_DEFS)) {
          const card = document.createElement('div');
          card.className = 'part-card';
          card.appendChild(this.makePartPreviewCanvas(kind, 46));
          const title = document.createElement('div');
          title.className = 'part-name';
          title.textContent = def.name;
          card.appendChild(title);
          const desc = document.createElement('div');
          desc.className = 'part-desc';
          desc.textContent = def.desc;
          card.appendChild(desc);

          const row = document.createElement('div');
          row.className = 'part-actions';

          const btnSpawn = document.createElement('button');
          btnSpawn.className = 'aether-btn';
          btnSpawn.textContent = 'Spawn';
          btnSpawn.addEventListener('click', () => {
            this.hotbar[this.selectedSlot] = kind;
            this.renderHotbar();
            this.toggleBuildMenu(false);
            this.spawnSelectedPartAtCursor(true);
          });
          row.appendChild(btnSpawn);

          const btnEquip = document.createElement('button');
          btnEquip.className = 'ghost-btn';
          btnEquip.textContent = 'Equip';
          btnEquip.addEventListener('click', () => {
            this.hotbar[this.selectedSlot] = kind;
            this.renderHotbar();
            this.showToast(`Equipped ${def.name} in Slot ${this.selectedSlot + 1}`, 1.2);
          });
          row.appendChild(btnEquip);

          card.appendChild(row);
          grid.appendChild(card);
        }
        body.appendChild(grid);
      }
    }

    // ---- Save & Load ----
    saveLocal(notify = false) {
      try {
        const payload = {
          hero: { x: this.hero.x, y: this.hero.y, gleams: this.hero.gleams, hp: this.hero.hp },
          timeOfDay: this.timeOfDay,
          freeBuild: this.freeBuild,
          targetFps: this.targetFps,
          ecoMode: this.ecoMode,
          hotbar: this.hotbar,
          assemblies: this.assemblies,
          shrines: this.world.shrines.map((s) => s.activated),
          chests: this.world.chests.map((c) => c.opened),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
        if (notify) this.showToast('Skyreach progress & builds saved!', 1.8);
      } catch (e) {
        if (notify) this.showToast('Could not write local save in browser.', 2.0);
      }
    }

    tryLoadLocal() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data.hero) {
          this.hero.x = data.hero.x;
          this.hero.y = data.hero.y;
          this.hero.gleams = data.hero.gleams ?? this.hero.gleams;
          this.hero.hp = data.hero.hp ?? this.hero.hp;
        }
        if (typeof data.timeOfDay === 'number') this.timeOfDay = data.timeOfDay;
        if (typeof data.freeBuild === 'boolean') this.freeBuild = data.freeBuild;
        if (typeof data.targetFps === 'number' && data.targetFps >= 15 && data.targetFps <= 60) {
          this.targetFps = data.targetFps;
        }
        if (typeof data.ecoMode === 'boolean') this.ecoMode = data.ecoMode;
        if (Array.isArray(data.hotbar) && data.hotbar.length === 9) this.hotbar = data.hotbar;
        if (Array.isArray(data.assemblies) && data.assemblies.length > 0) this.assemblies = data.assemblies;
        if (Array.isArray(data.shrines)) {
          data.shrines.forEach((v, i) => {
            if (this.world.shrines[i]) this.world.shrines[i].activated = !!v;
          });
        }
        if (Array.isArray(data.chests)) {
          data.chests.forEach((v, i) => {
            if (this.world.chests[i]) this.world.chests[i].opened = !!v;
          });
        }
        this.camera.x = this.hero.x;
        this.camera.y = this.hero.y;
        for (const s of this.hero.scarf) {
          s.x = this.hero.x;
          s.y = this.hero.y;
        }
      } catch (e) {
        // Ignore storage errors
      }
    }

    resetWorld() {
      if (!window.confirm('Reset Skyreach & restore starter vehicles, beacons, and camps?')) return;
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (e) {}
      this.world = new Overworld(20260512);
      this.hero.x = this.world.spawnX;
      this.hero.y = this.world.spawnY;
      this.hero.z = 0;
      this.hero.vz = 0;
      this.hero.hp = this.hero.maxHp;
      this.hero.gleams = 120;
      this.hero.ridingAssemblyId = null;
      this.gravhand.heldId = null;
      this.spawnStarterBuilds();
      this.initWorldLife();
      this.updateHUD();
      this.showToast('World reset! Fresh Aether Rover & Airboat ready!', 2.2);
    }

    scheduleNextFrame() {
      if (this.paused || document.hidden) return;
      if (this.loopTimerId !== null) {
        clearTimeout(this.loopTimerId);
        this.loopTimerId = null;
      }
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.targetFps >= 60) {
        this.rafId = requestAnimationFrame(this._boundLoop);
      } else {
        const frameMs = 1000 / this.targetFps;
        const elapsedMs = performance.now() - this.lastFrame;
        const waitMs = Math.max(0, Math.floor(frameMs - elapsedMs));
        this.loopTimerId = setTimeout(() => {
          this.loopTimerId = null;
          if (!this.paused && !document.hidden) {
            this.rafId = requestAnimationFrame(this._boundLoop);
          }
        }, waitMs);
      }
    }

    loop(now) {
      this.rafId = null;
      if (this.paused || document.hidden) return;

      const dt = Math.min(0.06, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.elapsed += dt;
      this.minimapTimer += dt;
      this.hudSyncTimer += dt;

      // Measure actual FPS
      this.fpsCounterFrames++;
      this.fpsCounterTime += dt;
      if (this.fpsCounterTime >= 0.75) {
        this.measuredFps = Math.round(this.fpsCounterFrames / this.fpsCounterTime);
        this.fpsCounterFrames = 0;
        this.fpsCounterTime = 0;
      }

      this.update(dt);

      // Throttle HUD DOM & clock updates to ~5x/sec so the browser stays cool
      if (this.hudSyncTimer >= 0.2) {
        this.hudSyncTimer = 0;
        this.updateHUD();
        const clk = document.getElementById('hudClock');
        if (clk) {
          const hrs = Math.floor(((this.timeOfDay + 0.25) % 1) * 24);
          const mins = Math.floor((((this.timeOfDay + 0.25) % 1) * 24 - hrs) * 60);
          clk.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${this.measuredFps} FPS`;
        }
      }

      this.render();
      this.scheduleNextFrame();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.skywardGame = new Game();
  });
})(window);
