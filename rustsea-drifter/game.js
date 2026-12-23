// Rustsea Drifter — Giant 24,000 x 24,000 Desolate Machine-Wasteland Sea & Mega-Islands
// 3-Mode Gameplay: Small Robot UNIT-07 <-> Fast-Running Bipedal Mech <-> Armored Mech-Carrier Boat
// Load your Fast-Running Mech straight onto your Carrier Boat's open Mech-Bay Deck and deploy onto 18 huge islands!
(function (global) {
  'use strict';

  const CFG = global.RUSTSEA_CONFIG || {};
  const { WORLD_SIZE, WastelandWorld } = global.RustseaWorld;
  const R = global.RustseaRenderer;
  const { BotAudio } = global.RustseaAudio;

  const SAVE_KEY = 'bigham_rustsea_drifter_v3';

  const MECH_TIERS = [
    { tier: 1, name: 'Rust-Runner MK-I', maxHp: 420, speed: 430, shots: 2, dmgMul: 1.0, scrap: 0, alloy: 0, cores: 0 },
    { tier: 2, name: 'Vanguard Strider MK-II', maxHp: 640, speed: 485, shots: 2, dmgMul: 1.35, scrap: 240, alloy: 65, cores: 12 },
    { tier: 3, name: 'Predator Runner MK-III', maxHp: 940, speed: 540, shots: 3, dmgMul: 1.75, scrap: 560, alloy: 135, cores: 28 },
    { tier: 4, name: 'APEX STRIDER OMEGA MK-IV', maxHp: 1360, speed: 600, shots: 4, dmgMul: 2.20, scrap: 1040, alloy: 210, cores: 60 },
  ];

  const BOAT_TIERS = [
    { tier: 1, name: 'Rust-Carrier MK-I', maxHp: 380, speed: 345, shots: 1, dmgMul: 1.0, scrap: 0, alloy: 0, cores: 0 },
    { tier: 2, name: 'Ironclad Barge MK-II', maxHp: 600, speed: 400, shots: 2, dmgMul: 1.30, scrap: 220, alloy: 60, cores: 10 },
    { tier: 3, name: 'Assault Landing Craft MK-III', maxHp: 880, speed: 455, shots: 3, dmgMul: 1.65, scrap: 520, alloy: 125, cores: 26 },
    { tier: 4, name: 'TITAN CARRIER OMEGA MK-IV', maxHp: 1260, speed: 515, shots: 4, dmgMul: 2.10, scrap: 980, alloy: 200, cores: 55 },
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  class RustseaGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.miniCanvas = document.getElementById('minimapCanvas');
      this.miniCtx = this.miniCanvas.getContext('2d');
      this.chartCanvas = document.getElementById('worldChartCanvas');
      this.chartCtx = this.chartCanvas.getContext('2d');
      this.audio = new BotAudio();

      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.gfxMode = CFG.DEFAULT_GFX_MODE || 'balanced';
      this.paused = false;
      this.selectedSlot = 0;

      this.keys = Object.create(null);
      this.mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, wx: 0, wy: 0, left: false };

      this.elapsed = 0;
      this.dayTime = 36;
      this.windAngle = -0.32;
      this.stormStrength = 0;
      this.stormTimer = 58;
      this.stormActive = false;
      this.hudTimer = 0;
      this.fpsCount = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.toastTimer = 0;
      this.patrolTimer = 6.5;
      this.stepTimer = 0;
      this.camShake = 0;

      this.initNewRun();
      this.loadGame();
      this.buildHotbar();
      this.bindUI();
      this.bindInput();
      this.resize();
      this.updateHUD();
      this.drawMinimap();

      this.toast('UNIT-07 ONLINE! Press E beside your Fast-Running Mech to pilot it — walk to the Pier & press E to load your Mech right onto your Carrier Boat!', 7.0);
      this.lastFrameTs = performance.now();
      this.scheduleNextFrame();
    }

    initNewRun() {
      this.world = new WastelandWorld(7331);
      this.chunkCache = new R.ChunkCache(this.world);

      this.scrap = CFG.STARTING_SCRAP || 190;
      this.alloy = CFG.STARTING_ALLOY || 80;
      this.cores = CFG.STARTING_CORES || 35;
      this.weaponLevel = 1;
      this.scannerLevel = 1;
      this.kills = 0;

      // Compute clean dry-land spawn beside the home Steel Launching Jetty so Mech + Boat are BOTH immediately visible!
      const homeIsl = this.world.islands[0];
      const dock = homeIsl && homeIsl.dock ? homeIsl.dock : { x: 0, y: 1220, w: 94, h: 175 };
      let landY = dock.y - 165;
      while (landY > 120 && this.world.getElevation(0, landY) < 0.16) landY -= 30;
      let boatY = dock.y + dock.h * 0.5 + 70;
      while (boatY < dock.y + 420 && this.world.getElevation(dock.x, boatY) > -0.14) boatY += 25;

      this.mode = 'bot'; // 'bot' | 'mech' | 'boat'

      this.bot = {
        x: dock.x - 56,
        y: landY,
        hp: CFG.BOT_MAX_HP || 145,
        maxHp: CFG.BOT_MAX_HP || 145,
        energy: CFG.BOT_MAX_ENERGY || 100,
        maxEnergy: CFG.BOT_MAX_ENERGY || 100,
        aimAngle: Math.PI * 0.5,
        walkPhase: 0,
        moving: false,
        arcTimer: 0,
        attackCd: 0,
        empCd: 0,
        dashCd: 0,
        dashVx: 0,
        dashVy: 0,
      };

      this.mech = {
        x: dock.x + 62,
        y: landY,
        vx: 0,
        vy: 0,
        legAngle: Math.PI * 0.5,
        torsoAngle: Math.PI * 0.5,
        walkPhase: 0,
        moveSpeed: 0,
        tier: 1,
        hp: MECH_TIERS[0].maxHp,
        maxHp: MECH_TIERS[0].maxHp,
        onBoat: false,
        fireCd: 0,
        rocketCd: 0,
        boostCd: 0,
        boostFlash: 0,
        recoil: 0,
      };

      this.boat = {
        x: dock.x,
        y: boatY,
        vx: 0,
        vy: 0,
        angle: Math.PI * 0.5,
        turretAngle: Math.PI * 0.5,
        tier: 1,
        hp: BOAT_TIERS[0].maxHp,
        maxHp: BOAT_TIERS[0].maxHp,
        fireCd: 0,
        mortarCd: 0,
        boostCd: 0,
        boostFlash: 0,
        recoil: 0,
      };

      this.cam = { x: dock.x, y: landY + 55, zoom: 0.90 };
      this.structures = [
        { id: 'st_home_welder', type: 'repair_pylon', x: dock.x - 135, y: landY - 35, hp: 175, maxHp: 175, radius: 18, angle: 0, cd: 0 },
      ];
      this.companions = [
        { id: 'comp_starter', kind: 'escort', x: dock.x - 95, y: landY + 25, angle: 0, cd: 0.5, phase: 0.4, hp: 185 },
      ];
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.pickups = [];
      this.empRings = [];
      this.footprints = [];
      this.scorchDecals = [];
      this.nextId = 1;

      this.world.revealArea(0, 0, 1750);
      this.world.revealArea(dock.x, boatY, 1550);
    }

    getRevealRadius() {
      const base = this.mode === 'boat' ? 1680 : this.mode === 'mech' ? 1480 : 1120;
      return base + (this.scannerLevel - 1) * 380;
    }

    getActivePos() {
      if (this.mode === 'boat') return this.boat;
      if (this.mode === 'mech') return this.mech;
      return this.bot;
    }

    // ---- UI & Input ----
    buildHotbar() {
      const bar = document.getElementById('hotbar');
      if (!bar) return;
      bar.innerHTML = '';
      R.HOTBAR_KEYS.forEach((key, i) => {
        const def = R.BUILD_DEFS[key];
        const btn = document.createElement('button');
        btn.className = 'slot-btn' + (i === this.selectedSlot ? ' active' : '');
        const costs = [];
        if (def.scrap) costs.push(def.scrap + 'S');
        if (def.alloy) costs.push(def.alloy + 'A');
        if (def.cores) costs.push(def.cores + 'C');
        btn.innerHTML = `<span class="s-num">${i + 1}</span><span class="s-name">${def.short}</span><span class="s-cost">${costs.join(' ')}</span>`;
        btn.title = `${def.name}: ${def.desc}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectSlot(i);
        });
        bar.appendChild(btn);
      });
    }

    selectSlot(i) {
      this.selectedSlot = clamp(i, 0, R.HOTBAR_KEYS.length - 1);
      document.querySelectorAll('.slot-btn').forEach((el, idx) => {
        el.classList.toggle('active', idx === this.selectedSlot);
      });
    }

    bindUI() {
      const fpsSel = document.getElementById('fpsSelect');
      if (fpsSel) {
        fpsSel.value = String(this.targetFps);
        fpsSel.addEventListener('change', () => {
          this.targetFps = parseInt(fpsSel.value, 10) || 30;
          this.toast(`FPS cap set to ${this.targetFps} FPS`, 1.8);
        });
      }
      const gfxSel = document.getElementById('gfxSelect');
      if (gfxSel) {
        gfxSel.value = this.gfxMode;
        gfxSel.addEventListener('change', () => {
          this.gfxMode = gfxSel.value;
          this.resize();
          this.toast(`Graphics: ${this.gfxMode.toUpperCase()}`, 1.8);
        });
      }

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      };

      bind('pauseBtn', () => this.togglePause());
      bind('soundBtn', () => {
        this.audio.muted = !this.audio.muted;
        const b = document.getElementById('soundBtn');
        if (b) b.textContent = this.audio.muted ? 'SFX: Off' : 'SFX: On';
      });
      bind('chartBtn', () => this.toggleChartModal());
      bind('closeChartBtn', () => this.toggleChartModal(false));
      bind('workshopBtn', () => this.toggleWorkshopModal());
      bind('closeWorkshopBtn', () => this.toggleWorkshopModal(false));
      bind('helpBtn', () => this.toggleHelpModal());
      bind('closeHelpBtn', () => this.toggleHelpModal(false));
      bind('saveBtn', () => {
        this.saveGame();
        this.toast('Wasteland Memory Core Saved!', 2.2);
      });
      bind('resetBtn', () => {
        if (confirm('Reboot UNIT-07, Fast-Running Mech & Carrier Boat in a fresh 24,000×24,000 Rust-Sea?')) {
          localStorage.removeItem(SAVE_KEY);
          this.initNewRun();
          this.toast('Rebooted at Rusthaven Mega-Island Pier!', 2.5);
        }
      });

      // Click any activated Signal Relay on the 24K Chart to Fast-Travel (brings Boat + Mech ON DECK + UNIT-07 + Companions!)
      this.chartCanvas.addEventListener('click', (e) => {
        const rect = this.chartCanvas.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * this.chartCanvas.width;
        const py = ((e.clientY - rect.top) / rect.height) * this.chartCanvas.height;
        const wx = ((px / this.chartCanvas.width) - 0.5) * WORLD_SIZE;
        const wy = ((py / this.chartCanvas.height) - 0.5) * WORLD_SIZE;

        for (const rel of this.world.relays) {
          if (!rel.active) continue;
          if (Math.hypot(wx - rel.x, wy - rel.y) < 1100) {
            this.boat.x = rel.dockX;
            this.boat.y = rel.dockY;
            this.boat.vx = 0; this.boat.vy = 0;
            this.mech.onBoat = true;
            this.mech.x = rel.dockX;
            this.mech.y = rel.dockY;
            this.bot.x = rel.dockX;
            this.bot.y = rel.dockY;
            this.mode = 'boat';
            for (const c of this.companions) { c.x = rel.dockX - 50; c.y = rel.dockY - 40; }
            this.cam.x = rel.dockX; this.cam.y = rel.dockY;
            this.audio.relay();
            this.toggleChartModal(false);
            this.toast(`Relayed Carrier Boat (with Mech aboard!) to ${rel.name}! Press E near shore to deploy Mech!`, 3.6);
            return;
          }
        }
      });

      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && !this.paused) {
          this.paused = true;
          this.updatePauseBtn();
        }
      });
    }

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
        const k = e.key.toLowerCase();
        const code = e.code;
        if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
          e.preventDefault();
        }
        this.keys[k] = true;

        if (k === 'escape') {
          this.toggleChartModal(false);
          this.toggleWorkshopModal(false);
          this.toggleHelpModal(false);
          return;
        }
        if (k === 'p') { this.togglePause(); return; }
        if (k === 'm' || code === 'Tab') { e.preventDefault(); this.toggleChartModal(); return; }
        if (k === 'b') { this.toggleWorkshopModal(); return; }
        if (k === 'i' || k === 'h') { this.toggleHelpModal(); return; }
        if (this.paused || this.isModalOpen()) return;

        if (k >= '1' && k <= '5') {
          this.selectSlot(parseInt(k, 10) - 1);
        } else if (k === 'e') {
          this.interact();
        } else if (k === 'r') {
          this.secondaryVehicleAction();
        } else if (k === ' ') {
          if (!e.repeat) this.triggerBoost();
        } else if (k === 'q') {
          this.fireSpecial();
        } else if (k === 'f') {
          this.tryBuildOrDeploy();
        } else if (k === 'x' || code === 'Delete' || code === 'Backspace') {
          this.trySalvageAtCursor();
        } else if (code === 'Equal' || code === 'NumpadAdd') {
          this.cam.zoom = clamp(this.cam.zoom + 0.12, 0.50, 1.45);
        } else if (code === 'Minus' || code === 'NumpadSubtract') {
          this.cam.zoom = clamp(this.cam.zoom - 0.12, 0.50, 1.45);
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });
      window.addEventListener('blur', () => {
        this.keys = Object.create(null);
        this.mouse.left = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        this.audio.ensure();
        if (this.paused || this.isModalOpen()) return;
        if (e.button === 0) {
          this.mouse.left = true;
          this.firePrimary();
        } else if (e.button === 2) {
          this.tryBuildOrDeploy();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.left = false;
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? -0.08 : 0.08;
        this.cam.zoom = clamp(this.cam.zoom + factor, 0.50, 1.45);
      }, { passive: false });
    }

    resize() {
      const maxDpr = this.gfxMode === 'ultra' ? 2 : this.gfxMode === 'balanced' ? 1.5 : 1;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.viewW * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.viewH * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    isModalOpen() {
      return ['chartModal', 'workshopModal', 'helpModal'].some((id) => {
        const el = document.getElementById(id);
        return el && el.style.display === 'flex';
      });
    }

    togglePause() {
      this.paused = !this.paused;
      this.updatePauseBtn();
      this.toast(this.paused ? 'System Suspended (Cool Mode)' : 'UNIT-07 Resumed', 1.4);
    }

    updatePauseBtn() {
      const b = document.getElementById('pauseBtn');
      if (b) b.textContent = this.paused ? 'Resume (P)' : 'Pause (P)';
    }

    toggleChartModal(force) {
      const el = document.getElementById('chartModal');
      if (!el) return;
      const open = force !== undefined ? force : el.style.display !== 'flex';
      el.style.display = open ? 'flex' : 'none';
      if (open) {
        this.toggleWorkshopModal(false);
        this.toggleHelpModal(false);
        this.drawWorldChart();
      }
    }

    toggleWorkshopModal(force) {
      const el = document.getElementById('workshopModal');
      if (!el) return;
      const open = force !== undefined ? force : el.style.display !== 'flex';
      el.style.display = open ? 'flex' : 'none';
      if (open) {
        this.toggleChartModal(false);
        this.toggleHelpModal(false);
        this.renderWorkshopModal();
      }
    }

    toggleHelpModal(force) {
      const el = document.getElementById('helpModal');
      if (!el) return;
      const open = force !== undefined ? force : el.style.display !== 'flex';
      el.style.display = open ? 'flex' : 'none';
      if (open) {
        this.toggleChartModal(false);
        this.toggleWorkshopModal(false);
      }
    }

    toast(msg, sec = 2.6) {
      const el = document.getElementById('toastBox');
      if (!el) return;
      el.textContent = msg;
      el.style.opacity = '1';
      this.toastTimer = sec;
    }

    // ---- Workshop Upgrades (Upgrade BOTH Fast-Running Mech & Mech-Carrier Boat!) ----
    renderWorkshopModal() {
      const body = document.getElementById('workshopBody');
      if (!body) return;
      const curMech = MECH_TIERS[this.mech.tier - 1];
      const nextMech = MECH_TIERS[this.mech.tier] || null;
      const curBoat = BOAT_TIERS[this.boat.tier - 1];
      const nextBoat = BOAT_TIERS[this.boat.tier] || null;

      const weapCost = { scrap: 120 * this.weaponLevel, alloy: 36 * this.weaponLevel, cores: 7 * this.weaponLevel };
      const scanCost = { scrap: 95 * this.scannerLevel, alloy: 24 * this.scannerLevel, cores: 5 * this.scannerLevel };
      const needRepair = this.mech.hp < this.mech.maxHp || this.boat.hp < this.boat.maxHp || this.bot.hp < this.bot.maxHp;

      body.innerHTML = `
        <div class="up-card">
          <h3>Fast-Running Mech: ${curMech.name} (Tier ${this.mech.tier}/4)</h3>
          <p>Armor: <b>${this.mech.maxHp}</b> • Sprint Speed: <b>${curMech.speed}</b> • Autocannon Barrels: <b>${curMech.shots}×</b></p>
          ${nextMech ? `<button id="upMechBtn" class="rust-btn amber">Upgrade to ${nextMech.name} (${nextMech.scrap}S / ${nextMech.alloy}A / ${nextMech.cores}C)</button>` : '<span class="max-tag">APEX RUNNING MECH COMPLETE</span>'}
        </div>
        <div class="up-card">
          <h3>Mech-Carrier Boat: ${curBoat.name} (Tier ${this.boat.tier}/4)</h3>
          <p>Hull: <b>${this.boat.maxHp}</b> • Speed: <b>${curBoat.speed}</b> • Naval Turret Barrels: <b>${curBoat.shots}×</b> • Carries Mech On Deck</p>
          ${nextBoat ? `<button id="upBoatBtn" class="rust-btn cyan">Upgrade to ${nextBoat.name} (${nextBoat.scrap}S / ${nextBoat.alloy}A / ${nextBoat.cores}C)</button>` : '<span class="max-tag">TITAN CARRIER COMPLETE</span>'}
        </div>
        <div class="up-card">
          <h3>Weapon Overclock (Level ${this.weaponLevel}/5)</h3>
          <p>Boosts Plasma Cutter, Mech Rotary Cannons, Shoulder Rockets &amp; Naval Guns by +26% per level.</p>
          ${this.weaponLevel < 5 ? `<button id="upWeapBtn" class="rust-btn amber">Overclock Level ${this.weaponLevel + 1} (${weapCost.scrap}S / ${weapCost.alloy}A / ${weapCost.cores}C)</button>` : '<span class="max-tag">MAX OVERCLOCK</span>'}
        </div>
        <div class="up-card">
          <h3>Satellite Radar &amp; Magnet Core (Level ${this.scannerLevel}/4)</h3>
          <p>Expands Mega-Island mapping radius &amp; magnetic salvage pickup suction.</p>
          ${this.scannerLevel < 4 ? `<button id="upScanBtn" class="rust-btn">Upgrade Scanner Level ${this.scannerLevel + 1} (${scanCost.scrap}S / ${scanCost.alloy}A / ${scanCost.cores}C)</button>` : '<span class="max-tag">MAX SATELLITE RADAR</span>'}
        </div>
        <div class="up-card">
          <h3>Full Field Weld Repair</h3>
          <p>Restores Carrier Boat (${Math.ceil(this.boat.hp)}/${this.boat.maxHp}), Runner Mech (${Math.ceil(this.mech.hp)}/${this.mech.maxHp}) &amp; UNIT-07 (${Math.ceil(this.bot.hp)}/${this.bot.maxHp}).</p>
          <button id="repairBtn" class="rust-btn" ${needRepair ? '' : 'disabled'}>Weld All Systems to 100% (35 Scrap)</button>
        </div>
      `;

      const upMech = document.getElementById('upMechBtn');
      if (upMech && nextMech) {
        upMech.onclick = () => {
          if (!this.spend(nextMech.scrap, nextMech.alloy, nextMech.cores)) return;
          this.mech.tier = nextMech.tier;
          this.mech.maxHp = nextMech.maxHp;
          this.mech.hp = nextMech.maxHp;
          this.audio.relay();
          this.toast(`Upgraded Mech to ${nextMech.name}!`, 3.2);
          this.renderWorkshopModal();
        };
      }
      const upBoat = document.getElementById('upBoatBtn');
      if (upBoat && nextBoat) {
        upBoat.onclick = () => {
          if (!this.spend(nextBoat.scrap, nextBoat.alloy, nextBoat.cores)) return;
          this.boat.tier = nextBoat.tier;
          this.boat.maxHp = nextBoat.maxHp;
          this.boat.hp = nextBoat.maxHp;
          this.audio.relay();
          this.toast(`Upgraded Boat to ${nextBoat.name}!`, 3.2);
          this.renderWorkshopModal();
        };
      }
      const upWeap = document.getElementById('upWeapBtn');
      if (upWeap) {
        upWeap.onclick = () => {
          if (!this.spend(weapCost.scrap, weapCost.alloy, weapCost.cores)) return;
          this.weaponLevel++;
          this.audio.build();
          this.toast(`Weapon Overclock Level ${this.weaponLevel}!`, 2.4);
          this.renderWorkshopModal();
        };
      }
      const upScan = document.getElementById('upScanBtn');
      if (upScan) {
        upScan.onclick = () => {
          if (!this.spend(scanCost.scrap, scanCost.alloy, scanCost.cores)) return;
          this.scannerLevel++;
          this.audio.build();
          this.toast(`Satellite Radar & Magnet Level ${this.scannerLevel}!`, 2.4);
          this.renderWorkshopModal();
        };
      }
      const repBtn = document.getElementById('repairBtn');
      if (repBtn) {
        repBtn.onclick = () => {
          if (!this.spend(35, 0, 0)) return;
          this.boat.hp = this.boat.maxHp;
          this.mech.hp = this.mech.maxHp;
          this.bot.hp = this.bot.maxHp;
          this.bot.energy = this.bot.maxEnergy;
          this.audio.pickup();
          this.toast('Carrier Boat, Runner Mech & UNIT-07 fully welded!', 2.4);
          this.renderWorkshopModal();
        };
      }
    }

    spend(scrap, alloy, cores) {
      if (this.scrap < scrap || this.alloy < alloy || this.cores < cores) {
        this.toast(`Need ${scrap} Scrap, ${alloy} Alloy, ${cores} Cores!`, 2.2);
        return false;
      }
      this.scrap -= scrap;
      this.alloy -= alloy;
      this.cores -= cores;
      return true;
    }

    // ---- Helper: Find nearest dry mega-island beach spot around the Carrier Boat ----
    findLandingSpotNearBoat() {
      const radii = [125, 165, 210, 260];
      for (let ri = 0; ri < radii.length; ri++) {
        const rad = radii[ri];
        for (let k = 0; k < 20; k++) {
          const ang = this.boat.angle + (k / 20) * Math.PI * 2;
          const lx = this.boat.x + Math.cos(ang) * rad;
          const ly = this.boat.y + Math.sin(ang) * rad;
          if (this.world.getElevation(lx, ly) >= 0.04) {
            return { x: lx, y: ly };
          }
        }
      }
      return null;
    }

    // ---- Secondary Vehicle Action (R key): Quick-Exit Mech to UNIT-07, or Hoist nearby Mech onto Boat! ----
    secondaryVehicleAction() {
      if (this.mode === 'mech') {
        this.mode = 'bot';
        const exitA = this.mech.torsoAngle + Math.PI * 0.5;
        const ex = this.mech.x + Math.cos(exitA) * 48;
        const ey = this.mech.y + Math.sin(exitA) * 48;
        if (this.world.isWalkableLand(ex, ey)) {
          this.bot.x = ex;
          this.bot.y = ey;
        } else {
          this.bot.x = this.mech.x;
          this.bot.y = this.mech.y;
        }
        this.mech.vx = 0; this.mech.vy = 0;
        this.audio.build();
        this.toast('Stepped out as UNIT-07! Press E near Mech to re-board.', 2.2);
      } else if (this.mode === 'boat') {
        if (!this.mech.onBoat && Math.hypot(this.boat.x - this.mech.x, this.boat.y - this.mech.y) < 420) {
          this.mech.onBoat = true;
          this.mech.x = this.boat.x;
          this.mech.y = this.boat.y;
          this.audio.build();
          this.toast('Magnetic Crane hoisted your Fast-Running Mech onto the Boat Deck!', 2.6);
        }
      }
    }

    // ---- Seamless 3-Mode Interaction (E): Board Mech, Load Mech ON Boat, Deploy Ashore, Crates, Hulks, Relays! ----
    interact() {
      const pos = this.getActivePos();

      if (this.mode === 'boat') {
        // 1) Salvage Floating Sea Hulks
        for (const wr of this.world.wrecks) {
          if (!wr.claimed && Math.hypot(this.boat.x - wr.x, this.boat.y - wr.y) < 150) {
            wr.claimed = true;
            this.scrap += wr.scrap;
            this.alloy += wr.alloy;
            this.cores += wr.cores;
            this.audio.pickup();
            this.spawnBurst(wr.x, wr.y, '#38f2ff', 22);
            this.toast(`Salvaged Sea Hulk! +${wr.scrap} Scrap, +${wr.alloy} Alloy, +${wr.cores} Cores`, 3.0);
            return;
          }
        }
        // 2) Dock with Friendly Repair-Bot Barge
        for (const tr of this.world.traders) {
          if (Math.hypot(this.boat.x - tr.x, this.boat.y - tr.y) < 195) {
            if (this.boat.hp < this.boat.maxHp || this.mech.hp < this.mech.maxHp || this.bot.hp < this.bot.maxHp) {
              this.boat.hp = this.boat.maxHp;
              this.mech.hp = this.mech.maxHp;
              this.bot.hp = this.bot.maxHp;
              this.bot.energy = this.bot.maxEnergy;
              this.audio.pickup();
              this.toast(`${tr.name} welded your Carrier Boat, Mech & UNIT-07 to 100%!`, 2.8);
            } else {
              this.toggleWorkshopModal(true);
            }
            return;
          }
        }
        // 3) Drop Bow Ramp & Deploy onto Mega-Island Shore!
        const spot = this.findLandingSpotNearBoat();
        if (spot) {
          this.boat.vx *= 0.15;
          this.boat.vy *= 0.15;
          if (this.mech.onBoat) {
            this.mech.onBoat = false;
            this.mech.x = spot.x;
            this.mech.y = spot.y;
            this.mech.vx = 0; this.mech.vy = 0;
            this.mech.legAngle = Math.atan2(spot.y - this.boat.y, spot.x - this.boat.x);
            this.mech.torsoAngle = this.mech.legAngle;
            this.bot.x = spot.x;
            this.bot.y = spot.y;
            this.mode = 'mech';
            this.audio.build();
            this.spawnBurst(spot.x, spot.y, '#f59e0b', 16);
            this.toast('Bow Ramp Dropped — Fast-Running Mech DEPLOYED ashore! (Press R to step out as UNIT-07)', 3.2);
          } else {
            this.bot.x = spot.x;
            this.bot.y = spot.y;
            this.mode = 'bot';
            this.audio.build();
            this.toast('UNIT-07 deployed ashore!', 2.2);
          }
          return;
        }
        this.toast('Sail closer to a Mega-Island shoreline to drop the Carrier Boat ramp!', 2.2);
        return;
      }

      // ---- LAND MODES ('bot' or 'mech') ----
      // 1) Open Military Supply Crates
      for (const cr of this.world.crates) {
        if (!cr.opened && Math.hypot(pos.x - cr.x, pos.y - cr.y) < (this.mode === 'mech' ? 100 : 84)) {
          cr.opened = true;
          this.spawnPickups(cr.x, cr.y, cr.scrap, cr.alloy, cr.cores);
          this.audio.pickup();
          this.spawnBurst(cr.x, cr.y, '#fcd34d', 18);
          this.toast(`Supply Crate Cracked! +${cr.scrap} Scrap, +${cr.alloy} Alloy, +${cr.cores} Cores`, 2.8);
          return;
        }
      }

      // 2) Activate Signal Relay Towers
      for (const rel of this.world.relays) {
        if (!rel.active && Math.hypot(pos.x - rel.x, pos.y - rel.y) < 140) {
          rel.active = true;
          this.scrap += rel.rewardScrap;
          this.cores += rel.rewardCores;
          this.world.revealArea(rel.x, rel.y, 2600);
          this.audio.relay();
          this.spawnBurst(rel.x, rel.y, '#38f2ff', 30);
          this.toast(`${rel.name} ONLINE! Fast-Travel unlocked on Chart (M)! +${rel.rewardScrap} Scrap`, 3.8);
          return;
        }
      }

      if (this.mode === 'mech') {
        // 3) Drive Fast-Running Mech STRAIGHT ONTO THE CARRIER BOAT MECH-BAY DECK!
        if (Math.hypot(this.mech.x - this.boat.x, this.mech.y - this.boat.y) < 320) {
          this.mech.onBoat = true;
          this.mech.vx = 0; this.mech.vy = 0;
          this.mech.x = this.boat.x;
          this.mech.y = this.boat.y;
          this.bot.x = this.boat.x;
          this.bot.y = this.boat.y;
          this.mode = 'boat';
          this.audio.build();
          this.spawnBurst(this.boat.x, this.boat.y, '#38f2ff', 16);
          this.toast('Fast-Running Mech LOCKED ONTO Carrier Boat Deck! Full steam across the Rust-Sea!', 3.2);
          return;
        }
        // 4) Otherwise step out as UNIT-07
        this.secondaryVehicleAction();
        return;
      }

      // mode === 'bot':
      // 3) Board Fast-Running Mech if nearby
      if (!this.mech.onBoat && Math.hypot(this.bot.x - this.mech.x, this.bot.y - this.mech.y) < 165) {
        this.mode = 'mech';
        this.audio.build();
        this.toast('UNIT-07 docked into Fast-Running Mech! WASD sprint, Click cannons, Q rockets, Space jet-dash!', 3.2);
        return;
      }

      // 4) Board Carrier Boat if nearby (auto-hoists Mech onto deck if parked close by!)
      if (Math.hypot(this.bot.x - this.boat.x, this.bot.y - this.boat.y) < 290) {
        let hoisted = false;
        if (!this.mech.onBoat && Math.hypot(this.mech.x - this.boat.x, this.mech.y - this.boat.y) < 520) {
          this.mech.onBoat = true;
          this.mech.x = this.boat.x;
          this.mech.y = this.boat.y;
          hoisted = true;
        }
        this.mode = 'boat';
        this.bot.x = this.boat.x;
        this.bot.y = this.boat.y;
        this.audio.build();
        this.toast(hoisted
          ? 'Boarded Carrier Boat & hoisted your Fast-Running Mech onto the Deck!'
          : 'Carrier Boat Helm Active! Sail across the Rust-Sea!', 2.8);
      }
    }

    // ---- Boost / Jet-Sprint / Hydro-Turbo (Space) ----
    triggerBoost() {
      if (this.mode === 'mech') {
        if (this.mech.boostCd > 0) return;
        this.mech.boostCd = 2.6;
        this.mech.boostFlash = 1.0;
        const ang = this.mech.moveSpeed > 25 ? this.mech.legAngle : this.mech.torsoAngle;
        this.mech.vx += Math.cos(ang) * 560;
        this.mech.vy += Math.sin(ang) * 560;
        this.audio.turbo();
        this.spawnBurst(this.mech.x - Math.cos(ang) * 20, this.mech.y - Math.sin(ang) * 20, '#38f2ff', 14);
      } else if (this.mode === 'boat') {
        if (this.boat.boostCd > 0) return;
        this.boat.boostCd = 3.2;
        this.boat.boostFlash = 1.0;
        this.boat.vx += Math.cos(this.boat.angle) * 440;
        this.boat.vy += Math.sin(this.boat.angle) * 440;
        this.audio.turbo();
        this.spawnBurst(this.boat.x - Math.cos(this.boat.angle) * 46, this.boat.y - Math.sin(this.boat.angle) * 46, '#38f2ff', 16);
      } else {
        if (this.bot.dashCd > 0 || this.bot.energy < 14) return;
        this.bot.dashCd = 0.85;
        this.bot.energy -= 14;
        this.bot.dashVx = Math.cos(this.bot.aimAngle) * 530;
        this.bot.dashVy = Math.sin(this.bot.aimAngle) * 530;
        this.audio.turbo();
        this.spawnBurst(this.bot.x, this.bot.y, '#38f2ff', 8);
      }
    }

    // ---- Primary Fire (Left-Click) ----
    firePrimary() {
      const dmgMul = 1 + (this.weaponLevel - 1) * 0.26;

      if (this.mode === 'mech') {
        if (this.mech.fireCd > 0) return;
        const mInfo = MECH_TIERS[this.mech.tier - 1];
        this.mech.fireCd = 0.17;
        this.mech.recoil = 1.0;
        const ang = this.mech.torsoAngle;
        const px = -Math.sin(ang);
        const py = Math.cos(ang);
        const dmg = (CFG.MECH_GUN_DAMAGE || 30) * mInfo.dmgMul * dmgMul;

        for (let i = 0; i < mInfo.shots; i++) {
          const sideOff = mInfo.shots === 2 ? (i === 0 ? -18 : 18) : (i - (mInfo.shots - 1) * 0.5) * 12;
          const spread = (Math.random() - 0.5) * 0.045;
          const bx = this.mech.x + Math.cos(ang) * 32 + px * sideOff;
          const by = this.mech.y + Math.sin(ang) * 32 + py * sideOff;
          this.projectiles.push({
            x: bx, y: by,
            vx: Math.cos(ang + spread) * 860,
            vy: Math.sin(ang + spread) * 860,
            damage: dmg,
            fromPlayer: true,
            color: '#fbbf24',
            radius: 4.5,
            life: 0.95,
          });
        }
        // Eject hot brass shell casing
        const cAng = ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.4;
        this.particles.push({
          x: this.mech.x, y: this.mech.y,
          vx: Math.cos(cAng) * 95, vy: Math.sin(cAng) * 95,
          life: 0.45, maxLife: 0.45, color: '#eab308', size: 2.6,
        });
        this.audio.autocannon();
        return;
      }

      if (this.mode === 'boat') {
        if (this.boat.fireCd > 0) return;
        const bInfo = BOAT_TIERS[this.boat.tier - 1];
        this.boat.fireCd = 0.25;
        this.boat.recoil = 1.0;
        const ang = this.boat.turretAngle;
        const px = -Math.sin(ang);
        const py = Math.cos(ang);
        const dmg = (CFG.BOAT_CANNON_DAMAGE || 38) * bInfo.dmgMul * dmgMul;

        for (let i = 0; i < bInfo.shots; i++) {
          const off = (i - (bInfo.shots - 1) * 0.5) * 9;
          const spread = (Math.random() - 0.5) * 0.05;
          this.projectiles.push({
            x: this.boat.x + Math.cos(ang) * 28 + px * off,
            y: this.boat.y + Math.sin(ang) * 28 + py * off,
            vx: Math.cos(ang + spread) * 780,
            vy: Math.sin(ang + spread) * 780,
            damage: dmg,
            fromPlayer: true,
            color: '#38f2ff',
            radius: 5.5,
            life: 1.15,
          });
        }
        this.audio.autocannon();
        return;
      }

      // UNIT-07 On-Foot Plasma Cutter Arc + Bolt
      if (this.bot.attackCd > 0) return;
      this.bot.attackCd = 0.26;
      this.bot.arcTimer = 0.18;
      const dmg = 28 * dmgMul;
      const ang = this.bot.aimAngle;
      this.audio.plasma();

      this.projectiles.push({
        x: this.bot.x + Math.cos(ang) * 18,
        y: this.bot.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * 650,
        vy: Math.sin(ang) * 650,
        damage: dmg * 0.85,
        fromPlayer: true,
        color: '#38f2ff',
        radius: 4.5,
        life: 0.72,
      });

      // Melee Plasma-Cutter Harvest on wasteland ruins & close-range bots
      const nearProps = this.world.getPropsInBox(this.bot.x - 86, this.bot.y - 86, this.bot.x + 86, this.bot.y + 86);
      for (const p of nearProps) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - this.bot.x, p.y - this.bot.y);
        if (d < 72 + p.radius) {
          const toP = Math.atan2(p.y - this.bot.y, p.x - this.bot.x);
          let diff = toP - ang;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 1.2) {
            p.hp -= dmg;
            p.hitFlash = 0.12;
            this.audio.clang();
            this.spawnBurst(p.x, p.y, p.kind === 'cell' ? '#38f2ff' : '#fb923c', 7);
            if (p.hp <= 0) this.destroyProp(p);
          }
        }
      }

      for (const en of this.enemies) {
        if (en.dead) continue;
        const d = Math.hypot(en.x - this.bot.x, en.y - this.bot.y);
        if (d < 68 + en.radius) {
          this.damageEnemy(en, dmg * 1.15);
        }
      }
    }

    // ---- Special Ability (Q): Mech 4x Rockets / Boat 5x Bombardment / UNIT-07 EMP Stun Nova! ----
    fireSpecial() {
      const dmgMul = 1 + (this.weaponLevel - 1) * 0.26;

      if (this.mode === 'mech') {
        if (this.mech.rocketCd > 0) {
          this.toast(`Shoulder Rockets reloading (${this.mech.rocketCd.toFixed(1)}s)`, 1.2);
          return;
        }
        this.mech.rocketCd = 3.8;
        this.audio.rocket();
        for (const spread of [-0.26, -0.09, 0.09, 0.26]) {
          const a = this.mech.torsoAngle + spread;
          this.projectiles.push({
            x: this.mech.x + Math.cos(a) * 26,
            y: this.mech.y + Math.sin(a) * 26,
            vx: Math.cos(a) * 620,
            vy: Math.sin(a) * 620,
            damage: 66 * dmgMul,
            fromPlayer: true,
            isRocket: true,
            color: '#f97316',
            radius: 6.5,
            life: 1.5,
          });
        }
        return;
      }

      if (this.mode === 'boat') {
        if (this.boat.mortarCd > 0) {
          this.toast(`Naval Bombardment reloading (${this.boat.mortarCd.toFixed(1)}s)`, 1.2);
          return;
        }
        this.boat.mortarCd = 4.2;
        this.audio.rocket();
        for (const spread of [-0.30, -0.15, 0, 0.15, 0.30]) {
          const a = this.boat.turretAngle + spread;
          this.projectiles.push({
            x: this.boat.x + Math.cos(a) * 32,
            y: this.boat.y + Math.sin(a) * 32,
            vx: Math.cos(a) * 580,
            vy: Math.sin(a) * 580,
            damage: 74 * dmgMul,
            fromPlayer: true,
            isRocket: true,
            color: '#f97316',
            radius: 7.5,
            life: 1.7,
          });
        }
        return;
      }

      // UNIT-07 EMP STUN NOVA (Q)
      if (this.bot.empCd > 0) {
        this.toast(`EMP Capacitor recharging (${this.bot.empCd.toFixed(1)}s)`, 1.2);
        return;
      }
      if (this.bot.energy < 25) {
        this.toast('Need 25% Battery Core for EMP Stun Nova!', 1.5);
        return;
      }
      this.bot.empCd = 5.0;
      this.bot.energy -= 25;
      this.audio.empNova();
      this.empRings.push({ x: this.bot.x, y: this.bot.y, r: 16, maxR: 280, life: 0.45, maxLife: 0.45 });

      let zapped = 0;
      for (const en of this.enemies) {
        if (en.dead) continue;
        if (Math.hypot(en.x - this.bot.x, en.y - this.bot.y) < 285 + en.radius) {
          en.stunTimer = en.isBoss ? 1.5 : 3.2;
          this.damageEnemy(en, 45 * dmgMul);
          zapped++;
        }
      }
      if (zapped > 0) this.toast(`EMP STUN NOVA disabled ${zapped} rogue war machine${zapped > 1 ? 's' : ''}!`, 2.0);
    }

    // ---- Build Outpost Structures or Deploy Companion Bots (1-5 + Right-Click / F) ----
    tryBuildOrDeploy() {
      const key = R.HOTBAR_KEYS[this.selectedSlot];
      const def = R.BUILD_DEFS[key];
      if (!def) return;

      const pos = this.getActivePos();
      let bx = this.mouse.wx;
      let by = this.mouse.wy;
      const dist = Math.hypot(bx - pos.x, by - pos.y);
      if (dist > 340) {
        const a = Math.atan2(by - pos.y, bx - pos.x);
        bx = pos.x + Math.cos(a) * 280;
        by = pos.y + Math.sin(a) * 280;
      }

      if (def.isCompanion) {
        if (this.companions.length >= 6) {
          this.toast('Max 6 Companion Bots active! Salvage or let them fight!', 2.2);
          return;
        }
        if (!this.spend(def.scrap, def.alloy, def.cores)) return;
        this.companions.push({
          id: 'comp_' + (this.nextId++),
          kind: def.companionKind,
          x: pos.x + (Math.random() - 0.5) * 60,
          y: pos.y + (Math.random() - 0.5) * 60,
          angle: 0,
          cd: 0.4,
          phase: Math.random() * 6.28,
          hp: def.hp,
        });
        this.audio.relay();
        this.spawnBurst(pos.x, pos.y, '#38f2ff', 16);
        this.toast(`Deployed ${def.name}! (${this.companions.length}/6 active)`, 2.4);
        return;
      }

      if (this.mode === 'boat') {
        this.toast('Deploy ashore (E) to place land structures, or select slot 4 (Gun-Bot) from Boat!', 2.4);
        return;
      }

      const h = this.world.getElevation(bx, by);
      if (h < 0.03) {
        this.toast('Must build on dry island ground!', 1.8);
        return;
      }
      for (const st of this.structures) {
        if (Math.hypot(st.x - bx, st.y - by) < (st.radius || 20) + def.radius + 6) {
          this.toast('Too close to an existing structure!', 1.5);
          return;
        }
      }
      if (!this.spend(def.scrap, def.alloy, def.cores)) return;

      this.structures.push({
        id: 'st_' + (this.nextId++),
        type: def.id,
        x: bx, y: by,
        hp: def.hp, maxHp: def.hp,
        radius: def.radius,
        angle: 0,
        cd: 0,
      });
      this.audio.build();
      this.spawnBurst(bx, by, '#fb923c', 12);
      this.toast(`Constructed ${def.name}!`, 1.8);
    }

    trySalvageAtCursor() {
      for (let i = this.structures.length - 1; i >= 0; i--) {
        const st = this.structures[i];
        if (Math.hypot(st.x - this.mouse.wx, st.y - this.mouse.wy) < (st.radius || 22) + 20) {
          const def = R.BUILD_DEFS[st.type];
          this.structures.splice(i, 1);
          if (def) {
            this.scrap += Math.round((def.scrap || 0) * 0.65);
            this.alloy += Math.round((def.alloy || 0) * 0.65);
          }
          this.audio.clang();
          this.toast(`Salvaged ${def ? def.name : 'Structure'} for parts!`, 1.8);
          return;
        }
      }
    }

    // ---- Physical Magnetic Salvage Drops ----
    spawnPickups(x, y, scrap, alloy, cores) {
      const addChunk = (kind, val) => {
        if (val <= 0) return;
        const count = Math.min(5, Math.max(1, Math.ceil(val / 18)));
        const each = Math.ceil(val / count);
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 45 + Math.random() * 80;
          this.pickups.push({
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            kind,
            value: each,
            life: 28,
          });
        }
      };
      addChunk('scrap', scrap);
      addChunk('alloy', alloy);
      addChunk('core', cores);
      if (this.pickups.length > 140) this.pickups.splice(0, this.pickups.length - 140);
    }

    destroyProp(p) {
      p.alive = false;
      if (p.kind === 'cell') this.spawnPickups(p.x, p.y, 12, 8, 9);
      else if (p.kind === 'mech_husk') this.spawnPickups(p.x, p.y, 34, 16, 4);
      else if (p.kind === 'shack') this.spawnPickups(p.x, p.y, 30, 14, 2);
      else if (p.kind === 'pillar') this.spawnPickups(p.x, p.y, 14, 18, 0);
      else this.spawnPickups(p.x, p.y, 24, 9, 0);
      this.spawnBurst(p.x, p.y, p.kind === 'cell' ? '#38f2ff' : '#d97706', 14);
    }

    // ---- Spawning Sea Patrols, Island War Machines & 4 Colossal Bosses ----
    spawnEnemiesNearby() {
      const pos = this.getActivePos();
      const activeCount = this.enemies.filter((e) => !e.isBoss).length;

      // Check 4 Colossal Boss War Machines
      for (const bz of this.world.bossZones) {
        if (bz.defeated) continue;
        const d = Math.hypot(pos.x - bz.x, pos.y - bz.y);
        const exists = this.enemies.some((e) => e.bossId === bz.id);
        if (d < 1380 && !exists) {
          const bossHp = bz.maxHp || bz.hp || 1400;
          this.enemies.push({
            id: 'boss_' + bz.id,
            bossId: bz.id,
            isBoss: true,
            isSea: false,
            kind: bz.kind,
            name: bz.name,
            x: bz.x, y: bz.y,
            homeX: bz.x, homeY: bz.y,
            hp: bossHp, maxHp: bossHp,
            radius: 78,
            speed: bz.kind === 'smelter_worm' ? 148 : 106,
            angle: 0,
            fireCd: 1.5,
            hitFlash: 0,
            stunTimer: 0,
            dead: false,
          });
          this.audio.bossHorn();
          this.toast(`WARNING: COLOSSAL WAR MACHINE — ${bz.name} DETECTED!`, 4.2);
        }
      }

      if (activeCount >= 11) return;
      const distHome = Math.hypot(pos.x, pos.y);
      if (distHome < 1350) return; // Safe home island cove!

      const reg = this.world.getRegionInfo(pos.x, pos.y);
      const tier = clamp(1 + Math.floor(distHome / 3100), 1, 5);
      const ang = Math.random() * Math.PI * 2;
      const rad = 760 + Math.random() * 440;
      const sx = pos.x + Math.cos(ang) * rad;
      const sy = pos.y + Math.sin(ang) * rad;
      const h = this.world.getElevation(sx, sy);

      if (this.mode === 'boat' && h < -0.14) {
        // Spawn Sea War Machine!
        const isSerpent = Math.random() < 0.45;
        this.enemies.push({
          id: 'en_' + (this.nextId++),
          isBoss: false,
          isSea: true,
          kind: isSerpent ? 'hydro_serpent' : 'gunboat_drone',
          x: sx, y: sy,
          hp: (isSerpent ? 115 : 145) + tier * 36,
          maxHp: (isSerpent ? 115 : 145) + tier * 36,
          radius: isSerpent ? 20 : 25,
          speed: isSerpent ? 205 : 155,
          angle: Math.random() * Math.PI * 2,
          fireCd: 1.1 + Math.random(),
          hitFlash: 0,
          stunTimer: 0,
          dead: false,
          rewardScrap: 45 + tier * 16,
          rewardAlloy: 16 + tier * 6,
          rewardCores: 5 + tier * 2,
        });
      } else if (h >= 0.08) {
        // Spawn Land War Machine on the Mega-Island!
        let kind = reg.enemyKind || 'scrap_hound';
        if (Math.random() < 0.24 && tier >= 2) kind = 'heavy_tank';
        const isTank = kind === 'heavy_tank';
        const isHound = kind === 'scrap_hound';
        const isSaw = kind === 'saw_crawler';

        this.enemies.push({
          id: 'en_' + (this.nextId++),
          isBoss: false,
          isSea: false,
          kind,
          x: sx, y: sy,
          hp: (isTank ? 235 : isSaw ? 135 : isHound ? 88 : 118) + tier * 34,
          maxHp: (isTank ? 235 : isSaw ? 135 : isHound ? 88 : 118) + tier * 34,
          radius: isTank ? 28 : isSaw ? 22 : isHound ? 16 : 20,
          speed: isHound ? 225 : isSaw ? 175 : isTank ? 96 : 145,
          angle: Math.random() * Math.PI * 2,
          fireCd: 1.0 + Math.random(),
          hitFlash: 0,
          stunTimer: 0,
          dead: false,
          rewardScrap: (isTank ? 72 : 38) + tier * 15,
          rewardAlloy: (isTank ? 28 : 12) + tier * 5,
          rewardCores: (isTank ? 10 : 4) + tier * 2,
        });
      }
    }

    damageEnemy(en, dmg) {
      en.hp -= dmg;
      en.hitFlash = 0.12;
      this.audio.hit();
      this.spawnBurst(en.x, en.y, '#f97316', 5);
      if (en.hp <= 0 && !en.dead) {
        en.dead = true;
        this.kills++;
        this.audio.explosion();
        this.camShake = Math.min(14, this.camShake + (en.isBoss ? 12 : 4.5));
        this.spawnBurst(en.x, en.y, en.isBoss ? '#ef4444' : '#fb923c', en.isBoss ? 44 : 20);
        if (!en.isSea) {
          this.scorchDecals.push({ x: en.x, y: en.y, r: en.isBoss ? 58 : en.radius * 1.25 });
          if (this.scorchDecals.length > 75) this.scorchDecals.shift();
        }

        if (en.isBoss) {
          const bz = this.world.bossZones.find((z) => z.id === en.bossId);
          if (bz) {
            bz.defeated = true;
            this.scrap += bz.rewardScrap;
            this.alloy += 130;
            this.cores += bz.rewardCores;
            this.toast(`COLOSSAL WAR MACHINE DESTROYED! ${bz.name} SCRAPPED! +${bz.rewardScrap} Scrap, +${bz.rewardCores} Cores!`, 5.5);
          }
        } else {
          this.spawnPickups(en.x, en.y, en.rewardScrap || 36, en.rewardAlloy || 14, en.rewardCores || 4);
        }
      }
    }

    damagePlayer(dmg) {
      this.audio.hit();
      this.camShake = Math.min(10, this.camShake + 3.2);
      if (this.mode === 'boat') {
        this.boat.hp -= dmg;
        if (this.boat.hp <= 0) {
          this.respawnAtHome('Carrier Boat Hull Breached! Emergency Tugboat towed Boat & Mech back to Rusthaven Pier!');
        }
      } else if (this.mode === 'mech') {
        this.mech.hp -= dmg;
        if (this.mech.hp <= 0) {
          this.respawnAtHome('Fast-Running Mech Disabled! Emergency Beacon recovered UNIT-07 & Mech to Rusthaven Pier!');
        }
      } else {
        this.bot.hp -= dmg;
        if (this.bot.hp <= 0) {
          this.respawnAtHome('UNIT-07 Chassis Offline! Rebooted at Rusthaven Scrapyard!');
        }
      }
    }

    respawnAtHome(msg) {
      const homeIsl = this.world.islands[0];
      const dock = homeIsl && homeIsl.dock ? homeIsl.dock : { x: 0, y: 1220, w: 94, h: 175 };
      let landY = dock.y - 165;
      while (landY > 120 && this.world.getElevation(0, landY) < 0.16) landY -= 30;
      let boatY = dock.y + dock.h * 0.5 + 70;
      while (boatY < dock.y + 420 && this.world.getElevation(dock.x, boatY) > -0.14) boatY += 25;

      this.boat.hp = this.boat.maxHp;
      this.boat.x = dock.x; this.boat.y = boatY; this.boat.vx = 0; this.boat.vy = 0;
      this.mech.hp = this.mech.maxHp;
      this.mech.onBoat = false;
      this.mech.x = dock.x + 62; this.mech.y = landY; this.mech.vx = 0; this.mech.vy = 0;
      this.bot.hp = this.bot.maxHp;
      this.bot.energy = this.bot.maxEnergy;
      this.bot.x = dock.x - 56; this.bot.y = landY;
      this.mode = 'bot';
      this.enemies = this.enemies.filter((e) => Math.hypot(e.x - dock.x, e.y - landY) > 1500);
      this.toast(msg, 4.5);
    }

    spawnBurst(x, y, color, count = 10) {
      const lim = this.gfxMode === 'eco' ? Math.ceil(count * 0.5) : count;
      for (let i = 0; i < lim; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 45 + Math.random() * 175;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.32 + Math.random() * 0.36,
          maxLife: 0.68,
          color,
          size: 2.5 + Math.random() * 3.8,
        });
      }
      if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
    }

    // ---- Main Update Step ----
    update(dt) {
      this.elapsed += dt;
      this.dayTime = (this.dayTime + dt) % (CFG.DAY_LENGTH_SECONDS || 240);
      this.camShake = Math.max(0, this.camShake - dt * 26);

      // Dynamic Wasteland Ash-Squall Cycle
      this.stormTimer -= dt;
      if (this.stormTimer <= 0) {
        this.stormActive = !this.stormActive;
        this.stormTimer = this.stormActive ? 22 : 68;
        if (this.stormActive) this.toast('ASH-SQUALL ROLLING OVER THE RUST-SEA! Headlights & Beacons active!', 3.2);
      }
      this.stormStrength = lerp(this.stormStrength, this.stormActive ? 1 : 0, dt * 0.45);

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          const el = document.getElementById('toastBox');
          if (el) el.style.opacity = '0';
        }
      }

      // World cursor coordinates
      this.mouse.wx = this.cam.x + (this.mouse.x - this.viewW * 0.5) / this.cam.zoom;
      this.mouse.wy = this.cam.y + (this.mouse.y - this.viewH * 0.5) / this.cam.zoom;

      // Cooldowns
      this.bot.attackCd = Math.max(0, this.bot.attackCd - dt);
      this.bot.empCd = Math.max(0, this.bot.empCd - dt);
      this.bot.arcTimer = Math.max(0, this.bot.arcTimer - dt);
      this.bot.dashCd = Math.max(0, this.bot.dashCd - dt);
      this.bot.energy = Math.min(this.bot.maxEnergy, this.bot.energy + dt * 11.5);

      this.mech.fireCd = Math.max(0, this.mech.fireCd - dt);
      this.mech.rocketCd = Math.max(0, this.mech.rocketCd - dt);
      this.mech.boostCd = Math.max(0, this.mech.boostCd - dt);
      this.mech.boostFlash = Math.max(0, this.mech.boostFlash - dt * 2.2);
      this.mech.recoil = Math.max(0, this.mech.recoil - dt * 7);

      this.boat.fireCd = Math.max(0, this.boat.fireCd - dt);
      this.boat.mortarCd = Math.max(0, this.boat.mortarCd - dt);
      this.boat.boostCd = Math.max(0, this.boat.boostCd - dt);
      this.boat.boostFlash = Math.max(0, this.boat.boostFlash - dt * 2.2);
      this.boat.recoil = Math.max(0, this.boat.recoil - dt * 7);

      const up = !!(this.keys['w'] || this.keys['arrowup']);
      const down = !!(this.keys['s'] || this.keys['arrowdown']);
      const left = !!(this.keys['a'] || this.keys['arrowleft']);
      const right = !!(this.keys['d'] || this.keys['arrowright']);

      if (this.mode === 'mech') {
        // ---- FAST-RUNNING BIPEDAL MECH PHYSICS ----
        const mInfo = MECH_TIERS[this.mech.tier - 1];
        const hw = this.world.getHighwayInfo(this.mech.x, this.mech.y);
        const roadBonus = hw && hw.onRoad ? 1.16 : 1.0;

        let mx = (right ? 1 : 0) - (left ? 1 : 0);
        let my = (down ? 1 : 0) - (up ? 1 : 0);
        const mLen = Math.hypot(mx, my);
        if (mLen > 0) {
          mx /= mLen; my /= mLen;
          const targetSpd = mInfo.speed * roadBonus;
          this.mech.vx = lerp(this.mech.vx, mx * targetSpd, clamp(dt * 11, 0, 1));
          this.mech.vy = lerp(this.mech.vy, my * targetSpd, clamp(dt * 11, 0, 1));
          const runAng = Math.atan2(my, mx);
          this.mech.legAngle = lerpAngle(this.mech.legAngle, runAng, clamp(dt * 14, 0, 1));
        } else {
          const drag = Math.exp(-9.5 * dt);
          this.mech.vx *= drag;
          this.mech.vy *= drag;
        }

        const prevMx = this.mech.x;
        const prevMy = this.mech.y;
        this.mech.x += this.mech.vx * dt;
        this.mech.y += this.mech.vy * dt;
        this.world.resolveLandCollision(this.mech, 24, this.structures, prevMx, prevMy);

        this.mech.moveSpeed = Math.hypot(this.mech.vx, this.mech.vy);
        if (this.mech.moveSpeed > 22) {
          this.mech.walkPhase += dt * (this.mech.moveSpeed * 0.040);
          // Leave armored mech boot footprints & dust puffs!
          this.stepTimer -= dt;
          if (this.stepTimer <= 0) {
            this.stepTimer = 0.14;
            const side = Math.sin(this.mech.walkPhase) >= 0 ? 1 : -1;
            const px = -Math.sin(this.mech.legAngle) * 12 * side;
            const py = Math.cos(this.mech.legAngle) * 12 * side;
            this.footprints.push({ x: this.mech.x + px, y: this.mech.y + py, angle: this.mech.legAngle, life: 7.5 });
            if (this.footprints.length > 95) this.footprints.shift();
            if (this.gfxMode !== 'eco') {
              this.particles.push({
                x: this.mech.x + px, y: this.mech.y + py,
                vx: (Math.random() - 0.5) * 32, vy: (Math.random() - 0.5) * 32,
                life: 0.35, maxLife: 0.35, color: '#a89176', size: 4.5,
              });
            }
          }
        }

        this.mech.torsoAngle = Math.atan2(this.mouse.wy - this.mech.y, this.mouse.wx - this.mech.x);
        this.bot.x = this.mech.x;
        this.bot.y = this.mech.y;
        if (this.mouse.left) this.firePrimary();
      } else if (this.mode === 'boat') {
        // ---- ARMORED MECH-CARRIER BOAT PHYSICS ----
        const bInfo = BOAT_TIERS[this.boat.tier - 1];
        const turnSpd = CFG.BOAT_TURN_SPEED || 2.45;
        if (left) this.boat.angle -= turnSpd * dt;
        if (right) this.boat.angle += turnSpd * dt;

        const thrust = (up ? 1 : 0) - (down ? 0.58 : 0);
        if (thrust !== 0) {
          this.boat.vx += Math.cos(this.boat.angle) * thrust * bInfo.speed * 2.15 * dt;
          this.boat.vy += Math.sin(this.boat.angle) * thrust * bInfo.speed * 2.15 * dt;
        }
        const drag = Math.exp(-2.65 * dt);
        this.boat.vx *= drag;
        this.boat.vy *= drag;
        const maxSpd = bInfo.speed + (this.boat.boostFlash > 0 ? 220 : 0);
        const spd = Math.hypot(this.boat.vx, this.boat.vy);
        if (spd > maxSpd) {
          this.boat.vx = (this.boat.vx / spd) * maxSpd;
          this.boat.vy = (this.boat.vy / spd) * maxSpd;
        }

        this.boat.x += this.boat.vx * dt;
        this.boat.y += this.boat.vy * dt;
        this.world.resolveBoatCollision(this.boat);

        this.boat.turretAngle = Math.atan2(this.mouse.wy - this.boat.y, this.mouse.wx - this.boat.x);
        this.bot.x = this.boat.x;
        this.bot.y = this.boat.y;
        if (this.mech.onBoat) {
          this.mech.x = this.boat.x;
          this.mech.y = this.boat.y;
        }
        if (this.mouse.left) this.firePrimary();
      } else {
        // ---- UNIT-07 SMALL ROBOT ON-FOOT MOVEMENT ----
        let mx = (right ? 1 : 0) - (left ? 1 : 0);
        let my = (down ? 1 : 0) - (up ? 1 : 0);
        const mLen = Math.hypot(mx, my);
        this.bot.moving = mLen > 0;
        if (mLen > 0) {
          mx /= mLen; my /= mLen;
          this.bot.walkPhase += dt * 15;
        }
        const spd = CFG.BOT_SPEED || 235;
        const prevBx = this.bot.x;
        const prevBy = this.bot.y;
        this.bot.x += (mx * spd + this.bot.dashVx) * dt;
        this.bot.y += (my * spd + this.bot.dashVy) * dt;
        this.bot.dashVx *= Math.exp(-8.5 * dt);
        this.bot.dashVy *= Math.exp(-8.5 * dt);
        this.world.resolveLandCollision(this.bot, 14, this.structures, prevBx, prevBy);

        this.bot.aimAngle = Math.atan2(this.mouse.wy - this.bot.y, this.mouse.wx - this.bot.x);
        if (this.mouse.left) this.firePrimary();
      }

      // Smooth Camera Follow
      const active = this.getActivePos();
      this.cam.x = lerp(this.cam.x, active.x, clamp(dt * 8.5, 0, 1));
      this.cam.y = lerp(this.cam.y, active.y, clamp(dt * 8.5, 0, 1));
      this.world.revealArea(active.x, active.y, this.getRevealRadius());

      // Decay footprints & EMP rings
      for (let i = this.footprints.length - 1; i >= 0; i--) {
        this.footprints[i].life -= dt;
        if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
      }
      for (let i = this.empRings.length - 1; i >= 0; i--) {
        const er = this.empRings[i];
        er.life -= dt;
        er.r = lerp(er.maxR, 16, Math.max(0, er.life / er.maxLife));
        if (er.life <= 0) this.empRings.splice(i, 1);
      }

      // ---- Update Magnetic Salvage Pickups ----
      const magRange = 175 + (this.scannerLevel - 1) * 55;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.life -= dt;
        if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
        pk.vx *= Math.exp(-4.5 * dt);
        pk.vy *= Math.exp(-4.5 * dt);
        const dx = active.x - pk.x;
        const dy = active.y - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < magRange && d > 1) {
          const pull = 540 * (1 - d / magRange) + 190;
          pk.vx += (dx / d) * pull * dt * 6;
          pk.vy += (dy / d) * pull * dt * 6;
        }
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
        if (d < 36) {
          if (pk.kind === 'scrap') this.scrap += pk.value;
          else if (pk.kind === 'alloy') this.alloy += pk.value;
          else this.cores += pk.value;
          this.audio.magnetPop();
          this.pickups.splice(i, 1);
        }
      }

      // ---- Update Companion Helper Robots (Follow Mech & Carrier Boat!) ----
      for (let i = 0; i < this.companions.length; i++) {
        const c = this.companions[i];
        c.cd = Math.max(0, c.cd - dt);
        const orbitA = this.elapsed * (c.kind === 'escort' ? 1.1 : -0.6) + i * 1.4;
        const goalX = active.x + Math.cos(orbitA) * (this.mode === 'boat' ? 88 : 68);
        const goalY = active.y + Math.sin(orbitA) * (this.mode === 'boat' ? 88 : 68);

        if (c.kind === 'escort') {
          c.x = lerp(c.x, goalX, clamp(dt * 3.8, 0, 1));
          c.y = lerp(c.y, goalY, clamp(dt * 3.8, 0, 1));
          let target = null, bestD = 500;
          for (const en of this.enemies) {
            if (en.dead) continue;
            const d = Math.hypot(en.x - c.x, en.y - c.y);
            if (d < bestD) { bestD = d; target = en; }
          }
          if (target) {
            c.angle = Math.atan2(target.y - c.y, target.x - c.x);
            if (c.cd <= 0) {
              c.cd = 0.55;
              this.projectiles.push({
                x: c.x + Math.cos(c.angle) * 10,
                y: c.y + Math.sin(c.angle) * 10,
                vx: Math.cos(c.angle) * 690,
                vy: Math.sin(c.angle) * 690,
                damage: 16 * (1 + (this.weaponLevel - 1) * 0.2),
                fromPlayer: true,
                color: '#38f2ff',
                radius: 3.5,
                life: 0.85,
              });
            }
          } else {
            c.angle = Math.atan2(goalY - c.y, goalX - c.x);
          }
        } else {
          // Salvage Harvester Bot: rides near boat when at sea, or auto-harvests scrap on islands!
          if (this.mode === 'boat') {
            c.x = lerp(c.x, this.boat.x - Math.cos(this.boat.angle) * 26, clamp(dt * 8, 0, 1));
            c.y = lerp(c.y, this.boat.y - Math.sin(this.boat.angle) * 26, clamp(dt * 8, 0, 1));
            c.angle = this.boat.angle;
          } else {
            const nearProps = this.world.getPropsInBox(active.x - 280, active.y - 280, active.x + 280, active.y + 280);
            let targetProp = null, bestD = 280;
            for (const p of nearProps) {
              if (!p.alive) continue;
              const d = Math.hypot(p.x - c.x, p.y - c.y);
              if (d < bestD) { bestD = d; targetProp = p; }
            }
            const tx = targetProp ? targetProp.x : goalX;
            const ty = targetProp ? targetProp.y : goalY;
            const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
            if (d > 26) {
              c.angle = Math.atan2(dy, dx);
              c.x += (dx / d) * 220 * dt;
              c.y += (dy / d) * 220 * dt;
            }
            if (targetProp && d < targetProp.radius + 32 && c.cd <= 0) {
              c.cd = 0.45;
              targetProp.hp -= 18;
              targetProp.hitFlash = 0.1;
              this.spawnBurst(targetProp.x, targetProp.y, '#fde047', 4);
              if (targetProp.hp <= 0) this.destroyProp(targetProp);
            }
          }
        }
      }

      // ---- Update Structures (Welder Beacons & Sentry Tripods) ----
      for (const st of this.structures) {
        if (st.type === 'repair_pylon') {
          if (Math.hypot(active.x - st.x, active.y - st.y) < 190) {
            this.bot.hp = Math.min(this.bot.maxHp, this.bot.hp + 16 * dt);
            this.bot.energy = Math.min(this.bot.maxEnergy, this.bot.energy + 30 * dt);
            this.mech.hp = Math.min(this.mech.maxHp, this.mech.hp + 28 * dt);
            this.boat.hp = Math.min(this.boat.maxHp, this.boat.hp + 26 * dt);
          }
        } else if (st.type === 'sentry_tripod') {
          const def = R.BUILD_DEFS.sentry_tripod;
          st.cd = Math.max(0, (st.cd || 0) - dt);
          let target = null, bestD = def.range;
          for (const en of this.enemies) {
            if (en.dead) continue;
            const d = Math.hypot(en.x - st.x, en.y - st.y);
            if (d < bestD) { bestD = d; target = en; }
          }
          if (target) {
            st.angle = Math.atan2(target.y - st.y, target.x - st.x);
            if (st.cd <= 0) {
              st.cd = def.fireRate;
              this.projectiles.push({
                x: st.x + Math.cos(st.angle) * 22,
                y: st.y + Math.sin(st.angle) * 22,
                vx: Math.cos(st.angle) * 690,
                vy: Math.sin(st.angle) * 690,
                damage: def.damage,
                fromPlayer: true,
                color: '#38f2ff',
                radius: 4,
                life: 0.9,
              });
              this.audio.autocannon();
            }
          }
        }
      }

      // ---- Spawn & Update Rogue War Machines ----
      this.patrolTimer -= dt;
      if (this.patrolTimer <= 0) {
        this.patrolTimer = 5.4;
        this.spawnEnemiesNearby();
      }

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (en.dead) { this.enemies.splice(i, 1); continue; }
        en.hitFlash = Math.max(0, en.hitFlash - dt);
        en.stunTimer = Math.max(0, (en.stunTimer || 0) - dt);
        en.fireCd = Math.max(0, en.fireCd - dt);

        const d = Math.hypot(active.x - en.x, active.y - en.y);
        if (!en.isBoss && d > 2400) {
          this.enemies.splice(i, 1);
          continue;
        }
        if (en.stunTimer > 0) continue;

        if (d < (en.isBoss ? 1200 : 880)) {
          en.angle = Math.atan2(active.y - en.y, active.x - en.x);
          const melee = en.kind === 'scrap_hound' || en.kind === 'saw_crawler' || en.kind === 'hydro_serpent';
          const desiredDist = en.isBoss ? 280 : melee ? 22 : en.isSea ? 260 : 230;
          const prevEx = en.x;
          const prevEy = en.y;
          if (d > desiredDist) {
            en.x += Math.cos(en.angle) * en.speed * dt;
            en.y += Math.sin(en.angle) * en.speed * dt;
          }
          if (en.isSea) {
            this.world.resolveBoatCollision(en);
          } else if (!en.isBoss) {
            this.world.resolveLandCollision(en, en.radius, this.structures, prevEx, prevEy);
          }

          if (melee && d < en.radius + 26 && en.fireCd <= 0) {
            en.fireCd = 0.88;
            this.damagePlayer(en.kind === 'saw_crawler' ? 18 : 13);
          } else if (!melee && d < (en.isBoss ? 860 : 620) && en.fireCd <= 0) {
            en.fireCd = en.isBoss ? 1.15 : en.kind === 'heavy_tank' ? 1.75 : 1.45;
            const shots = en.isBoss ? [-0.28, -0.14, 0, 0.14, 0.28] : [0];
            for (const sp of shots) {
              const a = en.angle + sp;
              this.projectiles.push({
                x: en.x + Math.cos(a) * (en.radius + 8),
                y: en.y + Math.sin(a) * (en.radius + 8),
                vx: Math.cos(a) * (en.isBoss ? 470 : 410),
                vy: Math.sin(a) * (en.isBoss ? 470 : 410),
                damage: en.isBoss ? 24 : en.kind === 'heavy_tank' ? 20 : 13,
                fromPlayer: false,
                color: '#ef4444',
                radius: en.isBoss ? 7 : 5,
                life: 1.9,
              });
            }
          }
        }
      }

      // ---- Update Projectiles ----
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        if (pr.life <= 0) { this.projectiles.splice(i, 1); continue; }

        if (pr.fromPlayer) {
          let hit = false;
          for (const en of this.enemies) {
            if (en.dead) continue;
            let hitEnemy = Math.hypot(pr.x - en.x, pr.y - en.y) < en.radius + pr.radius;
            // Allow shooting ANY trailing body segment of the giant Smelter-Worm Boss too!
            if (!hitEnemy && en.isBoss && en.kind === 'smelter_worm') {
              const ang = en.angle + Math.PI;
              for (let s = 1; s <= 7; s++) {
                const dist = s * 31;
                const wig = Math.sin(this.elapsed * 4.2 - s * 0.7) * 18;
                const sx = en.x + Math.cos(ang) * dist - Math.sin(ang) * wig;
                const sy = en.y + Math.sin(ang) * dist + Math.cos(ang) * wig;
                const rad = Math.max(17, 36 - s * 2.5);
                if (Math.hypot(pr.x - sx, pr.y - sy) < rad + pr.radius + 6) {
                  hitEnemy = true;
                  break;
                }
              }
            }
            if (hitEnemy) {
              this.damageEnemy(en, pr.damage);
              if (pr.isRocket) {
                this.audio.explosion();
                this.spawnBurst(pr.x, pr.y, '#f97316', 16);
                for (const splash of this.enemies) {
                  if (!splash.dead && splash !== en && Math.hypot(pr.x - splash.x, pr.y - splash.y) < 125) {
                    this.damageEnemy(splash, pr.damage * 0.55);
                  }
                }
              }
              hit = true;
              break;
            }
          }
          if (!hit) {
            const nearP = this.world.getPropsInBox(pr.x - 36, pr.y - 36, pr.x + 36, pr.y + 36);
            for (const p of nearP) {
              if (!p.alive) continue;
              if (Math.hypot(pr.x - p.x, pr.y - p.y) < p.radius + pr.radius) {
                p.hp -= pr.damage * 0.85;
                p.hitFlash = 0.1;
                this.spawnBurst(pr.x, pr.y, '#fb923c', 5);
                if (p.hp <= 0) this.destroyProp(p);
                hit = true;
                break;
              }
            }
          }
          if (hit) this.projectiles.splice(i, 1);
        } else {
          // Enemy fire blocked by Barricades or hits Player
          let blocked = false;
          for (const st of this.structures) {
            if (Math.hypot(pr.x - st.x, pr.y - st.y) < (st.radius || 20) + pr.radius) {
              st.hp -= pr.damage;
              this.spawnBurst(pr.x, pr.y, '#ef4444', 5);
              if (st.hp <= 0) this.structures = this.structures.filter((s) => s !== st);
              blocked = true;
              break;
            }
          }
          if (blocked) { this.projectiles.splice(i, 1); continue; }
          const hitR = this.mode === 'boat' ? 38 : this.mode === 'mech' ? 25 : 15;
          if (Math.hypot(pr.x - active.x, pr.y - active.y) < hitR + pr.radius) {
            this.damagePlayer(pr.damage);
            this.projectiles.splice(i, 1);
          }
        }
      }

      // ---- Update Particles ----
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Decay prop hit flashes
      const visProps = this.world.getPropsInBox(this.cam.x - 950, this.cam.y - 650, this.cam.x + 950, this.cam.y + 650);
      for (let i = 0; i < visProps.length; i++) {
        if (visProps[i].hitFlash > 0) visProps[i].hitFlash = Math.max(0, visProps[i].hitFlash - dt);
      }

      this.hudTimer += dt;
      if (this.hudTimer >= 0.2) {
        this.hudTimer = 0;
        this.updateHUD();
        this.drawMinimap();
      }
    }

    // ---- Main Canvas Render ----
    render() {
      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;
      const zoom = this.cam.zoom;
      const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
      const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;

      ctx.fillStyle = '#151e24';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
      ctx.scale(zoom, zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      const halfW = (w * 0.5) / zoom + 200;
      const halfH = (h * 0.5) / zoom + 200;
      const minX = this.cam.x - halfW, maxX = this.cam.x + halfW;
      const minY = this.cam.y - halfH, maxY = this.cam.y + halfH;

      // 1) Semi-Realistic Hillshaded Mega-Islands, Cracked Roads & Murky Rust-Sea Chunks
      R.drawTerrainChunks(ctx, this.chunkCache, this.cam.x, this.cam.y, w, h, zoom);

      // 2) Mech Armored Boot Footprints & Scorch Decals
      for (let i = 0; i < this.footprints.length; i++) {
        const fp = this.footprints[i];
        if (fp.x < minX || fp.x > maxX || fp.y < minY || fp.y > maxY) continue;
        ctx.save();
        ctx.translate(fp.x, fp.y);
        ctx.rotate(fp.angle);
        ctx.fillStyle = `rgba(18, 14, 10, ${(fp.life / 7.5) * 0.34})`;
        ctx.fillRect(-6, -3.5, 12, 7);
        ctx.restore();
      }
      for (const sc of this.scorchDecals) {
        if (sc.x < minX || sc.x > maxX || sc.y < minY || sc.y > maxY) continue;
        const g = ctx.createRadialGradient(sc.x, sc.y, 2, sc.x, sc.y, sc.r);
        g.addColorStop(0, 'rgba(10, 8, 6, 0.58)');
        g.addColorStop(1, 'rgba(10, 8, 6, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2); ctx.fill();
      }

      // 3) Home Bunker Pad & Steel Launching Jetty
      if (minX < 250 && maxX > -250 && minY < 250 && maxY > -250) {
        R.drawHomeBunker(ctx, this.elapsed);
      }
      const homeDock = this.world.islands[0] && this.world.islands[0].dock;
      if (homeDock && homeDock.x > minX - 120 && homeDock.x < maxX + 120 && homeDock.y > minY - 200 && homeDock.y < maxY + 200) {
        R.drawPier(ctx, homeDock);
      }

      // 4) Floating Sea Salvage Hulks, Relays, Crates & Repair-Bot Barges
      for (const wr of this.world.wrecks) {
        if (wr.x < minX || wr.x > maxX || wr.y < minY || wr.y > maxY) continue;
        R.drawWreck(ctx, wr, this.elapsed);
      }
      for (const cr of this.world.crates) {
        if (cr.x < minX || cr.x > maxX || cr.y < minY || cr.y > maxY) continue;
        R.drawCrate(ctx, cr, this.elapsed);
      }
      for (const rel of this.world.relays) {
        if (rel.x < minX || rel.x > maxX || rel.y < minY || rel.y > maxY) continue;
        R.drawRelay(ctx, rel, this.elapsed);
      }
      for (const tr of this.world.traders) {
        if (tr.x < minX || tr.x > maxX || tr.y < minY || tr.y > maxY) continue;
        R.drawTraderBot(ctx, tr, this.elapsed);
      }

      // 5) Wasteland Ruins & Structures
      const visProps = this.world.getPropsInBox(minX, minY, maxX, maxY);
      for (let i = 0; i < visProps.length; i++) R.drawProp(ctx, visProps[i], this.elapsed);
      for (const st of this.structures) {
        if (st.x < minX || st.x > maxX || st.y < minY || st.y > maxY) continue;
        R.drawStructure(ctx, st, this.elapsed, false);
      }

      // 6) Magnetic Salvage Pickups
      for (const pk of this.pickups) {
        if (pk.x < minX || pk.x > maxX || pk.y < minY || pk.y > maxY) continue;
        R.drawPickup(ctx, pk, this.elapsed);
      }

      // 7) Ghost Build Preview when on land & close to cursor
      if (this.mode !== 'boat' && !this.isModalOpen()) {
        const key = R.HOTBAR_KEYS[this.selectedSlot];
        const def = R.BUILD_DEFS[key];
        const active = this.getActivePos();
        if (def && !def.isCompanion && Math.hypot(this.mouse.wx - active.x, this.mouse.wy - active.y) < 340) {
          R.drawStructure(ctx, { type: key, x: this.mouse.wx, y: this.mouse.wy, radius: def.radius, angle: 0 }, this.elapsed, true);
        }
      }

      // 8) Armored Mech-Carrier Boat (VISIBLY renders your Fast-Running Mech on its Deck when mech.onBoat === true!)
      R.drawCarrierBoat(ctx, this.boat, this.mech, this.elapsed);

      // 9) Fast-Running Bipedal Mech (rendered on land whenever NOT docked on the Carrier Boat!)
      if (!this.mech.onBoat) {
        R.drawRunnerMech(ctx, this.mech, this.elapsed, false);
      }

      // 10) UNIT-07 Small Robot (when on foot!) & Companion Helper Bots
      if (this.mode === 'bot') {
        R.drawSmallBot(ctx, this.bot, this.elapsed);
      }
      for (const c of this.companions) R.drawCompanion(ctx, c, this.elapsed);

      // 11) Rogue Sea & Land War Machines + 4 Colossal Bosses
      for (const en of this.enemies) {
        if (en.x < minX - 130 || en.x > maxX + 130 || en.y < minY - 130 || en.y > maxY + 130) continue;
        R.drawWarMachine(ctx, en, this.elapsed);
        if (!en.isBoss && en.hp < en.maxHp) {
          const bw = en.radius * 2.1;
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 13, bw, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 13, bw * clamp(en.hp / en.maxHp, 0, 1), 5);
        }
      }

      // 12) EMP Stun Nova Rings
      for (const er of this.empRings) {
        const a = clamp(er.life / er.maxLife, 0, 1);
        ctx.strokeStyle = `rgba(56, 242, 255, ${a})`;
        ctx.lineWidth = 6 * a;
        ctx.beginPath(); ctx.arc(er.x, er.y, er.r, 0, Math.PI * 2); ctx.stroke();
      }

      // 13) Projectiles & Sparks
      for (const pr of this.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
        if (pr.isRocket) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // 14) Blowing Ash-Squall Streaks (Screen Space)
      if (this.stormStrength > 0.08 && this.gfxMode !== 'eco') {
        ctx.save();
        ctx.strokeStyle = `rgba(214, 168, 120, ${(this.stormStrength * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        const count = this.gfxMode === 'ultra' ? 44 : 24;
        for (let i = 0; i < count; i++) {
          const sx = ((i * 197 + this.elapsed * 920) % (w + 180)) - 90;
          const sy = ((i * 131 + this.elapsed * 290) % (h + 120)) - 60;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 56, sy - 16); ctx.stroke();
        }
        ctx.restore();
      }

      // 15) Desolate Smog / Sunset / Night + Dynamic Lights Overlay
      const dayPhase = this.dayTime / (CFG.DAY_LENGTH_SECONDS || 240);
      const lights = [];
      const toScreen = (wx, wy) => ({
        x: (wx - this.cam.x) * zoom + w * 0.5,
        y: (wy - this.cam.y) * zoom + h * 0.5,
      });
      const active = this.getActivePos();
      const pl = toScreen(active.x, active.y);
      lights.push({ x: pl.x, y: pl.y, r: (this.mode === 'boat' ? 270 : this.mode === 'mech' ? 240 : 180) * zoom, col: '254, 240, 138' });
      for (const st of this.structures) {
        if (st.type === 'repair_pylon') {
          const s = toScreen(st.x, st.y);
          lights.push({ x: s.x, y: s.y, r: 210 * zoom, col: '74, 222, 128' });
        }
      }
      R.drawAtmosphereOverlay(ctx, w, h, dayPhase, this.stormStrength, lights);
    }

    // ---- HUD Update (5 Hz) ----
    updateHUD() {
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const setBar = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = clamp(pct * 100, 0, 100) + '%'; };

      const active = this.getActivePos();
      const isl = this.world.getIslandAt(active.x, active.y);
      const reg = this.world.getRegionInfo(active.x, active.y);
      const activeRelays = this.world.relays.filter((r) => r.active).length;
      const bossesDead = this.world.bossZones.filter((b) => b.defeated).length;

      setTxt('fpsVal', `${this.measuredFps} FPS`);
      const modeLabel = this.mode === 'boat'
        ? (this.mech.onBoat ? 'CARRIER BOAT • MECH ON DECK' : 'CARRIER BOAT • MECH ASHORE')
        : this.mode === 'mech'
          ? `RUNNER MECH T${this.mech.tier} • ${this.companions.length} DRONES`
          : `UNIT-07 ON FOOT • ${this.companions.length} DRONES`;
      setTxt('modePill', modeLabel);

      setTxt('regionVal', isl ? isl.name : reg.name + ' (Open Sea)');
      setTxt('scrapVal', Math.floor(this.scrap));
      setTxt('alloyVal', Math.floor(this.alloy));
      setTxt('coresVal', Math.floor(this.cores));
      setTxt('chartPctVal', this.world.getExploredPercent() + '%');
      setTxt('relayVal', `${activeRelays} / ${this.world.relays.length}`);
      setTxt('bossVal', `${bossesDead} / ${this.world.bossZones.length}`);

      setBar('boatHpBar', this.boat.hp / this.boat.maxHp);
      setTxt('boatHpText', `${Math.ceil(this.boat.hp)}/${this.boat.maxHp}`);
      setBar('mechHpBar', this.mech.hp / this.mech.maxHp);
      setTxt('mechHpText', `${Math.ceil(this.mech.hp)}/${this.mech.maxHp}`);
      setBar('botHpBar', this.bot.hp / this.bot.maxHp);
      setTxt('botHpText', `${Math.ceil(this.bot.hp)}/${this.bot.maxHp}`);
      setBar('energyBar', this.bot.energy / this.bot.maxEnergy);
      setTxt('energyText', `${Math.round(this.bot.energy)}%`);

      // Context Interaction Prompt
      let prompt = '';
      if (this.mode === 'boat') {
        if (this.world.wrecks.some((w) => !w.claimed && Math.hypot(this.boat.x - w.x, this.boat.y - w.y) < 150)) {
          prompt = 'Press E — Salvage Floating Sea Hulk';
        } else if (this.world.traders.some((t) => Math.hypot(this.boat.x - t.x, this.boat.y - t.y) < 195)) {
          prompt = 'Press E — Dock with Repair-Bot Barge (Free Weld)';
        } else if (!this.mech.onBoat && Math.hypot(this.boat.x - this.mech.x, this.boat.y - this.mech.y) < 420) {
          prompt = 'Press R — Hoist Parked Mech onto Boat Deck  |  E — Deploy Ashore';
        } else if (this.findLandingSpotNearBoat()) {
          prompt = this.mech.onBoat
            ? 'Press E — Drop Ramp & Deploy Fast-Running Mech Ashore!'
            : 'Press E — Deploy UNIT-07 Ashore';
        }
      } else {
        if (this.world.crates.some((c) => !c.opened && Math.hypot(active.x - c.x, active.y - c.y) < 100)) {
          prompt = 'Press E — Crack Open Military Supply Crate';
        } else if (this.world.relays.some((r) => !r.active && Math.hypot(active.x - r.x, active.y - r.y) < 140)) {
          prompt = 'Press E — Activate Signal Relay (Unlock Fast-Travel!)';
        } else if (this.mode === 'mech' && Math.hypot(this.mech.x - this.boat.x, this.mech.y - this.boat.y) < 320) {
          prompt = 'Press E — Load Fast-Running Mech ONTO Carrier Boat Deck!  |  R — Exit to UNIT-07';
        } else if (this.mode === 'bot' && !this.mech.onBoat && Math.hypot(this.bot.x - this.mech.x, this.bot.y - this.mech.y) < 165) {
          prompt = 'Press E — Pilot Fast-Running Mech';
        } else if (this.mode === 'bot' && Math.hypot(this.bot.x - this.boat.x, this.bot.y - this.boat.y) < 290) {
          prompt = 'Press E — Board Carrier Boat (Auto-Hoists Nearby Mech!)';
        }
      }

      const pEl = document.getElementById('interactPrompt');
      if (pEl) {
        pEl.textContent = prompt;
        pEl.style.display = prompt ? 'block' : 'none';
      }

      // Boss Health Bar (shows live exact HP so every hit is clearly visible!)
      const boss = this.enemies.find((e) => e.isBoss && Math.hypot(e.x - active.x, e.y - active.y) < 1350);
      const bWrap = document.getElementById('bossBarWrap');
      if (bWrap) {
        if (boss) {
          bWrap.style.display = 'block';
          setTxt('bossName', `${boss.name}  —  ${Math.max(0, Math.ceil(boss.hp))} / ${Math.ceil(boss.maxHp)} HP`);
          setBar('bossHpFill', boss.hp / boss.maxHp);
        } else {
          bWrap.style.display = 'none';
        }
      }
    }

    // ---- Minimap (Rust-Sea + 18 Massive Wasteland Islands + Boat & Mech markers!) ----
    drawMinimap() {
      const ctx = this.miniCtx;
      const size = this.miniCanvas.width;
      const half = size * 0.5;
      const span = 5400;
      const active = this.getActivePos();

      ctx.fillStyle = '#111a21';
      ctx.fillRect(0, 0, size, size);

      const toM = (wx, wy) => [half + ((wx - active.x) / span) * half, half + ((wy - active.y) / span) * half];

      // 18 Massive Wasteland Islands
      for (const isl of this.world.islands) {
        const [mx, my] = toM(isl.x, isl.y);
        const mr = Math.max(4, (isl.r / span) * half);
        if (mx < -mr || mx > size + mr || my < -mr || my > size + mr) continue;
        const reg = global.RustseaWorld.REGIONS[isl.regionId];
        ctx.fillStyle = reg ? `rgb(${reg.soil[0]}, ${reg.soil[1]}, ${reg.soil[2]})` : '#785a44';
        ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Floating Hulks
      ctx.fillStyle = '#fbbf24';
      for (const wr of this.world.wrecks) {
        if (wr.claimed) continue;
        const [mx, my] = toM(wr.x, wr.y);
        if (mx < 0 || mx > size || my < 0 || my > size) continue;
        ctx.fillRect(mx - 2, my - 2, 4, 4);
      }

      // Signal Relays
      for (const rel of this.world.relays) {
        const [mx, my] = toM(rel.x, rel.y);
        if (mx < -6 || mx > size + 6 || my < -6 || my > size + 6) continue;
        ctx.fillStyle = rel.active ? '#38f2ff' : '#ef4444';
        ctx.beginPath(); ctx.arc(mx, my, 3.8, 0, Math.PI * 2); ctx.fill();
      }

      // Colossal Bosses
      for (const bz of this.world.bossZones) {
        if (bz.defeated) continue;
        const [mx, my] = toM(bz.x, bz.y);
        if (mx < -8 || mx > size + 8 || my < -8 || my > size + 8) continue;
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, Math.PI * 2); ctx.stroke();
      }

      // Carrier Boat marker (cyan diamond) & Parked Mech marker (orange square)
      const [bx, by] = toM(this.boat.x, this.boat.y);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(bx - 3.5, by - 3.5, 7, 7);
      if (!this.mech.onBoat && this.mode !== 'mech') {
        const [rx, ry] = toM(this.mech.x, this.mech.y);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(rx - 3, ry - 3, 6, 6);
      }

      // Enemies
      ctx.fillStyle = '#f87171';
      for (const en of this.enemies) {
        const [mx, my] = toM(en.x, en.y);
        if (mx < 0 || mx > size || my < 0 || my > size) continue;
        ctx.beginPath(); ctx.arc(mx, my, en.isBoss ? 4.5 : 2.3, 0, Math.PI * 2); ctx.fill();
      }

      // Player center marker
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(half, half, 4, 0, Math.PI * 2); ctx.fill();
    }

    // ---- Full 24,000 × 24,000 Rust-Sea & Mega-Island Satellite Chart (M / Tab) ----
    drawWorldChart() {
      const ctx = this.chartCtx;
      const size = this.chartCanvas.width;
      const toC = (wx, wy) => [((wx / WORLD_SIZE) + 0.5) * size, ((wy / WORLD_SIZE) + 0.5) * size];

      ctx.fillStyle = '#0e171f';
      ctx.fillRect(0, 0, size, size);

      // Subtle satellite grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const p = (i / 8) * size;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
      }

      // Render all 18 Massive Wasteland Mega-Islands!
      for (const isl of this.world.islands) {
        const [cx, cy] = toC(isl.x, isl.y);
        const rad = Math.max(8, (isl.r / WORLD_SIZE) * size);
        const reg = global.RustseaWorld.REGIONS[isl.regionId];
        ctx.fillStyle = isl.discovered && reg ? `rgb(${reg.soil[0]}, ${reg.soil[1]}, ${reg.soil[2]})` : 'rgba(56, 66, 76, 0.55)';
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isl.discovered ? 'rgba(251, 146, 60, 0.7)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (isl.discovered) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 9.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(isl.name, cx, cy - rad - 4);
        }
      }

      // Clickable Signal Relays
      for (const rel of this.world.relays) {
        const [rx, ry] = toC(rel.x, rel.y);
        ctx.fillStyle = rel.active ? '#38f2ff' : '#ef4444';
        ctx.beginPath(); ctx.arc(rx, ry, rel.active ? 6.5 : 4.5, 0, Math.PI * 2); ctx.fill();
        if (rel.active) {
          ctx.strokeStyle = 'rgba(56, 242, 255, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(rx, ry, 11, 0, Math.PI * 2); ctx.stroke();
        }
      }

      // 4 Colossal Boss War Machines
      for (const bz of this.world.bossZones) {
        const [bx, by] = toC(bz.x, bz.y);
        ctx.strokeStyle = bz.defeated ? '#4ade80' : '#ef4444';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = bz.defeated ? '#86efac' : '#fca5a5';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(bz.defeated ? 'SCRAPPED' : bz.name.split(' ')[0], bx, by + 20);
      }

      // Boat + Mech + Player live markers
      const [bx, by] = toC(this.boat.x, this.boat.y);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(bx - 4, by - 4, 8, 8);
      if (!this.mech.onBoat) {
        const [mx, my] = toC(this.mech.x, this.mech.y);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(mx - 4, my - 4, 8, 8);
      }
      const active = this.getActivePos();
      const [px, py] = toC(active.x, active.y);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
    }

    // ---- Save & Load ----
    saveGame() {
      try {
        const data = {
          scrap: this.scrap,
          alloy: this.alloy,
          cores: this.cores,
          weaponLevel: this.weaponLevel,
          scannerLevel: this.scannerLevel,
          kills: this.kills,
          mode: this.mode,
          bot: { x: this.bot.x, y: this.bot.y, hp: this.bot.hp, energy: this.bot.energy },
          mech: { x: this.mech.x, y: this.mech.y, tier: this.mech.tier, hp: this.mech.hp, maxHp: this.mech.maxHp, onBoat: this.mech.onBoat },
          boat: { x: this.boat.x, y: this.boat.y, angle: this.boat.angle, tier: this.boat.tier, hp: this.boat.hp, maxHp: this.boat.maxHp },
          structures: this.structures,
          companions: this.companions,
          activeRelays: this.world.relays.filter((r) => r.active).map((r) => r.id),
          openedCrates: this.world.crates.filter((c) => c.opened).map((c) => c.id),
          claimedWrecks: this.world.wrecks.filter((w) => w.claimed).map((w) => w.id),
          defeatedBosses: this.world.bossZones.filter((b) => b.defeated).map((b) => b.id),
          discoveredIslands: this.world.islands.filter((i) => i.discovered).map((i) => i.id),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      } catch (_) {}
    }

    loadGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (!d || typeof d.scrap !== 'number') return;
        this.scrap = d.scrap;
        this.alloy = d.alloy || 80;
        this.cores = d.cores || 35;
        this.weaponLevel = d.weaponLevel || 1;
        this.scannerLevel = d.scannerLevel || 1;
        this.kills = d.kills || 0;
        this.mode = d.mode || 'bot';
        if (d.bot) Object.assign(this.bot, d.bot);
        if (d.mech) Object.assign(this.mech, d.mech);
        if (d.boat) Object.assign(this.boat, d.boat);
        if (Array.isArray(d.structures)) this.structures = d.structures;
        if (Array.isArray(d.companions)) this.companions = d.companions;
        if (Array.isArray(d.activeRelays)) {
          const s = new Set(d.activeRelays);
          this.world.relays.forEach((r) => { if (s.has(r.id)) r.active = true; });
        }
        if (Array.isArray(d.openedCrates)) {
          const s = new Set(d.openedCrates);
          this.world.crates.forEach((c) => { if (s.has(c.id)) c.opened = true; });
        }
        if (Array.isArray(d.claimedWrecks)) {
          const s = new Set(d.claimedWrecks);
          this.world.wrecks.forEach((w) => { if (s.has(w.id)) w.claimed = true; });
        }
        if (Array.isArray(d.defeatedBosses)) {
          const s = new Set(d.defeatedBosses);
          this.world.bossZones.forEach((b) => { if (s.has(b.id)) b.defeated = true; });
        }
        if (Array.isArray(d.discoveredIslands)) {
          const s = new Set(d.discoveredIslands);
          this.world.islands.forEach((i) => { if (s.has(i.id)) i.discovered = true; });
        }
        const active = this.getActivePos();
        this.cam.x = active.x;
        this.cam.y = active.y;
      } catch (_) {}
    }

    // ---- Cool Laptop Real-Sleep Frame Loop ----
    scheduleNextFrame() {
      const interval = Math.max(14, Math.round(1000 / Math.max(15, this.targetFps)));
      setTimeout(() => {
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.004, (now - this.lastFrameTs) / 1000));
        this.lastFrameTs = now;

        this.fpsCount++;
        this.fpsAccum += dt;
        if (this.fpsAccum >= 0.6) {
          this.measuredFps = Math.round(this.fpsCount / this.fpsAccum);
          this.fpsCount = 0;
          this.fpsAccum = 0;
        }

        if (!this.paused && !this.isModalOpen()) {
          this.update(dt);
        }
        this.render();
        this.scheduleNextFrame();
      }, interval);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.rustseaGame = new RustseaGame();
  });
})(window);
