// Aegis Forge 2199 - Futuristic Combat, Base Defense, War Machines & FPS-Capped Engine
(function (global) {
  'use strict';

  const CFG = global.AEGIS_CONFIG;
  const { SciFiAudio } = global.AegisAudio;
  const { ColonySector } = global.AegisWorld;
  const {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ENEMY_DEFS,
    drawStructure,
    drawCombatMech,
    drawWarMachine,
    roundRect,
  } = global.AegisEntities;

  const SAVE_KEY = 'aegis_forge_2199_v1';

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

  class AegisGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.minimap = document.getElementById('minimapCanvas');
      this.mmCtx = this.minimap.getContext('2d');

      this.audio = new SciFiAudio();
      this.sector = new ColonySector(219907);

      // Modes & Thermal Performance Controls
      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.ecoMode = CFG.DEFAULT_ECO_MODE !== false;
      this.paused = false;
      this.freeBuild = !!CFG.FREE_BUILD_DEFAULT;
      this.autoWaves = CFG.AUTO_WAVES_DEFAULT !== false;
      this.trackpadBuild = false;
      this.helpOpen = false;
      this.blueprintOpen = false;

      this.elapsed = 0;
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.minimapTimer = 1;
      this.hudTimer = 1;
      this.loopTimerId = null;
      this.rafId = null;

      // Hero Exosuit Pilot
      this.hero = {
        x: this.sector.baseX,
        y: this.sector.baseY + 75,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        hp: CFG.HERO_MAX_HP,
        maxHp: CFG.HERO_MAX_HP,
        shield: CFG.HERO_MAX_SHIELD,
        maxShield: CFG.HERO_MAX_SHIELD,
        shieldDelay: 0,
        shieldFlash: 0,
        scrap: CFG.STARTING_SCRAP,
        score: 0,
        walkCycle: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashVx: 0,
        dashVy: 0,
        fireCooldown: 0,
        railCooldown: 0,
        recoil: 0,
        pilotingMechId: null,
        afterimages: [],
      };

      // Camera
      this.camera = {
        x: this.hero.x,
        y: this.hero.y,
        zoom: 1.0,
        shake: 0,
      };

      // Hotbar
      this.hotbar = [...HOTBAR_KEYS];
      this.selectedSlot = 2; // Start on Gatling Turret!

      // Entities
      this.nextId = 1;
      this.structures = [];
      this.mechs = [];
      this.enemies = [];
      this.projectiles = [];
      this.beams = []; // Railgun beams, Tesla arcs, repair beams, nanite build beams
      this.artilleryMarks = []; // Ground warning circles for Siege Tank shells!
      this.pickups = [];
      this.particles = [];

      // Wave Director
      this.wave = 0;
      this.waveTimer = 10; // First skirmish arrives in 10s (or click Launch Wave!)
      this.kills = 0;

      // Input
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

      this.toastTimer = 0;
      this.autoSaveTimer = 0;

      // Pre-bake detailed metallic sci-fi terrain & minimap cache
      this.terrainCanvas = this.buildTerrainCache();
      this.minimapCache = this.buildMinimapCache();

      this.spawnStarterBase();
      this.tryLoadLocal();
      this.bindEvents();
      this.renderHotbar();
      this.updateHUD();
      this.resize();

      this.lastFrame = performance.now();
      this._boundLoop = (t) => this.loop(t);
      this.scheduleNextFrame();
    }

    snapGrid(val) {
      const g = CFG.GRID_SIZE;
      return Math.round(val / g) * g;
    }

    spawnStarterBase() {
      this.structures = [];
      this.mechs = [];
      const bx = this.snapGrid(this.sector.baseX);
      const by = this.snapGrid(this.sector.baseY);
      const g = CFG.GRID_SIZE;

      // Starter fortified core perimeter!
      this.addStructureDirect('fusion_core', bx, by);
      this.addStructureDirect('repair_bay', bx, by + g);
      this.addStructureDirect('gatling_turret', bx - g * 2, by - g * 2);
      this.addStructureDirect('gatling_turret', bx + g * 2, by - g * 2);
      this.addStructureDirect('tesla_pylon', bx - g * 2, by + g * 2);
      this.addStructureDirect('rail_turret', bx + g * 2, by + g * 2);

      // Front shield gates + bastion walls
      this.addStructureDirect('bastion_wall', bx - g, by - g * 2);
      this.addStructureDirect('shield_gate', bx, by - g * 2);
      this.addStructureDirect('bastion_wall', bx + g, by - g * 2);

      // A ready-to-pilot Vanguard Combat Mech right beside the command pad!
      this.mechs.push({
        id: this.nextId++,
        x: bx - g * 1.4,
        y: by + g * 0.2,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        hp: BUILD_DEFS.combat_mech.hp,
        maxHp: BUILD_DEFS.combat_mech.hp,
        walkCycle: 0,
        recoil: 0,
        fireCooldown: 0,
        missileCooldown: 0,
      });

      // Spawn a few outer patrolling Hunter-Drones & a Strider so there's immediate action if you explore!
      this.spawnWarMachine('drone', bx - 480, by - 420);
      this.spawnWarMachine('drone', bx + 520, by - 380);
      this.spawnWarMachine('strider', bx + 460, by + 440);
    }

    addStructureDirect(kind, x, y, level = 1) {
      const def = BUILD_DEFS[kind];
      if (!def) return null;
      const hp = Math.round(def.hp * (1 + (level - 1) * 0.45));
      const st = {
        id: this.nextId++,
        kind,
        x,
        y,
        hp,
        maxHp: hp,
        level,
        angle: -Math.PI / 2,
        cooldown: 0,
        recoil: 0,
        buildAnim: 0.9,
        scrapAccum: 0,
      };
      this.structures.push(st);
      return st;
    }

    // Pre-render detailed futuristic industrial exo-colony surface
    buildTerrainCache() {
      const scale = 0.25;
      const cw = Math.ceil(this.sector.w * scale);
      const ch = Math.ceil(this.sector.h * scale);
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
          const n1 = this.sector.noise(wx * 0.004, wy * 0.004);
          const n2 = this.sector.noise2(wx * 0.018, wy * 0.018);

          let r, g, b;
          if (this.sector.isCoolant(wx, wy)) {
            // Glowing cyan-teal plasma coolant pool
            r = Math.round(14 + n2 * 24);
            g = Math.round(115 + n1 * 75);
            b = Math.round(148 + n1 * 75);
          } else if (this.sector.isHighway(wx, wy)) {
            // Dark titanium highway decking
            r = Math.round(30 + n2 * 10);
            g = Math.round(39 + n2 * 12);
            b = Math.round(54 + n2 * 14);
          } else {
            // Dusty slate-iron exo-planet basalt & rust strata
            const m = n1 * 0.65 + n2 * 0.35;
            r = Math.round(28 + m * 28);
            g = Math.round(34 + m * 24);
            b = Math.round(44 + m * 26);
          }

          const o = (py * cw + px) * 4;
          data[o] = clamp(r, 0, 255);
          data[o + 1] = clamp(g, 0, 255);
          data[o + 2] = clamp(b, 0, 255);
          data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);

      // Paint subtle cyber-grid panel seams, highway lane markings, craters & landing pads
      ctx.save();
      ctx.scale(scale, scale);

      // Subtle hex/tactical deck lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.lineWidth = 2;
      for (let x = 0; x < this.sector.w; x += CFG.GRID_SIZE * 2) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.sector.h);
        ctx.stroke();
      }
      for (let y = 0; y < this.sector.h; y += CFG.GRID_SIZE * 2) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.sector.w, y);
        ctx.stroke();
      }

      // Illuminated amber highway edge lines
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
      ctx.lineWidth = 4;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.moveTo(this.sector.baseX, 0);
      ctx.lineTo(this.sector.baseX, this.sector.h);
      ctx.moveTo(0, this.sector.baseY);
      ctx.lineTo(this.sector.w, this.sector.baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Craters
      for (const cr of this.sector.craters) {
        ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Metallic Landing Pads
      for (const lp of this.sector.landingPads) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, lp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 242, 255, 0.45)';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([18, 14]);
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, lp.r - 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
      return c;
    }

    buildMinimapCache() {
      const c = document.createElement('canvas');
      c.width = 210;
      c.height = 158;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.terrainCanvas, 0, 0, c.width, c.height);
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
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
        const code = e.code;

        if (code === 'Escape') {
          this.toggleHelp(false);
          this.toggleBlueprintModal(false);
          return;
        }
        if (code === 'KeyI' || code === 'KeyH') {
          this.toggleHelp();
          return;
        }
        if (code === 'KeyB' || code === 'Tab') {
          e.preventDefault();
          this.toggleBlueprintModal();
          return;
        }
        if (code === 'KeyP') {
          this.togglePause();
          return;
        }
        if (code === 'KeyC') {
          this.freeBuild = !this.freeBuild;
          this.updateHUD();
          this.showToast(this.freeBuild ? 'Sandbox Mode: Unlimited Alloy Scrap!' : 'Tactical Mode: Standard Scrap Costs', 2.0);
          return;
        }
        if (code === 'KeyM') {
          this.trackpadBuild = !this.trackpadBuild;
          this.updateHUD();
          this.showToast(
            this.trackpadBuild
              ? 'Trackpad Build Mode: Left-Click builds structures!'
              : 'Combat Mode: Left-Click fires Plasma Rifle, Right-Click / F builds!',
            2.2
          );
          return;
        }
        if (code === 'KeyF') {
          e.preventDefault();
          this.tryBuildAtCursor();
          return;
        }
        if (code === 'KeyU') {
          this.tryUpgradeOrRepairAtCursor();
          return;
        }
        if (code === 'KeyX' || code === 'Delete' || code === 'Backspace') {
          this.trySalvageAtCursor();
          return;
        }
        if (code === 'KeyQ') {
          this.fireSpecialWeapon();
          return;
        }
        if (code === 'KeyE') {
          this.toggleMechPilot();
          return;
        }
        if (code === 'KeyN') {
          this.launchNextWave();
          return;
        }
        if (code === 'Space') {
          e.preventDefault();
          if (!this.keys.Space) this.triggerDash();
        }
        if (code === 'Equal' || code === 'NumpadAdd') {
          this.camera.zoom = clamp(this.camera.zoom + 0.12, 0.65, 1.5);
          return;
        }
        if (code === 'Minus' || code === 'NumpadSubtract') {
          this.camera.zoom = clamp(this.camera.zoom - 0.12, 0.65, 1.5);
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
        this.mouse.right = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.helpOpen || this.blueprintOpen) return;
        this.audio.ensure();
        this.updateMouseWorld();
        if (e.button === 0) {
          this.mouse.left = true;
          if (this.trackpadBuild) {
            this.tryBuildAtCursor();
          }
        } else if (e.button === 2) {
          this.mouse.right = true;
          this.tryBuildAtCursor();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.left = false;
        if (e.button === 2) this.mouse.right = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (this.helpOpen || this.blueprintOpen) return;
          e.preventDefault();
          this.selectedSlot = (this.selectedSlot + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
          this.renderHotbar();
        },
        { passive: false }
      );

      // HUD Controls
      const byId = (id) => document.getElementById(id);
      byId('btnWave').addEventListener('click', () => this.launchNextWave());
      byId('btnAutoWave').addEventListener('click', () => {
        this.autoWaves = !this.autoWaves;
        this.updateHUD();
        this.showToast(this.autoWaves ? 'War Machine Waves: Active' : 'War Machine Waves: Paused (Peaceful Build)', 2.0);
      });
      byId('btnBlueprints').addEventListener('click', () => this.toggleBlueprintModal());
      byId('btnFreeBuild').addEventListener('click', () => {
        this.freeBuild = !this.freeBuild;
        this.updateHUD();
      });
      byId('btnTrackpad').addEventListener('click', () => {
        this.trackpadBuild = !this.trackpadBuild;
        this.updateHUD();
      });
      byId('fpsSelect').addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        if (val >= 15 && val <= 60) {
          this.targetFps = val;
          this.saveLocal(false);
          this.showToast(`Frame rate cap set to ${val} FPS`, 1.5);
        }
      });
      byId('btnEco').addEventListener('click', () => {
        this.ecoMode = !this.ecoMode;
        this.resize();
        this.updateHUD();
        this.saveLocal(false);
      });
      byId('btnPause').addEventListener('click', () => this.togglePause());
      byId('btnMute').addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        byId('btnMute').textContent = this.audio.muted ? 'Audio: Off' : 'Audio: On';
      });
      byId('btnSave').addEventListener('click', () => this.saveLocal(true));
      byId('btnReset').addEventListener('click', () => this.resetColony());
      byId('btnHelp').addEventListener('click', () => this.toggleHelp());
      byId('btnCloseHelp').addEventListener('click', () => this.toggleHelp(false));
      byId('btnCloseBlueprints').addEventListener('click', () => this.toggleBlueprintModal(false));

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !this.paused) {
          this.lastFrame = performance.now();
          this.scheduleNextFrame();
        }
      });
    }

    togglePause() {
      this.paused = !this.paused;
      this.updateHUD();
      if (this.paused) {
        this.showToast('Paused — Laptop CPU/GPU resting (Press P to resume)', 2.4);
      } else {
        this.lastFrame = performance.now();
        this.scheduleNextFrame();
        this.showToast('Resumed!', 1.2);
      }
    }

    toggleHelp(force) {
      this.helpOpen = force !== undefined ? force : !this.helpOpen;
      if (this.helpOpen) {
        this.blueprintOpen = false;
        document.getElementById('blueprintModal').classList.remove('open');
      }
      document.getElementById('helpModal').classList.toggle('open', this.helpOpen);
    }

    toggleBlueprintModal(force) {
      this.blueprintOpen = force !== undefined ? force : !this.blueprintOpen;
      if (this.blueprintOpen) {
        this.helpOpen = false;
        document.getElementById('helpModal').classList.remove('open');
        this.renderBlueprintModal();
      }
      document.getElementById('blueprintModal').classList.toggle('open', this.blueprintOpen);
    }

    updateMouseWorld() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      this.mouse.worldX = (this.mouse.x - vw / 2) / this.camera.zoom + this.camera.x;
      this.mouse.worldY = (this.mouse.y - vh / 2) / this.camera.zoom + this.camera.y;
    }

    // ---- Base Building, Upgrading & Salvaging ----
    findStructureAt(wx, wy) {
      for (const st of this.structures) {
        const def = BUILD_DEFS[st.kind];
        if (Math.hypot(st.x - wx, st.y - wy) <= (def ? def.radius : 24) + 6) return st;
      }
      return null;
    }

    canBuildAt(kind, gx, gy) {
      if (Math.hypot(gx - this.hero.x, gy - this.hero.y) > 420) return false;
      if (this.sector.isCoolant(gx, gy)) return false;
      if (this.findStructureAt(gx, gy)) return false;
      if (kind !== 'combat_mech' && Math.hypot(gx - this.hero.x, gy - this.hero.y) < 34 && BUILD_DEFS[kind].blocksPlayer) {
        return false;
      }
      return true;
    }

    tryBuildAtCursor() {
      this.updateMouseWorld();
      const kind = this.hotbar[this.selectedSlot];
      const def = BUILD_DEFS[kind];
      if (!def) return;
      const gx = this.snapGrid(this.mouse.worldX);
      const gy = this.snapGrid(this.mouse.worldY);

      if (!this.canBuildAt(kind, gx, gy)) {
        // If clicking an existing structure, suggest upgrading with U!
        const existing = this.findStructureAt(this.mouse.worldX, this.mouse.worldY);
        if (existing) {
          this.showToast(`Press U to Upgrade/Repair ${BUILD_DEFS[existing.kind].name} (Lv.${existing.level})`, 1.8);
        }
        return;
      }

      if (!this.freeBuild && this.hero.scrap < def.cost) {
        this.showToast(`Need ${def.cost} Alloy Scrap! (Shoot crystals, defeat war machines, or press C)`, 2.2);
        return;
      }
      if (!this.freeBuild) this.hero.scrap -= def.cost;

      if (kind === 'combat_mech') {
        this.mechs.push({
          id: this.nextId++,
          x: gx,
          y: gy,
          vx: 0,
          vy: 0,
          angle: this.hero.angle,
          hp: def.hp,
          maxHp: def.hp,
          walkCycle: 0,
          recoil: 0,
          fireCooldown: 0,
          missileCooldown: 0,
        });
        this.showToast('Deployed Vanguard Combat Mech! Walk near & press E to pilot!', 2.4);
      } else {
        this.addStructureDirect(kind, gx, gy, 1);
      }

      // Nanite construction beam visual!
      this.beams.push({
        x1: this.hero.x,
        y1: this.hero.y,
        x2: gx,
        y2: gy,
        color: '#38f2ff',
        width: 4,
        life: 0.25,
        maxLife: 0.25,
      });
      this.spawnSparks(gx, gy, '#38f2ff', 12);
      this.audio.build();
      this.updateHUD();
    }

    tryUpgradeOrRepairAtCursor() {
      this.updateMouseWorld();
      const st = this.findStructureAt(this.mouse.worldX, this.mouse.worldY);
      if (!st) return;
      const def = BUILD_DEFS[st.kind];
      if (st.hp < st.maxHp) {
        const repCost = this.freeBuild ? 0 : Math.max(8, Math.round(def.cost * 0.25));
        if (this.hero.scrap < repCost) {
          this.showToast(`Need ${repCost} Scrap to repair.`, 1.6);
          return;
        }
        this.hero.scrap -= repCost;
        st.hp = st.maxHp;
        this.audio.build();
        this.spawnSparks(st.x, st.y, '#34d399', 12);
        this.showToast(`Repaired ${def.name}!`, 1.3);
        this.updateHUD();
        return;
      }
      if (st.level >= 3) {
        this.showToast(`${def.name} is already MAX Level 3!`, 1.4);
        return;
      }
      const upCost = this.freeBuild ? 0 : Math.round(def.cost * (st.level === 1 ? 0.9 : 1.4));
      if (this.hero.scrap < upCost) {
        this.showToast(`Need ${upCost} Scrap to upgrade to Lv.${st.level + 1}.`, 1.8);
        return;
      }
      this.hero.scrap -= upCost;
      st.level++;
      st.maxHp = Math.round(def.hp * (1 + (st.level - 1) * 0.45));
      st.hp = st.maxHp;
      this.audio.upgrade();
      this.spawnSparks(st.x, st.y, '#fbbf24', 18);
      this.showToast(`Upgraded ${def.name} to Level ${st.level}!`, 1.6);
      this.updateHUD();
    }

    trySalvageAtCursor() {
      this.updateMouseWorld();
      const st = this.findStructureAt(this.mouse.worldX, this.mouse.worldY);
      if (!st) return;
      const def = BUILD_DEFS[st.kind];
      const refund = Math.round(def.cost * 0.75 * st.level);
      this.hero.scrap += refund;
      this.structures = this.structures.filter((s) => s.id !== st.id);
      this.spawnSparks(st.x, st.y, '#fbbf24', 12);
      this.audio.build();
      this.showToast(`Salvaged ${def.name} (+${refund} Scrap)`, 1.5);
      this.updateHUD();
    }

    deployFortressRing() {
      // Quick blueprint: deploys a 4-turret defensive bunker ring around the hero!
      const cost = this.freeBuild ? 0 : 220;
      if (this.hero.scrap < cost) {
        this.showToast(`Need ${cost} Scrap for Defense Bastion Blueprint (or press C)!`, 2.2);
        return;
      }
      this.hero.scrap -= cost;
      const cx = this.snapGrid(this.hero.x);
      const cy = this.snapGrid(this.hero.y);
      const g = CFG.GRID_SIZE;
      const layout = [
        ['gatling_turret', -2, -2],
        ['gatling_turret', 2, -2],
        ['tesla_pylon', -2, 2],
        ['rail_turret', 2, 2],
        ['shield_gate', 0, -2],
        ['shield_gate', 0, 2],
        ['bastion_wall', -1, -2],
        ['bastion_wall', 1, -2],
        ['repair_bay', 0, -1],
      ];
      let placed = 0;
      for (const [kind, ox, oy] of layout) {
        const px = cx + ox * g;
        const py = cy + oy * g;
        if (!this.findStructureAt(px, py) && !this.sector.isCoolant(px, py)) {
          this.addStructureDirect(kind, px, py, 1);
          placed++;
        }
      }
      this.audio.upgrade();
      this.spawnSparks(cx, cy, '#38f2ff', 30);
      this.toggleBlueprintModal(false);
      this.updateHUD();
      this.showToast(`Nanite-Fabricated Outpost (${placed} structures deployed)!`, 2.4);
    }

    // ---- Combat, Weapons & Mech Piloting ----
    toggleMechPilot() {
      const h = this.hero;
      if (h.pilotingMechId !== null) {
        const mech = this.mechs.find((m) => m.id === h.pilotingMechId);
        h.pilotingMechId = null;
        if (mech) {
          h.x = mech.x + Math.cos(mech.angle + Math.PI / 2) * 40;
          h.y = mech.y + Math.sin(mech.angle + Math.PI / 2) * 40;
        }
        this.audio.dash();
        this.showToast('Ejected from Vanguard Mech!', 1.4);
        return;
      }
      for (const m of this.mechs) {
        if (Math.hypot(m.x - h.x, m.y - h.y) < 70) {
          h.pilotingMechId = m.id;
          this.audio.upgrade();
          this.showToast('Piloting Vanguard Mech! Left-Click: Twin Cannons · Q: Homing Rockets · E: Exit', 2.8);
          return;
        }
      }
      this.showToast('Build a Vanguard Mech (Key 9) or walk closer to pilot!', 1.8);
    }

    triggerDash() {
      const h = this.hero;
      if (h.pilotingMechId !== null || h.dashCooldown > 0) return;
      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      const dir = mx !== 0 || my !== 0 ? Math.atan2(my, mx) : h.angle;
      h.dashTimer = 0.2;
      h.dashCooldown = 0.72;
      h.dashVx = Math.cos(dir) * CFG.HERO_DASH_SPEED;
      h.dashVy = Math.sin(dir) * CFG.HERO_DASH_SPEED;
      this.audio.dash();
      this.spawnSparks(h.x, h.y, '#38f2ff', 8);
    }

    firePrimaryWeapon() {
      const h = this.hero;
      this.updateMouseWorld();

      if (h.pilotingMechId !== null) {
        const mech = this.mechs.find((m) => m.id === h.pilotingMechId);
        if (!mech || mech.fireCooldown > 0) return;
        mech.fireCooldown = 0.13;
        mech.recoil = 1.0;
        const ang = Math.atan2(this.mouse.worldY - mech.y, this.mouse.worldX - mech.x);
        mech.angle = ang;
        for (const side of [-16, 16]) {
          const sx = mech.x + Math.cos(ang) * 28 - Math.sin(ang) * side;
          const sy = mech.y + Math.sin(ang) * 28 + Math.cos(ang) * side;
          this.projectiles.push({
            friendly: true,
            x: sx,
            y: sy,
            vx: Math.cos(ang + (Math.random() - 0.5) * 0.04) * 860,
            vy: Math.sin(ang + (Math.random() - 0.5) * 0.04) * 860,
            damage: 24,
            color: '#38f2ff',
            r: 4.5,
            life: 1.0,
          });
        }
        this.camera.shake = Math.max(this.camera.shake, 2.5);
        this.audio.plasmaShot();
        return;
      }

      if (h.fireCooldown > 0) return;
      h.fireCooldown = CFG.RIFLE_FIRE_RATE;
      h.recoil = 1.0;
      const ang = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      h.angle = ang;
      const mx = h.x + Math.cos(ang) * 22;
      const my = h.y + Math.sin(ang) * 22;
      this.projectiles.push({
        friendly: true,
        x: mx,
        y: my,
        vx: Math.cos(ang + (Math.random() - 0.5) * 0.04) * 820,
        vy: Math.sin(ang + (Math.random() - 0.5) * 0.04) * 820,
        damage: CFG.RIFLE_DAMAGE,
        color: '#38f2ff',
        r: 4,
        life: 0.95,
      });
      this.audio.plasmaShot();
    }

    fireSpecialWeapon() {
      const h = this.hero;
      this.updateMouseWorld();

      // Piloting Vanguard Mech: fire 4 Homing Shoulder Missiles!
      if (h.pilotingMechId !== null) {
        const mech = this.mechs.find((m) => m.id === h.pilotingMechId);
        if (!mech || mech.missileCooldown > 0) return;
        mech.missileCooldown = 2.2;
        const ang = Math.atan2(this.mouse.worldY - mech.y, this.mouse.worldX - mech.x);
        for (const offset of [-0.45, -0.18, 0.18, 0.45]) {
          this.projectiles.push({
            friendly: true,
            homing: true,
            x: mech.x,
            y: mech.y,
            vx: Math.cos(ang + offset) * 320,
            vy: Math.sin(ang + offset) * 320,
            damage: 54,
            splash: 58,
            color: '#fb923c',
            r: 5.5,
            life: 2.8,
          });
        }
        this.audio.missileLaunch();
        this.camera.shake = Math.max(this.camera.shake, 5);
        return;
      }

      // On foot: Overcharged Piercing Railgun Beam!
      if (h.railCooldown > 0) {
        this.showToast(`Railgun recharging (${h.railCooldown.toFixed(1)}s)`, 0.8);
        return;
      }
      h.railCooldown = 2.4;
      const ang = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      h.angle = ang;
      const len = 620;
      const x2 = h.x + Math.cos(ang) * len;
      const y2 = h.y + Math.sin(ang) * len;
      this.fireRailBeam(h.x + Math.cos(ang) * 20, h.y + Math.sin(ang) * 20, x2, y2, CFG.RAILGUN_DAMAGE);
      this.camera.shake = Math.max(this.camera.shake, 7);
      this.audio.railgun();
    }

    fireRailBeam(x1, y1, x2, y2, dmg) {
      this.beams.push({ x1, y1, x2, y2, color: '#38f2ff', width: 7, life: 0.24, maxLife: 0.24 });
      const vx = x2 - x1;
      const vy = y2 - y1;
      const len2 = vx * vx + vy * vy || 1;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        const t = clamp(((en.x - x1) * vx + (en.y - y1) * vy) / len2, 0, 1);
        const px = x1 + vx * t;
        const py = y1 + vy * t;
        if (Math.hypot(en.x - px, en.y - py) <= en.radius + 12) {
          this.damageEnemy(en, dmg);
          this.spawnSparks(en.x, en.y, '#38f2ff', 10);
        }
      }
    }

    // ---- War Machine Wave Director ----
    launchNextWave() {
      this.wave++;
      this.waveTimer = CFG.WAVE_PREP_SECONDS;
      this.audio.waveKlaxon();

      const countDrones = 2 + Math.floor(this.wave * 1.4);
      const countStriders = Math.floor(this.wave * 0.9);
      const countTanks = this.wave >= 2 ? Math.floor((this.wave - 1) * 0.65) : 0;
      const hasBoss = this.wave % 3 === 0;

      const spawnAtEdge = (kind) => {
        const side = Math.floor(Math.random() * 4);
        let x, y;
        const pad = 160;
        const dist = 760 + Math.random() * 240;
        const ang = (side * Math.PI) / 2 + (Math.random() - 0.5) * 0.9;
        x = clamp(this.sector.baseX + Math.cos(ang) * dist, pad, this.sector.w - pad);
        y = clamp(this.sector.baseY + Math.sin(ang) * dist, pad, this.sector.h - pad);
        this.spawnWarMachine(kind, x, y);
      };

      for (let i = 0; i < countDrones; i++) spawnAtEdge('drone');
      for (let i = 0; i < countStriders; i++) spawnAtEdge('strider');
      for (let i = 0; i < countTanks; i++) spawnAtEdge('siege_tank');
      if (hasBoss) spawnAtEdge('dreadnought');

      this.showToast(
        hasBoss
          ? `WARNING — WAVE ${this.wave}: GOLIATH DREADNOUGHT DETECTED!`
          : `WAVE ${this.wave} INCOMING — Hostile War Machines Approaching!`,
        3.4
      );
      this.updateHUD();
    }

    spawnWarMachine(kind, x, y) {
      const def = ENEMY_DEFS[kind];
      if (!def) return;
      const scale = 1 + Math.max(0, this.wave - 1) * 0.12;
      this.enemies.push({
        id: this.nextId++,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: 0,
        bodyAngle: 0,
        hp: Math.round(def.hp * scale),
        maxHp: Math.round(def.hp * scale),
        radius: def.radius,
        walkCycle: Math.random() * 6,
        fireCooldown: 0.6 + Math.random() * 0.8,
        hurtTimer: 0,
        slowTimer: 0,
      });
    }

    damageEnemy(en, dmg) {
      en.hp -= dmg;
      en.hurtTimer = 0.14;
      if (en.hp <= 0) {
        const def = ENEMY_DEFS[en.kind];
        this.kills++;
        this.hero.score += def.score;
        this.audio.explosion(!!def.boss);
        this.camera.shake = Math.max(this.camera.shake, def.boss ? 14 : 5);
        this.spawnExplosion(en.x, en.y, def.boss ? 34 : 14, def.color);

        // Drop Alloy Scrap pickups!
        const drops = def.boss ? 6 : 2;
        for (let i = 0; i < drops; i++) {
          this.pickups.push({
            x: en.x + (Math.random() - 0.5) * 32,
            y: en.y + (Math.random() - 0.5) * 32,
            scrap: Math.round(def.scrap / drops),
            age: 0,
          });
        }
        this.enemies = this.enemies.filter((e) => e.id !== en.id);
      }
    }

    damageHero(dmg) {
      const h = this.hero;
      if (h.dashTimer > 0) return;

      // If piloting Combat Mech, the mech absorbs the hit!
      if (h.pilotingMechId !== null) {
        const mech = this.mechs.find((m) => m.id === h.pilotingMechId);
        if (mech) {
          mech.hp -= dmg;
          this.camera.shake = Math.max(this.camera.shake, 4);
          this.audio.shieldHit();
          if (mech.hp <= 0) {
            this.spawnExplosion(mech.x, mech.y, 24, '#38f2ff');
            this.audio.explosion(true);
            this.mechs = this.mechs.filter((m) => m.id !== mech.id);
            h.pilotingMechId = null;
            this.showToast('Vanguard Mech destroyed — Pilot ejected safely!', 2.4);
          }
          return;
        }
      }

      h.shieldDelay = 3.2;
      h.shieldFlash = 0.35;
      if (h.shield > 0) {
        const absorbed = Math.min(h.shield, dmg);
        h.shield -= absorbed;
        dmg -= absorbed;
        this.audio.shieldHit();
      }
      if (dmg > 0) {
        h.hp -= dmg;
        this.camera.shake = Math.max(this.camera.shake, 6);
        this.audio.explosion(false);
        if (h.hp <= 0) {
          // Emergency Teleport Reboot back to Command Pad (keeps your fortress!)
          h.hp = h.maxHp;
          h.shield = h.maxShield;
          h.x = this.sector.baseX;
          h.y = this.sector.baseY + 75;
          this.spawnSparks(h.x, h.y, '#38f2ff', 22);
          this.showToast('Exosuit Emergency Reboot at Aegis Core!', 2.6);
        }
      }
    }

    spawnSparks(x, y, color, count) {
      const cap = this.ecoMode ? 120 : 240;
      if (this.particles.length > cap) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 45 + Math.random() * 165;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          size: 2.5 + Math.random() * 3.5,
          color,
          life: 0.25 + Math.random() * 0.28,
          maxLife: 0.55,
        });
      }
    }

    spawnExplosion(x, y, count, color) {
      this.spawnSparks(x, y, '#fef08a', Math.ceil(count * 0.4));
      this.spawnSparks(x, y, '#f97316', Math.ceil(count * 0.4));
      this.spawnSparks(x, y, color || '#ef4444', Math.ceil(count * 0.3));
    }

    // ---- Simulation Update ----
    update(dt) {
      if (this.camera.shake > 0) this.camera.shake = Math.max(0, this.camera.shake - dt * 26);
      for (const rd of this.sector.radarDishes) rd.angle += dt * 0.7;

      if (!this.helpOpen && !this.blueprintOpen) {
        this.updateMouseWorld();
        this.updateHeroAndMechs(dt);
        this.updateStructures(dt);
        this.updateWarMachines(dt);
        this.updateProjectilesAndBeams(dt);
        this.updatePickupsAndParticles(dt);

        // Wave countdown when active
        if (this.autoWaves && this.enemies.length <= 2) {
          this.waveTimer -= dt;
          if (this.waveTimer <= 0) {
            this.launchNextWave();
          }
        }
      }

      // Smooth camera follow
      this.camera.x = lerp(this.camera.x, this.hero.x, Math.min(1, dt * 8));
      this.camera.y = lerp(this.camera.y, this.hero.y, Math.min(1, dt * 8));
      const halfW = window.innerWidth / (2 * this.camera.zoom);
      const halfH = window.innerHeight / (2 * this.camera.zoom);
      this.camera.x = clamp(this.camera.x, halfW, this.sector.w - halfW);
      this.camera.y = clamp(this.camera.y, halfH, this.sector.h - halfH);

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) document.getElementById('toast').classList.remove('visible');
      }

      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 30) {
        this.autoSaveTimer = 0;
        this.saveLocal(false);
      }
    }

    updateHeroAndMechs(dt) {
      const h = this.hero;
      if (h.fireCooldown > 0) h.fireCooldown -= dt;
      if (h.railCooldown > 0) h.railCooldown -= dt;
      if (h.recoil > 0) h.recoil = Math.max(0, h.recoil - dt * 7);
      if (h.dashCooldown > 0) h.dashCooldown -= dt;
      if (h.shieldFlash > 0) h.shieldFlash -= dt;
      if (h.shieldDelay > 0) {
        h.shieldDelay -= dt;
      } else if (h.shield < h.maxShield) {
        h.shield = Math.min(h.maxShield, h.shield + CFG.HERO_SHIELD_REGEN * dt);
      }

      for (let i = h.afterimages.length - 1; i >= 0; i--) {
        h.afterimages[i].life -= dt;
        if (h.afterimages[i].life <= 0) h.afterimages.splice(i, 1);
      }

      // Continuous fire while holding Left-Click (when not in trackpad-build mode)
      if (this.mouse.left && !this.trackpadBuild) {
        this.firePrimaryWeapon();
      }

      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      const moving = mx !== 0 || my !== 0;

      // Update friendly Combat Mechs
      for (const m of this.mechs) {
        if (m.fireCooldown > 0) m.fireCooldown -= dt;
        if (m.missileCooldown > 0) m.missileCooldown -= dt;
        if (m.recoil > 0) m.recoil = Math.max(0, m.recoil - dt * 6);
        if (h.pilotingMechId === m.id) {
          if (moving) {
            const len = Math.hypot(mx, my);
            m.vx = lerp(m.vx, (mx / len) * 215, Math.min(1, dt * 10));
            m.vy = lerp(m.vy, (my / len) * 215, Math.min(1, dt * 10));
            m.walkCycle += dt * 9;
          } else {
            m.vx = lerp(m.vx, 0, Math.min(1, dt * 10));
            m.vy = lerp(m.vy, 0, Math.min(1, dt * 10));
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.angle = Math.atan2(this.mouse.worldY - m.y, this.mouse.worldX - m.x);
          this.sector.resolveObstacles(m, 26);
          h.x = m.x;
          h.y = m.y;
          h.angle = m.angle;
        }
      }

      if (h.pilotingMechId !== null) return;

      // On-foot Exosuit movement
      if (h.dashTimer > 0) {
        h.dashTimer -= dt;
        h.vx = h.dashVx;
        h.vy = h.dashVy;
        h.afterimages.push({ x: h.x, y: h.y, angle: h.angle, life: 0.22 });
      } else if (moving) {
        const len = Math.hypot(mx, my);
        const sprinting = this.keys.ShiftLeft || this.keys.ShiftRight;
        const spd = sprinting ? CFG.HERO_SPRINT_SPEED : CFG.HERO_SPEED;
        h.vx = lerp(h.vx, (mx / len) * spd, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, (my / len) * spd, Math.min(1, dt * 14));
        h.walkCycle += dt * (sprinting ? 14 : 10);
      } else {
        h.vx = lerp(h.vx, 0, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, 0, Math.min(1, dt * 14));
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (this.mouse.inCanvas) {
        h.angle = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      }

      this.sector.resolveObstacles(h, 16);
      // Collide with solid structures (NOT Shield Gates!)
      for (const st of this.structures) {
        const def = BUILD_DEFS[st.kind];
        if (!def || !def.blocksPlayer) continue;
        const dx = h.x - st.x;
        const dy = h.y - st.y;
        const minD = def.radius + 14;
        const d = Math.hypot(dx, dy);
        if (d < minD && d > 0.01) {
          h.x += (dx / d) * (minD - d);
          h.y += (dy / d) * (minD - d);
        }
      }
    }

    updateStructures(dt) {
      for (const st of this.structures) {
        const def = BUILD_DEFS[st.kind];
        if (!def) continue;
        if (st.buildAnim > 0) st.buildAnim = Math.max(0, st.buildAnim - dt * 2.5);
        if (st.recoil > 0) st.recoil = Math.max(0, st.recoil - dt * 6);
        if (st.cooldown > 0) st.cooldown -= dt;

        const lvMult = 1 + (st.level - 1) * 0.35;
        const range = (def.range || 0) * (1 + (st.level - 1) * 0.1);

        // Fusion Generator produces Alloy Scrap!
        if (def.generator) {
          st.scrapAccum += def.scrapPerSec * lvMult * dt;
          if (st.scrapAccum >= 5) {
            const gain = Math.floor(st.scrapAccum);
            st.scrapAccum -= gain;
            this.hero.scrap += gain;
          }
          continue;
        }

        // Nano-Repair Bay heals hero, mechs, and nearby structures!
        if (def.repair) {
          if (this.hero.hp < this.hero.maxHp && Math.hypot(this.hero.x - st.x, this.hero.y - st.y) < range) {
            this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + def.healRate * lvMult * dt);
            if (Math.random() < 0.25) {
              this.beams.push({ x1: st.x, y1: st.y, x2: this.hero.x, y2: this.hero.y, color: '#34d399', width: 3, life: 0.14, maxLife: 0.14 });
            }
          }
          for (const m of this.mechs) {
            if (m.hp < m.maxHp && Math.hypot(m.x - st.x, m.y - st.y) < range) {
              m.hp = Math.min(m.maxHp, m.hp + def.healRate * lvMult * dt);
            }
          }
          for (const other of this.structures) {
            if (other.hp < other.maxHp && Math.hypot(other.x - st.x, other.y - st.y) < range) {
              other.hp = Math.min(other.maxHp, other.hp + def.healRate * 0.85 * lvMult * dt);
              if (Math.random() < 0.15) {
                this.beams.push({ x1: st.x, y1: st.y, x2: other.x, y2: other.y, color: '#34d399', width: 2.5, life: 0.15, maxLife: 0.15 });
              }
            }
          }
          continue;
        }

        // Combat Turrets, Tesla Coils & Missile Batteries
        if (!def.turret && !def.tesla && !def.missile) continue;

        let target = null;
        let bestD = range;
        for (const en of this.enemies) {
          const d = Math.hypot(en.x - st.x, en.y - st.y);
          if (d < bestD) {
            bestD = d;
            target = en;
          }
        }
        if (!target) continue;

        const desiredAngle = Math.atan2(target.y - st.y, target.x - st.x);
        st.angle += angleDiff(st.angle, desiredAngle) * Math.min(1, dt * 11);

        if (st.cooldown > 0) continue;
        st.cooldown = def.fireRate / (1 + (st.level - 1) * 0.2);

        if (def.tesla) {
          // Chain lightning up to 3 war machines & slow them!
          const targets = this.enemies
            .filter((e) => Math.hypot(e.x - st.x, e.y - st.y) <= range)
            .sort((a, b) => Math.hypot(a.x - st.x, a.y - st.y) - Math.hypot(b.x - st.x, b.y - st.y))
            .slice(0, def.chains + st.level - 1);
          let prevX = st.x;
          let prevY = st.y;
          for (const t of targets) {
            t.slowTimer = 1.6;
            this.damageEnemy(t, Math.round(def.damage * lvMult));
            this.beams.push({ x1: prevX, y1: prevY, x2: t.x, y2: t.y, color: '#818cf8', jagged: true, width: 3.5, life: 0.22, maxLife: 0.22 });
            prevX = t.x;
            prevY = t.y;
          }
          this.audio.teslaZap();
        } else if (def.missile) {
          for (const off of [-0.25, 0.25]) {
            this.projectiles.push({
              friendly: true,
              homing: true,
              x: st.x,
              y: st.y,
              vx: Math.cos(st.angle + off) * 280,
              vy: Math.sin(st.angle + off) * 280,
              damage: Math.round(def.damage * lvMult),
              splash: 54,
              color: '#f97316',
              r: 5,
              life: 2.6,
            });
          }
          this.audio.missileLaunch();
        } else if (def.rail) {
          st.recoil = 1.0;
          const x2 = st.x + Math.cos(st.angle) * range;
          const y2 = st.y + Math.sin(st.angle) * range;
          this.fireRailBeam(st.x + Math.cos(st.angle) * 26, st.y + Math.sin(st.angle) * 26, x2, y2, Math.round(def.damage * lvMult));
          this.audio.railgun();
        } else {
          // Auto-Gatling Turret
          st.recoil = 1.0;
          const mx = st.x + Math.cos(st.angle) * 28;
          const my = st.y + Math.sin(st.angle) * 28;
          this.projectiles.push({
            friendly: true,
            x: mx,
            y: my,
            vx: Math.cos(st.angle + (Math.random() - 0.5) * 0.06) * def.projSpeed,
            vy: Math.sin(st.angle + (Math.random() - 0.5) * 0.06) * def.projSpeed,
            damage: Math.round(def.damage * lvMult),
            color: '#fef08a',
            r: 3.5,
            life: 0.85,
          });
          this.audio.turretFire();
        }
      }
    }

    updateWarMachines(dt) {
      for (const en of this.enemies) {
        const def = ENEMY_DEFS[en.kind];
        if (en.hurtTimer > 0) en.hurtTimer -= dt;
        if (en.slowTimer > 0) en.slowTimer -= dt;
        if (en.fireCooldown > 0) en.fireCooldown -= dt;

        // Pick closest target: Hero OR nearby Base Structure!
        let targetX = this.hero.x;
        let targetY = this.hero.y;
        let targetDist = Math.hypot(targetX - en.x, targetY - en.y);

        for (const st of this.structures) {
          const d = Math.hypot(st.x - en.x, st.y - en.y);
          if (d < targetDist * 0.85) {
            targetDist = d;
            targetX = st.x;
            targetY = st.y;
          }
        }

        const ang = Math.atan2(targetY - en.y, targetX - en.x);
        en.angle += angleDiff(en.angle, ang) * Math.min(1, dt * 6);
        en.bodyAngle += angleDiff(en.bodyAngle, ang) * Math.min(1, dt * 3);

        const spd = def.speed * (en.slowTimer > 0 ? 0.45 : 1.0);
        const preferredDist = def.range * 0.78;
        if (targetDist > preferredDist) {
          en.vx = lerp(en.vx, Math.cos(ang) * spd, Math.min(1, dt * 5));
          en.vy = lerp(en.vy, Math.sin(ang) * spd, Math.min(1, dt * 5));
          en.walkCycle += dt * (en.kind === 'dreadnought' ? 4.5 : 8);
        } else {
          // Strafe smoothly while firing!
          const strafe = ang + (en.id % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
          en.vx = lerp(en.vx, Math.cos(strafe) * spd * 0.55, Math.min(1, dt * 4));
          en.vy = lerp(en.vy, Math.sin(strafe) * spd * 0.55, Math.min(1, dt * 4));
        }

        en.x += en.vx * dt;
        en.y += en.vy * dt;
        this.sector.resolveObstacles(en, en.radius);

        // Collide war machines with player's defensive walls & shield gates
        for (const st of this.structures) {
          const sdef = BUILD_DEFS[st.kind];
          if (!sdef || !sdef.blocksEnemy) continue;
          const dx = en.x - st.x;
          const dy = en.y - st.y;
          const minD = en.radius + sdef.radius;
          const d = Math.hypot(dx, dy);
          if (d < minD && d > 0.01) {
            en.x += (dx / d) * (minD - d);
            en.y += (dy / d) * (minD - d);
          }
        }

        // Fire weapons at hero / structures!
        if (targetDist <= def.range + 40 && en.fireCooldown <= 0) {
          en.fireCooldown = def.fireRate * (en.slowTimer > 0 ? 1.5 : 1.0);

          if (en.kind === 'siege_tank') {
            // Launches explosive artillery mortar with a red ground warning reticle!
            this.artilleryMarks.push({
              x: targetX + (Math.random() - 0.5) * 32,
              y: targetY + (Math.random() - 0.5) * 32,
              radius: 56,
              timer: 1.15,
              maxTimer: 1.15,
              damage: def.damage,
            });
            this.audio.missileLaunch();
          } else if (en.kind === 'dreadnought') {
            // Twin crimson rotary bolts!
            for (const side of [-24, 24]) {
              const bx = en.x + Math.cos(en.angle) * 44 - Math.sin(en.angle) * side;
              const by = en.y + Math.sin(en.angle) * 44 + Math.cos(en.angle) * side;
              this.projectiles.push({
                friendly: false,
                x: bx,
                y: by,
                vx: Math.cos(en.angle + (Math.random() - 0.5) * 0.09) * 470,
                vy: Math.sin(en.angle + (Math.random() - 0.5) * 0.09) * 470,
                damage: def.damage,
                color: '#ef4444',
                r: 5.5,
                life: 1.4,
              });
            }
            this.audio.enemyLaser();
          } else {
            // Hunter-Drone & Strider Mech pulse fire
            const count = en.kind === 'strider' ? 2 : 1;
            for (let k = 0; k < count; k++) {
              const spread = count === 2 ? (k === 0 ? -0.1 : 0.1) : 0;
              this.projectiles.push({
                friendly: false,
                x: en.x + Math.cos(en.angle) * (en.radius + 6),
                y: en.y + Math.sin(en.angle) * (en.radius + 6),
                vx: Math.cos(en.angle + spread) * 420,
                vy: Math.sin(en.angle + spread) * 420,
                damage: def.damage,
                color: def.color,
                r: 4.5,
                life: 1.2,
              });
            }
            this.audio.enemyLaser();
          }
        }
      }
    }

    updateProjectilesAndBeams(dt) {
      // Artillery impact timers
      for (let i = this.artilleryMarks.length - 1; i >= 0; i--) {
        const a = this.artilleryMarks[i];
        a.timer -= dt;
        if (a.timer <= 0) {
          this.audio.explosion(false);
          this.spawnExplosion(a.x, a.y, 16, '#a855f7');
          this.camera.shake = Math.max(this.camera.shake, 5);
          if (Math.hypot(this.hero.x - a.x, this.hero.y - a.y) <= a.radius + 12) {
            this.damageHero(a.damage);
          }
          for (let j = this.structures.length - 1; j >= 0; j--) {
            const st = this.structures[j];
            if (Math.hypot(st.x - a.x, st.y - a.y) <= a.radius + 20) {
              st.hp -= a.damage * 1.15;
              if (st.hp <= 0) {
                this.spawnExplosion(st.x, st.y, 12, '#f59e0b');
                this.structures.splice(j, 1);
              }
            }
          }
          this.artilleryMarks.splice(i, 1);
        }
      }

      // Projectiles & homing missiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.homing && p.friendly && this.enemies.length > 0) {
          let best = this.enemies[0];
          let bd = Infinity;
          for (const en of this.enemies) {
            const d = Math.hypot(en.x - p.x, en.y - p.y);
            if (d < bd) {
              bd = d;
              best = en;
            }
          }
          const curA = Math.atan2(p.vy, p.vx);
          const desA = Math.atan2(best.y - p.y, best.x - p.x);
          const nextA = curA + angleDiff(curA, desA) * Math.min(1, dt * 6.5);
          const spd = Math.min(540, Math.hypot(p.vx, p.vy) + 280 * dt);
          p.vx = Math.cos(nextA) * spd;
          p.vy = Math.sin(nextA) * spd;
          if (Math.random() < 0.45) {
            this.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, size: 3, color: 'rgba(203,213,225,0.6)', life: 0.22, maxLife: 0.22 });
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        let hit = false;
        if (p.friendly) {
          // Hit war machines
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const en = this.enemies[j];
            if (Math.hypot(en.x - p.x, en.y - p.y) <= en.radius + p.r) {
              if (p.splash) {
                this.spawnExplosion(p.x, p.y, 12, p.color);
                this.audio.explosion(false);
                for (let k = this.enemies.length - 1; k >= 0; k--) {
                  const e2 = this.enemies[k];
                  if (Math.hypot(e2.x - p.x, e2.y - p.y) <= p.splash + e2.radius) {
                    this.damageEnemy(e2, p.damage);
                  }
                }
              } else {
                this.damageEnemy(en, p.damage);
                this.spawnSparks(p.x, p.y, p.color, 5);
              }
              hit = true;
              break;
            }
          }
          // Shoot Scrap Crystal nodes to harvest extra Scrap!
          if (!hit) {
            for (const node of this.sector.scrapNodes) {
              if (node.hp <= 0) continue;
              if (Math.hypot(node.x - p.x, node.y - p.y) <= node.r + p.r) {
                node.hp -= p.damage;
                node.hitFlash = 0.15;
                this.spawnSparks(p.x, p.y, node.color, 5);
                if (node.hp <= 0) {
                  this.pickups.push({ x: node.x, y: node.y, scrap: node.scrap, age: 0 });
                  this.spawnExplosion(node.x, node.y, 10, node.color);
                  this.audio.scrapPickup();
                }
                hit = true;
                break;
              }
            }
          }
        } else {
          // Hostile shots hit hero OR structures!
          if (Math.hypot(this.hero.x - p.x, this.hero.y - p.y) <= 18 + p.r) {
            this.damageHero(p.damage);
            this.spawnSparks(p.x, p.y, p.color, 6);
            hit = true;
          } else {
            for (let j = this.structures.length - 1; j >= 0; j--) {
              const st = this.structures[j];
              const def = BUILD_DEFS[st.kind];
              if (Math.hypot(st.x - p.x, st.y - p.y) <= def.radius + p.r) {
                st.hp -= p.damage;
                this.spawnSparks(p.x, p.y, st.kind === 'shield_gate' ? '#38f2ff' : p.color, 5);
                if (st.hp <= 0) {
                  this.spawnExplosion(st.x, st.y, 12, '#f59e0b');
                  this.audio.explosion(false);
                  this.structures.splice(j, 1);
                }
                hit = true;
                break;
              }
            }
          }
        }

        if (hit) this.projectiles.splice(i, 1);
      }

      // Beams fade
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
    }

    updatePickupsAndParticles(dt) {
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.age += dt;
        const dx = this.hero.x - pk.x;
        const dy = this.hero.y - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < 150) {
          pk.x += (dx / Math.max(1, d)) * 380 * dt;
          pk.y += (dy / Math.max(1, d)) * 380 * dt;
        }
        if (d < 26) {
          this.hero.scrap += pk.scrap;
          this.audio.scrapPickup();
          this.pickups.splice(i, 1);
        } else if (pk.age > 60) {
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
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }

      for (const n of this.sector.scrapNodes) {
        if (n.hitFlash > 0) n.hitFlash -= dt;
      }
    }

    // ---- Futuristic High-Detail Renderer ----
    render() {
      const ctx = this.ctx;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, vw, vh);

      const sxShake = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      const syShake = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;

      ctx.save();
      ctx.translate(vw / 2 + sxShake, vh / 2 + syShake);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));

      const halfW = vw / (2 * this.camera.zoom) + 120;
      const halfH = vh / (2 * this.camera.zoom) + 120;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      // 1. Viewport-cropped cached terrain
      const tScaleX = this.terrainCanvas.width / this.sector.w;
      const tScaleY = this.terrainCanvas.height / this.sector.h;
      const csx = clamp(Math.floor(minX * tScaleX), 0, this.terrainCanvas.width - 1);
      const csy = clamp(Math.floor(minY * tScaleY), 0, this.terrainCanvas.height - 1);
      const csx2 = clamp(Math.ceil(maxX * tScaleX), csx + 1, this.terrainCanvas.width);
      const csy2 = clamp(Math.ceil(maxY * tScaleY), csy + 1, this.terrainCanvas.height);
      ctx.drawImage(
        this.terrainCanvas,
        csx,
        csy,
        csx2 - csx,
        csy2 - csy,
        csx / tScaleX,
        csy / tScaleY,
        (csx2 - csx) / tScaleX,
        (csy2 - csy) / tScaleY
      );

      // 2. Environment props (radar dishes, solar arrays, cover pylons, wrecked mechs, scrap crystals)
      this.drawSectorProps(ctx, minX, maxX, minY, maxY);

      // 3. Artillery warning reticles on the ground
      for (const a of this.artilleryMarks) {
        const pct = 1 - a.timer / a.maxTimer;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius * pct, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
        ctx.stroke();
      }

      // 4. Holographic build ghost preview when hovering ground
      const hoveredStruct = this.mouse.inCanvas ? this.findStructureAt(this.mouse.worldX, this.mouse.worldY) : null;
      if (this.mouse.inCanvas && !hoveredStruct && !this.helpOpen && !this.blueprintOpen) {
        const kind = this.hotbar[this.selectedSlot];
        const gx = this.snapGrid(this.mouse.worldX);
        const gy = this.snapGrid(this.mouse.worldY);
        const valid = this.canBuildAt(kind, gx, gy);
        ctx.save();
        ctx.strokeStyle = valid ? 'rgba(56, 242, 255, 0.65)' : 'rgba(239, 68, 68, 0.45)';
        ctx.fillStyle = valid ? 'rgba(56, 242, 255, 0.10)' : 'rgba(239, 68, 68, 0.08)';
        ctx.lineWidth = 1.6;
        roundRect(ctx, gx - 25, gy - 25, 50, 50, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 5. Built Base Structures
      for (const st of this.structures) {
        if (st.x < minX - 80 || st.x > maxX + 80 || st.y < minY - 80 || st.y > maxY + 80) continue;
        drawStructure(ctx, st, this.elapsed, hoveredStruct && hoveredStruct.id === st.id);
      }

      // 6. Friendly Vanguard Combat Mechs
      for (const m of this.mechs) {
        drawCombatMech(ctx, m, this.elapsed, this.hero.pilotingMechId === m.id);
      }

      // 7. Alloy Scrap Pickups
      for (const pk of this.pickups) {
        const pulse = 0.75 + 0.25 * Math.sin(this.elapsed * 8 + pk.x);
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(pk.x, pk.y - 7);
        ctx.lineTo(pk.x + 6, pk.y);
        ctx.lineTo(pk.x, pk.y + 7);
        ctx.lineTo(pk.x - 6, pk.y);
        ctx.closePath();
        ctx.fill();
      }

      // 8. Hostile War Machines
      for (const en of this.enemies) {
        if (en.x < minX - 90 || en.x > maxX + 90 || en.y < minY - 90 || en.y > maxY + 90) continue;
        drawWarMachine(ctx, en, this.elapsed);
      }

      // 9. Hero Exosuit (when on foot)
      if (this.hero.pilotingMechId === null) {
        this.drawHeroExosuit(ctx);
      }

      // 10. Projectiles & Laser/Railgun/Tesla Beams
      for (const p of this.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        // Glowing bolt tail
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.r * 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
        ctx.stroke();
      }

      for (const b of this.beams) {
        const alpha = clamp(b.life / b.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (b.jagged) {
          ctx.moveTo(b.x1, b.y1);
          for (let step = 1; step <= 4; step++) {
            const t = step / 5;
            ctx.lineTo(
              lerp(b.x1, b.x2, t) + (Math.random() - 0.5) * 18,
              lerp(b.y1, b.y2, t) + (Math.random() - 0.5) * 18
            );
          }
          ctx.lineTo(b.x2, b.y2);
        } else {
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, b.width * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // 11. Sparks & Explosions
      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // 12. Floating Mech Pilot prompt
      if (this.hero.pilotingMechId === null) {
        for (const m of this.mechs) {
          if (Math.hypot(m.x - this.hero.x, m.y - this.hero.y) < 75) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            roundRect(ctx, m.x - 68, m.y - 54, 136, 22, 11);
            ctx.fill();
            ctx.strokeStyle = '#38f2ff';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('[E] Pilot Vanguard Mech', m.x, m.y - 39);
            break;
          }
        }
      }

      ctx.restore();

      // Throttled Minimap (~4x/sec)
      if (this.minimapTimer >= 0.25) {
        this.minimapTimer = 0;
        this.renderMinimap();
      }
    }

    drawSectorProps(ctx, minX, maxX, minY, maxY) {
      // Rotating Radar Dishes
      for (const rd of this.sector.radarDishes) {
        if (rd.x < minX || rd.x > maxX || rd.y < minY || rd.y > maxY) continue;
        ctx.save();
        ctx.translate(rd.x, rd.y);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(rd.angle);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, -0.8, 0.8);
        ctx.stroke();
        ctx.fillStyle = '#38f2ff';
        ctx.beginPath();
        ctx.arc(8, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Solar Panel Arrays
      for (const sa of this.sector.solarArrays) {
        if (sa.x < minX - 50 || sa.x > maxX + 50 || sa.y < minY - 50 || sa.y > maxY + 50) continue;
        ctx.fillStyle = '#172554';
        roundRect(ctx, sa.x - sa.w / 2, sa.y - sa.h / 2, sa.w, sa.h, 4);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.moveTo(sa.x - sa.w / 2, sa.y);
        ctx.lineTo(sa.x + sa.w / 2, sa.y);
        ctx.moveTo(sa.x, sa.y - sa.h / 2);
        ctx.lineTo(sa.x, sa.y + sa.h / 2);
        ctx.stroke();
      }

      // Armored Cover Pylons
      for (const p of this.sector.pillars) {
        if (p.x < minX - 40 || p.x > maxX + 40 || p.y < minY - 40 || p.y > maxY + 40) continue;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fallen War Machine Wrecks
      for (const w of this.sector.wrecks) {
        if (w.x < minX - 50 || w.x > maxX + 50 || w.y < minY - 50 || w.y > maxY + 50) continue;
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(w.angle);
        ctx.fillStyle = '#27272a';
        roundRect(ctx, -28, -18, 56, 36, 8);
        ctx.fill();
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Occasional electrical spark on wreck
        if (Math.sin(this.elapsed * 9 + w.sparkPhase) > 0.92) {
          ctx.fillStyle = '#38f2ff';
          ctx.beginPath();
          ctx.arc(10, -4, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Glowing Scrap Crystal Nodes
      for (const n of this.sector.scrapNodes) {
        if (n.hp <= 0 || n.x < minX - 30 || n.x > maxX + 30 || n.y < minY - 30 || n.y > maxY + 30) continue;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.fillStyle = n.hitFlash > 0 ? '#ffffff' : n.color;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(13, -6);
        ctx.lineTo(9, 14);
        ctx.lineTo(-11, 12);
        ctx.lineTo(-14, -5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawHeroExosuit(ctx) {
      const h = this.hero;

      // Dash cyan holographic afterimages!
      for (const ai of h.afterimages) {
        ctx.save();
        ctx.globalAlpha = ai.life * 2.2;
        ctx.fillStyle = '#38f2ff';
        ctx.beginPath();
        ctx.arc(ai.x, ai.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(h.x, h.y);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(3, 6, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(h.angle);

      // Jet-thruster exhaust flame when moving/dashing
      const spd = Math.hypot(h.vx, h.vy);
      if (spd > 60) {
        const fl = (h.dashTimer > 0 ? 18 : 9) + Math.sin(this.elapsed * 30) * 3;
        ctx.fillStyle = 'rgba(56, 242, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-13, -6);
        ctx.lineTo(-13 - fl, -3);
        ctx.lineTo(-13, 0);
        ctx.moveTo(-13, 0);
        ctx.lineTo(-13 - fl, 3);
        ctx.lineTo(-13, 6);
        ctx.fill();
      }

      // Exosuit shoulder pauldrons & armored torso
      ctx.fillStyle = '#334155';
      roundRect(ctx, -13, -15, 22, 30, 6);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Plasma Pulse Rifle with recoil!
      const rec = h.recoil * 5;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(6 - rec, 4, 22, 6);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(18 - rec, 5.5, 8, 3);

      // Helmet + glowing cyan cyber-visor
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(5, -6, 6, 12);

      ctx.restore();

      // Hexagonal Energy Shield shimmer when hit!
      if (h.shieldFlash > 0) {
        ctx.strokeStyle = `rgba(56, 242, 255, ${(h.shieldFlash * 2.5).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(h.x, h.y, 23, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    renderMinimap() {
      const ctx = this.mmCtx;
      ctx.drawImage(this.minimapCache, 0, 0);
      const sx = this.minimap.width / this.sector.w;
      const sy = this.minimap.height / this.sector.h;

      // Built base structures (cyan squares)
      ctx.fillStyle = '#38bdf8';
      for (const st of this.structures) {
        ctx.fillRect(st.x * sx - 1.5, st.y * sy - 1.5, 3, 3);
      }
      // Enemy War Machines (red dots; Boss larger!)
      for (const en of this.enemies) {
        ctx.fillStyle = en.kind === 'dreadnought' ? '#ff2a55' : '#fb7185';
        const r = en.kind === 'dreadnought' ? 4.5 : 2.3;
        ctx.beginPath();
        ctx.arc(en.x * sx, en.y * sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Hero marker
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.hero.x * sx, this.hero.y * sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- HUD, Hotbar & Blueprints ----
    makeBuildIcon(kind, size = 38) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.translate(size / 2, size / 2);
      ctx.scale(0.62, 0.62);
      if (kind === 'combat_mech') {
        drawCombatMech(ctx, { x: 0, y: 0, angle: -Math.PI / 4, hp: 100, maxHp: 100, walkCycle: 0, recoil: 0 }, 0, true);
      } else {
        drawStructure(ctx, { kind, x: 0, y: 0, hp: 100, maxHp: 100, level: 1, angle: -Math.PI / 4, buildAnim: 0, recoil: 0 }, 1.0, false);
      }
      return c;
    }

    renderHotbar() {
      const bar = document.getElementById('hotbar');
      if (!bar) return;
      bar.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const kind = this.hotbar[i];
        const def = BUILD_DEFS[kind];
        const slot = document.createElement('div');
        slot.className = 'hotbar-slot' + (i === this.selectedSlot ? ' selected' : '');
        slot.title = `${def.name} (${def.cost} Scrap) — ${def.desc}`;

        const num = document.createElement('span');
        num.className = 'slot-num';
        num.textContent = String(i + 1);
        slot.appendChild(num);

        slot.appendChild(this.makeBuildIcon(kind, 38));

        const cost = document.createElement('span');
        cost.className = 'slot-cost';
        cost.textContent = this.freeBuild ? 'FREE' : String(def.cost);
        slot.appendChild(cost);

        slot.addEventListener('click', () => {
          this.selectedSlot = i;
          this.renderHotbar();
        });
        bar.appendChild(slot);
      }

      const sel = BUILD_DEFS[this.hotbar[this.selectedSlot]];
      const lbl = document.getElementById('selectedPartLabel');
      if (lbl && sel) {
        lbl.textContent = `${sel.name} (${this.freeBuild ? 'Free' : sel.cost + ' Scrap'}) — ${sel.desc}`;
      }
    }

    renderBlueprintModal() {
      const body = document.getElementById('blueprintBody');
      body.innerHTML = '';

      const banner = document.createElement('div');
      banner.className = 'bp-banner';
      banner.innerHTML = `
        <div>
          <div style="font-weight:700; color:#38f2ff; font-size:15px;">1-Click Nanite Defense Outpost</div>
          <div style="font-size:12px; color:#cbd5e1; margin-top:3px;">Deploys 2 Gatling Turrets, 1 Railgun Turret, 1 Tesla Pylon, 2 Shield Gates, Bastion Walls &amp; a Nano-Repair Bay right around you!</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'cyber-btn';
      btn.textContent = this.freeBuild ? 'Deploy Outpost (Free)' : 'Deploy Outpost (220 Scrap)';
      btn.addEventListener('click', () => this.deployFortressRing());
      banner.appendChild(btn);
      body.appendChild(banner);

      const grid = document.createElement('div');
      grid.className = 'parts-grid';
      for (const kind of HOTBAR_KEYS) {
        const def = BUILD_DEFS[kind];
        const card = document.createElement('div');
        card.className = 'part-card';
        card.appendChild(this.makeBuildIcon(kind, 46));
        card.innerHTML += `<div class="part-name">${def.name}</div><div class="part-cost">${this.freeBuild ? 'Free' : def.cost + ' Scrap'}</div><div class="part-desc">${def.desc}</div>`;
        const b = document.createElement('button');
        b.className = 'cyber-btn';
        b.textContent = 'Select';
        b.addEventListener('click', () => {
          this.selectedSlot = HOTBAR_KEYS.indexOf(kind);
          this.renderHotbar();
          this.toggleBlueprintModal(false);
        });
        card.appendChild(b);
        grid.appendChild(card);
      }
      body.appendChild(grid);
    }

    updateHUD() {
      const hpFill = document.getElementById('hpFill');
      if (hpFill) hpFill.style.width = `${Math.round((this.hero.hp / this.hero.maxHp) * 100)}%`;
      const shFill = document.getElementById('shieldFill');
      if (shFill) shFill.style.width = `${Math.round((this.hero.shield / this.hero.maxShield) * 100)}%`;
      const scEl = document.getElementById('hudScrap');
      if (scEl) scEl.textContent = String(this.hero.scrap);
      const wvEl = document.getElementById('hudWave');
      if (wvEl) {
        const nextTxt = this.autoWaves && this.enemies.length <= 2 ? ` · Next in ${Math.max(1, Math.ceil(this.waveTimer))}s` : '';
        wvEl.textContent = `Wave ${this.wave} · Hostiles: ${this.enemies.length}${nextTxt}`;
      }
      const statEl = document.getElementById('hudStats');
      if (statEl) statEl.textContent = `Kills: ${this.kills} · ${this.measuredFps} FPS`;

      const aw = document.getElementById('btnAutoWave');
      if (aw) {
        aw.textContent = this.autoWaves ? 'Waves: Active' : 'Waves: Paused';
        aw.classList.toggle('active-danger', this.autoWaves);
      }
      const fb = document.getElementById('btnFreeBuild');
      if (fb) {
        fb.textContent = this.freeBuild ? 'Free-Build: On' : 'Tactical Costs';
        fb.classList.toggle('active-cyan', this.freeBuild);
      }
      const tp = document.getElementById('btnTrackpad');
      if (tp) {
        tp.textContent = this.trackpadBuild ? 'Left-Click: Build' : 'Left-Click: Fire';
        tp.classList.toggle('active-amber', this.trackpadBuild);
      }
      const fpsSel = document.getElementById('fpsSelect');
      if (fpsSel && String(this.targetFps) !== fpsSel.value) fpsSel.value = String(this.targetFps);
      const eco = document.getElementById('btnEco');
      if (eco) {
        eco.textContent = this.ecoMode ? 'Eco: On' : 'Quality: High';
        eco.classList.toggle('active-cyan', this.ecoMode);
      }
      const pb = document.getElementById('btnPause');
      if (pb) {
        pb.textContent = this.paused ? 'Resume (P)' : 'Pause (P)';
        pb.classList.toggle('active-amber', this.paused);
      }
    }

    // ---- Save & Load ----
    saveLocal(notify = false) {
      try {
        const data = {
          hero: { x: this.hero.x, y: this.hero.y, hp: this.hero.hp, scrap: this.hero.scrap, score: this.hero.score },
          wave: this.wave,
          kills: this.kills,
          targetFps: this.targetFps,
          ecoMode: this.ecoMode,
          freeBuild: this.freeBuild,
          structures: this.structures,
          mechs: this.mechs,
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        if (notify) this.showToast('Colony & fortress saved!', 1.8);
      } catch (e) {}
    }

    tryLoadLocal() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (d.hero) {
          this.hero.x = d.hero.x;
          this.hero.y = d.hero.y;
          this.hero.hp = d.hero.hp ?? this.hero.hp;
          this.hero.scrap = d.hero.scrap ?? this.hero.scrap;
          this.hero.score = d.hero.score ?? 0;
        }
        if (typeof d.wave === 'number') this.wave = d.wave;
        if (typeof d.kills === 'number') this.kills = d.kills;
        if (typeof d.targetFps === 'number') this.targetFps = clamp(d.targetFps, 15, 60);
        if (typeof d.ecoMode === 'boolean') this.ecoMode = d.ecoMode;
        if (typeof d.freeBuild === 'boolean') this.freeBuild = d.freeBuild;
        if (Array.isArray(d.structures) && d.structures.length > 0) this.structures = d.structures;
        if (Array.isArray(d.mechs)) this.mechs = d.mechs;
        this.camera.x = this.hero.x;
        this.camera.y = this.hero.y;
      } catch (e) {}
    }

    resetColony() {
      if (!window.confirm('Reset Aegis Forge colony, fortress, and war machine waves?')) return;
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (e) {}
      this.wave = 0;
      this.waveTimer = 10;
      this.kills = 0;
      this.enemies = [];
      this.projectiles = [];
      this.beams = [];
      this.artilleryMarks = [];
      this.hero.x = this.sector.baseX;
      this.hero.y = this.sector.baseY + 75;
      this.hero.hp = this.hero.maxHp;
      this.hero.shield = this.hero.maxShield;
      this.hero.scrap = CFG.STARTING_SCRAP;
      this.hero.pilotingMechId = null;
      this.spawnStarterBase();
      this.updateHUD();
      this.showToast('Colony reset! Starter fortress & Vanguard Mech deployed!', 2.2);
    }

    // ---- Thermal-Friendly FPS-Capped Game Loop ----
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
        const waitMs = Math.max(0, Math.floor(frameMs - (performance.now() - this.lastFrame)));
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
      this.hudTimer += dt;

      this.fpsFrames++;
      this.fpsAccum += dt;
      if (this.fpsAccum >= 0.75) {
        this.measuredFps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsFrames = 0;
        this.fpsAccum = 0;
      }

      this.update(dt);

      if (this.hudTimer >= 0.2) {
        this.hudTimer = 0;
        this.updateHUD();
      }

      this.render();
      this.scheduleNextFrame();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.aegisGame = new AegisGame();
  });
})(window);
