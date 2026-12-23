// Sundrift Odyssey — Giant 24,000 x 24,000 Seamless 2D Sailing, Island Exploration, Building & Boss Loop
(function (global) {
  'use strict';

  const CFG = global.SUNDRIFT_CONFIG || {};
  const { WORLD_SIZE, HALF_WORLD, SundriftWorld } = global.SundriftWorld;
  const R = global.SundriftRenderer;
  const { SeaAudio } = global.SundriftAudio;

  const SAVE_KEY = 'bigham_sundrift_odyssey_v1';

  const SHIP_TIERS = [
    { tier: 1, name: 'Coastal Sloop', maxHp: 280, speed: 295, shots: 1, gold: 0, timber: 0, stone: 0 },
    { tier: 2, name: 'Explorer Brigantine', maxHp: 440, speed: 355, shots: 2, gold: 220, timber: 55, stone: 0 },
    { tier: 3, name: 'Royal Frigate', maxHp: 640, speed: 415, shots: 3, gold: 520, timber: 110, stone: 40 },
    { tier: 4, name: 'Sun-Galleon Flagship', maxHp: 920, speed: 485, shots: 4, gold: 980, timber: 180, stone: 80 },
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  class SundriftGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.miniCanvas = document.getElementById('minimapCanvas');
      this.miniCtx = this.miniCanvas.getContext('2d');
      this.chartCanvas = document.getElementById('worldChartCanvas');
      this.chartCtx = this.chartCanvas.getContext('2d');
      this.audio = new SeaAudio();

      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.gfxMode = CFG.DEFAULT_GFX_MODE || 'balanced';
      this.paused = false;
      this.selectedSlot = 0;

      this.keys = Object.create(null);
      this.mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, wx: 0, wy: 0, left: false };

      this.elapsed = 0;
      this.dayTime = 45; // Start in crisp bright morning sunshine!
      this.windAngle = -0.45;
      this.windTimer = 25;
      this.hudTimer = 0;
      this.fpsCount = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.toastTimer = 0;
      this.seaSpawnTimer = 4.0;
      this.wakeTimer = 0;
      this.camShake = 0;

      this.initNewVoyage();
      this.loadGame();
      this.buildHotbar();
      this.bindUI();
      this.bindInput();
      this.resize();
      this.updateHUD();
      this.drawMinimap();

      this.toast('Welcome to Sundrift Odyssey! Walk to the dock & press E to board your Sloop and sail a GIANT 24,000×24,000 world!', 6.0);
      this.lastFrameTs = performance.now();
      this.scheduleNextFrame();
    }

    initNewVoyage() {
      this.world = new SundriftWorld(8842);
      this.chunkCache = new R.ChunkCache(this.world);

      this.gold = CFG.STARTING_GOLD || 140;
      this.timber = CFG.STARTING_TIMBER || 60;
      this.stone = CFG.STARTING_STONE || 30;
      this.weaponLevel = 1;
      this.spyglassLevel = 1;
      this.kills = 0;
      this.chestsOpened = 0;

      this.hero = {
        x: 0,
        y: 440,
        hp: CFG.HERO_MAX_HP || 140,
        maxHp: CFG.HERO_MAX_HP || 140,
        aimAngle: Math.PI * 0.5,
        walkPhase: 0,
        moving: false,
        slashTimer: 0,
        attackCd: 0,
        bowCd: 0,
        dashCd: 0,
        dashVx: 0,
        dashVy: 0,
        inShip: false,
      };

      this.ship = {
        x: 0,
        y: 655,
        vx: 0,
        vy: 0,
        angle: Math.PI * 0.5,
        tier: 1,
        hp: SHIP_TIERS[0].maxHp,
        maxHp: SHIP_TIERS[0].maxHp,
        fireCd: 0,
        mortarCd: 0,
        boostCd: 0,
      };

      this.cam = { x: 0, y: 460, zoom: 0.92 };
      this.structures = [
        { id: 'st_home_fire', type: 'campfire', x: -85, y: 310, hp: 140, maxHp: 140, radius: 18, angle: 0, cd: 0 },
      ];
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.wakes = [];
      this.nextId = 1;
    }

    getRevealRadius() {
      return (this.hero.inShip ? 1280 : 880) + (this.spyglassLevel - 1) * 320;
    }

    getActivePos() {
      return this.hero.inShip ? this.ship : this.hero;
    }

    // ---- UI & Event Bindings ----
    buildHotbar() {
      const bar = document.getElementById('hotbar');
      if (!bar) return;
      bar.innerHTML = '';
      R.HOTBAR_KEYS.forEach((key, i) => {
        const def = R.BUILD_DEFS[key];
        const btn = document.createElement('button');
        btn.className = 'slot-btn' + (i === this.selectedSlot ? ' active' : '');
        const costs = [];
        if (def.timber) costs.push(def.timber + 'W');
        if (def.stone) costs.push(def.stone + 'S');
        if (def.gold) costs.push(def.gold + 'G');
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
      bind('shipyardBtn', () => this.toggleShipyardModal());
      bind('closeShipyardBtn', () => this.toggleShipyardModal(false));
      bind('helpBtn', () => this.toggleHelpModal());
      bind('closeHelpBtn', () => this.toggleHelpModal(false));
      bind('saveBtn', () => {
        this.saveGame();
        this.toast('Voyage Saved!', 2.2);
      });
      bind('resetBtn', () => {
        if (confirm('Start a brand-new voyage across the 24,000×24,000 sea?')) {
          localStorage.removeItem(SAVE_KEY);
          this.initNewVoyage();
          this.toast('Fresh voyage launched from Port Haven!', 2.5);
        }
      });

      // Clicking a lit Lighthouse on the Full-World Sea Chart fast-travels you + your ship there!
      this.chartCanvas.addEventListener('click', (e) => {
        const rect = this.chartCanvas.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * this.chartCanvas.width;
        const py = ((e.clientY - rect.top) / rect.height) * this.chartCanvas.height;
        const wx = ((px / this.chartCanvas.width) - 0.5) * WORLD_SIZE;
        const wy = ((py / this.chartCanvas.height) - 0.5) * WORLD_SIZE;

        for (const lh of this.world.lighthouses) {
          if (!lh.lit) continue;
          if (Math.hypot(wx - lh.x, wy - lh.y) < 950) {
            this.ship.x = lh.dockX;
            this.ship.y = lh.dockY;
            this.ship.vx = 0;
            this.ship.vy = 0;
            this.hero.inShip = true;
            this.hero.x = lh.dockX;
            this.hero.y = lh.dockY;
            this.cam.x = lh.dockX;
            this.cam.y = lh.dockY;
            this.audio.sail();
            this.toggleChartModal(false);
            this.toast(`Fast-traveled to ${lh.name}!`, 2.8);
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
          this.toggleShipyardModal(false);
          this.toggleHelpModal(false);
          return;
        }
        if (k === 'p') { this.togglePause(); return; }
        if (k === 'm' || code === 'Tab') { e.preventDefault(); this.toggleChartModal(); return; }
        if (k === 'b') { this.toggleShipyardModal(); return; }
        if (k === 'i' || k === 'h') { this.toggleHelpModal(); return; }
        if (this.paused || this.isModalOpen()) return;

        if (k >= '1' && k <= '5') {
          this.selectSlot(parseInt(k, 10) - 1);
        } else if (k === 'e') {
          this.interact();
        } else if (k === ' ') {
          if (!e.repeat) this.triggerDashOrGust();
        } else if (k === 'q') {
          this.fireSpecial();
        } else if (k === 'f') {
          this.tryBuildAtCursor();
        } else if (k === 'x' || code === 'Delete' || code === 'Backspace') {
          this.trySalvageAtCursor();
        } else if (code === 'Equal' || code === 'NumpadAdd') {
          this.cam.zoom = clamp(this.cam.zoom + 0.12, 0.52, 1.45);
        } else if (code === 'Minus' || code === 'NumpadSubtract') {
          this.cam.zoom = clamp(this.cam.zoom - 0.12, 0.52, 1.45);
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
          e.preventDefault();
          this.tryBuildAtCursor();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.left = false;
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('wheel', (e) => {
        if (this.isModalOpen()) return;
        e.preventDefault();
        this.cam.zoom = clamp(this.cam.zoom - Math.sign(e.deltaY) * 0.08, 0.50, 1.45);
      }, { passive: false });
    }

    isModalOpen() {
      for (const id of ['chartModal', 'shipyardModal', 'helpModal']) {
        const el = document.getElementById(id);
        if (el && el.style.display === 'flex') return true;
      }
      return false;
    }

    togglePause() {
      this.paused = !this.paused;
      this.updatePauseBtn();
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
      if (open) this.drawWorldChart();
    }

    toggleShipyardModal(force) {
      const el = document.getElementById('shipyardModal');
      if (!el) return;
      const open = force !== undefined ? force : el.style.display !== 'flex';
      el.style.display = open ? 'flex' : 'none';
      if (open) this.renderShipyardUI();
    }

    toggleHelpModal(force) {
      const el = document.getElementById('helpModal');
      if (!el) return;
      const open = force !== undefined ? force : el.style.display !== 'flex';
      el.style.display = open ? 'flex' : 'none';
    }

    toast(msg, dur = 2.8) {
      const el = document.getElementById('toastBox');
      if (!el) return;
      el.textContent = msg;
      el.style.opacity = '1';
      this.toastTimer = dur;
    }

    resize() {
      const dpr = this.gfxMode === 'ultra' ? Math.min(window.devicePixelRatio || 1, 1.5) : (this.gfxMode === 'eco' ? 0.78 : 1.0);
      this.canvas.width = Math.max(320, Math.floor(window.innerWidth * dpr));
      this.canvas.height = Math.max(240, Math.floor(window.innerHeight * dpr));
      this.renderScale = dpr;
    }

    // ---- Shipyard & Upgrades UI (B) ----
    renderShipyardUI() {
      const body = document.getElementById('shipyardBody');
      if (!body) return;
      const curShip = SHIP_TIERS[this.ship.tier - 1];
      const nextShip = SHIP_TIERS[this.ship.tier] || null;
      const repairCost = Math.max(0, Math.round((this.ship.maxHp - this.ship.hp) * 0.12));
      const wepCost = 85 * this.weaponLevel;
      const spyCost = 110 * this.spyglassLevel;

      body.innerHTML = `
        <div class="up-card">
          <div>
            <h3>Current Ship: ${curShip.name} (Tier ${curShip.tier}/4)</h3>
            <p>Hull: ${Math.round(this.ship.hp)}/${this.ship.maxHp} • Speed: ${curShip.speed} • Broadside Cannons: ${curShip.shots}× per volley</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btnRepairShip" class="naut-btn" ${repairCost <= 0 ? 'disabled' : ''}>
              ${repairCost > 0 ? `Repair Hull (${repairCost}G)` : 'Hull Full'}
            </button>
            ${nextShip ? `<button id="btnUpgradeShip" class="naut-btn gold">Upgrade → ${nextShip.name} (${nextShip.gold}G, ${nextShip.timber}W${nextShip.stone ? ', ' + nextShip.stone + 'S' : ''})</button>` : '<span class="max-tag">FLAGSHIP MAXED!</span>'}
          </div>
        </div>
        <div class="up-card">
          <div>
            <h3>Sunblade &amp; Star-Bow (Lv.${this.weaponLevel}/5)</h3>
            <p>Boosts melee Cutlass slash, Star-Bow arrows &amp; Cannon damage by +25% per level.</p>
          </div>
          ${this.weaponLevel < 5 ? `<button id="btnUpgradeWep" class="naut-btn gold">Upgrade Weapons (${wepCost}G)</button>` : '<span class="max-tag">MAX LEVEL</span>'}
        </div>
        <div class="up-card">
          <div>
            <h3>Cartographer's Spyglass (Lv.${this.spyglassLevel}/4)</h3>
            <p>Expands your Sea Chart discovery radius across the giant 24,000×24,000 world!</p>
          </div>
          ${this.spyglassLevel < 4 ? `<button id="btnUpgradeSpy" class="naut-btn gold">Upgrade Spyglass (${spyCost}G)</button>` : '<span class="max-tag">MAX LEVEL</span>'}
        </div>
      `;

      const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bind('btnRepairShip', () => {
        if (this.gold < repairCost) { this.toast(`Need ${repairCost} Gold to repair hull.`, 2.0); return; }
        this.gold -= repairCost;
        this.ship.hp = this.ship.maxHp;
        this.hero.hp = this.hero.maxHp;
        this.audio.build();
        this.renderShipyardUI();
        this.updateHUD();
        this.toast('Ship hull repaired & crew restored!', 2.2);
      });
      bind('btnUpgradeShip', () => {
        if (!nextShip) return;
        if (this.gold < nextShip.gold || this.timber < nextShip.timber || this.stone < nextShip.stone) {
          this.toast(`Need ${nextShip.gold}G, ${nextShip.timber} Timber${nextShip.stone ? ', ' + nextShip.stone + ' Stone' : ''}!`, 2.4);
          return;
        }
        this.gold -= nextShip.gold;
        this.timber -= nextShip.timber;
        this.stone -= nextShip.stone;
        this.ship.tier = nextShip.tier;
        this.ship.maxHp = nextShip.maxHp;
        this.ship.hp = nextShip.maxHp;
        this.audio.lighthouse();
        this.spawnBurst(this.ship.x, this.ship.y, '#fde047', 24, 160);
        this.renderShipyardUI();
        this.updateHUD();
        this.toast(`Built the ${nextShip.name}!`, 3.4);
      });
      bind('btnUpgradeWep', () => {
        if (this.gold < wepCost) { this.toast(`Need ${wepCost} Gold!`, 2.0); return; }
        this.gold -= wepCost;
        this.weaponLevel++;
        this.audio.coin();
        this.renderShipyardUI();
        this.updateHUD();
        this.toast(`Weapons upgraded to Level ${this.weaponLevel}!`, 2.2);
      });
      bind('btnUpgradeSpy', () => {
        if (this.gold < spyCost) { this.toast(`Need ${spyCost} Gold!`, 2.0); return; }
        this.gold -= spyCost;
        this.spyglassLevel++;
        this.audio.coin();
        const p = this.getActivePos();
        this.world.revealArea(p.x, p.y, this.getRevealRadius());
        this.renderShipyardUI();
        this.updateHUD();
        this.toast(`Spyglass upgraded to Level ${this.spyglassLevel}!`, 2.2);
      });
    }

    // ---- Contextual Interaction (E): Board/Anchor Ship, Chests, Lighthouses, Shipwrecks, Merchants ----
    interact() {
      if (this.hero.inShip) {
        // 1. Salvage nearby Sunken Shipwreck!
        for (const wr of this.world.shipwrecks) {
          if (!wr.claimed && Math.hypot(this.ship.x - wr.x, this.ship.y - wr.y) < 130) {
            wr.claimed = true;
            this.gold += wr.gold;
            this.timber += wr.timber;
            this.audio.coin();
            this.spawnBurst(wr.x, wr.y, '#fbbf24', 18, 120);
            this.toast(`Salvaged Shipwreck! +${wr.gold} Gold, +${wr.timber} Timber`, 2.8);
            this.updateHUD();
            return;
          }
        }
        // 2. Trade / Free Repair at Friendly Sea Merchant Barge!
        for (const m of this.world.merchants) {
          if (Math.hypot(this.ship.x - m.x, this.ship.y - m.y) < 150) {
            this.ship.hp = this.ship.maxHp;
            this.hero.hp = this.hero.maxHp;
            this.audio.coin();
            this.toggleShipyardModal(true);
            this.toast(`${m.name} patched your hull for free! Browse upgrades anytime.`, 3.0);
            return;
          }
        }
        // 3. Drop Anchor & Step Ashore onto nearest island beach!
        let bestSpot = null;
        let bestD = 260;
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          for (let dist = 55; dist <= 220; dist += 35) {
            const tx = this.ship.x + Math.cos(ang) * dist;
            const ty = this.ship.y + Math.sin(ang) * dist;
            if (this.world.getElevation(tx, ty) >= 0.02 && dist < bestD) {
              bestD = dist;
              bestSpot = { x: tx, y: ty };
              break;
            }
          }
        }
        if (bestSpot) {
          this.hero.inShip = false;
          this.hero.x = bestSpot.x;
          this.hero.y = bestSpot.y;
          this.ship.vx *= 0.15;
          this.ship.vy *= 0.15;
          this.audio.splash();
          this.toast('Anchored! Exploring on foot (Press E near your ship to set sail again).', 2.6);
          this.updateHUD();
          return;
        }
        this.toast('Sail closer to an island beach or shipwreck and press E!', 2.2);
        return;
      }

      // On Foot Interactions:
      // 1. Ignite Ancient Lighthouse!
      for (const lh of this.world.lighthouses) {
        if (Math.hypot(this.hero.x - lh.x, this.hero.y - lh.y) < 120) {
          if (!lh.lit) {
            lh.lit = true;
            this.gold += lh.rewardGold;
            this.world.revealArea(lh.x, lh.y, 3400);
            this.audio.lighthouse();
            this.spawnBurst(lh.x, lh.y - 60, '#fef08a', 32, 220);
            this.saveGame();
            this.toast(`IGNITED ${lh.name}! +${lh.rewardGold} Gold & Fast-Travel Unlocked on Sea Chart (M)!`, 4.5);
            this.updateHUD();
            return;
          } else {
            this.toggleChartModal(true);
            return;
          }
        }
      }

      // 2. Open Treasure Chest!
      const isl = this.world.getIslandAt(this.hero.x, this.hero.y);
      if (isl) {
        for (const ch of isl.chests) {
          if (!ch.opened && Math.hypot(this.hero.x - ch.x, this.hero.y - ch.y) < 75) {
            ch.opened = true;
            this.chestsOpened++;
            this.gold += ch.gold;
            this.timber += ch.timber;
            this.stone += ch.stone;
            this.audio.coin();
            this.spawnBurst(ch.x, ch.y, '#fde047', 18, 120);
            this.toast(`Treasure Chest! +${ch.gold}G, +${ch.timber} Timber, +${ch.stone} Stone`, 2.8);
            this.updateHUD();
            return;
          }
        }
      }

      // 3. Board Your Moored Ship!
      if (Math.hypot(this.hero.x - this.ship.x, this.hero.y - this.ship.y) < 250) {
        this.hero.inShip = true;
        this.audio.sail();
        this.toast('Sails raised! Use WASD / Arrows to sail, Left-Click for Cannons, M for Giant Sea Chart.', 3.2);
        this.updateHUD();
        return;
      }

      this.toast('Walk near your Ship, a Chest, or a Lighthouse and press E!', 2.2);
    }

    // ---- Combat, Harvesting & Island Building ----
    triggerDashOrGust() {
      if (this.hero.inShip) {
        if (this.ship.boostCd > 0) return;
        this.ship.boostCd = 2.6;
        this.ship.vx += Math.cos(this.ship.angle) * 260;
        this.ship.vy += Math.sin(this.ship.angle) * 260;
        this.audio.sail();
        this.spawnBurst(this.ship.x, this.ship.y, '#e0f2fe', 12, 110);
        return;
      }
      if (this.hero.dashCd > 0) return;
      this.hero.dashCd = 1.1;
      this.hero.dashVx = Math.cos(this.hero.aimAngle) * 520;
      this.hero.dashVy = Math.sin(this.hero.aimAngle) * 520;
      this.audio.sword();
      this.spawnBurst(this.hero.x, this.hero.y, '#fde68a', 8, 90);
    }

    firePrimary() {
      const dmgMult = 1 + (this.weaponLevel - 1) * 0.25;
      if (this.hero.inShip) {
        if (this.ship.fireCd > 0) return;
        const spec = SHIP_TIERS[this.ship.tier - 1];
        this.ship.fireCd = 0.42;
        this.audio.cannon();
        this.camShake = Math.max(this.camShake, 4);
        const aimA = Math.atan2(this.mouse.wy - this.ship.y, this.mouse.wx - this.ship.x);
        const dmg = (CFG.CANNON_BASE_DAMAGE || 32) * dmgMult;
        for (let i = 0; i < spec.shots; i++) {
          const spread = spec.shots === 1 ? 0 : ((i / (spec.shots - 1)) - 0.5) * 0.22;
          const a = aimA + spread;
          this.projectiles.push({
            x: this.ship.x + Math.cos(a) * 28,
            y: this.ship.y + Math.sin(a) * 28,
            vx: Math.cos(a) * 680,
            vy: Math.sin(a) * 680,
            team: 'player',
            damage: dmg,
            radius: 7,
            color: '#1e293b',
            life: 1.35,
            splash: 24,
          });
        }
        this.spawnBurst(this.ship.x + Math.cos(aimA) * 28, this.ship.y + Math.sin(aimA) * 28, '#e2e8f0', 8, 95);
        return;
      }

      // On Foot: Sunblade Cutlass Slash (hits enemies AND harvests trees/rocks/crystals!)
      if (this.hero.attackCd > 0) return;
      this.hero.attackCd = 0.28;
      this.hero.slashTimer = 0.22;
      this.audio.sword();
      const dmg = 26 * dmgMult;
      const sx = this.hero.x + Math.cos(this.hero.aimAngle) * 32;
      const sy = this.hero.y + Math.sin(this.hero.aimAngle) * 32;

      for (const en of this.enemies) {
        if (!en._dead && Math.hypot(en.x - sx, en.y - sy) < en.radius + 42) {
          this.damageEnemy(en, dmg);
        }
      }
      const isl = this.world.getIslandAt(this.hero.x, this.hero.y);
      if (isl) {
        for (const p of isl.props) {
          if (p.alive && Math.hypot(p.x - sx, p.y - sy) < p.radius + 36) {
            p.hp -= dmg;
            p.hitFlash = 0.14;
            this.audio.harvest();
            this.spawnBurst(p.x, p.y, p.kind === 'crystal' ? '#38f2ff' : p.kind === 'rock' ? '#94a3b8' : '#a16207', 6, 80);
            if (p.hp <= 0) {
              p.alive = false;
              if (p.kind === 'tree') { this.timber += 8; this.toast('+8 Timber', 1.2); }
              else if (p.kind === 'rock') { this.stone += 7; this.toast('+7 Stone', 1.2); }
              else { this.gold += 35; this.audio.coin(); this.toast('+35 Gold (Starlight Crystal!)', 1.6); }
            }
          }
        }
      }
    }

    fireSpecial() {
      const dmgMult = 1 + (this.weaponLevel - 1) * 0.25;
      if (this.hero.inShip) {
        if (this.ship.mortarCd > 0) {
          this.toast(`Storm-Mortar reloading (${this.ship.mortarCd.toFixed(1)}s)`, 1.2);
          return;
        }
        this.ship.mortarCd = 4.5;
        this.audio.mortar();
        const aimA = Math.atan2(this.mouse.wy - this.ship.y, this.mouse.wx - this.ship.x);
        for (let i = -2; i <= 2; i++) {
          const a = aimA + i * 0.14;
          this.projectiles.push({
            x: this.ship.x + Math.cos(a) * 24,
            y: this.ship.y + Math.sin(a) * 24,
            vx: Math.cos(a) * 540,
            vy: Math.sin(a) * 540,
            team: 'player',
            damage: 54 * dmgMult,
            radius: 10,
            color: '#f97316',
            life: 1.5,
            splash: 65,
          });
        }
        return;
      }

      // On Foot: Star-Bow Piercing Shot!
      if (this.hero.bowCd > 0) return;
      this.hero.bowCd = 0.75;
      this.audio.bow();
      const a = this.hero.aimAngle;
      this.projectiles.push({
        x: this.hero.x + Math.cos(a) * 18,
        y: this.hero.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 760,
        vy: Math.sin(a) * 760,
        team: 'player',
        damage: 42 * dmgMult,
        radius: 5,
        color: '#fef08a',
        life: 0.95,
        splash: 0,
      });
    }

    tryBuildAtCursor() {
      if (this.hero.inShip) {
        this.toast('Step ashore on any island (E) to build structures!', 2.0);
        return;
      }
      const key = R.HOTBAR_KEYS[this.selectedSlot];
      const def = R.BUILD_DEFS[key];
      if (!def) return;
      const bx = this.mouse.wx;
      const by = this.mouse.wy;
      if (Math.hypot(bx - this.hero.x, by - this.hero.y) > 360) {
        this.toast('Move closer to build there!', 1.6);
        return;
      }
      if (this.world.getElevation(bx, by) < 0.04) {
        this.toast('Must build on solid island land!', 1.8);
        return;
      }
      if (this.timber < def.timber || this.stone < def.stone || this.gold < def.gold) {
        this.toast(`Need ${def.timber}W ${def.stone}S ${def.gold}G for ${def.name}!`, 2.0);
        return;
      }
      this.timber -= def.timber;
      this.stone -= def.stone;
      this.gold -= def.gold;
      this.structures.push({
        id: 'st_' + this.nextId++,
        type: key,
        x: bx,
        y: by,
        hp: def.hp,
        maxHp: def.hp,
        radius: def.radius,
        angle: 0,
        cd: 0.5,
        goldTimer: 6.0,
      });
      this.audio.build();
      this.spawnBurst(bx, by, '#fde047', 12, 100);
      this.updateHUD();
    }

    trySalvageAtCursor() {
      const bx = this.mouse.wx, by = this.mouse.wy;
      for (let i = this.structures.length - 1; i >= 0; i--) {
        const st = this.structures[i];
        if (Math.hypot(st.x - bx, st.y - by) < 42) {
          const def = R.BUILD_DEFS[st.type];
          this.structures.splice(i, 1);
          if (def) {
            this.timber += Math.round(def.timber * 0.75);
            this.stone += Math.round(def.stone * 0.75);
            this.gold += Math.round(def.gold * 0.75);
          }
          this.audio.harvest();
          this.toast('Salvaged structure for 75% materials.', 1.8);
          this.updateHUD();
          return;
        }
      }
    }

    // ---- Enemies & Colossal Sea Bosses ----
    spawnEnemy(kind, x, y, extra = {}) {
      const stats = {
        pirate_ship: { hp: 110, speed: 175, radius: 34, range: 440, damage: 14, fireRate: 1.5, gold: 48, timber: 14, sea: true, tier: 2 },
        serpent: { hp: 95, speed: 205, radius: 24, range: 260, damage: 12, fireRate: 1.3, gold: 42, timber: 0, sea: true },
        corsair: { hp: 65, speed: 125, radius: 15, range: 44, damage: 10, fireRate: 0.9, gold: 22, timber: 4, sea: false },
        golem: { hp: 135, speed: 88, radius: 22, range: 52, damage: 18, fireRate: 1.25, gold: 38, timber: 0, sea: false },
        magma_crab: { hp: 110, speed: 115, radius: 20, range: 48, damage: 16, fireRate: 1.0, gold: 34, timber: 0, sea: false },
        wraith: { hp: 85, speed: 145, radius: 17, range: 260, damage: 13, fireRate: 1.35, gold: 32, timber: 0, sea: false },
      }[kind];
      const base = stats || { hp: 100, speed: 140, radius: 20, range: 200, damage: 14, fireRate: 1.2, gold: 30, timber: 0, sea: true };
      this.enemies.push({
        id: 'en_' + this.nextId++,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        hp: extra.hp || base.hp,
        maxHp: extra.hp || base.hp,
        speed: extra.speed || base.speed,
        radius: extra.radius || base.radius,
        range: extra.range || base.range,
        damage: extra.damage || base.damage,
        fireRate: extra.fireRate || base.fireRate,
        gold: extra.gold || base.gold,
        timber: base.timber || 0,
        sea: extra.sea !== undefined ? extra.sea : base.sea,
        tier: extra.tier || base.tier || 1,
        isBoss: !!extra.isBoss,
        bossId: extra.bossId || null,
        name: extra.name || kind,
        cd: 0.8 + Math.random(),
        hitFlash: 0,
      });
    }

    damageEnemy(en, dmg) {
      en.hp -= dmg;
      en.hitFlash = 0.14;
      this.audio.hit();
      if (en.hp <= 0 && !en._dead) {
        en._dead = true;
        this.kills++;
        this.gold += en.gold;
        this.timber += en.timber || 0;
        this.spawnBurst(en.x, en.y, en.isBoss ? '#fbbf24' : '#f97316', en.isBoss ? 36 : 14, en.isBoss ? 220 : 120);
        if (en.isBoss) {
          this.audio.lighthouse();
          this.camShake = 14;
          const bz = this.world.bossZones.find((b) => b.id === en.bossId);
          if (bz) bz.defeated = true;
          this.saveGame();
          this.toast(`VANQUISHED ${en.name}! +${en.gold} Gold!`, 4.8);
        } else if (en.sea) {
          this.audio.explosion();
        }
      }
    }

    spawnBurst(x, y, color, count = 10, speed = 110) {
      if (this.particles.length > 220) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          color,
          size: 3 + Math.random() * 5,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
        });
      }
    }

    // ---- Main Simulation Tick ----
    update(dt) {
      this.elapsed += dt;
      this.dayTime = (this.dayTime + dt) % (CFG.DAY_LENGTH_SECONDS || 240);

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          const el = document.getElementById('toastBox');
          if (el) el.style.opacity = '0';
        }
      }
      if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 24);

      // Gentle shifting global ocean wind
      this.windTimer -= dt;
      if (this.windTimer <= 0) {
        this.windTimer = 24 + Math.random() * 18;
        this.targetWindAngle = (Math.random() - 0.5) * Math.PI * 2;
      }
      if (this.targetWindAngle !== undefined) {
        this.windAngle = lerpAngle(this.windAngle, this.targetWindAngle, dt * 0.25);
      }

      // Convert mouse screen -> world coords
      const viewW = this.canvas.width / this.renderScale;
      const viewH = this.canvas.height / this.renderScale;
      this.mouse.wx = this.cam.x + (this.mouse.x - viewW * 0.5) / this.cam.zoom;
      this.mouse.wy = this.cam.y + (this.mouse.y - viewH * 0.5) / this.cam.zoom;

      // 1. Move Player (Ship OR On Foot!)
      const up = this.keys['w'] || this.keys['arrowup'];
      const dn = this.keys['s'] || this.keys['arrowdown'];
      const lt = this.keys['a'] || this.keys['arrowleft'];
      const rt = this.keys['d'] || this.keys['arrowright'];

      if (this.hero.inShip) {
        const spec = SHIP_TIERS[this.ship.tier - 1];
        const turnSpd = (CFG.SHIP_TURN_SPEED || 2.35) * (this.ship.tier >= 3 ? 0.92 : 1.0);
        if (lt) this.ship.angle -= turnSpd * dt;
        if (rt) this.ship.angle += turnSpd * dt;

        // Wind tailwind bonus!
        const windAlign = Math.cos(this.ship.angle - this.windAngle);
        const windBoost = 1.0 + Math.max(0, windAlign) * 0.36;
        const thrust = up ? spec.speed * windBoost : (dn ? -spec.speed * 0.42 : 0);

        this.ship.vx += Math.cos(this.ship.angle) * thrust * 2.2 * dt;
        this.ship.vy += Math.sin(this.ship.angle) * thrust * 2.2 * dt;
        const drag = Math.pow(0.14, dt);
        this.ship.vx *= drag;
        this.ship.vy *= drag;
        this.ship.x += this.ship.vx * dt;
        this.ship.y += this.ship.vy * dt;
        this.world.resolveShipCollision(this.ship, 34);

        this.hero.x = this.ship.x;
        this.hero.y = this.ship.y;

        // Expanding foaming ship wakes
        this.wakeTimer -= dt;
        if (Math.hypot(this.ship.vx, this.ship.vy) > 65 && this.wakeTimer <= 0) {
          this.wakeTimer = 0.14;
          if (this.wakes.length < 45) {
            this.wakes.push({
              x: this.ship.x - Math.cos(this.ship.angle) * 28,
              y: this.ship.y - Math.sin(this.ship.angle) * 28,
              r: 12,
              life: 1.1,
              maxLife: 1.1,
            });
          }
        }
        this.ship.fireCd = Math.max(0, this.ship.fireCd - dt);
        this.ship.mortarCd = Math.max(0, this.ship.mortarCd - dt);
        this.ship.boostCd = Math.max(0, this.ship.boostCd - dt);
      } else {
        let mx = (rt ? 1 : 0) - (lt ? 1 : 0);
        let my = (dn ? 1 : 0) - (up ? 1 : 0);
        const ml = Math.hypot(mx, my);
        if (ml > 0.01) { mx /= ml; my /= ml; }
        const spd = CFG.HERO_SPEED || 220;
        this.hero.x += (mx * spd + this.hero.dashVx) * dt;
        this.hero.y += (my * spd + this.hero.dashVy) * dt;
        this.hero.dashVx *= Math.pow(0.01, dt);
        this.hero.dashVy *= Math.pow(0.01, dt);
        this.hero.moving = ml > 0.01;
        if (this.hero.moving) this.hero.walkPhase += dt * 11;
        this.hero.aimAngle = Math.atan2(this.mouse.wy - this.hero.y, this.mouse.wx - this.hero.x);
        this.world.resolveHeroCollision(this.hero, this.structures);

        this.hero.slashTimer = Math.max(0, this.hero.slashTimer - dt);
        this.hero.attackCd = Math.max(0, this.hero.attackCd - dt);
        this.hero.bowCd = Math.max(0, this.hero.bowCd - dt);
        this.hero.dashCd = Math.max(0, this.hero.dashCd - dt);
      }

      if (this.mouse.left) this.firePrimary();

      // 2. Smooth Camera Follow + Giant World Discovery Reveal!
      const pos = this.getActivePos();
      this.cam.x = lerp(this.cam.x, pos.x, Math.min(1, dt * 7.5));
      this.cam.y = lerp(this.cam.y, pos.y, Math.min(1, dt * 7.5));
      this.world.revealArea(pos.x, pos.y, this.getRevealRadius());

      // Gentle healing at Port Haven or near any built Campfire
      if (Math.hypot(pos.x, pos.y) < 750) {
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 12 * dt);
        this.ship.hp = Math.min(this.ship.maxHp, this.ship.hp + 18 * dt);
      }

      // 3. Activate Island Guardians & Boss Territories when approaching!
      for (const isl of this.world.islands) {
        if (isl.home || isl.spawnedEnemies) continue;
        if (Math.hypot(pos.x - isl.x, pos.y - isl.y) < isl.r + 520) {
          isl.spawnedEnemies = true;
          const cnt = 2 + Math.min(4, isl.tier);
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2;
            const ex = isl.x + Math.cos(a) * isl.r * 0.45;
            const ey = isl.y + Math.sin(a) * isl.r * 0.45;
            if (this.world.getElevation(ex, ey) > 0.08) {
              this.spawnEnemy(isl.region.enemyKind, ex, ey);
            }
          }
        }
      }

      for (const bz of this.world.bossZones) {
        if (bz.defeated || bz.active) continue;
        if (Math.hypot(pos.x - bz.x, pos.y - bz.y) < 1250) {
          bz.active = true;
          this.audio.bossRoar();
          this.spawnEnemy(bz.kind, bz.x, bz.y, {
            isBoss: true,
            bossId: bz.id,
            name: bz.name,
            hp: bz.hp,
            speed: bz.kind === 'galleon' ? 165 : 145,
            radius: 62,
            range: 560,
            damage: 24,
            fireRate: 1.65,
            gold: bz.rewardGold,
            sea: true,
          });
          this.toast(`COLOSSAL SEA TITAN AWAKENED: ${bz.name}!`, 4.5);
        }
      }

      // Occasional Open-Sea Pirate Ship or Sea Serpent encounter far from Port Haven
      this.seaSpawnTimer -= dt;
      if (this.hero.inShip && this.seaSpawnTimer <= 0 && Math.hypot(pos.x, pos.y) > 2200) {
        this.seaSpawnTimer = 14 + Math.random() * 10;
        const nearSea = this.enemies.filter((e) => e.sea && !e.isBoss && Math.hypot(e.x - pos.x, e.y - pos.y) < 1800).length;
        if (nearSea < 3) {
          const ang = Math.random() * Math.PI * 2;
          const sx = pos.x + Math.cos(ang) * 1050;
          const sy = pos.y + Math.sin(ang) * 1050;
          if (this.world.getElevation(sx, sy) < -0.18) {
            this.spawnEnemy(Math.random() < 0.62 ? 'pirate_ship' : 'serpent', sx, sy);
          }
        }
      }

      // 4. Update Built Island Structures (Campfires heal, Windmills mint Gold, Towers/Cannons defend!)
      for (const st of this.structures) {
        const def = R.BUILD_DEFS[st.type];
        if (st.type === 'campfire') {
          if (Math.hypot(this.hero.x - st.x, this.hero.y - st.y) < 150) {
            this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 15 * dt);
          }
        } else if (st.type === 'windmill') {
          st.goldTimer = (st.goldTimer || 6) - dt;
          if (st.goldTimer <= 0) {
            st.goldTimer = 6.0;
            this.gold += 8;
          }
        } else if (def && def.range) {
          st.cd -= dt;
          let target = null, bestD = def.range;
          for (const en of this.enemies) {
            if (en._dead) continue;
            if (st.type === 'watchtower' && en.sea) continue;
            const d = Math.hypot(en.x - st.x, en.y - st.y);
            if (d < bestD) { bestD = d; target = en; }
          }
          if (target) {
            st.angle = Math.atan2(target.y - st.y, target.x - st.x);
            if (st.cd <= 0) {
              st.cd = def.fireRate;
              if (st.type === 'harbor_cannon') this.audio.cannon();
              else this.audio.bow();
              this.projectiles.push({
                x: st.x + Math.cos(st.angle) * 20,
                y: st.y + Math.sin(st.angle) * 20,
                vx: Math.cos(st.angle) * 620,
                vy: Math.sin(st.angle) * 620,
                team: 'player',
                damage: def.damage,
                radius: st.type === 'harbor_cannon' ? 8 : 4,
                color: st.type === 'harbor_cannon' ? '#1e293b' : '#fef08a',
                life: 1.2,
                splash: st.type === 'harbor_cannon' ? 32 : 0,
              });
            }
          }
        }
      }

      // 5. Update Enemies & Bosses
      for (const en of this.enemies) {
        if (en._dead) continue;
        if (en.hitFlash > 0) en.hitFlash -= dt;
        const dx = pos.x - en.x;
        const dy = pos.y - en.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 2600 && !en.isBoss) {
          en._dead = true;
          continue;
        }
        const aggroRange = en.isBoss ? 1450 : (en.sea ? 920 : 540);
        if (dist < aggroRange) {
          const desired = Math.atan2(dy, dx);
          en.angle = lerpAngle(en.angle, desired, Math.min(1, dt * 4));
          const stopDist = en.range * 0.72;
          if (dist > stopDist) {
            en.x += (dx / dist) * en.speed * dt;
            en.y += (dy / dist) * en.speed * dt;
            if (en.sea) this.world.resolveShipCollision(en, en.radius);
            else if (this.world.getElevation(en.x, en.y) < -0.05) {
              en.x -= (dx / dist) * en.speed * dt;
              en.y -= (dy / dist) * en.speed * dt;
            }
          }
          en.cd -= dt;
          if (dist <= en.range && en.cd <= 0) {
            en.cd = en.fireRate;
            if (en.range < 75) {
              this.damagePlayer(en.damage);
            } else {
              if (en.isBoss) this.audio.cannon();
              const shots = en.isBoss ? 3 : 1;
              for (let s = 0; s < shots; s++) {
                const sp = shots === 1 ? 0 : (s - 1) * 0.22;
                const a = desired + sp;
                this.projectiles.push({
                  x: en.x + Math.cos(a) * en.radius,
                  y: en.y + Math.sin(a) * en.radius,
                  vx: Math.cos(a) * 440,
                  vy: Math.sin(a) * 440,
                  team: 'enemy',
                  damage: en.damage,
                  radius: en.isBoss ? 9 : 6,
                  color: en.isBoss ? '#f43f5e' : '#ef4444',
                  life: 1.7,
                  splash: 0,
                });
              }
            }
          }
        }
      }
      this.enemies = this.enemies.filter((e) => !e._dead);

      // 6. Update Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) {
          if (this.world.getElevation(p.x, p.y) < 0) {
            this.spawnBurst(p.x, p.y, '#e0f2fe', 5, 65);
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        let hit = false;
        if (p.team === 'player') {
          for (const en of this.enemies) {
            if (!en._dead && Math.hypot(p.x - en.x, p.y - en.y) < en.radius + p.radius + 6) {
              this.damageEnemy(en, p.damage);
              if (p.splash > 0) {
                for (const other of this.enemies) {
                  if (other !== en && !other._dead && Math.hypot(p.x - other.x, p.y - other.y) < p.splash + other.radius) {
                    this.damageEnemy(other, p.damage * 0.55);
                  }
                }
              }
              hit = true;
              break;
            }
          }
        } else {
          const hitRad = this.hero.inShip ? 32 : 16;
          if (Math.hypot(p.x - pos.x, p.y - pos.y) < hitRad + p.radius) {
            this.damagePlayer(p.damage);
            hit = true;
          }
        }
        if (hit) {
          this.spawnBurst(p.x, p.y, p.color === '#1e293b' ? '#fb923c' : p.color, 7, 90);
          this.projectiles.splice(i, 1);
        }
      }

      // 7. Update Particles, Wakes & Prop Hit Flashes
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }
      for (let i = this.wakes.length - 1; i >= 0; i--) {
        const w = this.wakes[i];
        w.life -= dt;
        w.r += 24 * dt;
        if (w.life <= 0) this.wakes.splice(i, 1);
      }
      const curIsl = this.world.getIslandAt(pos.x, pos.y);
      if (curIsl) {
        for (const pr of curIsl.props) if (pr.hitFlash > 0) pr.hitFlash -= dt;
      }

      // 8. Throttled HUD & Minimap (~5 Hz)
      this.hudTimer += dt;
      if (this.hudTimer >= 0.2) {
        this.hudTimer = 0;
        this.updateHUD();
        this.drawMinimap();
      }
    }

    damagePlayer(dmg) {
      this.audio.hit();
      this.camShake = Math.max(this.camShake, 5);
      if (this.hero.inShip) {
        this.ship.hp -= dmg;
        if (this.ship.hp <= 0) {
          this.ship.hp = this.ship.maxHp;
          this.ship.x = 0;
          this.ship.y = 655;
          this.ship.vx = 0;
          this.ship.vy = 0;
          this.audio.explosion();
          this.toast('Ship wrecked! Towed back to Port Haven harbor with repaired hull.', 3.8);
        }
      } else {
        this.hero.hp -= dmg;
        if (this.hero.hp <= 0) {
          this.hero.hp = this.hero.maxHp;
          this.hero.x = 0;
          this.hero.y = 440;
          this.toast('Defeated! Recovered back at Port Haven campfire.', 3.4);
        }
      }
    }

    // ---- Main 2D Render Pass ----
    render() {
      const ctx = this.ctx;
      const viewW = this.canvas.width / this.renderScale;
      const viewH = this.canvas.height / this.renderScale;
      ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);

      const shakeX = this.camShake > 0.1 ? (Math.random() - 0.5) * this.camShake : 0;
      const shakeY = this.camShake > 0.1 ? (Math.random() - 0.5) * this.camShake : 0;
      const camX = this.cam.x + shakeX;
      const camY = this.cam.y + shakeY;

      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-camX, -camY);

      // 1. On-Demand Chunked 24,000 x 24,000 Ocean & Islands Terrain
      R.drawTerrainChunks(ctx, this.chunkCache, camX, camY, viewW, viewH, this.cam.zoom, this.elapsed, this.gfxMode);

      // 2. Foaming Ship Wakes
      for (const w of this.wakes) {
        const a = clamp(w.life / w.maxLife, 0, 1) * 0.42;
        ctx.strokeStyle = `rgba(224, 247, 255, ${a.toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      const cullX = (viewW * 0.65) / this.cam.zoom + 160;
      const cullY = (viewH * 0.65) / this.cam.zoom + 160;
      const inView = (x, y, pad = 0) => Math.abs(x - camX) < cullX + pad && Math.abs(y - camY) < cullY + pad;

      // 3. Sunken Shipwrecks & Friendly Sea Merchant Barges
      for (const wr of this.world.shipwrecks) {
        if (!wr.claimed && inView(wr.x, wr.y, 60)) R.drawShipwreck(ctx, wr, this.elapsed);
      }
      for (const m of this.world.merchants) {
        if (inView(m.x, m.y, 60)) R.drawMerchant(ctx, m, this.elapsed);
      }

      // 4. Visible Island Docks, Props, Chests & Nameplates
      const screenLights = [];
      const toScreen = (wx, wy) => ({
        x: (wx - camX) * this.cam.zoom + viewW * 0.5,
        y: (wy - camY) * this.cam.zoom + viewH * 0.5,
      });

      for (const isl of this.world.islands) {
        if (!inView(isl.x, isl.y, isl.maxR)) continue;
        if (isl.dock) R.drawDock(ctx, isl.dock);
        for (const ch of isl.chests) {
          if (inView(ch.x, ch.y, 40)) R.drawChest(ctx, ch, this.elapsed);
        }
        for (const p of isl.props) {
          if (p.alive && inView(p.x, p.y, 60)) R.drawProp(ctx, p, this.elapsed);
        }
      }

      // 5. Built Island Structures (+ Build Preview Ghost when On Foot!)
      for (const st of this.structures) {
        if (!inView(st.x, st.y, 80)) continue;
        R.drawStructure(ctx, st, this.elapsed, false);
        if (st.type === 'campfire') {
          const sp = toScreen(st.x, st.y);
          screenLights.push({ x: sp.x, y: sp.y, r: 170 * this.cam.zoom });
        }
      }
      if (!this.hero.inShip && Math.hypot(this.mouse.wx - this.hero.x, this.mouse.wy - this.hero.y) <= 360 && this.world.getElevation(this.mouse.wx, this.mouse.wy) >= 0.04) {
        R.drawStructure(ctx, { type: R.HOTBAR_KEYS[this.selectedSlot], x: this.mouse.wx, y: this.mouse.wy, angle: 0 }, this.elapsed, true);
      }

      // 6. Ancient Sky-Lighthouses
      for (const lh of this.world.lighthouses) {
        if (!inView(lh.x, lh.y, 340)) continue;
        R.drawLighthouse(ctx, lh, this.elapsed);
        if (lh.lit) {
          const sp = toScreen(lh.x, lh.y - 80);
          screenLights.push({ x: sp.x, y: sp.y, r: 280 * this.cam.zoom });
        }
      }

      // 7. Player's Ship & On-Foot Adventurer
      if (inView(this.ship.x, this.ship.y, 120)) {
        R.drawShip(ctx, this.ship, this.windAngle, this.elapsed, true);
        const sp = toScreen(this.ship.x, this.ship.y);
        screenLights.push({ x: sp.x, y: sp.y, r: (150 + this.ship.tier * 35) * this.cam.zoom });
      }
      if (!this.hero.inShip) {
        R.drawHero(ctx, this.hero, this.elapsed);
      }

      // 8. Enemies & Colossal Sea Bosses + Health Bars
      let activeBoss = null;
      for (const en of this.enemies) {
        if (!inView(en.x, en.y, 180)) continue;
        R.drawEnemy(ctx, en, this.elapsed);
        if (en.isBoss) {
          activeBoss = en;
        } else if (en.hp < en.maxHp) {
          const bw = en.sea ? 46 : 28;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 14, bw, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 14, bw * clamp(en.hp / en.maxHp, 0, 1), 5);
        }
      }

      // 9. Projectiles & Splash/Explosion Particles
      for (const p of this.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 10. Crisp Wind Streaks when sailing (visualizes live Wind Direction!)
      if (this.hero.inShip && this.gfxMode !== 'eco') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const t = (this.elapsed * 0.45 + i * 0.37) % 1;
          const ox = ((i * 397) % 1000) - 500;
          const oy = ((i * 613) % 700) - 350;
          const wx = camX + ox + Math.cos(this.windAngle) * (t - 0.5) * 320;
          const wy = camY + oy + Math.sin(this.windAngle) * (t - 0.5) * 320;
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + Math.cos(this.windAngle) * 58, wy + Math.sin(this.windAngle) * 58);
        }
        ctx.stroke();
      }

      ctx.restore();

      // 11. Dynamic Day / Sunset / Moonlit-Night Lighting & Warm Lantern Halos!
      const dayPhase = this.dayTime / (CFG.DAY_LENGTH_SECONDS || 240);
      R.drawDayNightOverlay(ctx, viewW, viewH, dayPhase, screenLights);

      // Update Boss Bar overlay if fighting a Colossal Sea Titan
      const bossBar = document.getElementById('bossBarWrap');
      if (bossBar) {
        if (activeBoss) {
          bossBar.style.display = 'block';
          const bn = document.getElementById('bossName');
          const bf = document.getElementById('bossHpFill');
          if (bn) bn.textContent = activeBoss.name;
          if (bf) bf.style.width = clamp((activeBoss.hp / activeBoss.maxHp) * 100, 0, 100).toFixed(1) + '%';
        } else {
          bossBar.style.display = 'none';
        }
      }
    }

    // ---- HUD, Local Compass Radar & Interactive 24,000x24,000 Full-World Sea Chart ----
    updateHUD() {
      const pos = this.getActivePos();
      const reg = this.world.getRegionInfo(pos.x, pos.y);
      const near = this.world.getNearestIsland(pos.x, pos.y);
      const shipSpec = SHIP_TIERS[this.ship.tier - 1];

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      const setBar = (id, p) => { const e = document.getElementById(id); if (e) e.style.width = clamp(p, 0, 100).toFixed(0) + '%'; };

      setBar('shipHpBar', (this.ship.hp / this.ship.maxHp) * 100);
      setTxt('shipHpText', `${Math.round(this.ship.hp)}/${this.ship.maxHp}`);
      setBar('heroHpBar', (this.hero.hp / this.hero.maxHp) * 100);
      setTxt('heroHpText', `${Math.round(this.hero.hp)}/${this.hero.maxHp}`);

      setTxt('goldVal', String(Math.floor(this.gold)));
      setTxt('timberVal', String(Math.floor(this.timber)));
      setTxt('stoneVal', String(Math.floor(this.stone)));
      setTxt('regionVal', near.dist < near.island.r * 1.4 ? `${near.island.name} (${reg.name})` : reg.name);
      setTxt('chartPctVal', `${this.world.getExploredPercent()}%`);
      const litCount = this.world.lighthouses.filter((l) => l.lit).length;
      setTxt('lighthouseVal', `${litCount} / ${this.world.lighthouses.length}`);
      const bossCount = this.world.bossZones.filter((b) => b.defeated).length;
      setTxt('bossVal', `${bossCount} / ${this.world.bossZones.length}`);
      setTxt('fpsVal', `${Math.round(this.measuredFps)} FPS`);
      setTxt('modePill', this.hero.inShip ? `SAILING • ${shipSpec.name.toUpperCase()}` : 'ON FOOT • ISLAND EXPLORER');

      // Rotate live wind needle in HUD
      const wArrow = document.getElementById('windArrow');
      if (wArrow) wArrow.style.transform = `rotate(${(this.windAngle * 180 / Math.PI + 90).toFixed(0)}deg)`;

      // Contextual E Prompt
      const promptEl = document.getElementById('interactPrompt');
      if (promptEl) {
        let txt = '';
        if (this.hero.inShip) {
          for (const wr of this.world.shipwrecks) {
            if (!wr.claimed && Math.hypot(this.ship.x - wr.x, this.ship.y - wr.y) < 130) {
              txt = 'Press [E] to Salvage Sunken Shipwreck (+Gold & Timber)';
              break;
            }
          }
          if (!txt) {
            for (const m of this.world.merchants) {
              if (Math.hypot(this.ship.x - m.x, this.ship.y - m.y) < 150) {
                txt = `Press [E] to Trade & Repair with ${m.name}`;
                break;
              }
            }
          }
          if (!txt && near.dist < near.island.r * 1.32) {
            txt = `Press [E] to Drop Anchor & Explore ${near.island.name}`;
          }
        } else {
          for (const lh of this.world.lighthouses) {
            if (Math.hypot(this.hero.x - lh.x, this.hero.y - lh.y) < 120) {
              txt = lh.lit ? `Press [E] to open Fast-Travel Sea Chart` : `Press [E] to IGNITE ${lh.name} (+${lh.rewardGold}G)`;
              break;
            }
          }
          if (!txt && near.island) {
            for (const ch of near.island.chests) {
              if (!ch.opened && Math.hypot(this.hero.x - ch.x, this.hero.y - ch.y) < 75) {
                txt = 'Press [E] to Open Treasure Chest';
                break;
              }
            }
          }
          if (!txt && Math.hypot(this.hero.x - this.ship.x, this.hero.y - this.ship.y) < 250) {
            txt = `Press [E] to Board ${shipSpec.name} & Set Sail`;
          }
        }
        promptEl.textContent = txt;
        promptEl.style.display = txt ? 'block' : 'none';
      }
    }

    drawMinimap() {
      const ctx = this.miniCtx;
      const size = this.miniCanvas.width;
      const half = size * 0.5;
      const pos = this.getActivePos();
      const viewRange = 4600; // Local 9,200 x 9,200 nautical radar window centered on you!

      ctx.fillStyle = '#0c2744';
      ctx.fillRect(0, 0, size, size);

      // Subtle range circles
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.lineWidth = 1;
      for (const r of [size * 0.22, size * 0.42]) {
        ctx.beginPath(); ctx.arc(half, half, r, 0, Math.PI * 2); ctx.stroke();
      }

      const toM = (wx, wy) => [half + ((wx - pos.x) / viewRange) * half, half + ((wy - pos.y) / viewRange) * half];

      // Nearby Islands
      for (const isl of this.world.islands) {
        const [ix, iy] = toM(isl.x, isl.y);
        const ir = Math.max(4, (isl.r / viewRange) * half);
        if (ix + ir < 0 || ix - ir > size || iy + ir < 0 || iy - ir > size) continue;
        ctx.fillStyle = isl.discovered
          ? `rgb(${isl.region.turf[0]},${isl.region.turf[1]},${isl.region.turf[2]})`
          : 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath();
        ctx.arc(ix, iy, ir, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Lighthouses
      for (const lh of this.world.lighthouses) {
        const [lx, ly] = toM(lh.x, lh.y);
        if (lx < -8 || lx > size + 8 || ly < -8 || ly > size + 8) continue;
        ctx.fillStyle = lh.lit ? '#fde047' : '#94a3b8';
        ctx.beginPath(); ctx.arc(lx, ly, 3.8, 0, Math.PI * 2); ctx.fill();
      }

      // Boss Lairs
      for (const bz of this.world.bossZones) {
        if (bz.defeated) continue;
        const [bx, by] = toM(bz.x, bz.y);
        if (bx < -8 || bx > size + 8 || by < -8 || by > size + 8) continue;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(bx, by, 5.2, 0, Math.PI * 2); ctx.fill();
      }

      // Moored Ship dot when on foot
      if (!this.hero.inShip) {
        const [sx, sy] = toM(this.ship.x, this.ship.y);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }

      // Player heading arrow
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate((this.hero.inShip ? this.ship.angle : this.hero.aimAngle) + Math.PI * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.2, 4.5);
      ctx.lineTo(-4.2, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Compass N/S/E/W
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', half, 10);
      ctx.fillText('S', half, size - 4);
      ctx.fillText('W', 8, half + 3);
      ctx.fillText('E', size - 8, half + 3);
    }

    // ---- Interactive 24,000 x 24,000 Full-World Sea Chart (M / Tab) ----
    drawWorldChart() {
      const ctx = this.chartCtx;
      const size = this.chartCanvas.width;
      ctx.fillStyle = '#091b30';
      ctx.fillRect(0, 0, size, size);

      // Draw Fog-of-War explored cells
      const res = this.world.fogRes;
      const cellPx = size / res;
      for (let fy = 0; fy < res; fy++) {
        for (let fx = 0; fx < res; fx++) {
          if (this.world.fog[fy * res + fx]) {
            const wx = ((fx + 0.5) / res - 0.5) * WORLD_SIZE;
            const wy = ((fy + 0.5) / res - 0.5) * WORLD_SIZE;
            const reg = this.world.getRegionInfo(wx, wy);
            ctx.fillStyle = `rgb(${reg.deepSea[0] + 10}, ${reg.deepSea[1] + 18}, ${reg.deepSea[2] + 22})`;
            ctx.fillRect(fx * cellPx, fy * cellPx, cellPx + 0.6, cellPx + 0.6);
          }
        }
      }

      // Latitude / Longitude nautical chart lines
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        const p = (i / 6) * size;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
      }

      const toC = (wx, wy) => [((wx / WORLD_SIZE) + 0.5) * size, ((wy / WORLD_SIZE) + 0.5) * size];

      // All 28 Islands (bright & labeled when discovered, faint silhouette when uncharted!)
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (const isl of this.world.islands) {
        const [ix, iy] = toC(isl.x, isl.y);
        const ir = Math.max(4, (isl.r / WORLD_SIZE) * size);
        ctx.fillStyle = isl.discovered
          ? `rgb(${isl.region.turf[0] + 15},${isl.region.turf[1] + 15},${isl.region.turf[2] + 15})`
          : 'rgba(100, 116, 139, 0.25)';
        ctx.beginPath();
        ctx.arc(ix, iy, ir, 0, Math.PI * 2);
        ctx.fill();
        if (isl.discovered) {
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(isl.name, ix, iy - ir - 4);
        }
      }

      // 8 Ancient Lighthouses (Clickable Gold Stars when lit!)
      for (const lh of this.world.lighthouses) {
        const [lx, ly] = toC(lh.x, lh.y);
        ctx.fillStyle = lh.lit ? '#fde047' : 'rgba(148, 163, 184, 0.55)';
        ctx.beginPath();
        ctx.arc(lx, ly, lh.lit ? 6.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (lh.lit) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      // 4 Colossal Sea Titan Lairs
      for (const bz of this.world.bossZones) {
        const [bx, by] = toC(bz.x, bz.y);
        ctx.fillStyle = bz.defeated ? '#22d3ee' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fecdd3';
        ctx.fillText(bz.defeated ? '✓ Titan Slain' : bz.name, bx, by + 16);
      }

      // Player Current Location
      const pos = this.getActivePos();
      const [px, py] = toC(pos.x, pos.y);
      ctx.fillStyle = '#38f2ff';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // ---- Save / Load (localStorage) ----
    saveGame() {
      try {
        const payload = {
          gold: this.gold,
          timber: this.timber,
          stone: this.stone,
          weaponLevel: this.weaponLevel,
          spyglassLevel: this.spyglassLevel,
          ship: { x: this.ship.x, y: this.ship.y, angle: this.ship.angle, tier: this.ship.tier, hp: this.ship.hp },
          hero: { x: this.hero.x, y: this.hero.y, hp: this.hero.hp, inShip: this.hero.inShip },
          structures: this.structures,
          litLighthouses: this.world.lighthouses.filter((l) => l.lit).map((l) => l.id),
          defeatedBosses: this.world.bossZones.filter((b) => b.defeated).map((b) => b.id),
          discoveredIslands: this.world.islands.filter((i) => i.discovered).map((i) => i.id),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (e) {}
    }

    loadGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (typeof d.gold === 'number') this.gold = d.gold;
        if (typeof d.timber === 'number') this.timber = d.timber;
        if (typeof d.stone === 'number') this.stone = d.stone;
        if (typeof d.weaponLevel === 'number') this.weaponLevel = d.weaponLevel;
        if (typeof d.spyglassLevel === 'number') this.spyglassLevel = d.spyglassLevel;
        if (d.ship) {
          this.ship.tier = clamp(d.ship.tier || 1, 1, 4);
          this.ship.maxHp = SHIP_TIERS[this.ship.tier - 1].maxHp;
          this.ship.hp = clamp(d.ship.hp || this.ship.maxHp, 30, this.ship.maxHp);
          this.ship.x = d.ship.x;
          this.ship.y = d.ship.y;
          this.ship.angle = d.ship.angle || 0;
        }
        if (d.hero) {
          this.hero.x = d.hero.x;
          this.hero.y = d.hero.y;
          this.hero.hp = clamp(d.hero.hp || this.hero.maxHp, 20, this.hero.maxHp);
          this.hero.inShip = !!d.hero.inShip;
          this.cam.x = this.hero.x;
          this.cam.y = this.hero.y;
        }
        if (Array.isArray(d.structures)) this.structures = d.structures;
        if (Array.isArray(d.litLighthouses)) {
          for (const lh of this.world.lighthouses) {
            if (d.litLighthouses.includes(lh.id)) {
              lh.lit = true;
              this.world.revealArea(lh.x, lh.y, 2600);
            }
          }
        }
        if (Array.isArray(d.defeatedBosses)) {
          for (const bz of this.world.bossZones) {
            if (d.defeatedBosses.includes(bz.id)) bz.defeated = true;
          }
        }
        if (Array.isArray(d.discoveredIslands)) {
          for (const isl of this.world.islands) {
            if (d.discoveredIslands.includes(isl.id)) isl.discovered = true;
          }
        }
      } catch (e) {}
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

      this.fpsCount++;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.6) {
        this.measuredFps = this.fpsCount / this.fpsAccum;
        this.fpsCount = 0;
        this.fpsAccum = 0;
      }

      if (!this.paused && !this.isModalOpen()) {
        this.update(dt);
        this.render();
      }
      this.scheduleNextFrame();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.sundriftGame = new SundriftGame();
  });
})(window);
