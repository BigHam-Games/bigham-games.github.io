// Aegis Titan: Frontline 2240 - Large Multi-Biome Map, Enemy Camps, Better Graphics & FPS-Capped Engine
(function (global) {
  'use strict';

  const CFG = global.TITAN_CONFIG;
  const { TitanAudio } = global.TitanAudio;
  const { FrontlineWorld } = global.TitanWorld;
  const { createGlowAtlas, drawBloom, createMicroDetailPattern, createNatureSprites, bakeHighDetailTerrain } = global.TitanGFX;
  const {
    BUILD_DEFS,
    HOTBAR_KEYS,
    ENEMY_DEFS,
    drawHeroSoldier,
    drawCampCore,
    drawEnemyTurret,
    drawStructure,
    drawCombatMech,
    drawWarMachine,
    roundRect,
  } = global.TitanEntities;

  const SAVE_KEY = 'bigham_titan_frontline_v2';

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

  class TitanGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.minimap = document.getElementById('minimapCanvas');
      this.mmCtx = this.minimap.getContext('2d');

      this.audio = new TitanAudio();
      this.world = new FrontlineWorld(224099);

      // Performance & Graphics settings ('eco' | 'balanced' | 'ultra')
      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.gfxMode = 'balanced'; // High detail + bloom at 1x DPR to stay cool!
      this.paused = false;
      this.freeBuild = !!CFG.FREE_BUILD_DEFAULT;
      this.autoRaids = CFG.AUTO_RAIDS_DEFAULT !== false;
      this.trackpadBuild = false;
      this.helpOpen = false;
      this.blueprintOpen = false;
      this.glowAtlas = createGlowAtlas();
      this.microPattern = createMicroDetailPattern(this.ctx);
      this.natureSprites = createNatureSprites();
      this.cloudShadows = [];
      for (let i = 0; i < 16; i++) {
        this.cloudShadows.push({
          x: Math.random() * this.world.w,
          y: Math.random() * this.world.h,
          rx: 260 + Math.random() * 280,
          ry: 130 + Math.random() * 150,
          spd: 14 + Math.random() * 14,
        });
      }
      this.weatherMotes = [];
      for (let i = 0; i < 85; i++) {
        this.weatherMotes.push({
          x: Math.random() * this.world.w,
          y: Math.random() * this.world.h,
          phase: Math.random() * Math.PI * 2,
          spd: 14 + Math.random() * 24,
          size: 2 + Math.random() * 2.5,
        });
      }
      this.flashes = []; // Short bright additive explosion bloom flashes

      this.elapsed = 0;
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.minimapTimer = 1;
      this.hudTimer = 1;
      this.loopTimerId = null;
      this.rafId = null;

      // Hero Exosuit
      this.hero = {
        x: this.world.baseX,
        y: this.world.baseY + 80,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        legAngle: -Math.PI / 2,
        hp: CFG.HERO_MAX_HP,
        maxHp: CFG.HERO_MAX_HP,
        shield: CFG.HERO_MAX_SHIELD,
        maxShield: CFG.HERO_MAX_SHIELD,
        shieldDelay: 0,
        shieldFlash: 0,
        scrap: CFG.STARTING_SCRAP,
        kills: 0,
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

      this.camera = { x: this.hero.x, y: this.hero.y, zoom: 1.0, shake: 0 };
      this.hotbar = [...HOTBAR_KEYS];
      this.selectedSlot = 2;

      this.nextId = 1;
      this.structures = [];
      this.mechs = [];
      this.enemyTurrets = [];
      this.enemies = [];
      this.projectiles = [];
      this.beams = [];
      this.shockwaves = [];
      this.scorchMarks = [];
      this.damageTexts = [];
      this.artilleryMarks = [];
      this.pickups = [];
      this.particles = [];

      this.raidTimer = CFG.RAID_INTERVAL_SECONDS;
      this.raidCount = 0;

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

      this.terrainCanvas = bakeHighDetailTerrain(this.world);
      this.minimapCache = this.buildMinimapCache();

      this.spawnStarterBaseAndCamps();
      this.tryLoadLocal();
      this.bindEvents();
      this.renderHotbar();
      this.updateHUD();
      this.resize();

      this.lastFrame = performance.now();
      this._boundLoop = (t) => this.loop(t);
      this.scheduleNextFrame();
    }

    snapGrid(v) {
      const g = CFG.GRID_SIZE;
      return Math.round(v / g) * g;
    }

    spawnStarterBaseAndCamps() {
      this.structures = [];
      this.mechs = [];
      this.enemyTurrets = [];
      this.enemies = [];

      const bx = this.snapGrid(this.world.baseX);
      const by = this.snapGrid(this.world.baseY);
      const g = CFG.GRID_SIZE;

      // Central Citadel starter base
      this.addStructureDirect('fusion_core', bx, by);
      this.addStructureDirect('repair_bay', bx, by + g);
      this.addStructureDirect('gatling_turret', bx - g * 2, by - g * 2);
      this.addStructureDirect('gatling_turret', bx + g * 2, by - g * 2);
      this.addStructureDirect('tesla_pylon', bx - g * 2, by + g * 2);
      this.addStructureDirect('rail_turret', bx + g * 2, by + g * 2);
      this.addStructureDirect('shield_gate', bx, by - g * 2);
      this.addStructureDirect('bastion_wall', bx - g, by - g * 2);
      this.addStructureDirect('bastion_wall', bx + g, by - g * 2);

      // Starter Vanguard Combat Mech ready on pad!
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

      // Populate all 6 Hostile War-Machine Camps with Enemy Turrets + Garrison War Machines!
      for (const camp of this.world.camps) {
        if (camp.conquered) continue;
        for (const t of camp.turrets) {
          const hp = 150 + camp.tier * 45;
          this.enemyTurrets.push({
            id: this.nextId++,
            campId: camp.id,
            x: camp.x + t.ox,
            y: camp.y + t.oy,
            hp,
            maxHp: hp,
            angle: Math.atan2(this.world.baseY - camp.y, this.world.baseX - camp.x),
            cooldown: 0.5 + Math.random(),
            recoil: 0,
            hurtTimer: 0,
            damage: 11 + camp.tier * 2,
          });
        }
        camp.garrison.forEach((kind, idx) => {
          const a = (idx / camp.garrison.length) * Math.PI * 2;
          const dist = kind === 'dreadnought' ? 105 : 135 + (idx % 2) * 35;
          this.spawnWarMachine(kind, camp.x + Math.cos(a) * dist, camp.y + Math.sin(a) * dist, camp.id, camp.tier);
        });
      }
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

    buildMinimapCache() {
      const c = document.createElement('canvas');
      c.width = 220;
      c.height = 172;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.terrainCanvas, 0, 0, c.width, c.height);
      return c;
    }

    showToast(msg, dur = 2.6) {
      this.toastTimer = dur;
      const el = document.getElementById('toast');
      if (el) {
        el.textContent = msg;
        el.classList.add('visible');
      }
    }

    resize() {
      const dpr = this.gfxMode === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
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
          this.renderHotbar();
          this.updateHUD();
          this.showToast(this.freeBuild ? 'Sandbox Mode: Unlimited Alloy Scrap!' : 'Frontline Mode: Standard Scrap Costs', 2.0);
          return;
        }
        if (code === 'KeyM') {
          this.trackpadBuild = !this.trackpadBuild;
          this.updateHUD();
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
          this.interactOrPilot();
          return;
        }
        if (code === 'KeyN') {
          this.launchCampRaid();
          return;
        }
        if (code === 'Space') {
          e.preventDefault();
          if (!this.keys.Space) this.triggerDash();
        }
        if (code === 'Equal' || code === 'NumpadAdd') {
          this.camera.zoom = clamp(this.camera.zoom + 0.12, 0.58, 1.5);
          return;
        }
        if (code === 'Minus' || code === 'NumpadSubtract') {
          this.camera.zoom = clamp(this.camera.zoom - 0.12, 0.58, 1.5);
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
          if (this.trackpadBuild) this.tryBuildAtCursor();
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

      // HUD buttons
      const byId = (id) => document.getElementById(id);
      byId('btnRaid').addEventListener('click', () => this.launchCampRaid());
      byId('btnAutoRaid').addEventListener('click', () => {
        this.autoRaids = !this.autoRaids;
        this.updateHUD();
        this.showToast(this.autoRaids ? 'Enemy Camp Raids: Active' : 'Enemy Camp Raids: Paused (Explore & Build freely)', 2.0);
      });
      byId('btnBlueprints').addEventListener('click', () => this.toggleBlueprintModal());
      byId('btnFreeBuild').addEventListener('click', () => {
        this.freeBuild = !this.freeBuild;
        this.renderHotbar();
        this.updateHUD();
      });
      byId('btnTrackpad').addEventListener('click', () => {
        this.trackpadBuild = !this.trackpadBuild;
        this.updateHUD();
      });
      byId('fpsSelect').addEventListener('change', (e) => {
        const v = parseInt(e.target.value, 10);
        if (v >= 15 && v <= 60) {
          this.targetFps = v;
          this.saveLocal(false);
          this.showToast(`Frame rate cap: ${v} FPS`, 1.4);
        }
      });
      byId('gfxSelect').addEventListener('change', (e) => {
        const mode = e.target.value;
        if (mode === 'eco' || mode === 'balanced' || mode === 'ultra') {
          this.gfxMode = mode;
          this.resize();
          this.updateHUD();
          this.saveLocal(false);
          this.showToast(`Graphics Quality: ${mode.toUpperCase()}`, 1.5);
        }
      });
      byId('btnPause').addEventListener('click', () => this.togglePause());
      byId('btnMute').addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        byId('btnMute').textContent = this.audio.muted ? 'Audio: Off' : 'Audio: On';
      });
      byId('btnSave').addEventListener('click', () => this.saveLocal(true));
      byId('btnReset').addEventListener('click', () => this.resetCampaign());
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
        this.showToast('Paused — Laptop resting (Press P to resume)', 2.4);
      } else {
        this.lastFrame = performance.now();
        this.scheduleNextFrame();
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

    // ---- Building & Forward Outposts ----
    findStructureAt(wx, wy) {
      for (const st of this.structures) {
        const def = BUILD_DEFS[st.kind];
        if (Math.hypot(st.x - wx, st.y - wy) <= (def ? def.radius : 25) + 6) return st;
      }
      return null;
    }

    canBuildAt(kind, gx, gy) {
      if (Math.hypot(gx - this.hero.x, gy - this.hero.y) > 450) return false;
      if (this.world.getHazardAt(gx, gy)) return false;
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
        const ex = this.findStructureAt(this.mouse.worldX, this.mouse.worldY);
        if (ex) this.showToast(`Press U to Upgrade/Repair ${BUILD_DEFS[ex.kind].name} (Lv.${ex.level})`, 1.6);
        return;
      }
      if (!this.freeBuild && this.hero.scrap < def.cost) {
        this.showToast(`Need ${def.cost} Scrap! Conquer camps, open Supply Drops, or press C!`, 2.0);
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
        this.showToast('Vanguard Combat Mech deployed! Walk near & press E to pilot!', 2.2);
      } else {
        this.addStructureDirect(kind, gx, gy, 1);
      }

      this.beams.push({ x1: this.hero.x, y1: this.hero.y, x2: gx, y2: gy, color: '#38f2ff', width: 4, life: 0.24, maxLife: 0.24 });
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
        const cost = this.freeBuild ? 0 : Math.max(8, Math.round(def.cost * 0.25));
        if (this.hero.scrap < cost) return this.showToast(`Need ${cost} Scrap to repair.`, 1.5);
        this.hero.scrap -= cost;
        st.hp = st.maxHp;
        this.audio.build();
        this.spawnSparks(st.x, st.y, '#34d399', 12);
        this.showToast(`Repaired ${def.name}!`, 1.2);
        this.updateHUD();
        return;
      }
      if (st.level >= 3) return this.showToast(`${def.name} is MAX Level 3!`, 1.3);
      const upCost = this.freeBuild ? 0 : Math.round(def.cost * (st.level === 1 ? 0.9 : 1.4));
      if (this.hero.scrap < upCost) return this.showToast(`Need ${upCost} Scrap for Lv.${st.level + 1}.`, 1.6);
      this.hero.scrap -= upCost;
      st.level++;
      st.maxHp = Math.round(def.hp * (1 + (st.level - 1) * 0.45));
      st.hp = st.maxHp;
      this.audio.upgrade();
      this.spawnSparks(st.x, st.y, '#fbbf24', 18);
      this.showToast(`Upgraded ${def.name} to Lv.${st.level}!`, 1.5);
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
      this.spawnSparks(st.x, st.y, '#fbbf24', 10);
      this.audio.build();
      this.showToast(`Salvaged ${def.name} (+${refund} Scrap)`, 1.4);
      this.updateHUD();
    }

    deployAssaultFOB() {
      const cost = this.freeBuild ? 0 : 210;
      if (this.hero.scrap < cost) {
        this.showToast(`Need ${cost} Scrap for Forward Assault FOB (or press C)!`, 2.2);
        return;
      }
      this.hero.scrap -= cost;
      const cx = this.snapGrid(this.hero.x);
      const cy = this.snapGrid(this.hero.y);
      const g = CFG.GRID_SIZE;
      const layout = [
        ['gatling_turret', -2, -1],
        ['gatling_turret', 2, -1],
        ['missile_pod', 0, -2],
        ['tesla_pylon', -2, 1],
        ['rail_turret', 2, 1],
        ['repair_bay', 0, 1],
        ['shield_gate', -1, -2],
        ['shield_gate', 1, -2],
      ];
      let placed = 0;
      for (const [k, ox, oy] of layout) {
        const px = cx + ox * g;
        const py = cy + oy * g;
        if (!this.findStructureAt(px, py) && !this.world.getHazardAt(px, py)) {
          this.addStructureDirect(k, px, py, 1);
          placed++;
        }
      }
      this.audio.upgrade();
      this.spawnShockwave(cx, cy, 130, '#38f2ff');
      this.toggleBlueprintModal(false);
      this.updateHUD();
      this.showToast(`Forward Assault Outpost deployed (${placed} structures)!`, 2.4);
    }

    // ---- Interact (Supply Drops & Vanguard Mech Piloting) ----
    interactOrPilot() {
      const h = this.hero;
      // 1. Check nearby Orbital Supply Drop crate first!
      for (const sd of this.world.supplyDrops) {
        if (!sd.opened && Math.hypot(sd.x - h.x, sd.y - h.y) < 75) {
          sd.opened = true;
          h.scrap += sd.scrap;
          h.hp = h.maxHp;
          h.shield = h.maxShield;
          this.audio.campLiberated();
          this.spawnShockwave(sd.x, sd.y, 90, '#fbbf24');
          this.spawnSparks(sd.x, sd.y, '#fbbf24', 24);
          this.updateHUD();
          this.showToast(`Orbital Supply Drop Claimed! +${sd.scrap} Scrap & Full Hull/Shield!`, 2.8);
          return;
        }
      }

      // 2. Exit Mech if piloting
      if (h.pilotingMechId !== null) {
        const m = this.mechs.find((x) => x.id === h.pilotingMechId);
        h.pilotingMechId = null;
        if (m) {
          h.x = m.x + Math.cos(m.angle + Math.PI / 2) * 42;
          h.y = m.y + Math.sin(m.angle + Math.PI / 2) * 42;
        }
        this.audio.dash();
        this.showToast('Exited Vanguard Mech', 1.3);
        return;
      }

      // 3. Board nearest Vanguard Mech
      for (const m of this.mechs) {
        if (Math.hypot(m.x - h.x, m.y - h.y) < 75) {
          h.pilotingMechId = m.id;
          this.audio.upgrade();
          this.showToast('Piloting Vanguard Mech! Left-Click: Twin Cannons · Q: 4x Homing Rockets · E: Exit', 2.8);
          return;
        }
      }
    }

    triggerDash() {
      const h = this.hero;
      if (h.pilotingMechId !== null || h.dashCooldown > 0) return;
      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      const dir = mx !== 0 || my !== 0 ? Math.atan2(my, mx) : h.angle;
      h.dashTimer = 0.2;
      h.dashCooldown = 0.68;
      h.dashVx = Math.cos(dir) * CFG.HERO_DASH_SPEED;
      h.dashVy = Math.sin(dir) * CFG.HERO_DASH_SPEED;
      this.audio.dash();
      this.spawnSparks(h.x, h.y, '#38f2ff', 8);
    }

    firePrimaryWeapon() {
      const h = this.hero;
      this.updateMouseWorld();

      if (h.pilotingMechId !== null) {
        const m = this.mechs.find((x) => x.id === h.pilotingMechId);
        if (!m || m.fireCooldown > 0) return;
        m.fireCooldown = 0.12;
        m.recoil = 1.0;
        const ang = Math.atan2(this.mouse.worldY - m.y, this.mouse.worldX - m.x);
        m.angle = ang;
        for (const side of [-17, 17]) {
          const sx = m.x + Math.cos(ang) * 30 - Math.sin(ang) * side;
          const sy = m.y + Math.sin(ang) * 30 + Math.cos(ang) * side;
          this.projectiles.push({
            friendly: true,
            x: sx,
            y: sy,
            vx: Math.cos(ang + (Math.random() - 0.5) * 0.04) * 900,
            vy: Math.sin(ang + (Math.random() - 0.5) * 0.04) * 900,
            damage: 26,
            color: '#38f2ff',
            r: 4.5,
            life: 1.0,
          });
        }
        this.camera.shake = Math.max(this.camera.shake, 2.5);
        // Eject twin hot brass shell casings sideways!
        const ejAng = ang + Math.PI / 2 + (Math.random() - 0.5) * 0.4;
        this.particles.push({
          x: m.x,
          y: m.y,
          vx: Math.cos(ejAng) * (95 + Math.random() * 55),
          vy: Math.sin(ejAng) * (95 + Math.random() * 55),
          size: 3.2,
          color: '#fbbf24',
          life: 0.38,
          maxLife: 0.38,
        });
        this.audio.plasmaShot();
        return;
      }

      if (h.fireCooldown > 0) return;
      h.fireCooldown = CFG.RIFLE_FIRE_RATE;
      h.recoil = 1.0;
      const ang = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      h.angle = ang;
      this.projectiles.push({
        friendly: true,
        x: h.x + Math.cos(ang) * 28,
        y: h.y + Math.sin(ang) * 28,
        vx: Math.cos(ang + (Math.random() - 0.5) * 0.03) * 880,
        vy: Math.sin(ang + (Math.random() - 0.5) * 0.03) * 880,
        damage: CFG.RIFLE_DAMAGE,
        color: '#38f2ff',
        r: 4,
        life: 0.95,
      });
      // Eject spinning brass/plasma casing
      const ej = ang + Math.PI / 2 + (Math.random() - 0.5) * 0.35;
      this.particles.push({
        x: h.x + Math.cos(ang) * 10,
        y: h.y + Math.sin(ang) * 10,
        vx: Math.cos(ej) * (80 + Math.random() * 45),
        vy: Math.sin(ej) * (80 + Math.random() * 45),
        size: 2.6,
        color: '#fde047',
        life: 0.34,
        maxLife: 0.34,
      });
      this.audio.plasmaShot();
    }

    fireSpecialWeapon() {
      const h = this.hero;
      this.updateMouseWorld();

      if (h.pilotingMechId !== null) {
        const m = this.mechs.find((x) => x.id === h.pilotingMechId);
        if (!m || m.missileCooldown > 0) return;
        m.missileCooldown = 2.0;
        const ang = Math.atan2(this.mouse.worldY - m.y, this.mouse.worldX - m.x);
        for (const off of [-0.45, -0.18, 0.18, 0.45]) {
          this.projectiles.push({
            friendly: true,
            homing: true,
            x: m.x,
            y: m.y,
            vx: Math.cos(ang + off) * 340,
            vy: Math.sin(ang + off) * 340,
            damage: 60,
            splash: 62,
            color: '#fb923c',
            r: 5.5,
            life: 2.8,
          });
        }
        this.audio.missileLaunch();
        this.camera.shake = Math.max(this.camera.shake, 5);
        return;
      }

      if (h.railCooldown > 0) {
        this.showToast(`Railgun recharging (${h.railCooldown.toFixed(1)}s)`, 0.8);
        return;
      }
      h.railCooldown = 2.2;
      const ang = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);
      h.angle = ang;
      const x2 = h.x + Math.cos(ang) * 660;
      const y2 = h.y + Math.sin(ang) * 660;
      this.fireRailBeam(h.x + Math.cos(ang) * 20, h.y + Math.sin(ang) * 20, x2, y2, CFG.RAILGUN_DAMAGE);
      this.camera.shake = Math.max(this.camera.shake, 7);
      this.audio.railgun();
    }

    fireRailBeam(x1, y1, x2, y2, dmg) {
      this.beams.push({ x1, y1, x2, y2, color: '#38f2ff', width: 7.5, life: 0.25, maxLife: 0.25 });
      const vx = x2 - x1;
      const vy = y2 - y1;
      const len2 = vx * vx + vy * vy || 1;
      const hitTest = (ox, oy, rad) => {
        const t = clamp(((ox - x1) * vx + (oy - y1) * vy) / len2, 0, 1);
        return Math.hypot(ox - (x1 + vx * t), oy - (y1 + vy * t)) <= rad + 12;
      };
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        if (hitTest(this.enemies[i].x, this.enemies[i].y, this.enemies[i].radius)) {
          this.damageEnemy(this.enemies[i], dmg);
        }
      }
      for (let i = this.enemyTurrets.length - 1; i >= 0; i--) {
        if (hitTest(this.enemyTurrets[i].x, this.enemyTurrets[i].y, 24)) {
          this.damageEnemyTurret(this.enemyTurrets[i], dmg);
        }
      }
      for (const camp of this.world.camps) {
        if (!camp.conquered && hitTest(camp.x, camp.y, 40)) {
          this.damageCampCore(camp, dmg);
        }
      }
    }

    // ---- Enemy Camps & Raids ----
    launchCampRaid() {
      const activeCamps = this.world.camps.filter((c) => !c.conquered);
      if (activeCamps.length === 0) {
        this.showToast(`All ${this.world.camps.length} Enemy Camps are LIBERATED! Sector is secure!`, 2.6);
        return;
      }
      this.raidCount++;
      this.raidTimer = CFG.RAID_INTERVAL_SECONDS;
      const source = activeCamps[Math.floor(Math.random() * activeCamps.length)];
      this.audio.raidAlert();

      const squad = ['drone', 'drone', 'strider'];
      if (this.raidCount >= 2 || source.tier >= 3) squad.push('siege_tank');
      if (this.raidCount % 3 === 0) squad.push('strider');

      squad.forEach((k, i) => {
        const a = (i / squad.length) * Math.PI * 2;
        const en = this.spawnWarMachine(k, source.x + Math.cos(a) * 140, source.y + Math.sin(a) * 140, null, source.tier);
        if (en) en.raider = true;
      });

      this.showToast(`RAID ALERT — War Machines deploying from ${source.name}!`, 3.2);
    }

    spawnWarMachine(kind, x, y, campId = null, tier = 1) {
      const def = ENEMY_DEFS[kind];
      if (!def) return null;
      const mult = 1 + (tier - 1) * 0.14;
      const en = {
        id: this.nextId++,
        kind,
        campId,
        raider: false,
        homeX: x,
        homeY: y,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: 0,
        bodyAngle: 0,
        hp: Math.round(def.hp * mult),
        maxHp: Math.round(def.hp * mult),
        radius: def.radius,
        walkCycle: Math.random() * 6,
        fireCooldown: 0.6 + Math.random() * 0.8,
        hurtTimer: 0,
        slowTimer: 0,
        alert: 0,
      };
      this.enemies.push(en);
      return en;
    }

    spawnDamageText(x, y, text, color = '#fef08a') {
      if (this.damageTexts.length > 36) return;
      this.damageTexts.push({ x: x + (Math.random() - 0.5) * 16, y: y - 14, text, color, life: 0.65, maxLife: 0.65 });
    }

    spawnShockwave(x, y, maxR, color = '#f97316') {
      this.shockwaves.push({ x, y, r: 10, maxR, color, life: 0.42, maxLife: 0.42 });
    }

    addScorchMark(x, y, r) {
      this.scorchMarks.push({ x, y, r });
      if (this.scorchMarks.length > 55) this.scorchMarks.shift();
    }

    damageEnemy(en, dmg) {
      en.hp -= dmg;
      en.hurtTimer = 0.14;
      en.alert = 8.0;
      if (dmg >= 25) this.spawnDamageText(en.x, en.y, `-${Math.round(dmg)}`, '#38f2ff');
      if (en.hp <= 0) {
        const def = ENEMY_DEFS[en.kind];
        this.hero.kills++;
        this.audio.explosion(!!def.boss);
        this.camera.shake = Math.max(this.camera.shake, def.boss ? 15 : 5);
        this.spawnExplosion(en.x, en.y, def.boss ? 36 : 15, def.color);
        this.spawnShockwave(en.x, en.y, def.boss ? 160 : 62, def.color);
        this.addScorchMark(en.x, en.y, def.boss ? 42 : 20);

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

    damageEnemyTurret(et, dmg) {
      et.hp -= dmg;
      et.hurtTimer = 0.14;
      if (et.hp <= 0) {
        this.hero.kills++;
        this.audio.explosion(false);
        this.spawnExplosion(et.x, et.y, 18, '#ef4444');
        this.spawnShockwave(et.x, et.y, 75, '#ef4444');
        this.addScorchMark(et.x, et.y, 24);
        this.pickups.push({ x: et.x, y: et.y, scrap: 45, age: 0 });
        this.enemyTurrets = this.enemyTurrets.filter((t) => t.id !== et.id);
      }
    }

    damageCampCore(camp, dmg) {
      if (camp.conquered) return;
      camp.coreHp -= dmg;
      this.spawnSparks(camp.x, camp.y, '#ef4444', 6);
      if (dmg >= 25) this.spawnDamageText(camp.x, camp.y, `-${Math.round(dmg)}`, '#fb7185');
      if (camp.coreHp <= 0) {
        camp.coreHp = 0;
        camp.conquered = true;
        this.hero.scrap += camp.rewardScrap;
        this.camera.shake = 18;
        this.audio.explosion(true);
        this.audio.campLiberated();
        this.spawnExplosion(camp.x, camp.y, 44, '#38f2ff');
        this.spawnShockwave(camp.x, camp.y, 220, '#38f2ff');
        this.addScorchMark(camp.x, camp.y, 56);

        // Destroy remaining hostile turrets tied to this camp!
        this.enemyTurrets = this.enemyTurrets.filter((t) => t.campId !== camp.id);

        const cleared = this.world.camps.filter((c) => c.conquered).length;
        const total = this.world.camps.length;
        this.updateHUD();
        this.showToast(
          cleared === total
            ? `ALL ${total} ENEMY CAMPS LIBERATED! SECTOR 2240 IS YOURS! (+${camp.rewardScrap} Scrap)`
            : `${camp.name} LIBERATED! +${camp.rewardScrap} Scrap (${cleared}/${total} Camps)`,
          4.2
        );
      }
    }

    damageHero(dmg) {
      const h = this.hero;
      if (h.dashTimer > 0) return;

      if (h.pilotingMechId !== null) {
        const m = this.mechs.find((x) => x.id === h.pilotingMechId);
        if (m) {
          m.hp -= dmg;
          this.camera.shake = Math.max(this.camera.shake, 4);
          this.audio.shieldHit();
          if (m.hp <= 0) {
            this.spawnExplosion(m.x, m.y, 26, '#38f2ff');
            this.spawnShockwave(m.x, m.y, 110, '#38f2ff');
            this.audio.explosion(true);
            this.mechs = this.mechs.filter((x) => x.id !== m.id);
            h.pilotingMechId = null;
            this.showToast('Vanguard Mech destroyed — Pilot ejected safely!', 2.4);
          }
          return;
        }
      }

      h.shieldDelay = 3.0;
      h.shieldFlash = 0.35;
      if (h.shield > 0) {
        const abs = Math.min(h.shield, dmg);
        h.shield -= abs;
        dmg -= abs;
        this.audio.shieldHit();
      }
      if (dmg > 0) {
        h.hp -= dmg;
        this.camera.shake = Math.max(this.camera.shake, 6);
        this.audio.explosion(false);
        if (h.hp <= 0) {
          h.hp = h.maxHp;
          h.shield = h.maxShield;
          h.x = this.world.baseX;
          h.y = this.world.baseY + 80;
          this.spawnShockwave(h.x, h.y, 90, '#38f2ff');
          this.showToast('Emergency Teleport Reboot at Command Citadel!', 2.6);
        }
      }
    }

    spawnSparks(x, y, color, count) {
      const cap = this.gfxMode === 'eco' ? 110 : this.gfxMode === 'ultra' ? 320 : 210;
      if (this.particles.length > cap) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 45 + Math.random() * 185;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          size: 2.5 + Math.random() * 3.8,
          color,
          life: 0.24 + Math.random() * 0.3,
          maxLife: 0.56,
        });
      }
    }

    spawnSmoke(x, y, count = 2, size = 8) {
      if (this.gfxMode === 'eco' || this.particles.length > 260) return;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 20,
          vy: -22 - Math.random() * 24,
          size: size + Math.random() * 6,
          color: 'rgba(18, 22, 30, 0.52)',
          smoke: true,
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
        });
      }
    }

    spawnExplosion(x, y, count, color) {
      this.spawnSparks(x, y, '#fef08a', Math.ceil(count * 0.35));
      this.spawnSparks(x, y, '#f97316', Math.ceil(count * 0.4));
      this.spawnSparks(x, y, color || '#ef4444', Math.ceil(count * 0.3));
      this.spawnSmoke(x, y, Math.min(5, Math.ceil(count / 6)), 10);
      if (this.gfxMode !== 'eco') {
        const gKey = color === '#38f2ff' ? 'cyan' : color === '#c084fc' ? 'purple' : 'orange';
        this.flashes.push({ x, y, r: 45 + count * 3.2, key: gKey, life: 0.28, maxLife: 0.28 });
      }
    }

    // ---- Main Update ----
    update(dt) {
      if (this.camera.shake > 0) this.camera.shake = Math.max(0, this.camera.shake - dt * 26);
      for (const rd of this.world.radarDishes) rd.angle += dt * 0.7;

      if (!this.helpOpen && !this.blueprintOpen) {
        this.updateMouseWorld();
        this.updateHeroAndMechs(dt);
        this.updateStructures(dt);
        this.updateEnemyTurrets(dt);
        this.updateWarMachines(dt);
        this.updateProjectilesAndFX(dt);
        this.updatePickupsAndParticles(dt);

        // Periodic raids from remaining enemy camps
        if (this.autoRaids && this.world.camps.some((c) => !c.conquered)) {
          this.raidTimer -= dt;
          if (this.raidTimer <= 0) {
            this.launchCampRaid();
          }
        }
      }

      this.camera.x = lerp(this.camera.x, this.hero.x, Math.min(1, dt * 8));
      this.camera.y = lerp(this.camera.y, this.hero.y, Math.min(1, dt * 8));
      const halfW = window.innerWidth / (2 * this.camera.zoom);
      const halfH = window.innerHeight / (2 * this.camera.zoom);
      this.camera.x = clamp(this.camera.x, halfW, this.world.w - halfW);
      this.camera.y = clamp(this.camera.y, halfH, this.world.h - halfH);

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
      if (h.shieldDelay > 0) h.shieldDelay -= dt;
      else if (h.shield < h.maxShield) h.shield = Math.min(h.maxShield, h.shield + CFG.HERO_SHIELD_REGEN * dt);

      for (let i = h.afterimages.length - 1; i >= 0; i--) {
        h.afterimages[i].life -= dt;
        if (h.afterimages[i].life <= 0) h.afterimages.splice(i, 1);
      }

      if (this.mouse.left && !this.trackpadBuild) this.firePrimaryWeapon();

      const mx = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const my = (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0);
      const moving = mx !== 0 || my !== 0;

      for (const m of this.mechs) {
        if (m.fireCooldown > 0) m.fireCooldown -= dt;
        if (m.missileCooldown > 0) m.missileCooldown -= dt;
        if (m.recoil > 0) m.recoil = Math.max(0, m.recoil - dt * 6);
        if (h.pilotingMechId === m.id) {
          if (moving) {
            const len = Math.hypot(mx, my);
            m.vx = lerp(m.vx, (mx / len) * 255, Math.min(1, dt * 10));
            m.vy = lerp(m.vy, (my / len) * 255, Math.min(1, dt * 10));
            m.walkCycle += dt * 9.5;
            const moveA = Math.atan2(my, mx);
            m.legAngle = (m.legAngle !== undefined ? m.legAngle : moveA) + angleDiff(m.legAngle !== undefined ? m.legAngle : moveA, moveA) * Math.min(1, dt * 10);
            if (Math.random() < 0.3) {
              this.particles.push({
                x: m.x + (Math.random() - 0.5) * 24,
                y: m.y + (Math.random() - 0.5) * 24,
                vx: -m.vx * 0.08,
                vy: -m.vy * 0.08,
                size: 6,
                color: 'rgba(130, 118, 98, 0.35)',
                smoke: true,
                life: 0.45,
                maxLife: 0.45,
              });
            }
          } else {
            m.vx = lerp(m.vx, 0, Math.min(1, dt * 10));
            m.vy = lerp(m.vy, 0, Math.min(1, dt * 10));
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.angle = Math.atan2(this.mouse.worldY - m.y, this.mouse.worldX - m.x);
          this.world.resolveObstacles(m, 28);
          h.x = m.x;
          h.y = m.y;
          h.angle = m.angle;
        }
      }

      if (h.pilotingMechId !== null) return;

      const inWater = this.world.getHazardAt(h.x, h.y) === 'water';

      if (h.dashTimer > 0) {
        h.dashTimer -= dt;
        h.vx = h.dashVx;
        h.vy = h.dashVy;
        h.afterimages.push({ x: h.x, y: h.y, life: 0.22 });
      } else if (moving) {
        const len = Math.hypot(mx, my);
        const sprinting = (this.keys.ShiftLeft || this.keys.ShiftRight) && !inWater;
        const spd = inWater ? CFG.HERO_SPEED * 0.62 : sprinting ? CFG.HERO_SPRINT_SPEED : CFG.HERO_SPEED;
        h.vx = lerp(h.vx, (mx / len) * spd, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, (my / len) * spd, Math.min(1, dt * 14));
        h.walkCycle += dt * (sprinting ? 14 : 10);
        const moveA = Math.atan2(my, mx);
        h.legAngle += angleDiff(h.legAngle, moveA) * Math.min(1, dt * 14);
        // Subtle boot dust or river splash ripples!
        if (Math.random() < (inWater ? 0.4 : sprinting ? 0.35 : 0.12)) {
          this.particles.push({
            x: h.x + (Math.random() - 0.5) * 10,
            y: h.y + 6,
            vx: -h.vx * 0.1 + (Math.random() - 0.5) * 20,
            vy: -h.vy * 0.1 + (Math.random() - 0.5) * 20,
            size: inWater ? 5 : 4,
            color: inWater ? 'rgba(180, 240, 255, 0.55)' : 'rgba(148, 134, 112, 0.36)',
            smoke: true,
            life: 0.38,
            maxLife: 0.38,
          });
        }
      } else {
        h.vx = lerp(h.vx, 0, Math.min(1, dt * 14));
        h.vy = lerp(h.vy, 0, Math.min(1, dt * 14));
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (this.mouse.inCanvas) h.angle = Math.atan2(this.mouse.worldY - h.y, this.mouse.worldX - h.x);

      // Lava hazard gentle scorch
      if (this.world.getHazardAt(h.x, h.y) === 'lava' && Math.random() < 0.08) {
        this.damageHero(4);
      }

      this.world.resolveObstacles(h, 16);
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

        if (def.generator) {
          st.scrapAccum += def.scrapPerSec * lvMult * dt;
          if (st.scrapAccum >= 5) {
            const gain = Math.floor(st.scrapAccum);
            st.scrapAccum -= gain;
            this.hero.scrap += gain;
          }
          continue;
        }

        if (def.repair) {
          if (this.hero.hp < this.hero.maxHp && Math.hypot(this.hero.x - st.x, this.hero.y - st.y) < range) {
            this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + def.healRate * lvMult * dt);
            if (Math.random() < 0.2) {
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
            }
          }
          continue;
        }

        if (!def.turret && !def.tesla && !def.missile) continue;

        // Acquire nearest war machine, enemy turret, OR enemy camp core!
        let target = null;
        let bestD = range;
        for (const en of this.enemies) {
          const d = Math.hypot(en.x - st.x, en.y - st.y);
          if (d < bestD) {
            bestD = d;
            target = en;
          }
        }
        if (!target) {
          for (const et of this.enemyTurrets) {
            const d = Math.hypot(et.x - st.x, et.y - st.y);
            if (d < bestD) {
              bestD = d;
              target = et;
            }
          }
        }
        if (!target) {
          for (const camp of this.world.camps) {
            if (camp.conquered) continue;
            const d = Math.hypot(camp.x - st.x, camp.y - st.y);
            if (d < bestD) {
              bestD = d;
              target = camp;
            }
          }
        }
        if (!target) continue;

        const desA = Math.atan2(target.y - st.y, target.x - st.x);
        st.angle += angleDiff(st.angle, desA) * Math.min(1, dt * 11);
        if (st.cooldown > 0) continue;
        st.cooldown = def.fireRate / (1 + (st.level - 1) * 0.2);

        if (def.tesla) {
          const targets = this.enemies
            .filter((e) => Math.hypot(e.x - st.x, e.y - st.y) <= range)
            .sort((a, b) => Math.hypot(a.x - st.x, a.y - st.y) - Math.hypot(b.x - st.x, b.y - st.y))
            .slice(0, def.chains + st.level - 1);
          let px = st.x;
          let py = st.y;
          for (const t of targets) {
            t.slowTimer = 1.6;
            this.damageEnemy(t, Math.round(def.damage * lvMult));
            this.beams.push({ x1: px, y1: py, x2: t.x, y2: t.y, color: '#818cf8', jagged: true, width: 3.5, life: 0.22, maxLife: 0.22 });
            px = t.x;
            py = t.y;
          }
          if (targets.length > 0) this.audio.teslaZap();
        } else if (def.missile) {
          for (const off of [-0.25, 0.25]) {
            this.projectiles.push({
              friendly: true,
              homing: true,
              x: st.x,
              y: st.y,
              vx: Math.cos(st.angle + off) * 300,
              vy: Math.sin(st.angle + off) * 300,
              damage: Math.round(def.damage * lvMult),
              splash: 58,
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
          st.recoil = 1.0;
          this.projectiles.push({
            friendly: true,
            x: st.x + Math.cos(st.angle) * 28,
            y: st.y + Math.sin(st.angle) * 28,
            vx: Math.cos(st.angle + (Math.random() - 0.5) * 0.05) * def.projSpeed,
            vy: Math.sin(st.angle + (Math.random() - 0.5) * 0.05) * def.projSpeed,
            damage: Math.round(def.damage * lvMult),
            color: '#fef08a',
            r: 3.5,
            life: 0.85,
          });
          this.audio.turretFire();
        }
      }
    }

    updateEnemyTurrets(dt) {
      for (const et of this.enemyTurrets) {
        if (et.recoil > 0) et.recoil = Math.max(0, et.recoil - dt * 6);
        if (et.hurtTimer > 0) et.hurtTimer -= dt;
        if (et.cooldown > 0) et.cooldown -= dt;

        // Track hero or nearest player forward turret within 430px
        let tx = this.hero.x;
        let ty = this.hero.y;
        let bestD = Math.hypot(tx - et.x, ty - et.y);
        for (const st of this.structures) {
          const d = Math.hypot(st.x - et.x, st.y - et.y);
          if (d < bestD) {
            bestD = d;
            tx = st.x;
            ty = st.y;
          }
        }
        if (bestD > 430) continue;

        const desA = Math.atan2(ty - et.y, tx - et.x);
        et.angle += angleDiff(et.angle, desA) * Math.min(1, dt * 8);
        if (et.cooldown <= 0) {
          et.cooldown = 1.05;
          et.recoil = 1.0;
          this.projectiles.push({
            friendly: false,
            x: et.x + Math.cos(et.angle) * 26,
            y: et.y + Math.sin(et.angle) * 26,
            vx: Math.cos(et.angle) * 460,
            vy: Math.sin(et.angle) * 460,
            damage: et.damage,
            color: '#ff2a55',
            r: 4.5,
            life: 1.2,
          });
          this.audio.enemyLaser();
        }
      }
    }

    updateWarMachines(dt) {
      for (const en of this.enemies) {
        const def = ENEMY_DEFS[en.kind];
        if (en.hurtTimer > 0) en.hurtTimer -= dt;
        if (en.slowTimer > 0) en.slowTimer -= dt;
        if (en.fireCooldown > 0) en.fireCooldown -= dt;
        if (en.alert > 0) en.alert -= dt;

        // Camp garrison units patrol their camp until alerted or player approaches within 520px!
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

        if (targetDist < 540) en.alert = 7.0;

        const activeCombat = en.raider || en.alert > 0;
        const spd = def.speed * (en.slowTimer > 0 ? 0.45 : 1.0);

        if (!activeCombat) {
          // Orbit patrol around home camp!
          const patrolAng = this.elapsed * 0.45 + en.id * 1.3;
          const px = en.homeX + Math.cos(patrolAng) * 65;
          const py = en.homeY + Math.sin(patrolAng) * 65;
          const ang = Math.atan2(py - en.y, px - en.x);
          en.angle += angleDiff(en.angle, ang) * Math.min(1, dt * 4);
          en.bodyAngle = en.angle;
          en.vx = lerp(en.vx, Math.cos(ang) * spd * 0.42, Math.min(1, dt * 4));
          en.vy = lerp(en.vy, Math.sin(ang) * spd * 0.42, Math.min(1, dt * 4));
          en.walkCycle += dt * 4;
        } else {
          const ang = Math.atan2(targetY - en.y, targetX - en.x);
          en.angle += angleDiff(en.angle, ang) * Math.min(1, dt * 6);
          en.bodyAngle += angleDiff(en.bodyAngle, ang) * Math.min(1, dt * 3);

          const pref = def.range * 0.78;
          if (targetDist > pref) {
            en.vx = lerp(en.vx, Math.cos(ang) * spd, Math.min(1, dt * 5));
            en.vy = lerp(en.vy, Math.sin(ang) * spd, Math.min(1, dt * 5));
            en.walkCycle += dt * (en.kind === 'dreadnought' ? 4.5 : 8);
          } else {
            const strafe = ang + (en.id % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
            en.vx = lerp(en.vx, Math.cos(strafe) * spd * 0.55, Math.min(1, dt * 4));
            en.vy = lerp(en.vy, Math.sin(strafe) * spd * 0.55, Math.min(1, dt * 4));
          }
        }

        en.x += en.vx * dt;
        en.y += en.vy * dt;
        this.world.resolveObstacles(en, en.radius);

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

        if (activeCombat && targetDist <= def.range + 45 && en.fireCooldown <= 0) {
          en.fireCooldown = def.fireRate * (en.slowTimer > 0 ? 1.5 : 1.0);
          if (en.kind === 'siege_tank') {
            this.artilleryMarks.push({
              x: targetX + (Math.random() - 0.5) * 34,
              y: targetY + (Math.random() - 0.5) * 34,
              radius: 58,
              timer: 1.15,
              maxTimer: 1.15,
              damage: def.damage,
            });
            this.audio.missileLaunch();
          } else if (en.kind === 'dreadnought') {
            for (const side of [-25, 25]) {
              const bx = en.x + Math.cos(en.angle) * 46 - Math.sin(en.angle) * side;
              const by = en.y + Math.sin(en.angle) * 46 + Math.cos(en.angle) * side;
              this.projectiles.push({
                friendly: false,
                x: bx,
                y: by,
                vx: Math.cos(en.angle + (Math.random() - 0.5) * 0.09) * 490,
                vy: Math.sin(en.angle + (Math.random() - 0.5) * 0.09) * 490,
                damage: def.damage,
                color: '#ef4444',
                r: 5.5,
                life: 1.4,
              });
            }
            this.audio.enemyLaser();
          } else {
            const count = en.kind === 'strider' ? 2 : 1;
            for (let k = 0; k < count; k++) {
              const sp = count === 2 ? (k === 0 ? -0.1 : 0.1) : 0;
              this.projectiles.push({
                friendly: false,
                x: en.x + Math.cos(en.angle) * (en.radius + 6),
                y: en.y + Math.sin(en.angle) * (en.radius + 6),
                vx: Math.cos(en.angle + sp) * 440,
                vy: Math.sin(en.angle + sp) * 440,
                damage: def.damage,
                color: def.color,
                r: 4.5,
                life: 1.25,
              });
            }
            this.audio.enemyLaser();
          }
        }
      }
    }

    updateProjectilesAndFX(dt) {
      for (let i = this.artilleryMarks.length - 1; i >= 0; i--) {
        const a = this.artilleryMarks[i];
        a.timer -= dt;
        if (a.timer <= 0) {
          this.audio.explosion(false);
          this.spawnExplosion(a.x, a.y, 18, '#c084fc');
          this.spawnShockwave(a.x, a.y, a.radius * 1.25, '#c084fc');
          this.addScorchMark(a.x, a.y, 26);
          this.camera.shake = Math.max(this.camera.shake, 5);
          if (Math.hypot(this.hero.x - a.x, this.hero.y - a.y) <= a.radius + 12) this.damageHero(a.damage);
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

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.homing && p.friendly) {
          let best = null;
          let bd = 600;
          for (const en of this.enemies) {
            const d = Math.hypot(en.x - p.x, en.y - p.y);
            if (d < bd) {
              bd = d;
              best = en;
            }
          }
          if (!best) {
            for (const et of this.enemyTurrets) {
              const d = Math.hypot(et.x - p.x, et.y - p.y);
              if (d < bd) {
                bd = d;
                best = et;
              }
            }
          }
          if (!best) {
            for (const c of this.world.camps) {
              if (c.conquered) continue;
              const d = Math.hypot(c.x - p.x, c.y - p.y);
              if (d < bd) {
                bd = d;
                best = c;
              }
            }
          }
          if (best) {
            const ca = Math.atan2(p.vy, p.vx);
            const da = Math.atan2(best.y - p.y, best.x - p.x);
            const na = ca + angleDiff(ca, da) * Math.min(1, dt * 6.5);
            const spd = Math.min(580, Math.hypot(p.vx, p.vy) + 300 * dt);
            p.vx = Math.cos(na) * spd;
            p.vy = Math.sin(na) * spd;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        let hit = false;
        if (p.friendly) {
          // 1. Hit War Machines
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const en = this.enemies[j];
            if (Math.hypot(en.x - p.x, en.y - p.y) <= en.radius + p.r) {
              if (p.splash) {
                this.spawnExplosion(p.x, p.y, 12, p.color);
                this.spawnShockwave(p.x, p.y, p.splash, p.color);
                this.audio.explosion(false);
                for (let k = this.enemies.length - 1; k >= 0; k--) {
                  if (Math.hypot(this.enemies[k].x - p.x, this.enemies[k].y - p.y) <= p.splash + this.enemies[k].radius) {
                    this.damageEnemy(this.enemies[k], p.damage);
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
          // 2. Hit Hostile Camp Turrets
          if (!hit) {
            for (let j = this.enemyTurrets.length - 1; j >= 0; j--) {
              const et = this.enemyTurrets[j];
              if (Math.hypot(et.x - p.x, et.y - p.y) <= 24 + p.r) {
                this.damageEnemyTurret(et, p.damage);
                this.spawnSparks(p.x, p.y, p.color, 6);
                hit = true;
                break;
              }
            }
          }
          // 3. Hit Enemy Camp Command Cores!
          if (!hit) {
            for (const camp of this.world.camps) {
              if (camp.conquered) continue;
              if (Math.hypot(camp.x - p.x, camp.y - p.y) <= 38 + p.r) {
                this.damageCampCore(camp, p.damage);
                hit = true;
                break;
              }
            }
          }
          // 4. Hit Scrap Crystal Nodes
          if (!hit) {
            for (const n of this.world.scrapNodes) {
              if (n.hp <= 0) continue;
              if (Math.hypot(n.x - p.x, n.y - p.y) <= n.r + p.r) {
                n.hp -= p.damage;
                n.hitFlash = 0.15;
                this.spawnSparks(p.x, p.y, n.color, 5);
                if (n.hp <= 0) {
                  this.pickups.push({ x: n.x, y: n.y, scrap: n.scrap, age: 0 });
                  this.spawnExplosion(n.x, n.y, 10, n.color);
                  this.audio.scrapPickup();
                }
                hit = true;
                break;
              }
            }
          }
        } else {
          // Hostile shots hit hero or player structures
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

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        sw.r = lerp(sw.maxR, 10, Math.max(0, sw.life / sw.maxLife));
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.damageTexts.length - 1; i >= 0; i--) {
        const t = this.damageTexts[i];
        t.life -= dt;
        t.y -= 34 * dt;
        if (t.life <= 0) this.damageTexts.splice(i, 1);
      }
    }

    updatePickupsAndParticles(dt) {
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.age += dt;
        const dx = this.hero.x - pk.x;
        const dy = this.hero.y - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < 165) {
          pk.x += (dx / Math.max(1, d)) * 410 * dt;
          pk.y += (dy / Math.max(1, d)) * 410 * dt;
        }
        if (d < 26) {
          this.hero.scrap += pk.scrap;
          this.audio.scrapPickup();
          this.pickups.splice(i, 1);
        } else if (pk.age > 65) {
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

      for (const n of this.world.scrapNodes) {
        if (n.hitFlash > 0) n.hitFlash -= dt;
      }

      for (let i = this.flashes.length - 1; i >= 0; i--) {
        this.flashes[i].life -= dt;
        if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
      }

      // Damaged war machines (<45% HP) billow dark battle smoke & heavy walkers kick up terrain dust!
      if (this.gfxMode !== 'eco') {
        for (const en of this.enemies) {
          if (en.hp < en.maxHp * 0.45 && Math.random() < 0.22) {
            this.spawnSmoke(en.x, en.y, 1, 7);
          }
          // Heavy ground war machines kick up subtle dirt/snow dust as they march or hover!
          if ((en.kind === 'siege_tank' || en.kind === 'dreadnought' || en.kind === 'strider') && Math.hypot(en.vx, en.vy) > 25 && Math.random() < 0.24) {
            const b = this.world.getBiomeAt(en.x, en.y);
            const dustCol =
              b === 'tundra'
                ? 'rgba(215, 232, 242, 0.34)'
                : b === 'canyon'
                  ? 'rgba(156, 102, 72, 0.34)'
                  : b === 'volcanic'
                    ? 'rgba(58, 52, 54, 0.36)'
                    : 'rgba(132, 122, 98, 0.32)';
            this.particles.push({
              x: en.x + (Math.random() - 0.5) * en.radius,
              y: en.y + (Math.random() - 0.5) * en.radius,
              vx: -en.vx * 0.14 + (Math.random() - 0.5) * 18,
              vy: -en.vy * 0.14 + (Math.random() - 0.5) * 18,
              size: en.kind === 'dreadnought' ? 9 : 6,
              color: dustCol,
              smoke: true,
              life: 0.48,
              maxLife: 0.48,
            });
          }
        }
        // Crashed Starship billowing wreckage smoke
        if (Math.random() < 0.22) {
          this.spawnSmoke(this.world.crashedShip.x - 50, this.world.crashedShip.y - 10, 1, 12);
        }
        // Drift atmospheric biome particles & soft sunlit cloud shadows
        for (const m of this.weatherMotes) {
          m.x += Math.cos(this.elapsed * 0.5 + m.phase) * m.spd * dt;
          m.y += Math.sin(this.elapsed * 0.7 + m.phase) * m.spd * dt - 8 * dt;
          if (m.y < 0) m.y = this.world.h;
        }
        for (const cs of this.cloudShadows) {
          cs.x += cs.spd * dt;
          cs.y += cs.spd * 0.25 * dt;
          if (cs.x > this.world.w + 400) cs.x = -400;
          if (cs.y > this.world.h + 300) cs.y = -300;
        }
      }
    }

    // ---- Upgraded High-Detail Renderer ----
    render() {
      const ctx = this.ctx;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      ctx.fillStyle = '#090e1a';
      ctx.fillRect(0, 0, vw, vh);

      const sxShake = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      const syShake = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;

      ctx.save();
      ctx.translate(vw / 2 + sxShake, vh / 2 + syShake);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));

      const halfW = vw / (2 * this.camera.zoom) + 140;
      const halfH = vh / (2 * this.camera.zoom) + 140;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      // 1. Viewport-cropped cached topographic natural terrain
      const tScaleX = this.terrainCanvas.width / this.world.w;
      const tScaleY = this.terrainCanvas.height / this.world.h;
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

      // 1b. Crisp 1:1 Seamless Micro-Grain Ground Texture (gives sharp dirt, pebbles & rock detail!)
      if (this.microPattern && this.gfxMode !== 'eco') {
        ctx.save();
        ctx.fillStyle = this.microPattern;
        ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
        ctx.restore();
      }

      // 1c. Live Animated Flowing River Water Caustics & Shimmer Ripples
      if (maxY > 3300 && minY < 4400) {
        ctx.save();
        ctx.strokeStyle = 'rgba(205, 245, 255, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        const stepX = 95;
        const startX = Math.floor(minX / stepX) * stepX;
        const flow = (this.elapsed * 42) % stepX;
        for (let rx = startX; rx <= maxX + stepX; rx += stepX) {
          const wx = rx + flow;
          if (Math.abs(wx - 3920) < 105) continue;
          const ry = this.world.riverCenterY(wx);
          const waveOff = Math.sin(this.elapsed * 2.2 + rx * 0.03) * 18;
          ctx.beginPath();
          ctx.moveTo(wx - 22, ry + waveOff);
          ctx.quadraticCurveTo(wx, ry + waveOff - 4, wx + 22, ry + waveOff);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 1d. Fallen Mossy Forest Logs & Wind-Swaying Wild Grass Blades
      for (const fl of this.world.fallenLogs) {
        if (fl.x < minX - 40 || fl.x > maxX + 40 || fl.y < minY - 40 || fl.y > maxY + 40) continue;
        ctx.save();
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.angle);
        ctx.fillStyle = 'rgba(6, 10, 8, 0.42)';
        roundRect(ctx, -fl.len / 2 + 3, -3, fl.len, 11, 4);
        ctx.fill();
        ctx.fillStyle = '#4a3525';
        roundRect(ctx, -fl.len / 2, -5, fl.len, 10, 4);
        ctx.fill();
        ctx.fillStyle = '#634833';
        ctx.fillRect(-fl.len / 2 + 3, -4, fl.len - 6, 3);
        if (fl.moss) {
          ctx.fillStyle = 'rgba(78, 128, 56, 0.72)';
          ctx.beginPath();
          ctx.arc(-fl.len * 0.15, -2, 5.5, 0, Math.PI * 2);
          ctx.arc(fl.len * 0.2, -1, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.lineWidth = 1.8;
      const wind = this.elapsed * 2.3;
      for (const gp of this.world.grassPatches) {
        if (gp.x < minX || gp.x > maxX || gp.y < minY || gp.y > maxY) continue;
        const sway = Math.sin(wind + gp.x * 0.012 + gp.phase) * 4.5;
        ctx.strokeStyle = gp.color;
        ctx.beginPath();
        for (let b = 0; b < gp.blades; b++) {
          const ox = (b - (gp.blades - 1) / 2) * 3.5;
          ctx.moveTo(gp.x + ox, gp.y);
          ctx.quadraticCurveTo(gp.x + ox + sway * 0.5, gp.y - gp.h * 0.55, gp.x + ox + sway, gp.y - gp.h);
        }
        ctx.stroke();
      }

      // 2. Persistent battle scorch marks on the battlefield
      ctx.fillStyle = 'rgba(8, 10, 14, 0.45)';
      for (const sm of this.scorchMarks) {
        if (sm.x < minX || sm.x > maxX || sm.y < minY || sm.y > maxY) continue;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const useBloom = this.gfxMode !== 'eco';
      const gAtlas = useBloom ? this.glowAtlas : null;
      const bloomFn = useBloom ? drawBloom : null;

      // 3. Crashed Titan Starship Landmark & Sector Props
      this.drawWorldLandmarks(ctx, minX, maxX, minY, maxY, gAtlas, bloomFn);

      // 4. All 6 Hostile War-Machine Camps (Command Cores, Conduits & Perimeters)
      for (const camp of this.world.camps) {
        if (camp.x + camp.radius < minX || camp.x - camp.radius > maxX || camp.y + camp.radius < minY || camp.y - camp.radius > maxY) continue;
        drawCampCore(ctx, camp, this.elapsed, this.enemyTurrets, gAtlas, bloomFn);
      }

      // 5. Artillery warning circles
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

      // 6. Holographic build grid preview
      const hoveredStruct = this.mouse.inCanvas ? this.findStructureAt(this.mouse.worldX, this.mouse.worldY) : null;
      if (this.mouse.inCanvas && !hoveredStruct && !this.helpOpen && !this.blueprintOpen) {
        const kind = this.hotbar[this.selectedSlot];
        const gx = this.snapGrid(this.mouse.worldX);
        const gy = this.snapGrid(this.mouse.worldY);
        const valid = this.canBuildAt(kind, gx, gy);
        ctx.save();
        ctx.strokeStyle = valid ? 'rgba(56, 242, 255, 0.78)' : 'rgba(239, 68, 68, 0.5)';
        ctx.fillStyle = valid ? 'rgba(56, 242, 255, 0.12)' : 'rgba(239, 68, 68, 0.08)';
        ctx.lineWidth = 2;
        roundRect(ctx, gx - 26, gy - 26, 52, 52, 7);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 7. Player Structures & Hostile Camp Turrets
      for (const st of this.structures) {
        if (st.x < minX - 80 || st.x > maxX + 80 || st.y < minY - 80 || st.y > maxY + 80) continue;
        drawStructure(ctx, st, this.elapsed, hoveredStruct && hoveredStruct.id === st.id, gAtlas, bloomFn);
      }
      for (const et of this.enemyTurrets) {
        if (et.x < minX - 60 || et.x > maxX + 60 || et.y < minY - 60 || et.y > maxY + 60) continue;
        drawEnemyTurret(ctx, et, this.elapsed, gAtlas, bloomFn);
      }

      // 8. Friendly Vanguard Combat Mechs
      for (const m of this.mechs) {
        drawCombatMech(ctx, m, this.elapsed, this.hero.pilotingMechId === m.id, gAtlas, bloomFn);
      }

      // 9. Scrap Pickups (with subtle gold shimmer)
      for (const pk of this.pickups) {
        if (pk.x < minX || pk.x > maxX || pk.y < minY || pk.y > maxY) continue;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(pk.x, pk.y - 7.5);
        ctx.lineTo(pk.x + 6.5, pk.y);
        ctx.lineTo(pk.x, pk.y + 7.5);
        ctx.lineTo(pk.x - 6.5, pk.y);
        ctx.closePath();
        ctx.fill();
        if (useBloom) drawBloom(ctx, this.glowAtlas.gold, pk.x, pk.y, 16, 0.32);
      }

      // 10. Hostile War Machines
      for (const en of this.enemies) {
        if (en.x < minX - 90 || en.x > maxX + 90 || en.y < minY - 90 || en.y > maxY + 90) continue;
        drawWarMachine(ctx, en, this.elapsed, gAtlas, bloomFn);
      }

      // 11. Realistic Articulated Hero Exosuit Soldier
      if (this.hero.pilotingMechId === null) {
        drawHeroSoldier(ctx, this.hero, this.elapsed, gAtlas, bloomFn);
      }

      // 11b. Swaying Natural Forest Canopies (drawn overhead for true depth & forest cover!)
      const treeSprites = this.natureSprites.trees;
      for (const t of this.world.trees) {
        if (t.x < minX - 110 || t.x > maxX + 110 || t.y < minY - 110 || t.y > maxY + 110) continue;
        const sp = treeSprites[t.kind] || treeSprites.pine;
        const sway = Math.sin(this.elapsed * 1.45 + t.phase) * 3.2;
        const sz = 144 * t.scale;
        ctx.drawImage(sp, t.x - sz / 2 + sway, t.y - sz / 2, sz, sz);
      }

      // 12. Projectiles (with neon additive bloom!), Beams, Shockwaves, Explosion Flashes & Particles
      for (const p of this.projectiles) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.r * 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        if (useBloom) {
          const sp = p.friendly ? (p.homing ? this.glowAtlas.orange : this.glowAtlas.cyan) : this.glowAtlas.red;
          drawBloom(ctx, sp, p.x, p.y, p.r * 4.2, 0.45);
        }
      }

      for (const b of this.beams) {
        const a = clamp(b.life / b.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (b.jagged) {
          ctx.moveTo(b.x1, b.y1);
          for (let s = 1; s <= 5; s++) {
            const t = s / 6;
            ctx.lineTo(lerp(b.x1, b.x2, t) + (Math.random() - 0.5) * 20, lerp(b.y1, b.y2, t) + (Math.random() - 0.5) * 20);
          }
          ctx.lineTo(b.x2, b.y2);
        } else {
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, b.width * 0.42);
        ctx.stroke();
        ctx.restore();
      }

      for (const sw of this.shockwaves) {
        const a = clamp(sw.life / sw.maxLife, 0, 1);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = 4.5 * a;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        if (pt.smoke) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (1.4 - (pt.life / pt.maxLife) * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        }
      }
      ctx.globalAlpha = 1;

      // Radiant Explosion Bloom Flashes
      if (useBloom) {
        for (const fl of this.flashes) {
          const a = clamp(fl.life / fl.maxLife, 0, 1);
          drawBloom(ctx, this.glowAtlas[fl.key] || this.glowAtlas.orange, fl.x, fl.y, fl.r * (1.2 - a * 0.3), a * 0.9);
        }
        // Biome Atmospheric Weather Motes (volcanic embers, snow flurries, golden highland pollen)
        for (const m of this.weatherMotes) {
          if (m.x < minX || m.x > maxX || m.y < minY || m.y > maxY) continue;
          const b = this.world.getBiomeAt(m.x, m.y);
          ctx.fillStyle =
            b === 'volcanic'
              ? 'rgba(255, 138, 48, 0.78)'
              : b === 'tundra'
                ? 'rgba(225, 248, 255, 0.8)'
                : b === 'ruins'
                  ? 'rgba(192, 132, 252, 0.65)'
                  : 'rgba(248, 238, 188, 0.45)';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft natural drifting cloud shadows across hills & forests!
        ctx.fillStyle = 'rgba(8, 16, 24, 0.11)';
        for (const cs of this.cloudShadows) {
          if (cs.x + cs.rx < minX || cs.x - cs.rx > maxX || cs.y + cs.ry < minY || cs.y - cs.ry > maxY) continue;
          ctx.beginPath();
          ctx.ellipse(cs.x, cs.y, cs.rx, cs.ry, 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating damage numbers
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      for (const dtTxt of this.damageTexts) {
        ctx.globalAlpha = clamp(dtTxt.life / dtTxt.maxLife, 0, 1);
        ctx.fillStyle = dtTxt.color;
        ctx.fillText(dtTxt.text, dtTxt.x, dtTxt.y);
      }
      ctx.globalAlpha = 1;

      // Context interaction prompts (Supply Drops & Vanguard Mech)
      this.drawInteractPrompt(ctx);

      ctx.restore();

      // Cinematic Atmospheric Edge Vignette (adds dramatic depth & contrast in High/Ultra!)
      if (useBloom) {
        const vig = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.36, vw / 2, vh / 2, Math.max(vw, vh) * 0.74);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(4, 8, 18, 0.46)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, vw, vh);
      }

      // 13. Screen-Edge Tactical Compass pointing toward nearest unconquered Enemy Camp!
      this.drawCampCompass(ctx, vw, vh);

      // 14. Throttled Radar Minimap
      if (this.minimapTimer >= 0.25) {
        this.minimapTimer = 0;
        this.renderMinimap();
      }
    }

    drawWorldLandmarks(ctx, minX, maxX, minY, maxY, glowAtlas, bloomFn) {
      // 1. Crashed Titan Starship Dreadnought Landmark (High-Detail Multi-Deck Wreck!)
      const cs = this.world.crashedShip;
      if (cs.x > minX - 280 && cs.x < maxX + 280 && cs.y > minY - 280 && cs.y < maxY + 280) {
        ctx.save();
        ctx.translate(cs.x, cs.y);
        ctx.rotate(cs.angle);
        // Deep crater gouge + cast shadow
        ctx.fillStyle = 'rgba(6, 9, 14, 0.62)';
        roundRect(ctx, -148, -56, 290, 118, 26);
        ctx.fill();
        // Extruded hull deck
        const hullG = ctx.createLinearGradient(-130, -56, 130, 56);
        hullG.addColorStop(0, '#64748b');
        hullG.addColorStop(0.5, '#334155');
        hullG.addColorStop(1, '#1e293b');
        ctx.fillStyle = hullG;
        roundRect(ctx, -135, -54, 270, 108, 22);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Hull armor ribs & torn engine chambers
        ctx.fillStyle = '#0f172a';
        for (let rx = -95; rx <= 55; rx += 34) {
          ctx.fillRect(rx, -44, 14, 88);
        }
        // Glowing fractured plasma engine nacelles
        ctx.fillStyle = '#f97316';
        roundRect(ctx, -124, -34, 30, 26, 5);
        ctx.fill();
        roundRect(ctx, -124, 8, 30, 26, 5);
        ctx.fill();
        // Fractured glowing bridge viewport
        ctx.fillStyle = '#38f2ff';
        roundRect(ctx, 48, -18, 66, 36, 8);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(64, -18);
        ctx.lineTo(84, 18);
        ctx.moveTo(92, -18);
        ctx.lineTo(76, 18);
        ctx.stroke();
        if (glowAtlas && bloomFn) {
          bloomFn(ctx, glowAtlas.orange, -108, 0, 75, 0.55);
          bloomFn(ctx, glowAtlas.cyan, 80, 0, 65, 0.42);
        }
        ctx.restore();
      }

      // 2. Rotating Radar Dishes with Live Holographic Sweep Cones!
      for (const rd of this.world.radarDishes) {
        if (rd.x < minX - 100 || rd.x > maxX + 100 || rd.y < minY - 100 || rd.y > maxY + 100) continue;
        ctx.save();
        ctx.translate(rd.x, rd.y);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(4, 7, 28, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.rotate(rd.angle);
        // Holographic green/cyan radar sweep beam!
        const sweep = ctx.createRadialGradient(0, 0, 6, 0, 0, 145);
        sweep.addColorStop(0, 'rgba(56, 242, 255, 0.22)');
        sweep.addColorStop(1, 'rgba(56, 242, 255, 0)');
        ctx.fillStyle = sweep;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 145, -0.35, 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, -0.9, 0.9);
        ctx.stroke();
        ctx.fillStyle = '#38f2ff';
        ctx.beginPath();
        ctx.arc(10, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Glossy Reflective Solar Arrays
      for (const sa of this.world.solarArrays) {
        if (sa.x < minX - 50 || sa.x > maxX + 50 || sa.y < minY - 50 || sa.y > maxY + 50) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        roundRect(ctx, sa.x - sa.w / 2 + 4, sa.y - sa.h / 2 + 6, sa.w, sa.h, 5);
        ctx.fill();
        const sg = ctx.createLinearGradient(sa.x - sa.w / 2, sa.y - sa.h / 2, sa.x + sa.w / 2, sa.y + sa.h / 2);
        sg.addColorStop(0, '#1e3a8a');
        sg.addColorStop(0.45, '#1d4ed8');
        sg.addColorStop(0.55, '#60a5fa');
        sg.addColorStop(1, '#172554');
        ctx.fillStyle = sg;
        roundRect(ctx, sa.x - sa.w / 2, sa.y - sa.h / 2, sa.w, sa.h, 5);
        ctx.fill();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // 4. Natural Weathered Boulders & Swaying Ground Shrubs!
      for (const bu of this.world.bushes) {
        if (bu.x < minX - 24 || bu.x > maxX + 24 || bu.y < minY - 24 || bu.y > maxY + 24) continue;
        const sway = Math.sin(this.elapsed * 2.1 + bu.phase) * 1.8;
        ctx.fillStyle =
          bu.biome === 'canyon'
            ? 'rgba(116, 102, 58, 0.8)'
            : bu.biome === 'tundra'
              ? 'rgba(128, 160, 172, 0.75)'
              : 'rgba(54, 98, 48, 0.82)';
        ctx.beginPath();
        ctx.arc(bu.x + sway, bu.y, bu.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle =
          bu.biome === 'canyon'
            ? 'rgba(154, 138, 78, 0.75)'
            : bu.biome === 'tundra'
              ? 'rgba(196, 224, 236, 0.75)'
              : 'rgba(84, 142, 68, 0.78)';
        ctx.beginPath();
        ctx.arc(bu.x - bu.r * 0.25 + sway, bu.y - bu.r * 0.25, bu.r * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }

      const bSprites = this.natureSprites.boulders;
      for (const b of this.world.boulders) {
        if (b.x < minX - 60 || b.x > maxX + 60 || b.y < minY - 60 || b.y > maxY + 60) continue;
        const set = bSprites[b.biome] || bSprites.highlands;
        const sp = set[b.variant % set.length];
        const sz = b.r * 2.85;
        ctx.drawImage(sp, b.x - sz / 2, b.y - sz / 2, sz, sz);
      }

      // 5. Glowing Plasma Vents
      for (const v of this.world.vents) {
        if (v.x < minX || v.x > maxX || v.y < minY || v.y > maxY) continue;
        const p = 0.45 + 0.55 * Math.abs(Math.sin(this.elapsed * 2.8 + v.x));
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(v.x, v.y, 12, 0, Math.PI * 2);
        ctx.fill();
        if (glowAtlas && bloomFn) {
          const k = v.color === '#fb923c' ? 'orange' : v.color === '#67e8f9' ? 'cyan' : 'purple';
          bloomFn(ctx, glowAtlas[k], v.x, v.y, 38 * p, 0.5 * p);
        }
      }

      // 6. Mech Wrecks
      for (const w of this.world.wrecks) {
        if (w.x < minX - 50 || w.x > maxX + 50 || w.y < minY - 50 || w.y > maxY + 50) continue;
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(w.angle);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        roundRect(ctx, -28, -14, 60, 36, 8);
        ctx.fill();
        ctx.fillStyle = '#27272a';
        roundRect(ctx, -30, -18, 60, 36, 8);
        ctx.fill();
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (Math.sin(this.elapsed * 9 + w.sparkPhase) > 0.88 && glowAtlas && bloomFn) {
          bloomFn(ctx, glowAtlas.cyan, 10, -4, 24, 0.7);
        }
        ctx.restore();
      }

      // 7. Prismatic Faceted Scrap Crystal Spires (with additive glow!)
      for (const n of this.world.scrapNodes) {
        if (n.hp <= 0 || n.x < minX - 30 || n.x > maxX + 30 || n.y < minY - 30 || n.y > maxY + 30) continue;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(3, 8, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = n.hitFlash > 0 ? '#ffffff' : n.color;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(14, -5);
        ctx.lineTo(10, 15);
        ctx.lineTo(-11, 13);
        ctx.lineTo(-15, -5);
        ctx.closePath();
        ctx.fill();
        // Bright crystal facet highlight
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(7, -4);
        ctx.lineTo(-2, 11);
        ctx.lineTo(-10, -5);
        ctx.closePath();
        ctx.fill();
        if (glowAtlas && bloomFn) {
          bloomFn(ctx, n.color === '#38f2ff' ? glowAtlas.cyan : glowAtlas.gold, 0, -2, 34, 0.42);
        }
        ctx.restore();
      }

      // 8. Orbital Supply Drops (Armored Hex Pod + Holographic Gold Beacon!)
      for (const sd of this.world.supplyDrops) {
        if (sd.opened || sd.x < minX - 45 || sd.x > maxX + 45 || sd.y < minY - 45 || sd.y > maxY + 45) continue;
        const pulse = 0.6 + 0.4 * Math.sin(this.elapsed * 6);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, 26 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, sd.x - 17, sd.y - 17, 34, 34, 7);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sd.x - 9, sd.y - 3, 18, 6);
        if (glowAtlas && bloomFn) bloomFn(ctx, glowAtlas.gold, sd.x, sd.y, 52, 0.55 * pulse);
      }
    }

    drawInteractPrompt(ctx) {
      const h = this.hero;
      let text = null;
      let px = 0;
      let py = 0;
      for (const sd of this.world.supplyDrops) {
        if (!sd.opened && Math.hypot(sd.x - h.x, sd.y - h.y) < 75) {
          text = `[E] Claim Supply Drop (+${sd.scrap} Scrap)`;
          px = sd.x;
          py = sd.y - 34;
          break;
        }
      }
      if (!text && h.pilotingMechId === null) {
        for (const m of this.mechs) {
          if (Math.hypot(m.x - h.x, m.y - h.y) < 75) {
            text = '[E] Pilot Vanguard Mech';
            px = m.x;
            py = m.y - 46;
            break;
          }
        }
      }
      if (text) {
        ctx.save();
        ctx.font = 'bold 11px sans-serif';
        const tw = ctx.measureText(text).width + 18;
        ctx.fillStyle = 'rgba(11, 17, 30, 0.9)';
        roundRect(ctx, px - tw / 2, py - 12, tw, 22, 11);
        ctx.fill();
        ctx.strokeStyle = '#38f2ff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'center';
        ctx.fillText(text, px, py + 3);
        ctx.restore();
      }
    }

    drawCampCompass(ctx, vw, vh) {
      // Point toward the nearest unconquered enemy camp!
      let nearest = null;
      let bestD = Infinity;
      for (const c of this.world.camps) {
        if (c.conquered) continue;
        const d = Math.hypot(c.x - this.hero.x, c.y - this.hero.y);
        if (d < bestD) {
          bestD = d;
          nearest = c;
        }
      }
      if (!nearest || bestD < 340) return;

      const ang = Math.atan2(nearest.y - this.hero.y, nearest.x - this.hero.x);
      const rad = Math.min(vw, vh) * 0.36;
      const cx = vw / 2 + Math.cos(ang) * rad;
      const cy = vh / 2 + Math.sin(ang) * rad;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fecaca';
      ctx.fillText(`${nearest.name} (${Math.round(bestD / 10)}m)`, cx, cy + 18);
      ctx.restore();
    }

    renderMinimap() {
      const ctx = this.mmCtx;
      ctx.drawImage(this.minimapCache, 0, 0);
      const sx = this.minimap.width / this.world.w;
      const sy = this.minimap.height / this.world.h;

      // Enemy Camps (pulsing red hexes, or cyan once liberated!)
      for (const c of this.world.camps) {
        ctx.fillStyle = c.conquered ? '#38f2ff' : '#ef4444';
        ctx.beginPath();
        ctx.arc(c.x * sx, c.y * sy, c.tier >= 5 ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Supply drops (gold dots)
      ctx.fillStyle = '#fbbf24';
      for (const sd of this.world.supplyDrops) {
        if (!sd.opened) ctx.fillRect(sd.x * sx - 1.5, sd.y * sy - 1.5, 3, 3);
      }

      // Player Structures
      ctx.fillStyle = '#38bdf8';
      for (const st of this.structures) ctx.fillRect(st.x * sx - 1, st.y * sy - 1, 2.5, 2.5);

      // Enemy War Machines
      ctx.fillStyle = '#fb7185';
      for (const en of this.enemies) ctx.fillRect(en.x * sx - 1, en.y * sy - 1, 2.5, 2.5);

      // Hero
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.hero.x * sx, this.hero.y * sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- HUD & Hotbar ----
    makeBuildIcon(kind, size = 38) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.translate(size / 2, size / 2);
      ctx.scale(0.6, 0.6);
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
      if (lbl && sel) lbl.textContent = `${sel.name} (${this.freeBuild ? 'Free' : sel.cost + ' Scrap'}) — ${sel.desc}`;
    }

    renderBlueprintModal() {
      const body = document.getElementById('blueprintBody');
      body.innerHTML = '';

      const banner = document.createElement('div');
      banner.className = 'bp-banner';
      banner.innerHTML = `
        <div>
          <div style="font-weight:700; color:#38f2ff; font-size:15px;">1-Click Forward Assault Outpost (FOB)</div>
          <div style="font-size:12px; color:#cbd5e1; margin-top:3px;">Drop a complete Firebase right outside an Enemy Camp (2 Gatling Turrets, Missile Pod, Railgun, Tesla Pylon, Shield Gates &amp; Nano-Repair Bay)!</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'cyber-btn';
      btn.textContent = this.freeBuild ? 'Deploy Assault FOB (Free)' : 'Deploy Assault FOB (210 Scrap)';
      btn.addEventListener('click', () => this.deployAssaultFOB());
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
      const sc = document.getElementById('hudScrap');
      if (sc) sc.textContent = String(this.hero.scrap);

      const cleared = this.world.camps.filter((c) => c.conquered).length;
      const total = this.world.camps.length;
      const campsEl = document.getElementById('hudCamps');
      if (campsEl) campsEl.textContent = `Camps Cleared: ${cleared} / ${total} · Hostiles: ${this.enemies.length}`;

      const biome = this.world.getBiomeAt(this.hero.x, this.hero.y).toUpperCase();
      const statsEl = document.getElementById('hudStats');
      if (statsEl) statsEl.textContent = `${biome} · Kills: ${this.hero.kills} · ${this.measuredFps} FPS`;

      const ar = document.getElementById('btnAutoRaid');
      if (ar) {
        ar.textContent = this.autoRaids ? 'Raids: Active' : 'Raids: Paused';
        ar.classList.toggle('active-danger', this.autoRaids);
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
      const gfxSel = document.getElementById('gfxSelect');
      if (gfxSel && this.gfxMode !== gfxSel.value) gfxSel.value = this.gfxMode;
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
          hero: { x: this.hero.x, y: this.hero.y, hp: this.hero.hp, scrap: this.hero.scrap, kills: this.hero.kills },
          targetFps: this.targetFps,
          gfxMode: this.gfxMode,
          freeBuild: this.freeBuild,
          structures: this.structures,
          mechs: this.mechs,
          camps: this.world.camps.map((c) => ({ id: c.id, coreHp: c.coreHp, conquered: c.conquered })),
          drops: this.world.supplyDrops.map((d) => d.opened),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        if (notify) this.showToast('Frontline campaign saved!', 1.8);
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
          this.hero.kills = d.hero.kills ?? 0;
        }
        if (typeof d.targetFps === 'number') this.targetFps = clamp(d.targetFps, 15, 60);
        if (d.gfxMode === 'eco' || d.gfxMode === 'balanced' || d.gfxMode === 'ultra') this.gfxMode = d.gfxMode;
        if (typeof d.freeBuild === 'boolean') this.freeBuild = d.freeBuild;
        if (Array.isArray(d.structures) && d.structures.length > 0) this.structures = d.structures;
        if (Array.isArray(d.mechs)) this.mechs = d.mechs;
        if (Array.isArray(d.camps)) {
          for (const sc of d.camps) {
            const c = this.world.camps.find((x) => x.id === sc.id);
            if (c) {
              c.coreHp = sc.coreHp;
              c.conquered = !!sc.conquered;
              if (c.conquered) {
                this.enemyTurrets = this.enemyTurrets.filter((t) => t.campId !== c.id);
                this.enemies = this.enemies.filter((e) => e.campId !== c.id);
              }
            }
          }
        }
        if (Array.isArray(d.drops)) {
          d.drops.forEach((v, i) => {
            if (this.world.supplyDrops[i]) this.world.supplyDrops[i].opened = !!v;
          });
        }
        this.camera.x = this.hero.x;
        this.camera.y = this.hero.y;
      } catch (e) {}
    }

    resetCampaign() {
      if (!window.confirm(`Reset all ${this.world.camps.length} Enemy Camps, your fortress, and Sector 2240 progress?`)) return;
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (e) {}
      this.world = new FrontlineWorld(224099);
      this.hero.x = this.world.baseX;
      this.hero.y = this.world.baseY + 80;
      this.hero.hp = this.hero.maxHp;
      this.hero.shield = this.hero.maxShield;
      this.hero.scrap = CFG.STARTING_SCRAP;
      this.hero.kills = 0;
      this.hero.pilotingMechId = null;
      this.projectiles = [];
      this.beams = [];
      this.scorchMarks = [];
      this.artilleryMarks = [];
      this.spawnStarterBaseAndCamps();
      this.updateHUD();
      this.showToast(`Sector 2240 reset! ${this.world.camps.length} Enemy Camps ready to conquer!`, 2.4);
    }

    // ---- FPS-Capped Thermal-Friendly Loop ----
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
    global.titanGame = new TitanGame();
  });
})(window);
