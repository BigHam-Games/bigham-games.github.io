// Iron Clash: Mech Dominion — Competitive Mech League + Full-Screen Animated Hangar
// 6 Giant Realistic Arenas (3800x2400), 14 Unlockable Mechs, 14 Dual-Arm Weapons,
// Live Platinum Coins on Kills & Round Wins, and Dedicated Full-Screen Hangar Page!
(function (global) {
  'use strict';

  const CFG = global.MECHARENA_CONFIG || {};
  const { MECH_DEFS, MECH_ORDER, MECH_CATEGORIES, WEAPON_DEFS, WEAPON_ORDER, WEAPON_CATEGORIES, RANK_TIERS, MAX_UPGRADE_LEVEL, MICRO_UPGRADES, MICRO_ORDER, MICRO_CATEGORIES, MAX_EQUIPPED_MICROS, renderMicroIconSVG, getRankInfo, getRankMaxLevel, getRequiredRankForLevel, renderRankCrestSVG } = global.MechArenaData;
  const { MECH_SKINS, SKIN_ORDER, SKIN_CATEGORIES, PILOTS, PILOT_ORDER, PILOT_CUSTOM_COLORS, MAX_PILOT_LEVEL, getScaledPilotBonuses, CRATE_TYPES, CRATE_ORDER, MISSIONS, TROPHY_ROAD, renderPilotPortraitSVG, renderCrateSVG } = global.MechArenaExtras;
  const { ARENA_MAPS, MAP_ORDER, createLiveMap, resolveCircleWalls, pointHitsWall, pointHitWallNormal, hasLineOfSight } = global.MechArenaMaps;
  const R = global.MechArenaRenderer;
  const { ArenaAudio } = global.MechArenaAudio;

  const SAVE_KEY = 'bigham_mech_arena_v2';
  const BLUE_NAMES = ['Valkyrie', 'Ironclad', 'Volt-7', 'Stryker'];
  const RED_NAMES = ['Reaper-X', 'Cobalt', 'Vex-9', 'Kodiak', 'Phantom', 'Blitz', 'Havoc', 'Raptor', 'Titan-Z'];
  const VALID_MODES = ['control', 'tdm', 'gemgrab', 'showdown', 'duo_showdown', 'heist', 'boss_raid', 'survival', 'payload', 'testrange'];
  const GAME_MODES = [
    {
      id: 'showdown',
      cls: 'm-showdown',
      span: 'span-6',
      slotLabel: 'FLAGSHIP EVENT • SOLO BATTLE ROYALE',
      icon: '☠',
      name: 'Solo Mech Strike',
      tag: '10 MECHS • FREE-FOR-ALL',
      desc: 'Every Mech for themselves! Smash green Core Crates for +14% HP & +12% DMG Core Cells, outrun the shrinking toxic storm, and be the last Mech standing!',
      reward: 'TOP 4 RANKS UP • +135 PC (#1)',
      subMeta: 'RANDOM MAP • ZERO RESPAWNS',
    },
    {
      id: 'duo_showdown',
      cls: 'm-duo',
      span: 'span-6',
      slotLabel: 'FLAGSHIP EVENT • 2v2v2v2v2 BATTLE ROYALE',
      icon: '👥',
      name: 'Duo Mech Strike',
      tag: '5 TEAMS OF 2 • SHARED CELLS',
      desc: 'Team up with a Mech partner! Share every Core Cell you collect, and respawn on your teammate after 12s as long as they survive the toxic storm!',
      reward: 'TOP 2 RANKS UP • +135 PC (#1)',
      subMeta: 'RANDOM MAP • 12s DUO RESPAWN',
    },
    {
      id: 'boss_raid',
      cls: 'm-boss',
      span: 'span-4',
      slotLabel: 'DAILY CO-OP BOSS • 5 ROTATING TITANS',
      icon: '👹',
      name: 'Boss Raid',
      tag: '5 DAILY ROTATING BOSSES',
      desc: '5-Mech daily co-op raid against 5 rotating Titans (Ironclad MK-IX, Cryo-Leviathan 07, Skyreaver-9, Burrowing Tremor-X, or Aeon Carrier)! Hit their yellow rear core for 2× Crit!',
      reward: '+190 PC + FREE GOLD CRATE',
      subMeta: '3 UNIQUE BOSSES',
    },
    {
      id: 'survival',
      cls: 'm-survival',
      span: 'span-4',
      slotLabel: 'ENDLESS CO-OP • WAVE HORDE',
      icon: '🔥',
      name: 'Horde Survival',
      tag: 'ESCALATING WAVES • MINI-BOSS EVERY 5',
      desc: 'Hold the line with 2 allied Mechs & 3 lives against endless waves of enemy Mechs and Mini-Bosses every 5 waves! Beat your all-time Wave Record for huge rewards!',
      reward: '+20 PC/WAVE • CRATE EVERY 5',
      subMeta: 'TRACKS BEST WAVE RECORD',
    },
    {
      id: 'payload',
      cls: 'm-payload',
      span: 'span-4',
      slotLabel: '5v5 ESCORT • HOVER-CONVOY',
      icon: '🚚',
      name: 'Convoy Escort',
      tag: '5v5 • ESCORT TO 100%',
      desc: 'Stand near the armored Hover-Convoy to push it along the guide track to the enemy Extraction Gate while repelling ambushes!',
      reward: '+125 PC WIN',
      subMeta: 'ESCORT & DEFEND',
    },
    {
      id: 'control',
      cls: 'm-control',
      span: 'span-3',
      slotLabel: '5v5 OBJECTIVE',
      icon: '⬡',
      name: 'Sector Lock',
      tag: '5v5 • 3 BEACONS',
      desc: 'Capture & hold Beacons A, B & C with Drones & Strikes to push squad influence to 100%!',
      reward: '+110 PC WIN',
      subMeta: 'RANDOM MAP • 3:50',
    },
    {
      id: 'gemgrab',
      cls: 'm-gemgrab',
      span: 'span-3',
      slotLabel: '5v5 SHARD CORE',
      icon: '◆',
      name: 'Shard Rush',
      tag: '5v5 • 10 SHARDS',
      desc: 'Hold 10+ Reactor Shards through a 15s countdown to win — ambush carriers to steal theirs!',
      reward: '+115 PC WIN',
      subMeta: '15s COUNTDOWN',
    },
    {
      id: 'heist',
      cls: 'm-heist',
      span: 'span-3',
      slotLabel: '5v5 VAULT RAID',
      icon: '🛡',
      name: 'Vault Breacher',
      tag: '5v5 • 4.5K VAULT',
      desc: 'Blow up the enemy 4,500 HP Core Vault while defending your own!',
      reward: '+115 PC WIN',
      subMeta: 'BASE SIEGE',
    },
    {
      id: 'tdm',
      cls: 'm-tdm',
      span: 'span-3',
      slotLabel: '5v5 ELIMINATION',
      icon: '⚔',
      name: 'Squad Takedown',
      tag: '5v5 • 25 KILLS',
      desc: 'All-out Mech warfare — call in Drones & Strikes and hit 25 eliminations first!',
      reward: '+110 PC WIN',
      subMeta: '+30 PC PER KILL',
    },
    {
      id: 'testrange',
      cls: 'm-testrange',
      span: 'span-12',
      slotLabel: 'PRACTICE GALLERY • SANDBOX MODE',
      icon: '🎯',
      name: 'Proving Ground',
      tag: 'TARGET DUMMIES • 0.8s ABILITY CD • INSTANT 1–3 BAY SWAP',
      desc: 'Test any Mech, Weapon, Micro Upgrade, Pilot & Skin against regenerating static, heavy, shielded & strafing dummies, breakable cracked walls & map hazards!',
      reward: 'UNRANKED PRACTICE',
      subMeta: 'INSTANT ABILITIES & SWAPS',
    },
  ];

  function renderModeEmblemSVG(modeId, size = 44) {
    if (modeId === 'survival') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#431407" stroke="#fb923c" stroke-width="2.8"/><path d="M24 8c5 7 11 11 11 19a11 11 0 1 1-22 0c0-5 3-9 6-12 0 4 2 6 3 7 0-5 1-10 2-14z" fill="#fb923c" stroke="#050a14" stroke-width="2"/><path d="M24 20c3 4 5 6 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z" fill="#fef08a"/></svg>`;
    }
    if (modeId === 'payload') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><rect x="6" y="14" width="36" height="20" rx="5" fill="#0284c7" stroke="#050a14" stroke-width="2.6"/><rect x="13" y="18" width="16" height="12" rx="2.5" fill="#38f2ff"/><polygon points="32,19 40,24 32,29" fill="#fde047"/><line x1="8" y1="39" x2="40" y2="39" stroke="#4ade80" stroke-width="3" stroke-dasharray="6 4"/></svg>`;
    }
    if (modeId === 'boss_raid') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><polygon points="24,3 42,13 38,37 24,45 10,37 6,13" fill="#450a0a" stroke="#f43f5e" stroke-width="2.8"/><polygon points="14,19 21,23 14,27" fill="#fde047"/><polygon points="34,19 27,23 34,27" fill="#fde047"/><rect x="17" y="31" width="14" height="5" rx="1.5" fill="#fb7185"/><path d="M12 10l6 6M36 10l-6 6" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    }
    if (modeId === 'testrange') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#082f49" stroke="#38f2ff" stroke-width="2.8"/><circle cx="24" cy="24" r="12" fill="none" stroke="#e0f2fe" stroke-width="2.4"/><circle cx="24" cy="24" r="4.5" fill="#f43f5e"/><path d="M24 2v9M24 37v9M2 24h9M37 24h9" stroke="#38f2ff" stroke-width="2.4"/></svg>`;
    }
    if (modeId === 'showdown') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#052e16" stroke="#4ade80" stroke-width="3"/><path d="M14 23c0-6 4.5-11 10-11s10 5 10 11c0 4-2 6.5-4 8v4H18v-4c-2-1.5-4-4-4-8z" fill="#ecfccb" stroke="#050a14" stroke-width="2.2"/><circle cx="19.5" cy="22.5" r="3" fill="#050a14"/><circle cx="28.5" cy="22.5" r="3" fill="#050a14"/><path d="M22 28h4l-2-3.5z" fill="#050a14"/><path d="M20 35v-3M24 35v-3M28 35v-3" stroke="#050a14" stroke-width="2"/></svg>`;
    }
    if (modeId === 'duo_showdown') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#042f2e" stroke="#2dd4bf" stroke-width="3"/><path d="M9 24c0-4.5 3.2-8.2 7.5-8.2s7.5 3.7 7.5 8.2c0 3-1.4 4.8-3 6v3H12v-3c-1.6-1.2-3-3-3-6z" fill="#ccfbf1" stroke="#050a14" stroke-width="2"/><circle cx="13.8" cy="23.5" r="2" fill="#050a14"/><circle cx="19.2" cy="23.5" r="2" fill="#050a14"/><path d="M24 24c0-4.5 3.2-8.2 7.5-8.2S39 19.5 39 24c0 3-1.4 4.8-3 6v3h-9v-3c-1.6-1.2-3-3-3-6z" fill="#fde047" stroke="#050a14" stroke-width="2"/><circle cx="28.8" cy="23.5" r="2" fill="#050a14"/><circle cx="34.2" cy="23.5" r="2" fill="#050a14"/></svg>`;
    }
    if (modeId === 'gemgrab') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><polygon points="24,4 39,16 33,43 15,43 9,16" fill="#e879f9" stroke="#050a14" stroke-width="2.6"/><polygon points="24,8 34,17 29,38 19,38 14,17" fill="#f5d0fe"/><polygon points="24,12 30,18 24,33 18,18" fill="#c026d3"/><polygon points="24,12 27,18 24,23 21,18" fill="#ffffff"/></svg>`;
    }
    if (modeId === 'heist') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><rect x="7" y="8" width="34" height="32" rx="6" fill="#f59e0b" stroke="#050a14" stroke-width="2.8"/><rect x="12" y="13" width="24" height="22" rx="3" fill="#78350f" stroke="#fef08a" stroke-width="1.8"/><circle cx="24" cy="24" r="7.5" fill="#fde047" stroke="#050a14" stroke-width="2.2"/><path d="M24 16.5v15M16.5 24h15" stroke="#050a14" stroke-width="2.2"/><circle cx="24" cy="24" r="2.6" fill="#ffffff"/></svg>`;
    }
    if (modeId === 'tdm') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#450a0a" stroke="#fde047" stroke-width="2.6"/><path d="M13 35L33 11l4 4-20 24z" fill="#f8fafc" stroke="#050a14" stroke-width="2"/><path d="M35 35L15 11l-4 4 20 24z" fill="#fca5a5" stroke="#050a14" stroke-width="2"/><circle cx="24" cy="24" r="5" fill="#fde047" stroke="#050a14" stroke-width="2"/></svg>`;
    }
    // Control Point Clash
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="#082f49" stroke="#38f2ff" stroke-width="3"/><polygon points="24,11 35,17 35,31 24,37 13,31 13,17" fill="#38bdf8" stroke="#050a14" stroke-width="2"/><circle cx="24" cy="24" r="6" fill="#ffffff" stroke="#050a14" stroke-width="2"/></svg>`;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-6) return false;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  class MechArenaGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.miniCanvas = document.getElementById('minimapCanvas');
      this.miniCtx = this.miniCanvas.getContext('2d');
      this.hangarCanvas = document.getElementById('hangarStageCanvas');
      this.hangarCtx = this.hangarCanvas ? this.hangarCanvas.getContext('2d') : null;
      this.audio = new ArenaAudio();

      this.targetFps = CFG.DEFAULT_FPS || 30;
      this.gfxMode = CFG.DEFAULT_GFX_MODE || 'balanced';
      this.paused = false;
      this.linkedFire = CFG.LINKED_FIRE_DEFAULT !== false;

      // Full-Screen View State: 'hangar' (Dedicated Full-Screen Hangar!) | 'arena' (Live 5v5 Match)
      this.screen = 'hangar';
      this.hangarTab = 'mechs'; // 'mechs' | 'weapons' | 'arenas'
      this.mechCat = 'All';
      this.weaponCat = 'All';
      this.microCat = 'All';
      this.skinCat = 'All';
      this.editingPilotId = null;

      this.mode = 'control';
      this.mapId = this.pickRandomMap(false);
      this.matchStarted = false;

      this.keys = Object.create(null);
      this.mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, wx: 0, wy: 0, left: false, right: false };

      this.elapsed = 0;
      this.countdownTimer = 0;
      this.countdownGoTimer = 0;
      this.lastCountdownNum = 0;
      this.hudTimer = 0;
      this.fpsCount = 0;
      this.fpsAccum = 0;
      this.measuredFps = this.targetFps;
      this.camShake = 0;
      this.bannerTimer = 0;

      this.initProfile();
      this.loadProfile();

      this.bindUI();
      this.bindInput();
      this.resize();
      this.remoteMechs = new Map();
      this.seenWinTokens = new Set();
      this.lastWinSync = null;
      this.netSyncTimer = 0;
      this.netPruneTimer = 0;
      this.initLiveMultiplayer();
      this.startMatch(this.mapId, this.mode, true);
      this.showHangarScreen(true);
      this.updatePlayerNameUI();
      if (!this.playerName) this.openNameModal(false);

      this.lastFrameTs = performance.now();
      this.scheduleNextFrame();
    }

    initLiveMultiplayer() {
      const MP = global.MechArenaMultiplayer;
      if (!MP || !MP.LiveMultiplayer) return;
      this.net = new MP.LiveMultiplayer({
        onStatus: () => this.updateOnlineBadges(),
        onPeerJoin: (p) => {
          this.updateOnlineBadges();
          if (this.screen === 'arena' && p.sc === 'arena') {
            this.showBanner(`★ ${(p.n || 'PILOT').toUpperCase()} JOINED LIVE!`, '#fde047', 1.8);
          }
        },
        onPeerState: (p) => this.handleRemotePeerState(p),
        onPeerFire: (ev) => this.handleRemotePeerFire(ev),
        onPeerHit: (ev) => this.handleRemotePeerHit(ev),
        onPeerMatchEnd: (ev) => this.handleRemoteMatchEnd(ev),
        onPeerCubeShare: (ev) => this.handleRemoteCubeShare(ev),
        onPeerLeave: (id, old) => {
          this.remoteMechs.delete(id);
          this.updateOnlineBadges();
          if (this.mode === 'duo_showdown') this.syncDuoAiPartner();
          if (this.screen === 'arena' && old && old.sc === 'arena' && old.md === this.mode) {
            this.showBanner(`${(old.n || 'PILOT').toUpperCase()} LEFT THE ARENA`, '#94a3b8', 1.4);
          }
        },
      });
      this.updateOnlineBadges();
    }

    updateOnlineBadges() {
      const count = this.net ? this.net.getOnlineCount() : 1;
      const arenaCount = this.net ? this.net.getActiveArenaPeers().length : 0;
      const label = count > 1
        ? `🟢 ${count} Live${arenaCount > 0 ? ` (${arenaCount} Fighting)` : ''}`
        : '🟢 1 Live';
      const hb = document.getElementById('hangarOnlineBadge');
      if (hb) {
        hb.textContent = label;
        hb.style.borderColor = count > 1 ? '#fde047' : 'rgba(74,222,128,0.55)';
        hb.style.color = count > 1 ? '#fde047' : '#86efac';
      }
      const ab = document.getElementById('arenaOnlineBadge');
      if (ab) {
        ab.textContent = `🟢 ${count} Live`;
        ab.style.borderColor = count > 1 ? '#fde047' : 'rgba(74,222,128,0.55)';
        ab.style.color = count > 1 ? '#fde047' : '#86efac';
      }
    }

    getRemoteTeamForMode(peerId) {
      return (this.mode === 'showdown' || this.mode === 'testrange') ? ('live_' + peerId) : 'blue';
    }

    getLivePlayerSlotIndex() {
      if (!this.net || !this.net.id) return 0;
      const ids = [this.net.id];
      if (this.net.peers) {
        for (const [id, p] of this.net.peers.entries()) {
          if (p && p.sc === 'arena' && p.md === this.mode && !p.mo) ids.push(id);
        }
      }
      ids.sort();
      const idx = ids.indexOf(this.net.id);
      return idx >= 0 ? idx : 0;
    }

    getPlayerSpawnPosForSlot(slot) {
      const spawns = this.map.blueSpawns;
      if (this.mode === 'duo_showdown') {
        const cx = this.map.width * 0.5, cy = this.map.height * 0.5;
        const rx = this.map.width * 0.40;
        const s = slot % 4;
        if (s === 0) return { x: cx - rx, y: cy - 46 };
        if (s === 1) return { x: cx - rx + 24, y: cy + 46 };
        return { x: cx - rx + s * 26, y: cy + (s % 2 === 0 ? -46 : 46) };
      }
      if (this.mode === 'showdown') {
        const cx = this.map.width * 0.5, cy = this.map.height * 0.5;
        const rx = this.map.width * 0.40, ry = this.map.height * 0.39;
        const ang = ((slot % 10) / 10) * Math.PI * 2;
        return { x: cx + Math.cos(ang + Math.PI) * rx, y: cy + Math.sin(ang + Math.PI) * ry };
      }
      const sp = spawns[slot % spawns.length];
      return { x: sp.x, y: sp.y };
    }

    separateLiveSpawnOverlap() {
      if (!this.net || !this.player || !this.player.alive || !this.remoteMechs) return;
      if (this.countdownTimer <= 0 && (this.matchElapsed || 0) > 1.0) return;
      for (const rm of this.remoteMechs.values()) {
        if (!rm.alive) continue;
        if (Math.hypot(rm.x - this.player.x, rm.y - this.player.y) < 58 && this.net.id > rm.remoteId) {
          const newSlot = Math.max(1, this.getLivePlayerSlotIndex());
          this.player.spawnIdx = newSlot % this.map.blueSpawns.length;
          const pos = this.getPlayerSpawnPosForSlot(newSlot);
          this.player.x = pos.x;
          this.player.y = pos.y;
          resolveCircleWalls(this.player, MECH_DEFS[this.player.mechId].radius + 6, this.map);
          if (this.cam) { this.cam.x = this.player.x; this.cam.y = this.player.y; }
          this.netSyncTimer = 0;
          break;
        }
      }
    }

    hasLiveDuoPartner() {
      if (this.net && this.net.peers) {
        for (const p of this.net.peers.values()) {
          if (p && p.sc === 'arena' && p.md === 'duo_showdown' && !p.mo) return true;
        }
      }
      return false;
    }

    syncDuoAiPartner() {
      if (this.mode !== 'duo_showdown' || !this.mechs || this.matchOver) return;
      const hasLive = this.hasLiveDuoPartner();
      const hasBot = this.mechs.some((m) => m.id === 'blue_partner');
      if (hasLive && hasBot) {
        this.mechs = this.mechs.filter((m) => m.id !== 'blue_partner');
        if (this.screen === 'arena') {
          this.showBanner('★ LIVE DUO PARTNER CONNECTED — AI BOT DISMISSED!', '#38f2ff', 1.8);
        }
      } else if (!hasLive && !hasBot && this.player && this.map) {
        const botLv = (this.aiProfile && this.aiProfile.botLv) || 1;
        const partner = this.createMechEntity({
          id: 'blue_partner', callsign: BLUE_NAMES[0], team: 'blue', isPlayer: false,
          mechId: 'paragon', leftWeapon: 'autocannon', rightWeapon: 'plasma',
          rank: botLv, botWeapLv: botLv, spawnIdx: 1,
        });
        partner.x = clamp(this.player.x + 36, 70, this.map.width - 70);
        partner.y = clamp(this.player.y + 44, 70, this.map.height - 70);
        resolveCircleWalls(partner, MECH_DEFS[partner.mechId].radius + 6, this.map);
        this.mechs.push(partner);
      }
    }

    getDuoBlueMate(excludeMech = null) {
      if (this.mechs) {
        for (const mm of this.mechs) {
          if (mm !== excludeMech && mm.alive && mm.team === 'blue') return mm;
        }
      }
      if (this.remoteMechs) {
        for (const rm of this.remoteMechs.values()) {
          if (rm !== excludeMech && rm.alive && rm.team === 'blue' && rm.mode === 'duo_showdown' && !rm.matchOver) return rm;
        }
      }
      return null;
    }

    handleRemoteMatchEnd(ev) {
      if (this.screen !== 'arena' || this.matchOver) return;
      if (!ev || ev.md !== this.mode) return;
      if (this.mode === 'showdown' || this.mode === 'testrange') return;
      if (ev.wid && this.seenWinTokens) {
        if (this.seenWinTokens.has(ev.wid)) return;
        this.seenWinTokens.add(ev.wid);
      }

      if (this.mode === 'duo_showdown') {
        if (ev.win === 'blue') {
          this.countdownTimer = 0;
          this.countdownGoTimer = 0;
          this.showdownPlace = ev.place || 1;
          this.showBanner(`★ ${(ev.by || 'TEAMMATE').toUpperCase()} WON — DUO VICTORY!`, '#fde047', 2.5);
          this.finishMatch('blue', true);
        } else if (ev.win === 'red' && this.player && !this.player.alive) {
          this.countdownTimer = 0;
          this.countdownGoTimer = 0;
          this.showdownPlace = ev.place || 3;
          this.finishMatch('red', true);
        }
      } else if (ev.win === 'blue') {
        this.countdownTimer = 0;
        this.countdownGoTimer = 0;
        this.showBanner(`★ ${(ev.by || 'TEAMMATE').toUpperCase()} WON — TEAM VICTORY!`, '#fde047', 2.5);
        this.finishMatch('blue', true);
      }
    }

    handleRemoteCubeShare(ev) {
      if (this.screen !== 'arena' || this.matchOver || this.mode !== 'duo_showdown') return;
      if (!ev || ev.md !== 'duo_showdown' || !this.player || !this.player.alive) return;
      const p = this.player;
      p.powerCubes = (p.powerCubes || 0) + 1;
      const bonusHp = Math.round(MECH_DEFS[p.mechId].hp * 0.14);
      p.maxHp += bonusHp;
      p.hp = Math.min(p.maxHp, p.hp + bonusHp + 45);
      this.audio.coin();
      this.addFloatText(p.x, p.y - 26, `PARTNER CELL ⚡${p.powerCubes}`, '#4ade80', 15);
    }

    handleRemotePeerState(p) {
      this.updateOnlineBadges();
      if (p.sc !== 'arena' || (this.mode === 'duo_showdown' && p.md !== 'duo_showdown')) {
        const had = this.remoteMechs.delete(p.id);
        if (had && this.mode === 'duo_showdown') this.syncDuoAiPartner();
        return;
      }
      const mechId = MECH_DEFS[p.m] ? p.m : 'lancer';
      const lw = WEAPON_DEFS[p.lw] ? p.lw : 'autocannon';
      const rw = WEAPON_DEFS[p.rw] ? p.rw : 'plasma';
      const skinId = (MECH_SKINS && MECH_SKINS[p.sk]) ? p.sk : 'default';
      const team = this.getRemoteTeamForMode(p.id);
      const rx = clamp(Number(p.x) || 400, 50, (this.map ? this.map.width : 3000) - 50);
      const ry = clamp(Number(p.y) || 950, 50, (this.map ? this.map.height : 1900) - 50);

      let rm = this.remoteMechs.get(p.id);
      if (!rm) {
        rm = {
          id: 'remote_' + p.id,
          remoteId: p.id,
          isRemotePlayer: true,
          isPlayer: false,
          callsign: this.sanitizePlayerName(p.n || 'PILOT') || 'PILOT',
          team,
          mechId,
          skinId,
          rank: p.lv || 1,
          x: rx, y: ry,
          targetX: rx, targetY: ry,
          vx: Number(p.vx) || 0, vy: Number(p.vy) || 0,
          legAngle: Number(p.la) || 0,
          aimAngle: Number(p.aa) || 0,
          targetLeg: Number(p.la) || 0,
          targetAim: Number(p.aa) || 0,
          walkPhase: 0,
          hp: Number(p.hp) || MECH_DEFS[mechId].hp,
          maxHp: Math.max(1, Number(p.mhp) || MECH_DEFS[mechId].hp),
          shieldHp: Number(p.sh) || 0,
          shieldTimer: (Number(p.sh) || 0) > 0 ? 1 : 0,
          shieldFullDome: false,
          alive: p.al !== false,
          leftWeapon: lw, rightWeapon: rw,
          leftLevel: 1, rightLevel: 1,
          leftRecoil: 0, rightRecoil: 0,
          jumpTimer: p.jp ? 0.35 : 0,
          stealthTimer: 0, phaseTimer: 0, overdriveTimer: 0, predatorTimer: 0,
          healAuraTimer: 0, overchargeTimer: 0, markedTimer: 0,
          stunTimer: 0, slowTimer: 0, overheatTimer: 0, hitFlash: 0,
          gems: Number(p.gm) || 0, powerCubes: Number(p.pc) || 0,
          mode: p.md || 'control',
          mapId: p.mp || '',
          matchOver: !!p.mo,
        };
        this.remoteMechs.set(p.id, rm);
        if (this.screen === 'arena') {
          this.showBanner(`★ ${rm.callsign.toUpperCase()} ENTERED THE BATTLE!`, '#fde047', 1.8);
        }
      } else {
        rm.callsign = this.sanitizePlayerName(p.n || rm.callsign) || 'PILOT';
        rm.team = team;
        rm.mechId = mechId;
        rm.skinId = skinId;
        rm.leftWeapon = lw;
        rm.rightWeapon = rw;
        rm.targetX = rx;
        rm.targetY = ry;
        if (Math.hypot(rm.targetX - rm.x, rm.targetY - rm.y) > 420) {
          rm.x = rm.targetX;
          rm.y = rm.targetY;
        }
        rm.vx = Number(p.vx) || 0;
        rm.vy = Number(p.vy) || 0;
        rm.targetLeg = Number(p.la) || 0;
        rm.targetAim = Number(p.aa) || 0;
        rm.hp = Number(p.hp) || 0;
        rm.maxHp = Math.max(1, Number(p.mhp) || rm.maxHp);
        rm.shieldHp = Number(p.sh) || 0;
        rm.shieldTimer = rm.shieldHp > 0 ? 1 : 0;
        rm.alive = p.al !== false;
        rm.jumpTimer = p.jp ? 0.35 : 0;
        rm.gems = Number(p.gm) || 0;
        rm.powerCubes = Number(p.pc) || 0;
        rm.mode = p.md || rm.mode;
        rm.mapId = p.mp || rm.mapId;
        rm.matchOver = !!p.mo;
      }
      if (this.mode === 'duo_showdown') {
        this.syncDuoAiPartner();
      }
      this.separateLiveSpawnOverlap();
      if (p.wi && p.wi.wid && this.seenWinTokens && !this.seenWinTokens.has(p.wi.wid)) {
        this.handleRemoteMatchEnd(p.wi);
      }
    }

    handleRemotePeerFire(ev) {
      if (this.screen !== 'arena' || this.matchOver) return;
      const rm = this.remoteMechs.get(ev.id);
      if (!rm || !rm.alive) return;
      const w = WEAPON_DEFS[ev.wid] || WEAPON_DEFS.autocannon;
      const sx = Number(ev.x) || rm.x;
      const sy = Number(ev.y) || rm.y;
      const ang = Number(ev.a) || rm.aimAngle || 0;
      const pSpeed = Number(ev.spd) || w.projSpeed || 900;
      const dmg = Math.max(1, Number(ev.dmg) || w.damage || 20);
      if (ev.side === 'left') rm.leftRecoil = 1.0; else rm.rightRecoil = 1.0;

      const count = w.pellets || w.burst || 1;
      for (let b = 0; b < count; b++) {
        const sp = (b - (count - 1) * 0.5) * (w.burst ? 0.14 : (w.spread || 0.04) * 0.6);
        const fa = ang + sp;
        this.projectiles.push({
          x: sx, y: sy, prevX: sx, prevY: sy,
          vx: Math.cos(fa) * pSpeed, vy: Math.sin(fa) * pSpeed,
          speed: pSpeed, damage: dmg, owner: rm, team: rm.team,
          weaponShort: w.short, kind: w.kind, color: w.color, radius: w.radius,
          life: (w.range || 720) / pSpeed,
          splash: w.splash || 0, pierce: !!w.pierce, wallPierce: w.wallPierce || 0, overWalls: !!w.overWalls,
          freeze: !!w.freeze, overheat: !!w.overheat, implosion: !!w.implosion,
          chain: w.chain || 0, bouncesLeft: w.bounce || 0,
          guided: !!w.homing, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
          fromRemote: true,
        });
      }
      if (this.gfxMode !== 'eco') {
        this.muzzleFlashes.push({ x: sx, y: sy, angle: ang, color: w.color || '#fde047', size: 13, life: 0.085, maxLife: 0.085 });
      }
    }

    handleRemotePeerHit(ev) {
      if (this.screen !== 'arena' || this.matchOver || !this.player || !this.player.alive) return;
      if (this.mode !== 'showdown' && this.mode !== 'testrange') return;
      const dmg = clamp(Math.round(Number(ev.dmg) || 0), 1, 260);
      const rm = this.remoteMechs.get(ev.id) || { id: 'remote_' + ev.id, callsign: this.sanitizePlayerName(ev.fromName || 'PILOT') || 'PILOT', team: 'live_' + ev.id, isPlayer: false, isRemotePlayer: true };
      this.applyDamage(this.player, dmg, rm, ev.w || 'LIVE');
    }

    updateLiveMultiplayer(dt) {
      if (!this.net) return;
      this.netPruneTimer += dt;
      if (this.netPruneTimer >= 1.0) {
        this.netPruneTimer = 0;
        this.net.pruneStale(5500);
        this.updateOnlineBadges();
      }
      // Smoothly interpolate all live remote player mechs at full frame rate
      for (const rm of this.remoteMechs.values()) {
        rm.team = this.getRemoteTeamForMode(rm.remoteId);
        rm.leftRecoil = Math.max(0, (rm.leftRecoil || 0) - dt * 7);
        rm.rightRecoil = Math.max(0, (rm.rightRecoil || 0) - dt * 7);
        rm.hitFlash = Math.max(0, (rm.hitFlash || 0) - dt);
        const blend = clamp(dt * 14, 0, 1);
        rm.x = lerp(rm.x, rm.targetX + rm.vx * dt * 0.5, blend);
        rm.y = lerp(rm.y, rm.targetY + rm.vy * dt * 0.5, blend);
        rm.legAngle += angleDiff(rm.legAngle, rm.targetLeg) * blend;
        rm.aimAngle += angleDiff(rm.aimAngle, rm.targetAim) * blend;
        const spd = Math.hypot(rm.vx, rm.vy);
        if (spd > 15 && rm.alive) rm.walkPhase += dt * (spd / 32);
      }

      this.netSyncTimer -= dt;
      if (this.netSyncTimer <= 0) {
        if (this.screen === 'arena' && this.player) {
          this.netSyncTimer = 0.075;
          const p = this.player;
          this.net.sendState({
            sc: 'arena',
            n: this.playerName || 'PILOT',
            md: this.mode,
            mp: this.mapId,
            m: p.mechId,
            sk: p.skinId || 'default',
            lw: p.leftWeapon,
            rw: p.rightWeapon,
            x: Math.round(p.x),
            y: Math.round(p.y),
            vx: Math.round(p.vx || 0),
            vy: Math.round(p.vy || 0),
            la: Number((p.legAngle || 0).toFixed(2)),
            aa: Number((p.aimAngle || 0).toFixed(2)),
            hp: Math.round(p.hp),
            mhp: Math.round(p.maxHp),
            sh: Math.round(p.shieldHp || 0),
            al: !!p.alive,
            jp: (p.jumpTimer || 0) > 0 ? 1 : 0,
            gm: p.gems || 0,
            pc: p.powerCubes || 0,
            lv: p.rank || 1,
            mo: this.matchOver ? 1 : 0,
            wi: this.matchOver ? this.lastWinSync : null,
          });
        } else {
          this.netSyncTimer = 2.0;
          this.net.sendState({
            sc: 'hangar',
            n: this.playerName || 'PILOT',
            md: this.mode,
            mp: this.mapId,
          });
        }
      }
    }

    pickRandomMap(avoidCurrent = true) {
      if (avoidCurrent && this.net) {
        const liveMap = this.net.getPreferredLiveMap(this.mode);
        if (liveMap && ARENA_MAPS[liveMap]) return liveMap;
      }
      const pool = avoidCurrent && MAP_ORDER.length > 1
        ? MAP_ORDER.filter((id) => id !== this.mapId)
        : MAP_ORDER;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    initProfile() {
      this.playerName = '';
      this.platinum = CFG.STARTING_PLATINUM || 200;
      this.unlockedMechs = ['lancer', 'paragon', 'panther'];
      this.unlockedWeapons = ['autocannon', 'plasma', 'javelin'];
      this.mechRanks = {};
      MECH_ORDER.forEach((id) => { this.mechRanks[id] = 1; });
      this.weaponLevels = {};
      WEAPON_ORDER.forEach((id) => { this.weaponLevels[id] = 1; });
      this.deck = [
        { mechId: 'lancer', leftWeapon: 'autocannon', rightWeapon: 'javelin' },
        { mechId: 'paragon', leftWeapon: 'plasma', rightWeapon: 'plasma' },
        { mechId: 'panther', leftWeapon: 'autocannon', rightWeapon: 'plasma' },
      ];
      this.activeDeckSlot = 0;
      this.totalWins = 0;
      this.totalKills = 0;
      // Fortnite-style Ranked Profile (Bronze I -> Unreal!)
      this.rankPoints = 0;
      this.rankLosses = 0;
      this.rankWinStreak = 0;
      this.bestRankPoints = 0;
      // Micro Upgrades (Owned & up to 4 Active Equipped Tech-Chips!)
      this.ownedMicros = [];
      this.equippedMicros = [];
      // Skins, Pilots, Supply Crates, Missions & Trophy Road!
      this.ownedSkins = ['default'];
      this.baySkins = ['default', 'default', 'default'];
      this.ownedPilots = ['rookie'];
      this.bayPilots = ['rookie', 'rookie', 'rookie'];
      this.pilotLevels = {};
      PILOT_ORDER.forEach((id) => { this.pilotLevels[id] = 1; });
      this.pilotCustom = {};
      this.freeCrates = { bronze: 1, gold: 0, cyber: 0 };
      this.missionStats = { kills: 0, crits: 0, captures: 0, drones: 0, walls: 0, wins: 0, bossKills: 0 };
      this.claimedMissions = [];
      this.claimedRoad = [];
      this.bestSurvivalWave = 0;
      this.lastBossRaidDate = null;
      this.favoriteMechs = [];
      this.favoriteWeapons = [];
    }

    // ---- Daily Boss Raid Rotation (1 Fight Per Real Calendar Day + Random Non-Repeating Boss!) ----
    getDailyBossInfo() {
      const now = new Date();
      const y = now.getFullYear(), mo = now.getMonth() + 1, d = now.getDate();
      const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
      const dateKey = `${y}-${pad2(mo)}-${pad2(d)}`;
      const epochDay = Math.floor(Date.UTC(2025, 0, 1) / 86400000);
      const todayDay = Math.max(0, Math.floor(Date.UTC(y, mo - 1, d) / 86400000) - epochDay);
      const bossTypes = ['colossus', 'hydra', 'valkyrie', 'tremor', 'aeon'];
      const bossNames = {
        colossus: 'IRONCLAD MK-IX',
        hydra: 'CRYO-LEVIATHAN 07',
        valkyrie: 'SKYREAVER-9',
        tremor: 'TREMOR-X',
        aeon: 'AEON CARRIER',
      };
      const pickForOffset = (dayOffset) => {
        let idx = 0;
        const limit = Math.min(20000, Math.max(0, dayOffset));
        for (let k = 1; k <= limit; k++) {
          const h = Math.imul((k + 37) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
          idx = (idx + 1 + ((h >>> 13) % 4)) % 5; // Random step 1..4 mod 5 -> alternates across all 5 bosses, never repeats!
        }
        return bossTypes[idx];
      };
      const bossType = pickForOffset(todayDay);
      const tomorrowType = pickForOffset(todayDay + 1);
      const nextMidnight = new Date(y, mo - 1, d + 1, 0, 0, 0, 0);
      const msLeft = Math.max(60000, nextMidnight.getTime() - now.getTime());
      const hrsLeft = Math.floor(msLeft / 3600000);
      const minsLeft = Math.floor((msLeft % 3600000) / 60000);
      const resetText = `Resets in ${hrsLeft}h ${minsLeft}m`;
      return {
        dateKey,
        bossType,
        bossName: bossNames[bossType],
        tomorrowType,
        tomorrowName: bossNames[tomorrowType],
        foughtToday: this.lastBossRaidDate === dateKey,
        resetText,
      };
    }

    getPilotDisplayName(pid) {
      const custom = this.pilotCustom && this.pilotCustom[pid];
      return (custom && custom.name && custom.name.trim()) ? custom.name.trim() : (PILOTS[pid] ? PILOTS[pid].name : 'Pilot');
    }

    getPlayerPilot(slot = this.activeDeckSlot) {
      const pid = (this.bayPilots && this.bayPilots[slot]) || 'rookie';
      const base = PILOTS[pid] || PILOTS.rookie;
      const lv = (this.pilotLevels && this.pilotLevels[pid]) || 1;
      const custom = (this.pilotCustom && this.pilotCustom[pid]) || null;
      return {
        ...base,
        name: this.getPilotDisplayName(pid),
        col: (custom && custom.suit && custom.suit !== 'default') ? custom.suit : base.col,
        visor: (custom && custom.visor && custom.visor !== 'default') ? custom.visor : base.visor,
        level: lv,
        bonuses: getScaledPilotBonuses(pid, lv),
      };
    }

    getPlayerSkin(slot = this.activeDeckSlot) {
      return (this.baySkins && this.baySkins[slot]) || 'default';
    }

    syncRankUnlocks() {
      if (getRankInfo(this.rankPoints).isUnreal && !this.ownedSkins.includes('unreal_cosmic')) {
        this.ownedSkins.push('unreal_cosmic');
      }
    }

    hasMicro(id) {
      return !!(this.equippedMicros && this.equippedMicros.includes(id));
    }

    getMagSize(m, w) {
      return (m && m.isPlayer && this.hasMicro('rapid_loader')) ? Math.ceil(w.magSize * 1.20) : w.magSize;
    }

    getReloadTime(m, w) {
      let r = w.reloadTime;
      const mDef = m ? MECH_DEFS[m.mechId] : null;
      if (mDef && mDef.traitKey === 'reloadMul') r *= mDef.traitVal;
      if (m && m.isPlayer) {
        if (this.hasMicro('rapid_loader')) r *= 0.70;
        const pb = this.getPlayerPilot().bonuses || {};
        if (pb.reloadMul) r *= pb.reloadMul;
      }
      return r;
    }

    getAbilityCd(m, def) {
      if (m && m.isPlayer && this.mode === 'testrange') return 0.8;
      let cd = def.abilityCd;
      if (def && def.traitKey === 'cdMul') cd *= def.traitVal;
      if (m && m.isPlayer) {
        if (this.hasMicro('ability_overclock')) cd *= 0.75;
        const pb = this.getPlayerPilot().bonuses || {};
        if (pb.cdMul) cd *= pb.cdMul;
      } else if (m && !m.isPlayer && this.aiProfile) {
        cd *= this.aiProfile.abilityCdMul;
      }
      return cd;
    }

    scaleRewardPt(basePt) {
      return this.hasMicro('bounty_scanner') ? Math.round(basePt * 1.30) : basePt;
    }

    // ---- Rank-Scaled AI Difficulty & Experience Profile (Bronze I Rookie -> Unreal Master!) ----
    getRankAiProfile() {
      const r = getRankInfo(this.rankPoints);
      const idx = r.index; // 0 (Bronze I) .. 17 (Unreal)
      const t = clamp(idx / 17, 0, 1);
      const tierLabel = idx <= 2 ? 'ROOKIE'
        : idx <= 5 ? 'TRAINED'
        : idx <= 8 ? 'SKILLED'
        : idx <= 11 ? 'VETERAN'
        : idx <= 14 ? 'EXPERT'
        : idx <= 16 ? 'APEX PRO'
        : 'SOVEREIGN MASTER';
      const maxPoolTier = idx <= 2 ? 1 : idx <= 5 ? 2 : idx <= 10 ? 3 : 4; // 1=Common/Uncommon .. 4=Legendary
      const botLv = clamp(Math.round(1 + t * (MAX_UPGRADE_LEVEL - 1) * 0.92), 1, MAX_UPGRADE_LEVEL);
      return {
        idx, t, tierLabel, maxPoolTier, botLv,
        moveMul: lerp(0.78, 1.04, t),
        turnRate: lerp(4.2, 15.5, t),
        aimJitter: lerp(0.28, 0.025, t),     // Rookies miss more; Unreal locks on!
        leadFactor: clamp((t - 0.22) * 1.15, 0, 0.92), // Gold+ leads moving targets!
        fireCdMul: lerp(1.62, 0.94, t),      // Rookies shoot slower; Pros fire aggressively!
        dmgMul: lerp(0.76, 1.06, t),         // Lower ranks hit softer; high ranks hit hard!
        thinkMin: lerp(1.10, 0.28, t),
        thinkSpan: lerp(0.65, 0.22, t),
        abilityChance: lerp(0.18, 0.96, t),
        abilityCdMul: lerp(1.55, 0.92, t),
        seekTerminals: idx >= 6,             // Gold+ actively hunts Drone/Surge/Strike terminals!
        avoidHazards: idx >= 8,              // Gold III+ steers around active Lava/Cryo/EMP vents!
        flankStrafe: lerp(0.22, 0.72, t),    // High ranks circle-strafe to hunt Backshot Crits!
        bossHpMul: lerp(0.65, 1.38, t),
        bossCdMul: lerp(1.32, 0.78, t),
      };
    }

    saveProfile() {
      this.syncRankUnlocks();
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          playerName: this.playerName || '',
          platinum: this.platinum,
          unlockedMechs: this.unlockedMechs,
          unlockedWeapons: this.unlockedWeapons,
          mechRanks: this.mechRanks,
          weaponLevels: this.weaponLevels,
          deck: this.deck,
          totalWins: this.totalWins,
          totalKills: this.totalKills,
          rankPoints: this.rankPoints,
          rankLosses: this.rankLosses,
          rankWinStreak: this.rankWinStreak,
          bestRankPoints: this.bestRankPoints,
          ownedMicros: this.ownedMicros,
          equippedMicros: this.equippedMicros,
          ownedSkins: this.ownedSkins,
          baySkins: this.baySkins,
          ownedPilots: this.ownedPilots,
          bayPilots: this.bayPilots,
          pilotLevels: this.pilotLevels,
          pilotCustom: this.pilotCustom,
          freeCrates: this.freeCrates,
          missionStats: this.missionStats,
          claimedMissions: this.claimedMissions,
          claimedRoad: this.claimedRoad,
          bestSurvivalWave: this.bestSurvivalWave,
          lastBossRaidDate: this.lastBossRaidDate,
          favoriteMechs: this.favoriteMechs,
          favoriteWeapons: this.favoriteWeapons,
          mapId: this.mapId,
          mode: this.mode,
        }));
      } catch (_) {}
    }

    loadProfile() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (!d || typeof d.platinum !== 'number') return;
        if (typeof d.playerName === 'string') this.playerName = this.sanitizePlayerName(d.playerName);
        this.platinum = d.platinum;
        if (Array.isArray(d.unlockedMechs)) this.unlockedMechs = d.unlockedMechs;
        if (Array.isArray(d.unlockedWeapons)) this.unlockedWeapons = d.unlockedWeapons;
        if (d.mechRanks) Object.assign(this.mechRanks, d.mechRanks);
        if (d.weaponLevels) Object.assign(this.weaponLevels, d.weaponLevels);
        if (Array.isArray(d.deck) && d.deck.length === 3) this.deck = d.deck;
        this.totalWins = d.totalWins || 0;
        this.totalKills = d.totalKills || 0;
        if (typeof d.rankPoints === 'number') this.rankPoints = Math.max(0, Math.floor(d.rankPoints));
        if (typeof d.rankLosses === 'number') this.rankLosses = Math.max(0, Math.floor(d.rankLosses));
        if (typeof d.rankWinStreak === 'number') this.rankWinStreak = Math.max(0, Math.floor(d.rankWinStreak));
        if (typeof d.bestRankPoints === 'number') this.bestRankPoints = Math.max(this.rankPoints, Math.floor(d.bestRankPoints));
        else this.bestRankPoints = this.rankPoints;
        if (Array.isArray(d.ownedMicros)) {
          this.ownedMicros = d.ownedMicros.filter((id) => !!MICRO_UPGRADES[id]);
        }
        if (Array.isArray(d.equippedMicros)) {
          this.equippedMicros = d.equippedMicros
            .filter((id) => this.ownedMicros.includes(id) && !!MICRO_UPGRADES[id])
            .slice(0, MAX_EQUIPPED_MICROS);
        }
        if (Array.isArray(d.ownedSkins)) this.ownedSkins = Array.from(new Set(['default', ...d.ownedSkins.filter((id) => !!MECH_SKINS[id])]));
        if (Array.isArray(d.baySkins) && d.baySkins.length === 3) this.baySkins = d.baySkins.map((id) => MECH_SKINS[id] ? id : 'default');
        if (Array.isArray(d.ownedPilots)) this.ownedPilots = Array.from(new Set(['rookie', ...d.ownedPilots.filter((id) => !!PILOTS[id])]));
        if (Array.isArray(d.bayPilots) && d.bayPilots.length === 3) this.bayPilots = d.bayPilots.map((id) => PILOTS[id] ? id : 'rookie');
        if (d.pilotLevels && typeof d.pilotLevels === 'object') Object.assign(this.pilotLevels, d.pilotLevels);
        if (d.pilotCustom && typeof d.pilotCustom === 'object') this.pilotCustom = d.pilotCustom;
        if (d.freeCrates && typeof d.freeCrates === 'object') {
          this.freeCrates = { bronze: d.freeCrates.bronze || 0, gold: d.freeCrates.gold || 0, cyber: d.freeCrates.cyber || 0 };
        }
        if (d.missionStats && typeof d.missionStats === 'object') Object.assign(this.missionStats, d.missionStats);
        if (Array.isArray(d.claimedMissions)) this.claimedMissions = d.claimedMissions;
        if (Array.isArray(d.claimedRoad)) this.claimedRoad = d.claimedRoad;
        if (typeof d.bestSurvivalWave === 'number') this.bestSurvivalWave = Math.max(0, Math.floor(d.bestSurvivalWave));
        if (typeof d.lastBossRaidDate === 'string') this.lastBossRaidDate = d.lastBossRaidDate;
        if (Array.isArray(d.favoriteMechs)) this.favoriteMechs = d.favoriteMechs.filter((id) => !!MECH_DEFS[id]);
        if (Array.isArray(d.favoriteWeapons)) this.favoriteWeapons = d.favoriteWeapons.filter((id) => !!WEAPON_DEFS[id]);
        this.syncRankUnlocks();
        if (VALID_MODES.includes(d.mode)) this.mode = d.mode;
        if (this.mode === 'boss_raid' && this.getDailyBossInfo().foughtToday) this.mode = 'control';
      } catch (_) {}
    }

    updateRankBadges() {
      const r = getRankInfo(this.rankPoints);
      const hb = document.getElementById('hangarRankBadge');
      if (hb) {
        hb.style.borderColor = r.col;
        hb.innerHTML = `
          ${renderRankCrestSVG(r, 28)}
          <span class="rank-pill-info">
            <span class="rank-pill-name" style="color:${r.accent};">${r.name}</span>
            <span class="rank-pill-sub">${r.isUnreal ? `${r.rp} RP • APEX` : `${r.pct}% to ${r.nextName}`}</span>
            <span class="rank-mini-bar"><span class="rank-mini-fill" style="width:${r.pct}%;background:linear-gradient(90deg,${r.col},${r.accent});display:block;"></span></span>
          </span>
        `;
      }
      const ab = document.getElementById('arenaRankBadge');
      if (ab) {
        ab.style.borderColor = r.col;
        ab.innerHTML = `
          ${renderRankCrestSVG(r, 20)}
          <span style="font-size:11px;font-weight:900;color:${r.accent};white-space:nowrap;">${r.name} <span style="color:#cbd5e1;font-weight:800;">${r.progressText}</span></span>
        `;
      }
    }

    // ---- Switch Between Full-Screen Hangar Page & Live 5v5 Arena! ----
    showHangarScreen(open) {
      this.screen = open ? 'hangar' : 'arena';
      const hs = document.getElementById('hangarScreen');
      const aw = document.getElementById('arenaScreen');
      if (hs) hs.style.display = open ? 'flex' : 'none';
      if (aw) aw.style.display = open ? 'none' : 'block';
      this.hideModal('matchOverModal');
      this.hideModal('helpModal');

      if (open) {
        this.mouse.left = false;
        this.mouse.right = false;
        this.audio.stopBattleMusic();
        this.lastWinSync = null;
        this.netSyncTimer = 0;
        this.updatePauseBtn();
        this.resizeHangarCanvas();
        this.renderHangarUI();
      } else {
        this.resize();
        this.updatePauseBtn();
        this.applyDeckToLivePlayer();
        if (!this.matchStarted || this.matchOver) {
          this.startMatch(this.mapId, this.mode, false);
        }
        this.syncBattleMusic();
      }
    }

    syncBattleMusic() {
      const shouldPlay = this.screen === 'arena' && !this.paused && !this.matchOver && !this.audio.musicMuted;
      if (shouldPlay) this.audio.startBattleMusic();
      else this.audio.stopBattleMusic();
    }

    resizeHangarCanvas() {
      if (!this.hangarCanvas) return;
      const rect = this.hangarCanvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      this.hangarCanvas.width = w;
      this.hangarCanvas.height = h;
    }

    openModeSelector() {
      // Populate top Brawl Header with active 3-Bay Mech thumbnails, live Rank Crest & Platinum Coins!
      const sqEl = document.getElementById('modeSquadStrip');
      if (sqEl) {
        sqEl.innerHTML = `<span style="font-size:10px;font-weight:900;color:#7dd3fc;margin-right:2px;">SQUAD</span>` + this.deck.map((sl, idx) => {
          const md = MECH_DEFS[sl.mechId] || MECH_DEFS.lancer;
          return `<img src="${R.getMechThumbDataURL(sl.mechId)}" class="${idx === this.activeDeckSlot ? 'active-bay' : ''}" title="Bay 0${idx + 1}: ${md.name}" alt="${md.name}" />`;
        }).join('');
      }
      const r = getRankInfo(this.rankPoints);
      const rkEl = document.getElementById('modeRankPill');
      if (rkEl) {
        rkEl.style.borderColor = r.col;
        rkEl.innerHTML = `${renderRankCrestSVG(r, 26)}<span class="rank-pill-info"><span class="rank-pill-name" style="color:${r.accent};">${r.name}</span><span class="rank-pill-sub">${r.progressText}</span></span>`;
      }
      const ptEl = document.getElementById('modePtVal');
      if (ptEl) ptEl.textContent = `${this.platinum} PC`;

      const grid = document.getElementById('modeCardsGrid');
      if (grid) {
        const dailyBoss = this.getDailyBossInfo();
        grid.innerHTML = GAME_MODES.map((gm) => {
          const isSel = this.mode === gm.id;
          const isBossCard = gm.id === 'boss_raid';
          const bossLocked = isBossCard && dailyBoss.foughtToday;
          const embSz = gm.span === 'span-6' ? 48 : 40;
          const slotLbl = isBossCard
            ? (bossLocked ? `✓ DAILY BOSS FOUGHT • ${dailyBoss.resetText.toUpperCase()}` : `DAILY CO-OP BOSS • 1 FIGHT PER DAY`)
            : gm.slotLabel;
          const tagTxt = isBossCard ? `TODAY'S BOSS: ${dailyBoss.bossName}` : gm.tag;
          const subTxt = isBossCard
            ? (bossLocked ? `TOMORROW: ${dailyBoss.tomorrowName}` : `1/1 READY TODAY • NEXT: ${dailyBoss.tomorrowName}`)
            : (gm.id === 'survival' && this.bestSurvivalWave > 0 ? `YOUR BEST: WAVE ${this.bestSurvivalWave}` : gm.subMeta);
          const pillTxt = bossLocked ? '🔒 DONE TODAY' : isBossCard ? 'FIGHT BOSS ▸' : 'PLAY ▸';
          const descTxt = bossLocked
            ? `You already fought today's Boss (${dailyBoss.bossName})! Come back tomorrow (${dailyBoss.resetText}) to battle ${dailyBoss.tomorrowName}!`
            : gm.desc;
          return `
            <button type="button" class="mode-card ${gm.cls} ${gm.span} ${isSel ? 'active-mode' : ''}" data-pick-mode="${gm.id}" ${bossLocked ? 'style="opacity:0.62;filter:grayscale(0.32);"' : ''}>
              ${isSel && !bossLocked ? '<span class="mode-selected-ribbon">★ SELECTED</span>' : bossLocked ? '<span class="mode-selected-ribbon" style="background:#334155;color:#cbd5e1;">✓ FOUGHT TODAY</span>' : ''}
              <div class="mode-banner">
                <div class="mode-icon">${renderModeEmblemSVG(gm.id, embSz)}</div>
                <div class="mode-head-txt">
                  <div class="mode-slot-lbl">${slotLbl}</div>
                  <div class="mode-name">${gm.name}</div>
                  <span class="mode-tag">${tagTxt}</span>
                </div>
              </div>
              <div class="mode-body">
                <div class="mode-desc">${descTxt}</div>
                <div class="mode-meta-row">
                  <div class="mode-reward">
                    <span>🏆 ${gm.reward}</span>
                    <small>🗺 ${subTxt}</small>
                  </div>
                  <span class="mode-play-pill">${pillTxt}</span>
                </div>
              </div>
            </button>
          `;
        }).join('');
        grid.querySelectorAll('[data-pick-mode]').forEach((btn) => {
          btn.onclick = () => {
            const chosen = btn.getAttribute('data-pick-mode');
            if (chosen === 'boss_raid' && this.getDailyBossInfo().foughtToday) {
              const db = this.getDailyBossInfo();
              this.audio.hit(false);
              btn.style.transform = 'scale(0.98)';
              setTimeout(() => { btn.style.transform = ''; }, 140);
              const sub = btn.querySelector('.mode-desc');
              if (sub) sub.textContent = `🔒 Daily limit reached (1 Boss Raid/day)! ${db.resetText} — Tomorrow's Boss: ${db.tomorrowName}!`;
              return;
            }
            this.mode = VALID_MODES.includes(chosen) ? chosen : 'control';
            this.saveProfile();
            this.audio.capture();
            this.hideModal('modeSelectModal');
            this.showHangarScreen(false);
            this.startMatch(this.pickRandomMap(true), this.mode, false);
          };
        });
      }
      const el = document.getElementById('modeSelectModal');
      if (el) el.style.display = 'flex';
      this.audio.uiClick();
    }

    // ---- Start / Restart Arena Match (All 8 Game Modes including Boss Raid & Test Range!) ----
    startMatch(mapId, mode, silent = false) {
      let reqMode = VALID_MODES.includes(mode) ? mode : 'control';
      if (reqMode === 'boss_raid' && !silent && this.getDailyBossInfo().foughtToday) {
        const db = this.getDailyBossInfo();
        reqMode = 'control';
        this.showBanner(`🔒 DAILY BOSS ALREADY FOUGHT! ${db.resetText} (NEXT: ${db.tomorrowName})`, '#fbbf24', 2.8);
      }
      this.mode = reqMode;
      this.mapId = this.mode === 'testrange' ? 'testrange' : (ARENA_MAPS[mapId] && mapId !== 'testrange' ? mapId : this.pickRandomMap(true));
      this.map = createLiveMap(this.mapId);
      this.buildNavGrid();
      this.floorCanvas = R.bakeArenaFloor(this.map);
      // Pre-bake a tiny 256x162 minimap terrain snapshot ONCE per match (instead of downscaling 3000x1900 every frame!)
      this.miniFloorCanvas = document.createElement('canvas');
      this.miniFloorCanvas.width = this.miniCanvas ? this.miniCanvas.width : 256;
      this.miniFloorCanvas.height = this.miniCanvas ? this.miniCanvas.height : 162;
      const mfc = this.miniFloorCanvas.getContext('2d');
      if (mfc) {
        const mw = this.miniFloorCanvas.width, mh = this.miniFloorCanvas.height;
        mfc.fillStyle = '#08101a';
        mfc.fillRect(0, 0, mw, mh);
        mfc.globalAlpha = 0.72;
        mfc.drawImage(this.floorCanvas, 0, 0, mw, mh);
        mfc.globalAlpha = 1;
        mfc.fillStyle = 'rgba(6, 14, 24, 0.36)';
        mfc.fillRect(0, 0, mw, mh);
        mfc.strokeStyle = 'rgba(56, 242, 255, 0.12)';
        mfc.lineWidth = 1;
        for (let gx = mw * 0.25; gx < mw; gx += mw * 0.25) {
          mfc.beginPath(); mfc.moveTo(gx, 0); mfc.lineTo(gx, mh); mfc.stroke();
        }
        for (let gy = mh * 0.33; gy < mh; gy += mh * 0.33) {
          mfc.beginPath(); mfc.moveTo(0, gy); mfc.lineTo(mw, gy); mfc.stroke();
        }
      }
      this.miniFrameTick = 0;
      this.matchStarted = !silent;
      this.boss = null;
      this.payload = null;
      this.survivalWave = 1;
      this.survivalLives = 3;
      this.survivalNextWaveTimer = 0;

      const mb = document.getElementById('mapBadge');
      if (mb) mb.textContent = this.map.name;
      const md = document.getElementById('modeSelect');
      if (md) md.value = this.mode;
      this.updateRankBadges();

      this.matchTime = CFG.MATCH_TIME_SECONDS || 230;
      this.matchElapsed = 0;
      this.matchOver = false;
      this.lastWinSync = null;
      // Remove any remote mechs from a different mode when entering Duo Mech Strike
      if (this.mode === 'duo_showdown' && this.remoteMechs) {
        for (const [rid, rm] of this.remoteMechs.entries()) {
          if (rm.mode !== 'duo_showdown') this.remoteMechs.delete(rid);
        }
      }
      // Ignore any win tokens that were already finished on peers BEFORE this new match started
      if (this.net && this.net.peers && this.seenWinTokens) {
        for (const p of this.net.peers.values()) {
          if (p.wi && p.wi.wid) this.seenWinTokens.add(p.wi.wid);
        }
      }
      this.countdownTimer = silent ? 0 : 3.0;
      this.countdownGoTimer = 0;
      this.lastCountdownNum = silent ? 0 : 4;
      this.mouse.left = false;
      this.mouse.right = false;
      this.syncBattleMusic();
      this.blueScore = 0;
      this.redScore = 0;
      this.blueKills = 0;
      this.redKills = 0;
      this.playerKills = 0;
      this.playerAssists = 0;
      this.playerDeaths = 0;
      this.playerCaptures = 0;
      this.roundPtEarned = 0;
      this.playerStreak = 0;
      this.streakTimer = 0;

      // Mode-specific state (Gem Grab / Solo Showdown / Heist)
      this.gems = [];
      this.gemSpawnTimer = 2.0;
      this.gemCountdown = 0;
      this.gemCountTeam = null;
      this.powerCrates = [];
      this.powerCubes = [];
      this.stormRadius = Math.hypot(this.map.width * 0.5, this.map.height * 0.5) + 120;
      this.showdownPlace = null;
      this.safes = [];

      this.beacons = this.map.beacons.map((b) => ({ ...b, owner: 'neutral', progress: 0, playerHelpedTime: -99 }));
      this.repairPads = this.map.repairPads.map((p) => ({ ...p, cooldown: 0 }));
      this.terminals = (this.map.terminals || []).map((t) => ({ ...t, cooldown: 0 }));
      this.barrels = (this.map.barrels || []).map((b) => ({ ...b }));
      this.hitMarker = { timer: 0, maxTimer: 0.22, kind: 'hit' };
      this.damageArcs = [];
      this.hoverAudioCd = 0;
      this.drones = [];
      this.orbitalStrikes = [];
      this.barriers = [];
      this.domes = [];
      this.mines = [];
      this.projectiles = [];
      this.particles = [];
      this.empWaves = [];
      this.arcBolts = [];
      this.shockwaves = [];
      this.beamTrails = [];
      this.muzzleFlashes = [];
      this.abilityFx = [];
      this.smoke = [];
      this.footprints = [];
      this.floatTexts = [];
      this.killFeed = [];
      this.scorchMarks = [];
      this.lockTarget = null;
      this.lockPct = 0;

      // Spawn Mechs (10 Solo FFA in Showdown, or 5v5 Squads in Control / TDM / Gem Grab / Heist!)
      this.mechs = [];
      const liveSlot = this.getLivePlayerSlotIndex();
      const playerSpawnIdx = liveSlot % this.map.blueSpawns.length;
      const aiBlueSpawns = [0, 1, 2, 3, 4].filter((idx) => idx !== playerSpawnIdx);
      const pSlot = this.deck[this.activeDeckSlot] || this.deck[0];
      this.player = this.createMechEntity({
        id: 'player',
        callsign: this.playerName || 'YOU',
        team: 'blue',
        isPlayer: true,
        mechId: pSlot.mechId,
        leftWeapon: pSlot.leftWeapon,
        rightWeapon: pSlot.rightWeapon,
        rank: this.mechRanks[pSlot.mechId] || 1,
        spawnIdx: playerSpawnIdx,
      });
      this.mechs.push(this.player);

      const aiPool = [
        // Tier 1: Starter & Low-Rank Roster (Bronze I - III)
        { mechId: 'lancer', l: 'autocannon', r: 'javelin', tier: 1 },
        { mechId: 'paragon', l: 'autocannon', r: 'plasma', tier: 1 },
        { mechId: 'panther', l: 'plasma', r: 'pulse', tier: 1 },
        { mechId: 'slingshot', l: 'repeater', r: 'autocannon', tier: 1 },
        { mechId: 'puma', l: 'nade_launcher', r: 'pulse', tier: 1 },
        { mechId: 'ares', l: 'pulse', r: 'pulse', tier: 1 },
        { mechId: 'juggernaut', l: 'autocannon', r: 'thermal', tier: 1 },
        { mechId: 'killshot', l: 'javelin', r: 'shotgun', tier: 1 },
        // Tier 2: Mid-Low Roster (Silver I - III)
        { mechId: 'guardian', l: 'rpg', r: 'shotgun', tier: 2 },
        { mechId: 'zephyr', l: 'arc_torrent', r: 'pulse', tier: 2 },
        { mechId: 'shadow', l: 'shotgun', r: 'cryo_jav', tier: 2 },
        { mechId: 'cheetah', l: 'rpg', r: 'javelin', tier: 2 },
        { mechId: 'md', l: 'carbine', r: 'stasis_beam', tier: 2 },
        { mechId: 'tengu', l: 'frag_gun', r: 'ember_gun', tier: 2 },
        { mechId: 'sentinel', l: 'cryo_launcher', r: 'pulse', tier: 2 },
        // Tier 3: Veteran Roster (Gold I - Platinum III)
        { mechId: 'panther', l: 'railgun', r: 'plasma', tier: 3 },
        { mechId: 'stalker', l: 'disc_launcher', r: 'plasma', tier: 3 },
        { mechId: 'surge', l: 'arc_torrent', r: 'carbine', tier: 3 },
        { mechId: 'bastion', l: 'disc_launcher', r: 'minigun', tier: 3 },
        { mechId: 'redox', l: 'ember_gun', r: 'rpg', tier: 3 },
        { mechId: 'brickhouse', l: 'minigun', r: 'storm_rack', tier: 3 },
        { mechId: 'orion', l: 'railgun16', r: 'helix_rack', tier: 3 },
        { mechId: 'aegis', l: 'graviton_beam', r: 'carbine', tier: 3 },
        { mechId: 'gatecrasher', l: 'storm_rack', r: 'plasma', tier: 3 },
        { mechId: 'onyx', l: 'railgun16', r: 'carbine', tier: 3 },
        { mechId: 'hemlock', l: 'pod_gun', r: 'stasis_beam', tier: 3 },
        { mechId: 'outlaw', l: 'voltaic_rpg', r: 'viper', tier: 3 },
        { mechId: 'valiant', l: 'strikeback', r: 'fusion_cannon', tier: 3 },
        { mechId: 'kestrel', l: 'stormbreaker', r: 'repeater', tier: 3 },
        // Tier 4: Elite & Unreal Apex Roster (Diamond I - Unreal!)
        { mechId: 'eclipse', l: 'ember_gun', r: 'frag_gun', tier: 4 },
        { mechId: 'nomad', l: 'revoker', r: 'ember_gun', tier: 4 },
        { mechId: 'seeker', l: 'revoker', r: 'frag_gun', tier: 4 },
        { mechId: 'scorpius', l: 'gemini', r: 'savant', tier: 4 },
        { mechId: 'solis', l: 'quantum_gun', r: 'pod_gun', tier: 4 },
        { mechId: 'vortex', l: 'revoker', r: 'overdriver', tier: 4 },
        { mechId: 'blockhorn', l: 'tetra_rifle', r: 'storm_rack', tier: 4 },
        { mechId: 'deathwalker', l: 'viper', r: 'savant', tier: 4 },
        { mechId: 'spectre', l: 'ripper', r: 'revoker', tier: 4 },
        { mechId: 'voltron', l: 'chain_gun', r: 'voltaic_rpg', tier: 4 },
        { mechId: 'salvor', l: 'fusion_cannon', r: 'stasis_beam', tier: 4 },
        { mechId: 'mimic', l: 'strikeback', r: 'scorpion_rack', tier: 4 },
        { mechId: 'lacewing', l: 'ripper', r: 'savant', tier: 4 },
        { mechId: 'parasite', l: 'disruptor', r: 'scorpion_rack', tier: 4 },
        { mechId: 'dreadnought', l: 'meteor_mortar', r: 'chain_gun', tier: 4 },
        { mechId: 'titanx', l: 'rail_lance', r: 'disruptor', tier: 4 },
      ];
      // Filter & weight AI Mech/Weapon Roster by Player's Current Rank!
      this.aiProfile = this.getRankAiProfile();
      const eligiblePool = aiPool.filter((tpl) => tpl.tier <= this.aiProfile.maxPoolTier);
      const highTierBias = this.aiProfile.idx >= 12
        ? eligiblePool.filter((tpl) => tpl.tier >= 3)
        : this.aiProfile.idx >= 6
          ? eligiblePool.filter((tpl) => tpl.tier >= 2)
          : eligiblePool;
      const shuffled = (highTierBias.length >= 6 ? highTierBias : eligiblePool).slice().sort(() => Math.random() - 0.5);

      const curRankIdx = this.aiProfile.idx;
      const botLv = this.aiProfile.botLv;

      if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
        const cx = this.map.width * 0.5, cy = this.map.height * 0.5;
        const rx = this.map.width * 0.40, ry = this.map.height * 0.39;
        if (this.mode === 'showdown') {
          // SOLO SHOWDOWN: 10 Mechs evenly around the arena ring!
          const pPos = this.getPlayerSpawnPosForSlot(liveSlot);
          this.player.x = pPos.x; this.player.y = pPos.y;
          resolveCircleWalls(this.player, MECH_DEFS[this.player.mechId].radius + 6, this.map);
          for (let i = 0; i < 9; i++) {
            const tpl = shuffled[i % shuffled.length];
            const ringIdx = (liveSlot + i + 1) % 10;
            const ang = (ringIdx / 10) * Math.PI * 2;
            const bot = this.createMechEntity({
              id: 'solo_' + i, callsign: RED_NAMES[i % RED_NAMES.length], team: 'solo_' + i, isPlayer: false,
              mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: i,
            });
            bot.x = cx + Math.cos(ang + Math.PI) * rx;
            bot.y = cy + Math.sin(ang + Math.PI) * ry;
            resolveCircleWalls(bot, MECH_DEFS[bot.mechId].radius + 6, this.map);
            this.mechs.push(bot);
          }
        } else {
          // DUO SHOWDOWN: 5 Teams of 2 Mechs (YOU + Partner side-by-side on 'blue', plus 4 Rival Duo Teams!)
          const pPos = this.getPlayerSpawnPosForSlot(liveSlot);
          this.player.x = pPos.x; this.player.y = pPos.y;
          resolveCircleWalls(this.player, MECH_DEFS[this.player.mechId].radius + 6, this.map);
          if (!this.hasLiveDuoPartner()) {
            const pTpl = shuffled[0];
            const partner = this.createMechEntity({
              id: 'blue_partner', callsign: BLUE_NAMES[0], team: 'blue', isPlayer: false,
              mechId: pTpl.mechId, leftWeapon: pTpl.l, rightWeapon: pTpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: 1,
            });
            const mPos = this.getPlayerSpawnPosForSlot(liveSlot === 0 ? 1 : 0);
            partner.x = mPos.x; partner.y = mPos.y;
            resolveCircleWalls(partner, MECH_DEFS[partner.mechId].radius + 6, this.map);
            this.mechs.push(partner);
          }

          for (let t = 0; t < 4; t++) {
            const ang = ((t + 1) / 5) * Math.PI * 2;
            const bx0 = cx + Math.cos(ang + Math.PI) * rx;
            const by0 = cy + Math.sin(ang + Math.PI) * ry;
            for (let member = 0; member < 2; member++) {
              const tpl = shuffled[(1 + t * 2 + member) % shuffled.length];
              const bot = this.createMechEntity({
                id: `duo_${t}_${member}`,
                callsign: RED_NAMES[(t * 2 + member) % RED_NAMES.length],
                team: 'duo_' + t,
                isPlayer: false,
                mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: t,
              });
              bot.x = bx0 + (member === 0 ? -28 : 28);
              bot.y = by0 + (member === 0 ? -28 : 28);
              resolveCircleWalls(bot, MECH_DEFS[bot.mechId].radius + 6, this.map);
              this.mechs.push(bot);
            }
          }
        }
        // Spawn 12 Breakable Power Cube Crates around the arena!
        const crateSpots = [
          [cx - 520, cy - 420], [cx + 520, cy - 420], [cx - 520, cy + 420], [cx + 520, cy + 420],
          [cx - 240, cy - 180], [cx + 240, cy - 180], [cx - 240, cy + 180], [cx + 240, cy + 180],
          [cx, cy - 520], [cx, cy + 520], [cx - 880, cy], [cx + 880, cy],
        ];
        crateSpots.forEach(([qx, qy], idx) => {
          const cr = { id: 'crate_' + idx, x: qx, y: qy, hp: 240, maxHp: 240, r: 22 };
          resolveCircleWalls(cr, 30, this.map);
          this.powerCrates.push(cr);
        });
      } else if (this.mode === 'boss_raid') {
        // BOSS RAID: 5 Blue Squad Mechs vs 1 of 3 Rotating Raid Bosses (Colossus MK-IX / Hydra-07 / Valkyrie Prime!)
        for (let i = 0; i < 4; i++) {
          const tpl = shuffled[i % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'blue_' + i, callsign: BLUE_NAMES[i], team: 'blue', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: aiBlueSpawns[i % aiBlueSpawns.length],
          }));
        }
        for (let i = 0; i < 2; i++) {
          const tpl = shuffled[(i + 4) % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'red_escort_' + i, callsign: 'GUARD-' + (i + 1), team: 'red', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: Math.max(1, botLv - 1), botWeapLv: Math.max(1, botLv - 1), spawnIdx: i,
          }));
        }
        const dailyBoss = this.getDailyBossInfo();
        const chosenBoss = dailyBoss.bossType;
        if (!silent) {
          this.lastBossRaidDate = dailyBoss.dateKey;
          this.saveProfile();
        }
        const bossHp = Math.round(12500 * this.aiProfile.bossHpMul);
        this.boss = this.createRaidBoss(chosenBoss, bossHp, 68);
        if (!silent) this.showBanner(`☠ DAILY BOSS RAID: ${this.boss.callsign} (${this.aiProfile.tierLabel} TIER)!`, '#f43f5e', 2.6);
      } else if (this.mode === 'survival') {
        // ENDLESS SURVIVAL WAVES: You + 2 Blue Squadmates & 3 Lives vs Endless Escalating Waves (+ Mini-Boss every 5 Waves!)
        for (let i = 0; i < 2; i++) {
          const tpl = shuffled[i % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'blue_' + i, callsign: BLUE_NAMES[i], team: 'blue', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: aiBlueSpawns[i % aiBlueSpawns.length],
          }));
        }
        this.survivalWave = 1;
        this.survivalLives = 3;
        this.survivalNextWaveTimer = 0;
        this.survivalAiPool = shuffled;
        this.spawnSurvivalWave(1, silent);
      } else if (this.mode === 'payload') {
        // PAYLOAD HOVER-CONVOY MODE: 5v5 Escort along a 3-point route across the arena!
        for (let i = 0; i < 4; i++) {
          const tpl = shuffled[i % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'blue_' + i, callsign: BLUE_NAMES[i], team: 'blue', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: aiBlueSpawns[i % aiBlueSpawns.length],
          }));
        }
        for (let i = 0; i < 5; i++) {
          const tpl = shuffled[(i + 4) % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'red_' + i, callsign: RED_NAMES[i], team: 'red', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: i,
          }));
        }
        const midY = this.map.height * 0.5;
        const wps = [
          this.findClearPoint(615, midY, 46),
          this.findClearPoint(this.map.width * 0.36, midY - 220, 46),
          this.findClearPoint(this.map.width * 0.64, midY + 220, 46),
          this.findClearPoint(this.map.width - 615, midY, 46),
        ];
        // Compute total path length
        let totalLen = 0;
        const segLens = [];
        for (let i = 0; i < wps.length - 1; i++) {
          const d = Math.hypot(wps[i + 1].x - wps[i].x, wps[i + 1].y - wps[i].y);
          segLens.push(d); totalLen += d;
        }
        this.payload = {
          waypoints: wps, segLens, totalLen, dist: 0, progress: 0,
          x: wps[0].x, y: wps[0].y, angle: 0, r: 135, status: 'idle',
        };
      } else if (this.mode === 'testrange') {
        // TEST RANGE SANDBOX: 4 Peaceful Regenerating Target Dummies (Standard, Heavy, Strafing, Shielded!)
        const dummies = [
          { id: 'dum_std',   callsign: 'DUMMY: STANDARD', mechId: 'paragon',    x: 1340, y: 450,  hp: 650,  strafe: false, shield: 0 },
          { id: 'dum_heavy', callsign: 'DUMMY: HEAVY',    mechId: 'brickhouse', x: 1340, y: 750,  hp: 1600, strafe: false, shield: 0 },
          { id: 'dum_move',  callsign: 'DUMMY: STRAFING', mechId: 'lancer',     x: 1780, y: 750,  hp: 750,  strafe: true,  shield: 0 },
          { id: 'dum_shld',  callsign: 'DUMMY: SHIELDED', mechId: 'bastion',    x: 1340, y: 1050, hp: 900,  strafe: false, shield: 450 },
        ];
        for (const dm of dummies) {
          const dMech = this.createMechEntity({
            id: dm.id, callsign: dm.callsign, team: 'red', isPlayer: false,
            mechId: dm.mechId, leftWeapon: 'autocannon', rightWeapon: 'autocannon', rank: 1, botWeapLv: 1, spawnIdx: 0,
          });
          dMech.x = dm.x; dMech.y = dm.y;
          dMech.hp = dm.hp; dMech.maxHp = dm.hp;
          dMech.isDummy = true; dMech.dummyBaseY = dm.y; dMech.dummyStrafe = dm.strafe; dMech.dummyShield = dm.shield;
          if (dm.shield > 0) { dMech.shieldHp = dm.shield; dMech.shieldTimer = 9999; dMech.shieldFullDome = true; }
          this.mechs.push(dMech);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const tpl = shuffled[i % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'blue_' + i, callsign: BLUE_NAMES[i], team: 'blue', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: aiBlueSpawns[i % aiBlueSpawns.length],
          }));
        }
        for (let i = 0; i < 5; i++) {
          const tpl = shuffled[(i + 4) % shuffled.length];
          this.mechs.push(this.createMechEntity({
            id: 'red_' + i, callsign: RED_NAMES[i], team: 'red', isPlayer: false,
            mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r, rank: botLv, botWeapLv: botLv, spawnIdx: i,
          }));
        }
      }

      if (this.mode === 'heist') {
        const bSafe = { id: 'safe_blue', team: 'blue', x: 580, y: this.map.height * 0.5, hp: 4500, maxHp: 4500, r: 38 };
        const rSafe = { id: 'safe_red', team: 'red', x: this.map.width - 580, y: this.map.height * 0.5, hp: 4500, maxHp: 4500, r: 38 };
        resolveCircleWalls(bSafe, 48, this.map);
        resolveCircleWalls(rSafe, 48, this.map);
        this.safes = [bSafe, rSafe];
      }

      this.cam = { x: this.player.x, y: this.player.y, zoom: 0.88 };
      this.hideModal('matchOverModal');
      this.hideModal('modeSelectModal');
      this.updateDeckBar();
      this.updateHUD();
      if (!silent) {
        const modeTitle = (GAME_MODES.find((gm) => gm.id === this.mode) || GAME_MODES[0]).name.toUpperCase();
        const aiTag = (this.mode !== 'testrange' && this.aiProfile) ? ` • AI: ${this.aiProfile.tierLabel} (LV ${this.aiProfile.botLv})` : '';
        this.showBanner(`${modeTitle} — ${this.map.name.toUpperCase()}${aiTag}`, '#38f2ff', 2.8);
        this.audio.capture();
      }
    }

    createMechEntity(opts) {
      const def = MECH_DEFS[opts.mechId] || MECH_DEFS.paragon;
      const lw = WEAPON_DEFS[opts.leftWeapon] || WEAPON_DEFS.autocannon;
      const rw = WEAPON_DEFS[opts.rightWeapon] || WEAPON_DEFS.autocannon;
      const spawns = opts.team === 'blue' ? this.map.blueSpawns : this.map.redSpawns;
      const sp = spawns[opts.spawnIdx % spawns.length];
      const rankMul = 1 + ((opts.rank || 1) - 1) * 0.065;
      const armorMul = (opts.isPlayer && this.hasMicro('reactive_armor')) ? 1.20 : 1.0;
      const pilotHpMul = (opts.isPlayer && this.getPlayerPilot().bonuses && this.getPlayerPilot().bonuses.hpMul) ? this.getPlayerPilot().bonuses.hpMul : 1.0;
      const maxHp = Math.round(def.hp * rankMul * armorMul * pilotHpMul);
      const lMag = (opts.isPlayer && this.hasMicro('rapid_loader')) ? Math.ceil(lw.magSize * 1.20) : lw.magSize;
      const rMag = (opts.isPlayer && this.hasMicro('rapid_loader')) ? Math.ceil(rw.magSize * 1.20) : rw.magSize;

      return {
        id: opts.id, callsign: opts.callsign, team: opts.team, isPlayer: !!opts.isPlayer,
        mechId: opts.mechId, skinId: opts.isPlayer ? this.getPlayerSkin() : 'default',
        rank: opts.rank || 1, spawnIdx: opts.spawnIdx || 0,
        x: sp.x, y: sp.y, vx: 0, vy: 0,
        legAngle: opts.team === 'blue' ? 0 : Math.PI,
        aimAngle: opts.team === 'blue' ? 0 : Math.PI,
        walkPhase: 0, hp: maxHp, maxHp,
        shieldHp: 0, shieldTimer: 0, shieldFullDome: false, shieldBlast: false,
        alive: true, respawnTimer: 0, hazardEmpCd: 0,
        leftWeapon: opts.leftWeapon, rightWeapon: opts.rightWeapon,
        leftLevel: opts.isPlayer ? (this.weaponLevels[opts.leftWeapon] || 1) : (opts.botWeapLv || 1),
        rightLevel: opts.isPlayer ? (this.weaponLevels[opts.rightWeapon] || 1) : (opts.botWeapLv || 1),
        leftAmmo: lMag, rightAmmo: rMag,
        leftCd: 0, rightCd: 0, leftReload: 0, rightReload: 0, leftRecoil: 0, rightRecoil: 0,
        abilityCd: 0, overdriveTimer: 0, predatorTimer: 0, stealthTimer: 0,
        phaseTimer: 0, healAuraTimer: 0, overchargeTimer: 0, markedTimer: 0, markedBy: null, gravStacks: 0,
        dashTimer: 0, dashVx: 0, dashVy: 0, dashHitIds: null, dashStorm: false,
        jumpTimer: 0, jumpVx: 0, jumpVy: 0, jumpSkyStrike: false,
        stunTimer: 0, slowTimer: 0, overheatTimer: 0, hitFlash: 0, playerHitTime: -99,
        gems: 0, powerCubes: 0,
        aiGoalX: sp.x, aiGoalY: sp.y, aiThinkCd: 0.08 + Math.random() * 0.25,
        aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
        aiPath: null, aiPathIdx: 0, aiPathCd: 0, aiPathGoalX: sp.x, aiPathGoalY: sp.y,
        aiCheckTimer: 0.45, aiCheckX: sp.x, aiCheckY: sp.y, aiStuckCount: 0, aiDetourTimer: 0, aiDetourAng: 0,
      };
    }

    respawnMech(m, slotOverride = null) {
      if (m.isPlayer && slotOverride !== null) {
        const sl = this.deck[slotOverride];
        if (sl) {
          this.activeDeckSlot = slotOverride;
          m.mechId = sl.mechId;
          m.leftWeapon = sl.leftWeapon;
          m.rightWeapon = sl.rightWeapon;
          m.leftLevel = this.weaponLevels[sl.leftWeapon] || 1;
          m.rightLevel = this.weaponLevels[sl.rightWeapon] || 1;
          m.rank = this.mechRanks[sl.mechId] || 1;
        }
      }
      const def = MECH_DEFS[m.mechId] || MECH_DEFS.paragon;
      const lw = WEAPON_DEFS[m.leftWeapon] || WEAPON_DEFS.autocannon;
      const rw = WEAPON_DEFS[m.rightWeapon] || WEAPON_DEFS.autocannon;
      const spawns = m.team === 'blue' ? this.map.blueSpawns : this.map.redSpawns;
      const sp = spawns[m.spawnIdx % spawns.length];
      const rankMul = 1 + ((m.rank || 1) - 1) * 0.065;
      const armorMul = (m.isPlayer && this.hasMicro('reactive_armor')) ? 1.20 : 1.0;
      const pilotHpMul = (m.isPlayer && this.getPlayerPilot().bonuses && this.getPlayerPilot().bonuses.hpMul) ? this.getPlayerPilot().bonuses.hpMul : 1.0;

      if (m.isPlayer) m.skinId = this.getPlayerSkin();
      m.maxHp = m.isDummy ? m.maxHp : Math.round(def.hp * rankMul * armorMul * pilotHpMul);
      m.hp = m.maxHp;
      if (!m.isDummy) {
        m.x = sp.x + (Math.random() - 0.5) * 28;
        m.y = sp.y + (Math.random() - 0.5) * 28;
      }
      m.vx = 0; m.vy = 0; m.alive = true; m.respawnTimer = 0; m.hazardEmpCd = 0;
      m.shieldHp = m.dummyShield || 0; m.shieldTimer = m.dummyShield ? 9999 : 0; m.shieldFullDome = !!m.dummyShield; m.shieldBlast = false;
      m.leftAmmo = this.getMagSize(m, lw); m.rightAmmo = this.getMagSize(m, rw);
      m.leftReload = 0; m.rightReload = 0;
      m.abilityCd = 0; m.overdriveTimer = 0; m.predatorTimer = 0; m.stealthTimer = 0;
      m.phaseTimer = 0; m.healAuraTimer = 0; m.overchargeTimer = 0; m.markedTimer = 0; m.markedBy = null; m.gravStacks = 0;
      m.dashTimer = 0; m.jumpTimer = 0; m.stunTimer = 0; m.slowTimer = 0; m.overheatTimer = 0; m.playerHitTime = -99;
      m.aiPath = null; m.aiPathIdx = 0; m.aiPathCd = 0; m.aiThinkCd = 0.05;
      m.aiCheckTimer = 0.45; m.aiCheckX = m.x; m.aiCheckY = m.y; m.aiStuckCount = 0; m.aiDetourTimer = 0;
      if (m.isPlayer) this.updateDeckBar();
    }

    // ---- UI & Input ----
    bindUI() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      };

      const fpsSel = document.getElementById('fpsSelect');
      if (fpsSel) {
        fpsSel.value = String(this.targetFps);
        fpsSel.addEventListener('change', () => { this.targetFps = parseInt(fpsSel.value, 10) || 30; });
      }
      const gfxSel = document.getElementById('gfxSelect');
      if (gfxSel) {
        gfxSel.value = this.gfxMode;
        gfxSel.addEventListener('change', () => { this.gfxMode = gfxSel.value; this.resize(); });
      }
      const modeSel = document.getElementById('modeSelect');
      if (modeSel) {
        modeSel.value = this.mode;
        modeSel.addEventListener('change', () => {
          if (modeSel.value === 'boss_raid' && this.getDailyBossInfo().foughtToday) {
            const db = this.getDailyBossInfo();
            modeSel.value = this.mode;
            this.audio.hit(false);
            this.showBanner(`🔒 DAILY BOSS ALREADY FOUGHT! ${db.resetText} (NEXT: ${db.tomorrowName})`, '#fbbf24', 2.8);
            return;
          }
          this.saveProfile();
          this.startMatch(this.pickRandomMap(true), modeSel.value, false);
        });
      }

      bind('hangarBtn', () => this.showHangarScreen(true));
      bind('microUpgradesBtn', () => this.openMicroUpgradesModal());
      bind('closeMicroModalBtn', () => {
        this.audio.uiClick();
        this.hideModal('microUpgradesModal');
      });
      bind('deployBtn', () => {
        this.openModeSelector();
      });
      bind('closeModeModalBtn', () => {
        this.audio.uiClick();
        this.hideModal('modeSelectModal');
      });
      bind('changeModeBtn', () => {
        this.hideModal('matchOverModal');
        this.openModeSelector();
      });
      bind('resumeArenaBtn', () => {
        this.audio.uiClick();
        this.showHangarScreen(false);
      });

      // Hangar Tabs
      bind('tabMechsBtn', () => { this.hangarTab = 'mechs'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabWeaponsBtn', () => { this.hangarTab = 'weapons'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabPilotsBtn', () => { this.hangarTab = 'pilots'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabSkinsBtn', () => { this.hangarTab = 'skins'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabCratesBtn', () => { this.hangarTab = 'crates'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabMissionsBtn', () => { this.hangarTab = 'missions'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabRankBtn', () => { this.hangarTab = 'rank'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('tabArenasBtn', () => { this.hangarTab = 'arenas'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('hangarRankBadge', () => { this.hangarTab = 'rank'; this.audio.uiClick(); this.renderHangarUI(); });
      bind('hangarOnlineBadge', () => {
        this.audio.uiClick();
        const active = this.net ? this.net.getActiveArenaPeers() : [];
        if (active.length > 0) {
          const host = active[0];
          const targetMode = VALID_MODES.includes(host.md) ? host.md : this.mode;
          const targetMap = (host.mp && ARENA_MAPS[host.mp]) ? host.mp : this.pickRandomMap(true);
          this.mode = targetMode;
          this.showHangarScreen(false);
          this.startMatch(targetMap, targetMode, false);
        } else {
          this.openModeSelector();
        }
      });
      bind('hangarPlayerNameBtn', () => { this.audio.uiClick(); this.openNameModal(true); });
      bind('cancelNameBtn', () => {
        if (!this.playerName) return;
        this.audio.uiClick();
        this.hideModal('nameModal');
      });
      const submitName = () => {
        const inp = document.getElementById('playerNameInput');
        const err = document.getElementById('nameErrorMsg');
        const cleaned = this.sanitizePlayerName(inp ? inp.value : '');
        if (!cleaned) {
          if (err) err.textContent = 'Enter a name (1–10 chars)';
          if (inp) inp.focus();
          return;
        }
        this.playerName = cleaned;
        this.saveProfile();
        this.updatePlayerNameUI();
        this.hideModal('nameModal');
        this.audio.uiClick();
      };
      bind('saveNameBtn', submitName);
      const nameInp = document.getElementById('playerNameInput');
      if (nameInp) {
        nameInp.addEventListener('input', () => {
          if (nameInp.value.length > 10) nameInp.value = nameInp.value.slice(0, 10);
          const cnt = document.getElementById('nameCharCount');
          if (cnt) {
            cnt.textContent = `${nameInp.value.length} / 10`;
            cnt.style.color = nameInp.value.length >= 10 ? '#fde047' : '#94a3b8';
          }
          const err = document.getElementById('nameErrorMsg');
          if (err) err.textContent = '';
        });
        nameInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); submitName(); }
          else if (e.key === 'Escape' && this.playerName) { e.preventDefault(); this.hideModal('nameModal'); }
        });
      }
      bind('closeCrateModalBtn', () => { this.audio.uiClick(); this.hideModal('crateOpenModal'); });
      bind('closePilotCustomBtn', () => { this.audio.uiClick(); this.hideModal('pilotCustomModal'); });

      // Click directly on any of the 3 Illuminated Mech Bays on the Hangar Stage Canvas!
      if (this.hangarCanvas) {
        this.hangarCanvas.addEventListener('click', (e) => {
          const rect = this.hangarCanvas.getBoundingClientRect();
          const cx = e.clientX - rect.left;
          const third = rect.width / 3;
          const clickedSlot = clamp(Math.floor(cx / third), 0, 2);
          this.activeDeckSlot = clickedSlot;
          this.audio.uiClick();
          this.renderHangarUI();
        });
      }

      bind('resetProgressBtn', () => {
        this.audio.uiClick();
        const el = document.getElementById('resetModal');
        if (el) el.style.display = 'flex';
      });
      bind('cancelResetBtn', () => {
        this.audio.uiClick();
        this.hideModal('resetModal');
      });
      bind('confirmResetBtn', () => {
        this.resetAllProgress();
      });
      bind('fsHangarBtn', () => this.toggleFullscreen());
      bind('fsArenaBtn', () => this.toggleFullscreen());
      bind('pauseBtn', () => this.togglePause());
      bind('pauseOverlay', () => { if (this.paused) this.togglePause(); });
      bind('musicBtn', () => {
        this.audio.musicMuted = !this.audio.musicMuted;
        const b = document.getElementById('musicBtn');
        if (b) b.textContent = this.audio.musicMuted ? 'Music: Off' : 'Music: On';
        this.syncBattleMusic();
      });
      bind('soundBtn', () => {
        this.audio.muted = !this.audio.muted;
        const b = document.getElementById('soundBtn');
        if (b) b.textContent = this.audio.muted ? 'SFX: Off' : 'SFX: On';
      });
      bind('linkBtn', () => this.toggleLinkedFire());
      bind('helpBtn', () => this.toggleModal('helpModal'));
      bind('hangarHelpBtn', () => this.toggleModal('helpModal'));
      bind('closeHelpBtn', () => this.hideModal('helpModal'));
      bind('rematchBtn', () => {
        if (this.mode === 'boss_raid' && this.getDailyBossInfo().foughtToday) {
          this.hideModal('matchOverModal');
          this.openModeSelector();
          return;
        }
        this.startMatch(this.pickRandomMap(true), this.mode, false);
      });
      bind('postHangarBtn', () => this.showHangarScreen(true));

      const handleResize = () => {
        this.resize();
        if (this.screen === 'hangar') this.resizeHangarCanvas();
      };
      window.addEventListener('resize', handleResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', handleResize);
      }
      document.addEventListener('fullscreenchange', () => {
        this.updateFullscreenBtns();
        this.resize();
        if (this.screen === 'hangar') this.resizeHangarCanvas();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && !this.paused && this.screen === 'arena') {
          this.paused = true;
          this.updatePauseBtn();
          this.syncBattleMusic();
        }
      });
    }

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
          e.preventDefault();
        }
        this.keys[k] = true;

        if (k === 'escape') {
          this.hideModal('helpModal');
          this.hideModal('modeSelectModal');
          this.hideModal('microUpgradesModal');
          this.hideModal('crateOpenModal');
          this.hideModal('pilotCustomModal');
          this.hideModal('resetModal');
          if (this.playerName) this.hideModal('nameModal');
          if (this.screen === 'hangar' && this.matchStarted && !this.matchOver) {
            this.showHangarScreen(false);
          }
          return;
        }
        if (k === 'i') {
          if (!e.repeat) this.toggleModal('helpModal');
          return;
        }
        if (k === 'f') {
          this.toggleFullscreen();
          return;
        }
        if (k === 'h' || k === 'b') {
          this.showHangarScreen(this.screen !== 'hangar');
          return;
        }
        if (this.screen === 'hangar') return;
        if (k === 'p') { this.togglePause(); return; }
        if (k === 't') { this.toggleLinkedFire(); return; }
        if (this.paused || this.isModalOpen() || this.matchOver || this.countdownTimer > 0) return;

        if (k === ' ' || k === 'q') {
          if (!e.repeat) this.triggerAbility(this.player);
        } else if (k === 'r') {
          this.manualReload(this.player);
        } else if (k === '1' || k === '2' || k === '3') {
          this.selectDeckSlot(parseInt(k, 10) - 1);
        }
      });

      window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
      window.addEventListener('blur', () => {
        this.keys = Object.create(null);
        this.mouse.left = false;
        this.mouse.right = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
      });
      this.canvas.addEventListener('mousedown', (e) => {
        this.audio.ensure();
        if (this.screen !== 'arena' || this.paused || this.isModalOpen() || this.matchOver || this.countdownTimer > 0) return;
        if (e.button === 0) this.mouse.left = true;
        if (e.button === 2) this.mouse.right = true;
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.left = false;
        if (e.button === 2) this.mouse.right = false;
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('wheel', (e) => {
        if (this.screen !== 'arena') return;
        e.preventDefault();
        this.cam.zoom = clamp(this.cam.zoom + (e.deltaY > 0 ? -0.07 : 0.07), 0.50, 1.35);
      }, { passive: false });

      // Two-finger pinch-to-zoom on the Arena battlefield canvas in Phone Mode!
      const pinchPointers = new Map();
      let lastPinchDist = 0;
      const getPinchDist = () => {
        const pts = Array.from(pinchPointers.values());
        if (pts.length < 2) return 0;
        return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      };
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.screen !== 'arena' || e.pointerType === 'mouse') return;
        pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinchPointers.size >= 2) {
          lastPinchDist = getPinchDist();
          this.mouse.left = false;
          this.mouse.right = false;
        }
      });
      this.canvas.addEventListener('pointermove', (e) => {
        if (!pinchPointers.has(e.pointerId)) return;
        pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinchPointers.size >= 2 && this.screen === 'arena') {
          e.preventDefault();
          const dist = getPinchDist();
          if (lastPinchDist > 10 && dist > 10) {
            this.cam.zoom = clamp(this.cam.zoom * (dist / lastPinchDist), 0.50, 1.35);
          }
          lastPinchDist = dist;
        }
      }, { passive: false });
      const endPinch = (e) => {
        pinchPointers.delete(e.pointerId);
        lastPinchDist = pinchPointers.size >= 2 ? getPinchDist() : 0;
      };
      this.canvas.addEventListener('pointerup', endPinch);
      this.canvas.addEventListener('pointercancel', endPinch);
    }

    resize() {
      const maxDpr = this.gfxMode === 'ultra' ? 2 : this.gfxMode === 'balanced' ? 1.5 : 1;
      const rect = this.canvas ? this.canvas.getBoundingClientRect() : null;
      this.viewW = rect && rect.width > 0 ? Math.round(rect.width) : window.innerWidth;
      this.viewH = rect && rect.height > 0 ? Math.round(rect.height) : window.innerHeight;
      const rawDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const pixelCapDpr = Math.sqrt(4200000 / Math.max(1, this.viewW * this.viewH));
      const dpr = Math.min(rawDpr, pixelCapDpr);
      this.canvas.width = Math.max(1, Math.floor(this.viewW * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.viewH * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    isModalOpen() {
      return ['helpModal', 'matchOverModal', 'modeSelectModal', 'microUpgradesModal', 'crateOpenModal', 'pilotCustomModal', 'resetModal', 'nameModal'].some((id) => {
        const el = document.getElementById(id);
        return el && el.style.display === 'flex';
      });
    }

    sanitizePlayerName(raw) {
      return String(raw || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 10);
    }

    escapeHtml(str) {
      return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    updatePlayerNameUI() {
      const display = this.playerName || 'PILOT';
      const el = document.getElementById('hangarPlayerName');
      if (el) el.textContent = display;
      if (this.player) this.player.callsign = this.playerName || 'YOU';
      if (this.screen === 'hangar' && this.hangarTab === 'rank') this.renderHangarUI();
    }

    openNameModal(allowCancel = false) {
      const modal = document.getElementById('nameModal');
      const inp = document.getElementById('playerNameInput');
      const cnt = document.getElementById('nameCharCount');
      const err = document.getElementById('nameErrorMsg');
      const title = document.getElementById('nameModalTitle');
      const cancelBtn = document.getElementById('cancelNameBtn');
      if (!modal || !inp) return;
      if (title) title.textContent = (allowCancel && this.playerName) ? 'CHANGE PILOT CALLSIGN' : 'WELCOME, PILOT!';
      if (cancelBtn) cancelBtn.style.display = (allowCancel && this.playerName) ? '' : 'none';
      inp.value = (this.playerName || '').slice(0, 10);
      if (cnt) {
        cnt.textContent = `${inp.value.length} / 10`;
        cnt.style.color = inp.value.length >= 10 ? '#fde047' : '#94a3b8';
      }
      if (err) err.textContent = '';
      modal.style.display = 'flex';
      const tryFocus = () => {
        if (modal.style.display !== 'flex') return;
        const intro = document.getElementById('bighamStudioIntro');
        if (intro && intro.parentNode) { setTimeout(tryFocus, 250); return; }
        inp.focus();
        inp.select();
      };
      setTimeout(tryFocus, 80);
    }

    resetAllProgress() {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      this.audio.stopBattleMusic();
      this.initProfile();
      this.mode = 'control';
      this.mechCat = 'All';
      this.weaponCat = 'All';
      this.microCat = 'All';
      this.skinCat = 'All';
      this.editingPilotId = null;
      this.hangarTab = 'mechs';
      this.saveProfile();
      this.hideModal('resetModal');
      this.hideModal('microUpgradesModal');
      this.hideModal('crateOpenModal');
      this.hideModal('pilotCustomModal');
      this.startMatch(this.pickRandomMap(false), this.mode, true);
      this.showHangarScreen(true);
      this.updateRankBadges();
      this.updatePlayerNameUI();
      this.renderHangarUI();
      this.openNameModal(false);
      this.audio.uiClick();
    }
    hideModal(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    toggleModal(id) { const el = document.getElementById(id); if (el) el.style.display = el.style.display === 'flex' ? 'none' : 'flex'; }
    togglePause() { this.paused = !this.paused; this.updatePauseBtn(); this.syncBattleMusic(); }
    updatePauseBtn() {
      const b = document.getElementById('pauseBtn');
      if (b) b.textContent = this.paused ? 'Resume (P)' : 'Pause (P)';
      const po = document.getElementById('pauseOverlay');
      if (po) po.style.display = (this.paused && this.screen === 'arena') ? 'flex' : 'none';
    }
    toggleFullscreen() {
      const doc = document;
      const el = doc.documentElement;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen;
        if (req) Promise.resolve(req.call(el)).catch(() => {});
      } else {
        const ex = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen;
        if (ex) Promise.resolve(ex.call(doc)).catch(() => {});
      }
      this.audio.uiClick();
    }
    updateFullscreenBtns() {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const label = isFs ? '✕ Exit Fullscreen (F)' : '⛶ Fullscreen (F)';
      const b1 = document.getElementById('fsHangarBtn');
      const b2 = document.getElementById('fsArenaBtn');
      if (b1) b1.textContent = label;
      if (b2) b2.textContent = label;
    }
    toggleLinkedFire() {
      this.linkedFire = !this.linkedFire;
      const b = document.getElementById('linkBtn');
      if (b) b.textContent = this.linkedFire ? 'Linked (T)' : 'Split L/R (T)';
      this.audio.uiClick();
    }

    selectDeckSlot(slot) {
      if (slot < 0 || slot >= this.deck.length) return;
      this.activeDeckSlot = slot;
      this.updateDeckBar();
      if (!this.player.alive) {
        this.showBanner(`NEXT DROP: ${MECH_DEFS[this.deck[slot].mechId].name.toUpperCase()}`, '#38f2ff', 1.4);
      } else if (this.mode === 'testrange' || this.player.x < 500) {
        const px = this.player.x, py = this.player.y;
        this.respawnMech(this.player, slot);
        if (this.mode === 'testrange') { this.player.x = px; this.player.y = py; this.spawnBurst(px, py, '#38f2ff', 18); }
        this.showBanner(`DEPLOYED ${MECH_DEFS[this.player.mechId].name.toUpperCase()}!`, '#38f2ff', 1.5);
      } else {
        this.showBanner(`NEXT RESPAWN: ${MECH_DEFS[this.deck[slot].mechId].name.toUpperCase()}`, '#fcd34d', 1.6);
      }
      this.audio.uiClick();
    }

    applyDeckToLivePlayer() {
      const sl = this.deck[this.activeDeckSlot];
      if (!sl || !this.player) return;
      if (this.player.x < 520 || !this.player.alive || this.mode === 'testrange') {
        const px = this.player.x, py = this.player.y;
        this.respawnMech(this.player, this.activeDeckSlot);
        if (this.mode === 'testrange') { this.player.x = px; this.player.y = py; }
      } else {
        this.player.skinId = this.getPlayerSkin();
        this.player.leftWeapon = sl.leftWeapon;
        this.player.rightWeapon = sl.rightWeapon;
        this.player.leftLevel = this.weaponLevels[sl.leftWeapon] || 1;
        this.player.rightLevel = this.weaponLevels[sl.rightWeapon] || 1;
        const def = MECH_DEFS[this.player.mechId] || MECH_DEFS.paragon;
        const rankMul = 1 + ((this.player.rank || 1) - 1) * 0.065;
        const armorMul = this.hasMicro('reactive_armor') ? 1.20 : 1.0;
        const pilotHpMul = (this.getPlayerPilot().bonuses && this.getPlayerPilot().bonuses.hpMul) ? this.getPlayerPilot().bonuses.hpMul : 1.0;
        const cubeBonus = Math.round(def.hp * 0.14 * (this.player.powerCubes || 0));
        const newMax = Math.round(def.hp * rankMul * armorMul * pilotHpMul) + cubeBonus;
        if (newMax !== this.player.maxHp) {
          const ratio = clamp(this.player.hp / Math.max(1, this.player.maxHp), 0.1, 1);
          this.player.maxHp = newMax;
          this.player.hp = Math.min(newMax, Math.round(newMax * ratio));
        }
        const lw = WEAPON_DEFS[sl.leftWeapon], rw = WEAPON_DEFS[sl.rightWeapon];
        if (lw) this.player.leftAmmo = Math.min(this.getMagSize(this.player, lw), this.player.leftAmmo);
        if (rw) this.player.rightAmmo = Math.min(this.getMagSize(this.player, rw), this.player.rightAmmo);
      }
      this.updateDeckBar();
    }

    updateDeckBar() {
      const wrap = document.getElementById('deckBar');
      if (!wrap) return;
      wrap.innerHTML = '';
      this.deck.forEach((sl, idx) => {
        const md = MECH_DEFS[sl.mechId];
        const lw = WEAPON_DEFS[sl.leftWeapon];
        const rw = WEAPON_DEFS[sl.rightWeapon];
        const btn = document.createElement('button');
        btn.className = 'deck-btn' + (idx === this.activeDeckSlot ? ' active' : '');
        btn.innerHTML = `
          <span class="d-num">${idx + 1}</span>
          <span class="d-name">${md.name} <small>R${this.mechRanks[sl.mechId] || 1}</small></span>
          <span class="d-weaps">${lw.short} + ${rw.short}</span>
        `;
        btn.onclick = (e) => { e.stopPropagation(); this.selectDeckSlot(idx); };
        wrap.appendChild(btn);
      });
    }

    // =========================================================================
    // FULL-SCREEN HANGAR PAGE UI (14 Mechs, 14 Weapons, 6 Giant Arenas!)
    // =========================================================================
    renderHangarUI() {
      const ptEl = document.getElementById('hangarPtVal');
      if (ptEl) ptEl.textContent = `Platinum Coins: ${this.platinum} PC`;
      const statEl = document.getElementById('hangarStatsVal');
      if (statEl) statEl.textContent = `${this.unlockedMechs.length}/${MECH_ORDER.length} Mechs • ${this.unlockedWeapons.length}/${WEAPON_ORDER.length} Weapons • ${this.totalWins}W-${this.rankLosses}L`;
      const microBtn = document.getElementById('microUpgradesBtn');
      if (microBtn) {
        const cnt = this.equippedMicros ? this.equippedMicros.length : 0;
        microBtn.textContent = cnt > 0 ? `⚡ Micro Upgrades (${cnt}/${MAX_EQUIPPED_MICROS})` : '⚡ Micro Upgrades';
      }
      this.updateRankBadges();

      const resBtn = document.getElementById('resumeArenaBtn');
      if (resBtn) resBtn.style.display = (this.matchStarted && !this.matchOver) ? 'inline-block' : 'none';

      // Highlight active tab + live free crate / claimable mission badges!
      const freeTot = (this.freeCrates.bronze || 0) + (this.freeCrates.gold || 0) + (this.freeCrates.cyber || 0);
      const claimableM = MISSIONS.filter((m) => !this.claimedMissions.includes(m.id) && (this.missionStats[m.stat] || 0) >= m.target).length;
      const claimableR = TROPHY_ROAD.filter((tr) => !this.claimedRoad.includes(tr.id) && this.rankPoints >= tr.rp).length;
      const claimTot = claimableM + claimableR;
      const crBtn = document.getElementById('tabCratesBtn');
      if (crBtn) crBtn.textContent = freeTot > 0 ? `Supply Crates (${freeTot} FREE)` : 'Supply Crates';
      const msBtn = document.getElementById('tabMissionsBtn');
      if (msBtn) msBtn.textContent = claimTot > 0 ? `Missions & Road (${claimTot}!)` : 'Missions & Road';

      ['tabMechsBtn', 'tabWeaponsBtn', 'tabPilotsBtn', 'tabSkinsBtn', 'tabCratesBtn', 'tabMissionsBtn', 'tabRankBtn', 'tabArenasBtn'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const active = (id === 'tabMechsBtn' && this.hangarTab === 'mechs') ||
                       (id === 'tabWeaponsBtn' && this.hangarTab === 'weapons') ||
                       (id === 'tabPilotsBtn' && this.hangarTab === 'pilots') ||
                       (id === 'tabSkinsBtn' && this.hangarTab === 'skins') ||
                       (id === 'tabCratesBtn' && this.hangarTab === 'crates') ||
                       (id === 'tabMissionsBtn' && this.hangarTab === 'missions') ||
                       (id === 'tabRankBtn' && this.hangarTab === 'rank') ||
                       (id === 'tabArenasBtn' && this.hangarTab === 'arenas');
        el.classList.toggle('cyan', active);
      });

      const bayStrip = document.getElementById('hangarBayStrip');
      const curSlot = this.deck[this.activeDeckSlot];
      const curM = MECH_DEFS[curSlot.mechId];
      const curPilot = this.getPlayerPilot(this.activeDeckSlot);
      const curSkin = MECH_SKINS[this.getPlayerSkin(this.activeDeckSlot)] || MECH_SKINS.default;
      if (bayStrip) {
        bayStrip.innerHTML = `
          <div class="bay-btns">
            ${this.deck.map((s, i) => `
              <button class="arena-btn ${i === this.activeDeckSlot ? 'cyan' : ''}" data-bay="${i}">
                Bay 0${i + 1}: ${MECH_DEFS[s.mechId].name} (${WEAPON_DEFS[s.leftWeapon].short} / ${WEAPON_DEFS[s.rightWeapon].short})
              </button>
            `).join('')}
          </div>
          <div class="bay-summary">
            Active Bay 0${this.activeDeckSlot + 1}: <strong>${curM.name}</strong> (${curM.role}) • Pilot: <strong style="color:${curPilot.col};">${curPilot.name}</strong> • Skin: <strong style="color:#d9c598;">${curSkin.name}</strong> — <em>${curM.abilityName}:</em> ${curM.abilityDesc}
            ${this.equippedMicros.length > 0 ? `<span style="margin-left:6px; color:#94a3b8;">|</span>${this.equippedMicros.map((id) => `<span class="micro-chip-pill">⚡ ${MICRO_UPGRADES[id].name}</span>`).join('')}` : ''}
          </div>
        `;
        bayStrip.querySelectorAll('[data-bay]').forEach((b) => {
          b.onclick = () => {
            this.activeDeckSlot = parseInt(b.getAttribute('data-bay'), 10);
            this.audio.uiClick();
            this.renderHangarUI();
          };
        });
      }

      const content = document.getElementById('hangarContent');
      if (!content) return;

      if (this.hangarTab === 'mechs') {
        const baseCats = MECH_CATEGORIES || ['All', 'Scout', 'Attacker', 'Tank', 'Support'];
        const cats = ['All', 'Favorites', ...baseCats.slice(1)];
        const filterHtml = `<div class="cat-bar">${cats.map((c) => {
          const cnt = c === 'All' ? MECH_ORDER.length
            : c === 'Favorites' ? this.favoriteMechs.length
            : MECH_ORDER.filter((id) => MECH_DEFS[id].category === c).length;
          return `<button class="cat-btn ${this.mechCat === c ? 'active' : ''}" data-mcat="${c}">${c === 'Favorites' ? '★ Favorites' : c} (${cnt})</button>`;
        }).join('')}</div>`;

        const capLv = getRankMaxLevel(this.rankPoints);
        const curRank = getRankInfo(this.rankPoints);
        const capBanner = `<div style="font-size:11.5px;color:#cbd5e1;margin-bottom:8px;background:#0e1726;border:1px solid rgba(56,242,255,0.24);border-radius:8px;padding:6px 11px;">
          Current Rank: <strong style="color:${curRank.accent};">${curRank.name}</strong> • Mech Upgrade Cap: <strong style="color:#fde047;">Lv ${capLv} / ${MAX_UPGRADE_LEVEL}</strong>
          ${capLv < MAX_UPGRADE_LEVEL ? ` — Rank up to <strong style="color:#38f2ff;">${curRank.nextName}</strong> to unlock <strong>Lv ${capLv + 1}</strong>! Reach <strong style="color:#c084fc;">Sovereign</strong> for Max Lv ${MAX_UPGRADE_LEVEL}!` : ' — <strong style="color:#c084fc;">SOVEREIGN MAX LEVEL UNLOCKED!</strong>'}
        </div>`;

        const eqMechDef = MECH_DEFS[curSlot.mechId] || MECH_DEFS.lancer;
        const eqMechHp = Math.round(eqMechDef.hp * (1 + ((this.mechRanks[curSlot.mechId] || 1) - 1) * 0.065));
        const fmtDiff = (val, label) => {
          if (val === 0) return `<span class="stat-diff">=${label}</span>`;
          return `<span class="stat-diff ${val > 0 ? 'up' : 'down'}">${val > 0 ? '+' : ''}${val} ${label}</span>`;
        };

        const renderMechCard = (mid) => {
          const m = MECH_DEFS[mid];
          const owned = this.unlockedMechs.includes(mid);
          const equipped = curSlot.mechId === mid;
          const isFav = this.favoriteMechs.includes(mid);
          const rank = this.mechRanks[mid] || 1;
          const maxHp = Math.round(m.hp * (1 + (rank - 1) * 0.065));
          const upCost = 100 + rank * 45;
          const reqRank = getRequiredRankForLevel(rank + 1);
          const thumbUrl = R.getMechThumbDataURL(mid);
          const cmpHtml = equipped
            ? `<div class="stat-cmp"><span class="stat-diff eq">✓ Active in Bay 0${this.activeDeckSlot + 1}</span></div>`
            : `<div class="stat-cmp">${fmtDiff(maxHp - eqMechHp, 'HP')}${fmtDiff(m.speed - eqMechDef.speed, 'SPD')}<span class="stat-diff">vs ${eqMechDef.name}</span></div>`;
          let upHtml = '';
          if (rank >= MAX_UPGRADE_LEVEL) {
            upHtml = '<span class="max-pill">MAX LV 20</span>';
          } else if (rank >= capLv) {
            upHtml = `<button class="rank-lock-btn" data-go-rank="1" title="Climb Rank to unlock higher levels!">🔒 Need ${reqRank.name} (Lv ${rank + 1})</button>`;
          } else {
            upHtml = `<button class="arena-btn plat" data-up-mech="${mid}">Lv ${rank + 1} (${upCost} PC)</button>`;
          }
          return `
            <div class="s-card ${equipped ? 'equipped' : ''} tier-${m.tier.toLowerCase()}">
              <div class="s-head">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                  <button type="button" class="fav-star ${isFav ? 'on' : ''}" data-fav-mech="${mid}" title="${isFav ? 'Remove Favorite' : 'Pin Favorite Mech'}">${isFav ? '★' : '☆'}</button>
                  <strong>${m.name}</strong>
                </div>
                <span class="tier-pill tier-${m.tier.toLowerCase()}">${m.tier} • ${m.role}</span>
              </div>
              <div class="s-body">
                <img class="s-thumb" src="${thumbUrl}" alt="${m.name}" />
                <div class="s-info">
                  <div class="s-stats">HP <b>${maxHp}</b> • SPD <b>${m.speed}</b> • <b>${m.hover ? 'Hover' : (m.legs || 2) + '-Leg'}</b> • Lv <b>${rank}/${MAX_UPGRADE_LEVEL}</b></div>
                  ${cmpHtml}
                  <div class="s-desc"><b>${m.abilityName}:</b> ${m.abilityDesc}</div>
                  ${m.traitText ? `<div style="font-size:10.5px;color:#7dd3fc;font-weight:700;margin-top:3px;">✦ ${m.traitText}</div>` : ''}
                </div>
              </div>
              <div class="s-btns">
                ${owned ? `
                  <button class="arena-btn ${equipped ? 'cyan' : ''}" data-eq-mech="${mid}">${equipped ? '✓ In Bay 0' + (this.activeDeckSlot + 1) : 'Put in Bay 0' + (this.activeDeckSlot + 1)}</button>
                  ${upHtml}
                ` : `
                  <button class="arena-btn plat" data-buy-mech="${mid}">Buy ${m.costPt} PC</button>
                `}
              </div>
            </div>
          `;
        };

        const sortFavFirst = (arr) => arr.slice().sort((a, b) => (this.favoriteMechs.includes(b) ? 1 : 0) - (this.favoriteMechs.includes(a) ? 1 : 0));
        let sectionsHtml = '';
        if (this.mechCat === 'Favorites') {
          const favList = MECH_ORDER.filter((id) => this.favoriteMechs.includes(id));
          sectionsHtml = favList.length
            ? `<h3 class="cat-heading">★ Favorite Mechs <span>(${favList.length})</span></h3><div class="shop-grid">${favList.map(renderMechCard).join('')}</div>`
            : `<div style="padding:24px;text-align:center;color:#94a3b8;font-size:13px;">No favorite Mechs pinned yet — click the <b>☆</b> star on any Mech card to pin it here!</div>`;
        } else {
          const groups = this.mechCat === 'All' ? baseCats.slice(1) : [this.mechCat];
          sectionsHtml = groups.map((cat) => {
            const list = sortFavFirst(MECH_ORDER.filter((id) => MECH_DEFS[id].category === cat));
            if (!list.length) return '';
            return `<h3 class="cat-heading">${cat} Mechs <span>(${list.length})</span></h3><div class="shop-grid">${list.map(renderMechCard).join('')}</div>`;
          }).join('');
        }

        content.innerHTML = capBanner + filterHtml + sectionsHtml;

        content.querySelectorAll('[data-fav-mech]').forEach((b) => {
          b.onclick = () => {
            const mid = b.getAttribute('data-fav-mech');
            const idx = this.favoriteMechs.indexOf(mid);
            if (idx >= 0) this.favoriteMechs.splice(idx, 1);
            else this.favoriteMechs.push(mid);
            this.saveProfile();
            this.audio.uiClick();
            this.renderHangarUI();
          };
        });

        content.querySelectorAll('[data-go-rank]').forEach((b) => {
          b.onclick = () => { this.hangarTab = 'rank'; this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-mcat]').forEach((b) => {
          b.onclick = () => { this.mechCat = b.getAttribute('data-mcat'); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-eq-mech]').forEach((b) => {
          b.onclick = () => { curSlot.mechId = b.getAttribute('data-eq-mech'); this.saveProfile(); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-buy-mech]').forEach((b) => {
          b.onclick = () => {
            const mid = b.getAttribute('data-buy-mech');
            const m = MECH_DEFS[mid];
            if (this.platinum < m.costPt) { this.audio.hit(false); return; }
            this.platinum -= m.costPt;
            this.unlockedMechs.push(mid);
            curSlot.mechId = mid;
            this.saveProfile();
            this.audio.capture();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-up-mech]').forEach((b) => {
          b.onclick = () => {
            const mid = b.getAttribute('data-up-mech');
            const rank = this.mechRanks[mid] || 1;
            const cap = getRankMaxLevel(this.rankPoints);
            const cost = 100 + rank * 45;
            if (this.platinum < cost || rank >= MAX_UPGRADE_LEVEL || rank >= cap) { this.audio.hit(false); return; }
            this.platinum -= cost;
            this.mechRanks[mid] = rank + 1;
            this.saveProfile();
            this.audio.capture();
            this.renderHangarUI();
          };
        });
      } else if (this.hangarTab === 'weapons') {
        const baseCats = WEAPON_CATEGORIES || ['All', 'Assault', 'Close Quarters', 'Guided', 'Missile', 'Beam & Energy', 'Sniper'];
        const cats = ['All', 'Favorites', ...baseCats.slice(1)];
        const filterHtml = `<div class="cat-bar">${cats.map((c) => {
          const cnt = c === 'All' ? WEAPON_ORDER.length
            : c === 'Favorites' ? this.favoriteWeapons.length
            : WEAPON_ORDER.filter((id) => WEAPON_DEFS[id].category === c).length;
          return `<button class="cat-btn ${this.weaponCat === c ? 'active' : ''}" data-wcat="${c}">${c === 'Favorites' ? '★ Favorites' : c} (${cnt})</button>`;
        }).join('')}</div>`;

        const capLv = getRankMaxLevel(this.rankPoints);
        const curRank = getRankInfo(this.rankPoints);
        const capBanner = `<div style="font-size:11.5px;color:#cbd5e1;margin-bottom:8px;background:#0e1726;border:1px solid rgba(56,242,255,0.24);border-radius:8px;padding:6px 11px;">
          Current Rank: <strong style="color:${curRank.accent};">${curRank.name}</strong> • Weapon Upgrade Cap: <strong style="color:#fde047;">Lv ${capLv} / ${MAX_UPGRADE_LEVEL}</strong>
          ${capLv < MAX_UPGRADE_LEVEL ? ` — Rank up to <strong style="color:#38f2ff;">${curRank.nextName}</strong> to unlock <strong>Lv ${capLv + 1}</strong>! Reach <strong style="color:#c084fc;">Sovereign</strong> for Max Lv ${MAX_UPGRADE_LEVEL}!` : ' — <strong style="color:#c084fc;">SOVEREIGN MAX LEVEL UNLOCKED!</strong>'}
        </div>`;

        const eqWDef = WEAPON_DEFS[curSlot.leftWeapon] || WEAPON_DEFS.autocannon;
        const eqWLv = this.weaponLevels[curSlot.leftWeapon] || 1;
        const calcDps = (wd, lvNum) => {
          const dShot = wd.damage * (1 + (lvNum - 1) * 0.06) * (wd.pellets || wd.burst || 1);
          return Math.round(dShot / Math.max(0.06, wd.fireInterval));
        };
        const eqDps = calcDps(eqWDef, eqWLv);
        const fmtWDiff = (val, label) => {
          if (val === 0) return `<span class="stat-diff">=${label}</span>`;
          return `<span class="stat-diff ${val > 0 ? 'up' : 'down'}">${val > 0 ? '+' : ''}${val} ${label}</span>`;
        };

        const renderWeapCard = (wid) => {
          const w = WEAPON_DEFS[wid];
          const owned = this.unlockedWeapons.includes(wid);
          const isFav = this.favoriteWeapons.includes(wid);
          const lv = this.weaponLevels[wid] || 1;
          const dmg = Math.round(w.damage * (1 + (lv - 1) * 0.06));
          const dps = calcDps(w, lv);
          const upCost = 85 + lv * 35;
          const reqRank = getRequiredRankForLevel(lv + 1);
          const isL = curSlot.leftWeapon === wid;
          const isR = curSlot.rightWeapon === wid;
          const thumbUrl = R.getWeaponThumbDataURL(wid, lv);
          const cmpHtml = isL
            ? `<div class="stat-cmp"><span class="stat-diff eq">✓ Left Arm (${dps} DPS)</span></div>`
            : `<div class="stat-cmp">${fmtWDiff(dps - eqDps, 'DPS')}${fmtWDiff(w.range - eqWDef.range, 'RNG')}<span class="stat-diff">vs ${eqWDef.short}</span></div>`;
          let upHtml = '';
          if (lv >= MAX_UPGRADE_LEVEL) {
            upHtml = '<span class="max-pill">MAX LV 20</span>';
          } else if (lv >= capLv) {
            upHtml = `<button class="rank-lock-btn" data-go-rank="1" title="Climb Rank to unlock higher levels!">🔒 Need ${reqRank.name} (Lv ${lv + 1})</button>`;
          } else {
            upHtml = `<button class="arena-btn plat" data-up-w="${wid}">Lv ${lv + 1} (${upCost} PC)</button>`;
          }
          return `
            <div class="s-card ${(isL || isR) ? 'equipped' : ''} tier-${w.tier.toLowerCase()}">
              <div class="s-head">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                  <button type="button" class="fav-star ${isFav ? 'on' : ''}" data-fav-w="${wid}" title="${isFav ? 'Remove Favorite' : 'Pin Favorite Weapon'}">${isFav ? '★' : '☆'}</button>
                  <strong>${w.name}</strong>
                </div>
                <span class="tier-pill tier-${w.tier.toLowerCase()}">${w.tier} • Lv ${lv}/${MAX_UPGRADE_LEVEL}</span>
              </div>
              <div class="s-body">
                <img class="s-thumb" src="${thumbUrl}" alt="${w.name}" />
                <div class="s-info">
                  <div class="s-stats">DMG <b>${dmg}${w.pellets ? '×' + w.pellets : w.burst ? '×' + w.burst : ''}</b> • MAG <b>${w.magSize}</b> • RNG <b>${w.range}</b></div>
                  ${cmpHtml}
                  <div class="s-desc">${w.desc}</div>
                </div>
              </div>
              <div class="s-btns">
                ${owned ? `
                  <button class="arena-btn ${isL ? 'cyan' : ''}" data-eq-l="${wid}">${isL ? '✓ Left' : 'Left Arm'}</button>
                  <button class="arena-btn ${isR ? 'cyan' : ''}" data-eq-r="${wid}">${isR ? '✓ Right' : 'Right Arm'}</button>
                  ${upHtml}
                ` : `
                  <button class="arena-btn plat" data-buy-w="${wid}">Buy ${w.costPt} PC</button>
                `}
              </div>
            </div>
          `;
        };

        const sortWFav = (arr) => arr.slice().sort((a, b) => (this.favoriteWeapons.includes(b) ? 1 : 0) - (this.favoriteWeapons.includes(a) ? 1 : 0));
        let sectionsHtml = '';
        if (this.weaponCat === 'Favorites') {
          const favList = WEAPON_ORDER.filter((id) => this.favoriteWeapons.includes(id));
          sectionsHtml = favList.length
            ? `<h3 class="cat-heading">★ Favorite Weapons <span>(${favList.length})</span></h3><div class="shop-grid">${favList.map(renderWeapCard).join('')}</div>`
            : `<div style="padding:24px;text-align:center;color:#94a3b8;font-size:13px;">No favorite Weapons pinned yet — click the <b>☆</b> star on any Weapon card to pin it here!</div>`;
        } else {
          const groups = this.weaponCat === 'All' ? baseCats.slice(1) : [this.weaponCat];
          sectionsHtml = groups.map((cat) => {
            const list = sortWFav(WEAPON_ORDER.filter((id) => WEAPON_DEFS[id].category === cat));
            if (!list.length) return '';
            return `<h3 class="cat-heading">${cat} Weapons <span>(${list.length})</span></h3><div class="shop-grid">${list.map(renderWeapCard).join('')}</div>`;
          }).join('');
        }

        content.innerHTML = capBanner + filterHtml + sectionsHtml;

        content.querySelectorAll('[data-fav-w]').forEach((b) => {
          b.onclick = () => {
            const wid = b.getAttribute('data-fav-w');
            const idx = this.favoriteWeapons.indexOf(wid);
            if (idx >= 0) this.favoriteWeapons.splice(idx, 1);
            else this.favoriteWeapons.push(wid);
            this.saveProfile();
            this.audio.uiClick();
            this.renderHangarUI();
          };
        });

        content.querySelectorAll('[data-go-rank]').forEach((b) => {
          b.onclick = () => { this.hangarTab = 'rank'; this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-wcat]').forEach((b) => {
          b.onclick = () => { this.weaponCat = b.getAttribute('data-wcat'); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-eq-l]').forEach((b) => {
          b.onclick = () => { curSlot.leftWeapon = b.getAttribute('data-eq-l'); this.saveProfile(); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-eq-r]').forEach((b) => {
          b.onclick = () => { curSlot.rightWeapon = b.getAttribute('data-eq-r'); this.saveProfile(); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-buy-w]').forEach((b) => {
          b.onclick = () => {
            const wid = b.getAttribute('data-buy-w');
            const w = WEAPON_DEFS[wid];
            if (this.platinum < w.costPt) { this.audio.hit(false); return; }
            this.platinum -= w.costPt;
            this.unlockedWeapons.push(wid);
            curSlot.rightWeapon = wid;
            this.saveProfile();
            this.audio.capture();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-up-w]').forEach((b) => {
          b.onclick = () => {
            const wid = b.getAttribute('data-up-w');
            const lv = this.weaponLevels[wid] || 1;
            const cap = getRankMaxLevel(this.rankPoints);
            const cost = 85 + lv * 35;
            if (this.platinum < cost || lv >= MAX_UPGRADE_LEVEL || lv >= cap) { this.audio.hit(false); return; }
            this.platinum -= cost;
            this.weaponLevels[wid] = lv + 1;
            this.saveProfile();
            this.audio.capture();
            this.renderHangarUI();
          };
        });
      } else if (this.hangarTab === 'rank') {
        const cur = getRankInfo(this.rankPoints);
        const peak = getRankInfo(this.bestRankPoints);
        const totalGames = this.totalWins + this.rankLosses;
        const winRate = totalGames > 0 ? Math.round((this.totalWins / totalGames) * 100) : 0;

        content.innerHTML = `
          <div class="rank-hero" style="border-color:${cur.col};">
            ${renderRankCrestSVG(cur, 64)}
            <div style="flex:1; min-width:220px;">
              <div style="font-size:11px;font-weight:900;letter-spacing:0.8px;color:#94a3b8;text-transform:uppercase;">Current Competitive Rank</div>
              <div style="font-size:24px;font-weight:900;color:${cur.accent};line-height:1.15;">${cur.name} <span style="font-size:15px;color:#cbd5e1;">(${cur.progressText})</span></div>
              <div class="rank-bar-track" style="margin-top:8px;">
                <div class="rank-bar-fill" style="width:${cur.pct}%;background:linear-gradient(90deg,${cur.col},${cur.accent});"></div>
              </div>
              <div class="rank-bar-labels">
                <span>${cur.isUnreal ? 'SOVEREIGN APEX LEADERBOARD' : `${cur.name} (${cur.pct}%)`}</span>
                <span>${cur.isUnreal ? `${cur.rp} RP` : `Next: ${cur.nextName}`}</span>
              </div>
            </div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#cbd5e1;">
              <div><div style="color:#94a3b8;font-size:10px;font-weight:800;">UPGRADE CAP</div><strong style="font-size:15px;color:#38f2ff;">Lv ${getRankMaxLevel(this.rankPoints)}/${MAX_UPGRADE_LEVEL}</strong></div>
              <div><div style="color:#94a3b8;font-size:10px;font-weight:800;">RECORD</div><strong style="font-size:15px;color:#ffffff;">${this.totalWins}W - ${this.rankLosses}L</strong> (${winRate}%)</div>
              <div><div style="color:#94a3b8;font-size:10px;font-weight:800;">WIN STREAK</div><strong style="font-size:15px;color:#fde047;">${this.rankWinStreak}</strong></div>
              <div><div style="color:#94a3b8;font-size:10px;font-weight:800;">PEAK RANK</div><strong style="font-size:15px;color:${peak.accent};">${peak.name}</strong></div>
            </div>
          </div>

          <div style="font-size:12px;color:#cbd5e1;margin-bottom:12px;background:#0e1726;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:9px 12px;">
            <strong style="color:#4ade80;">WIN MATCHES:</strong> Rank goes <strong style="color:#4ade80;">UP</strong> (+30 to +85 RP) &amp; unlocks higher Mech/Weapon Upgrade Caps (Lv 3 → Lv 20)! &nbsp;•&nbsp;
            <strong style="color:#f87171;">LOSE MATCHES:</strong> Rank goes <strong style="color:#f87171;">DOWN</strong> (-16 to -46 RP). Reach <strong style="color:#c084fc;">Sovereign</strong> for Max Lv ${MAX_UPGRADE_LEVEL}!
          </div>

          <h3 class="cat-heading">All 18 Ranked Divisions &amp; Upgrade Caps <span>(Recruit I Lv 3 → Sovereign Lv 20)</span></h3>
          <div class="rank-ladder-grid">
            ${RANK_TIERS.map((rt, idx) => {
              const isCur = idx === cur.index;
              const isReached = idx <= cur.index;
              const tierCap = Math.min(MAX_UPGRADE_LEVEL, 3 + idx);
              const reqLabel = rt.maxRp === null ? `${rt.minRp}+ RP` : `${rt.minRp}–${rt.maxRp - 1} RP`;
              return `
                <div class="rank-tier-card ${isCur ? 'current' : ''} ${isReached ? 'reached' : ''}" style="border-color:${isCur ? rt.col : isReached ? 'rgba(148,163,184,0.42)' : 'rgba(148,163,184,0.18)'};">
                  ${renderRankCrestSVG(rt, 36)}
                  <div style="min-width:0;">
                    <div style="font-size:13px;font-weight:900;color:${isCur ? rt.accent : isReached ? '#f8fafc' : '#94a3b8'};">${rt.name}</div>
                    <div style="font-size:10.5px;color:#94a3b8;font-weight:700;">${reqLabel} • <span style="color:#fde68a;">Max Lv ${tierCap}</span></div>
                    ${isCur ? `<div style="font-size:10px;font-weight:900;color:${rt.col};margin-top:1px;">● ${this.escapeHtml(this.playerName || 'YOU')} (${cur.progressText})</div>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else if (this.hangarTab === 'pilots') {
        const assignedPid = this.bayPilots[this.activeDeckSlot] || 'rookie';
        content.innerHTML = `
          <h3 class="cat-heading">22 Customized Mech Pilots <span>(Assign, Customize Suit/Visor/Name &amp; Upgrade Lv 1–5 for Bay 0${this.activeDeckSlot + 1}: ${curM.name}!)</span></h3>
          <div class="shop-grid">
            ${PILOT_ORDER.map((pid) => {
              const p = PILOTS[pid];
              const owned = this.ownedPilots.includes(pid);
              const eqHere = assignedPid === pid;
              const lv = (this.pilotLevels && this.pilotLevels[pid]) || 1;
              const custom = (this.pilotCustom && this.pilotCustom[pid]) || null;
              const dispName = this.getPilotDisplayName(pid);
              const accent = (custom && custom.suit && custom.suit !== 'default') ? custom.suit : p.col;
              const tierCls = 'tier-' + (p.tier || 'Rare').toLowerCase();
              const stars = '★'.repeat(lv) + '☆'.repeat(MAX_PILOT_LEVEL - lv);
              return `
                <div class="s-card ${tierCls} ${eqHere ? 'equipped' : ''}">
                  <div class="s-head"><strong>${dispName} <small style="color:#fde047;font-size:10.5px;">Lv ${lv}</small></strong><span class="tier-pill ${tierCls}">${p.title}</span></div>
                  <div class="s-body">
                    ${renderPilotPortraitSVG(pid, 72, custom)}
                    <div class="s-info">
                      <div style="font-size:10.5px;color:#fde047;letter-spacing:1px;">${stars} ${lv > 1 ? `<span style="color:#4ade80;font-weight:800;">(+${(lv - 1) * 20}% Perks)</span>` : ''}</div>
                      <div class="s-stats" style="color:${accent};font-weight:900;">${p.badge}</div>
                      <div class="s-desc">${p.desc}</div>
                    </div>
                  </div>
                  <div class="s-btns">
                    ${owned
                      ? `<button class="arena-btn ${eqHere ? 'cyan' : ''}" data-eq-pilot="${pid}">${eqHere ? '✓ Piloting Bay 0' + (this.activeDeckSlot + 1) : 'Assign Bay 0' + (this.activeDeckSlot + 1)}</button>
                         <button class="arena-btn amber" data-custom-pilot="${pid}">⚙ Customize / Lv ${lv < MAX_PILOT_LEVEL ? (lv + 1) : 'MAX'}</button>`
                      : `<button class="arena-btn plat" data-buy-pilot="${pid}" ${this.platinum < p.costPt ? 'disabled style="opacity:0.45;"' : ''}>Recruit (${p.costPt} PC)</button>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
        content.querySelectorAll('[data-buy-pilot]').forEach((b) => {
          b.onclick = () => {
            const pid = b.getAttribute('data-buy-pilot');
            const p = PILOTS[pid];
            if (!p || this.platinum < p.costPt || this.ownedPilots.includes(pid)) return;
            this.platinum -= p.costPt;
            this.ownedPilots.push(pid);
            this.bayPilots[this.activeDeckSlot] = pid;
            this.saveProfile();
            this.audio.coin();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-eq-pilot]').forEach((b) => {
          b.onclick = () => {
            const pid = b.getAttribute('data-eq-pilot');
            if (!this.ownedPilots.includes(pid)) return;
            this.bayPilots[this.activeDeckSlot] = pid;
            this.saveProfile();
            this.audio.uiClick();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-custom-pilot]').forEach((b) => {
          b.onclick = () => this.openPilotCustomModal(b.getAttribute('data-custom-pilot'));
        });
      } else if (this.hangarTab === 'skins') {
        const curSid = this.baySkins[this.activeDeckSlot] || 'default';
        const isUnreal = getRankInfo(this.rankPoints).isUnreal;
        const cats = SKIN_CATEGORIES || ['All', 'Military & Camo', 'Metallic & Gold', 'Neon & Cyber', 'Elemental & Apex'];
        const catBar = `<div class="cat-bar">${cats.map((c) => {
          const cnt = c === 'All' ? SKIN_ORDER.length : SKIN_ORDER.filter((id) => MECH_SKINS[id].category === c).length;
          return `<button class="cat-btn ${this.skinCat === c ? 'active' : ''}" data-scat="${c}">${c} (${cnt})</button>`;
        }).join('')}</div>`;
        const shownSkins = SKIN_ORDER.filter((sid) => this.skinCat === 'All' || MECH_SKINS[sid].category === this.skinCat);
        content.innerHTML = `
          ${catBar}
          <h3 class="cat-heading">28 Custom Mech Paint &amp; Skins Workshop <span>(Previewing live on Bay 0${this.activeDeckSlot + 1}: ${curM.name}!)</span></h3>
          <div class="shop-grid">
            ${shownSkins.map((sid) => {
              const sk = MECH_SKINS[sid];
              const owned = this.ownedSkins.includes(sid) || (sk.requiresRank === 'unreal' && isUnreal);
              const eqHere = curSid === sid;
              const thumbUrl = R.getMechThumbDataURL(curSlot.mechId, sid);
              const tierCls = sk.requiresRank ? 'tier-legendary' : 'tier-' + (sk.tier || 'Rare').toLowerCase();
              return `
                <div class="s-card ${tierCls} ${eqHere ? 'equipped' : ''}">
                  <div class="s-head"><strong>${sk.name}</strong><span class="tier-pill ${tierCls}">${sk.tier}</span></div>
                  <div class="s-body">
                    <img class="s-thumb" src="${thumbUrl}" alt="${sk.name}" />
                    <div class="s-info">
                      <div style="font-size:10px;color:#9ecae6;font-weight:800;">${sk.category}</div>
                      <div class="s-desc">${sk.desc}</div>
                    </div>
                  </div>
                  <div class="s-btns">
                    ${owned
                      ? `<button class="arena-btn ${eqHere ? 'cyan' : ''}" data-eq-skin="${sid}">${eqHere ? '✓ Active Bay 0' + (this.activeDeckSlot + 1) : 'Paint Bay 0' + (this.activeDeckSlot + 1)}</button>
                         <button class="arena-btn" data-eq-skin-all="${sid}">Paint All Bays</button>`
                      : sk.requiresRank === 'unreal'
                        ? `<button class="rank-lock-btn" data-go-rank="1">🔒 Reach SOVEREIGN Rank (Free Unlock!)</button>`
                        : `<button class="arena-btn plat" data-buy-skin="${sid}" ${this.platinum < sk.costPt ? 'disabled style="opacity:0.45;"' : ''}>Unlock (${sk.costPt} PC)</button>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
        content.querySelectorAll('[data-scat]').forEach((b) => {
          b.onclick = () => { this.skinCat = b.getAttribute('data-scat'); this.audio.uiClick(); this.renderHangarUI(); };
        });
        content.querySelectorAll('[data-buy-skin]').forEach((b) => {
          b.onclick = () => {
            const sid = b.getAttribute('data-buy-skin');
            const sk = MECH_SKINS[sid];
            if (!sk || this.platinum < sk.costPt || this.ownedSkins.includes(sid)) return;
            this.platinum -= sk.costPt;
            this.ownedSkins.push(sid);
            this.baySkins[this.activeDeckSlot] = sid;
            this.saveProfile();
            this.audio.coin();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-eq-skin]').forEach((b) => {
          b.onclick = () => {
            this.baySkins[this.activeDeckSlot] = b.getAttribute('data-eq-skin');
            this.saveProfile();
            this.audio.uiClick();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-eq-skin-all]').forEach((b) => {
          b.onclick = () => {
            const sid = b.getAttribute('data-eq-skin-all');
            this.baySkins = [sid, sid, sid];
            this.saveProfile();
            this.audio.capture();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-go-rank]').forEach((b) => {
          b.onclick = () => { this.hangarTab = 'rank'; this.audio.uiClick(); this.renderHangarUI(); };
        });
      } else if (this.hangarTab === 'crates') {
        content.innerHTML = `
          <h3 class="cat-heading">Supply Drop Crates <span>(Crack open Bronze, Gold &amp; Cyber Crates for Rare Mechs, Weapons, Pilots, Skins &amp; PC Jackpots!)</span></h3>
          <div class="shop-grid">
            ${CRATE_ORDER.map((cid) => {
              const cr = CRATE_TYPES[cid];
              const freeCnt = (this.freeCrates && this.freeCrates[cid]) || 0;
              return `
                <div class="s-card ${cid === 'cyber' ? 'tier-legendary' : cid === 'gold' ? 'tier-epic' : 'tier-uncommon'}">
                  <div class="s-head"><strong style="color:${cr.accent};">${cr.name}</strong><span class="tier-pill">${freeCnt > 0 ? freeCnt + ' FREE!' : cr.costPt + ' PC'}</span></div>
                  <div class="s-body">
                    ${renderCrateSVG(cid, 72)}
                    <div class="s-info">
                      <div class="s-stats" style="color:${cr.col};font-weight:800;">${cr.oddsText}</div>
                      <div class="s-desc">${cr.desc}</div>
                    </div>
                  </div>
                  <div class="s-btns">
                    ${freeCnt > 0
                      ? `<button class="arena-btn deploy" data-open-free="${cid}">🎁 Open Free Crate (${freeCnt})</button>`
                      : ''
                    }
                    <button class="arena-btn plat" data-buy-crate="${cid}" ${this.platinum < cr.costPt ? 'disabled style="opacity:0.45;"' : ''}>Buy &amp; Open (${cr.costPt} PC)</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
        content.querySelectorAll('[data-open-free]').forEach((b) => {
          b.onclick = () => this.openSupplyCrate(b.getAttribute('data-open-free'), true);
        });
        content.querySelectorAll('[data-buy-crate]').forEach((b) => {
          b.onclick = () => this.openSupplyCrate(b.getAttribute('data-buy-crate'), false);
        });
      } else if (this.hangarTab === 'missions') {
        content.innerHTML = `
          <h3 class="cat-heading">Active Combat Missions <span>(Complete goals in live matches to claim Platinum Coins &amp; Free Supply Crates!)</span></h3>
          <div class="shop-grid" style="margin-bottom:14px;">
            ${MISSIONS.map((ms) => {
              const val = Math.min(ms.target, this.missionStats[ms.stat] || 0);
              const done = val >= ms.target;
              const claimed = this.claimedMissions.includes(ms.id);
              const pct = Math.round((val / ms.target) * 100);
              return `
                <div class="s-card ${done && !claimed ? 'equipped' : ''}">
                  <div class="s-head"><strong>${ms.title}</strong><span class="tier-pill">${val} / ${ms.target}</span></div>
                  <div class="s-desc">${ms.desc}</div>
                  <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%;"></div></div>
                  <div class="s-btns" style="justify-content:space-between;align-items:center;">
                    <span style="font-size:11px;font-weight:800;color:#fde047;">+${ms.rewardPt} PC${ms.rewardCrate ? ' + 1 ' + ms.rewardCrate.toUpperCase() + ' CRATE' : ''}</span>
                    ${claimed
                      ? '<span class="max-pill">✓ CLAIMED</span>'
                      : done
                        ? `<button class="arena-btn deploy" data-claim-mission="${ms.id}">Claim Reward!</button>`
                        : '<span style="font-size:10.5px;color:#94a3b8;font-weight:700;">In Progress</span>'
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <h3 class="cat-heading">Rank Rewards Track <span>(Current Rating: ${this.rankPoints} RP — Climb Ranks to Claim Huge Vault Drops!)</span></h3>
          <div class="road-strip">
            ${TROPHY_ROAD.map((tr) => {
              const reached = this.rankPoints >= tr.rp;
              const claimed = this.claimedRoad.includes(tr.id);
              return `
                <div class="road-card ${claimed ? 'claimed' : reached ? 'ready' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:12.5px;color:#f1f5f9;">${tr.title}</strong>
                    <span class="tier-pill">${tr.label}</span>
                  </div>
                  <div style="font-size:11px;font-weight:800;color:#fde047;">+${tr.rewardPt} PC • 1 ${tr.rewardCrate.toUpperCase()} CRATE${tr.unlockSkin ? ' + SOVEREIGN SKIN' : ''}</div>
                  ${claimed
                    ? '<span class="max-pill">✓ CLAIMED</span>'
                    : reached
                      ? `<button class="arena-btn deploy" data-claim-road="${tr.id}">Claim Milestone!</button>`
                      : `<span style="font-size:10.5px;color:#94a3b8;">Need ${tr.rp - this.rankPoints} more RP</span>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        `;
        content.querySelectorAll('[data-claim-mission]').forEach((b) => {
          b.onclick = () => {
            const id = b.getAttribute('data-claim-mission');
            const ms = MISSIONS.find((x) => x.id === id);
            if (!ms || this.claimedMissions.includes(id) || (this.missionStats[ms.stat] || 0) < ms.target) return;
            this.claimedMissions.push(id);
            this.platinum += ms.rewardPt;
            if (ms.rewardCrate) this.freeCrates[ms.rewardCrate] = (this.freeCrates[ms.rewardCrate] || 0) + 1;
            this.saveProfile();
            this.audio.rankUp();
            this.renderHangarUI();
          };
        });
        content.querySelectorAll('[data-claim-road]').forEach((b) => {
          b.onclick = () => {
            const id = b.getAttribute('data-claim-road');
            const tr = TROPHY_ROAD.find((x) => x.id === id);
            if (!tr || this.claimedRoad.includes(id) || this.rankPoints < tr.rp) return;
            this.claimedRoad.push(id);
            this.platinum += tr.rewardPt;
            if (tr.rewardCrate) this.freeCrates[tr.rewardCrate] = (this.freeCrates[tr.rewardCrate] || 0) + 1;
            if (tr.unlockSkin && !this.ownedSkins.includes(tr.unlockSkin)) this.ownedSkins.push(tr.unlockSkin);
            this.saveProfile();
            this.audio.rankUp();
            this.renderHangarUI();
          };
        });
      } else {
        // Battle Mode Selector + Random 6-Arena Rotation Preview (Stages are always random!)
        content.innerHTML = `
          <h3 class="cat-heading">Select Battle Mode</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
            ${GAME_MODES.map((gm) => `<button class="arena-btn ${this.mode === gm.id ? 'cyan' : ''}" data-set-mode="${gm.id}">${gm.icon} ${gm.name}</button>`).join('')}
          </div>
          <h3 class="cat-heading">Random Arena Rotation <span>(Fast-Action 3000×1900 Maps • 3 Beacons + Drone &amp; Powerup Terminals!)</span></h3>
          <div class="shop-grid">${MAP_ORDER.map((id) => {
            const mp = ARENA_MAPS[id];
            const thumbUrl = R.getArenaThumbDataURL(mp);
            return `
              <div class="s-card">
                <div class="s-head"><strong>${mp.name}</strong><span class="tier-pill">3 BEACONS + DRONES</span></div>
                <div class="s-body">
                  <img class="s-thumb arena-thumb" src="${thumbUrl}" alt="${mp.name}" />
                  <div class="s-info">
                    <div class="s-desc">${mp.subtitle} — ${mp.walls.length} cover structures, 3 Control Beacons (A/B/C), ${(mp.terminals || []).length} Map Terminals (Drone Uplinks, Surge, Shield &amp; Strike) &amp; ${mp.repairPads.length} Repair Pads.</div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}</div>
        `;
        content.querySelectorAll('[data-set-mode]').forEach((b) => {
          b.onclick = () => { this.mode = b.getAttribute('data-set-mode'); this.saveProfile(); this.audio.uiClick(); this.renderHangarUI(); };
        });
      }
    }

    // ---- Banners, Killfeed & FX ----
    showBanner(text, color = '#38f2ff', dur = 2.0) {
      const el = document.getElementById('bannerBox');
      if (!el) return;
      el.textContent = text;
      el.style.borderColor = color;
      el.style.color = color;
      el.style.opacity = '1';
      this.bannerTimer = dur;
    }

    pushKillFeed(killer, victim, weaponShort) {
      this.killFeed.unshift({
        killerName: killer ? killer.callsign : 'Arena',
        killerTeam: killer ? killer.team : 'neutral',
        victimName: victim.callsign,
        victimTeam: victim.team,
        weaponShort: weaponShort || 'BLAST',
        life: 6.5,
      });
      if (this.killFeed.length > 5) this.killFeed.pop();
      this.renderKillFeed();
    }

    renderKillFeed() {
      const el = document.getElementById('killFeed');
      if (!el) return;
      el.innerHTML = this.killFeed.map((k) => `
        <div class="kf-row">
          <span class="${k.killerTeam === 'blue' ? 't-blue' : 't-red'}">${this.escapeHtml(k.killerName)}</span>
          <span class="kf-w">[${this.escapeHtml(k.weaponShort)}]</span>
          <span class="${k.victimTeam === 'blue' ? 't-blue' : 't-red'}">${this.escapeHtml(k.victimName)}</span>
        </div>
      `).join('');
    }

    addFloatText(x, y, text, color = '#ffffff', size = 14) {
      this.floatTexts.push({ x, y, text, color, size, life: 0.85, maxLife: 0.85 });
      if (this.floatTexts.length > 48) this.floatTexts.shift();
    }

    spawnSmoke(x, y, count = 4, baseSize = 10, spread = 45) {
      if (this.gfxMode === 'eco') return;
      if (this.cam && Math.hypot(x - this.cam.x, y - this.cam.y) > 980) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 12 + Math.random() * spread;
        this.smoke.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: baseSize + Math.random() * (baseSize * 0.7),
          life: 0.75 + Math.random() * 0.65,
          maxLife: 1.4,
          dark: 18 + Math.floor(Math.random() * 24),
        });
      }
      if (this.smoke.length > 65) this.smoke.splice(0, this.smoke.length - 65);
    }

    spawnBurst(x, y, color, count = 10) {
      if (this.cam && Math.hypot(x - this.cam.x, y - this.cam.y) > 980) return;
      const lim = this.gfxMode === 'eco' ? Math.ceil(count * 0.45) : Math.min(count, 24);
      for (let i = 0; i < lim; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * 200;
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0.28 + Math.random() * 0.34, maxLife: 0.62, color, size: 2.5 + Math.random() * 4.0,
        });
      }
      if (this.particles.length > 140) this.particles.splice(0, this.particles.length - 140);
    }

    openPilotCustomModal(pid) {
      if (!PILOTS[pid] || !this.ownedPilots.includes(pid)) return;
      this.editingPilotId = pid;
      this.audio.uiClick();
      this.renderPilotCustomModal();
      const el = document.getElementById('pilotCustomModal');
      if (el) el.style.display = 'flex';
    }

    renderPilotCustomModal() {
      const pid = this.editingPilotId;
      const p = PILOTS[pid];
      if (!p) return;
      if (!this.pilotCustom[pid]) this.pilotCustom[pid] = { name: '', suit: 'default', visor: 'default' };
      const custom = this.pilotCustom[pid];
      const lv = (this.pilotLevels && this.pilotLevels[pid]) || 1;
      const upCost = 110 + lv * 70;
      const stars = '★'.repeat(lv) + '☆'.repeat(MAX_PILOT_LEVEL - lv);

      const titleEl = document.getElementById('pilotCustomTitle');
      if (titleEl) titleEl.textContent = `Customize ${this.getPilotDisplayName(pid)} (${p.title})`;
      const body = document.getElementById('pilotCustomBody');
      if (!body) return;

      const swatchRow = (kind, curHex) => PILOT_CUSTOM_COLORS.map((c) => {
        const val = c.hex || 'default';
        const isSel = (curHex || 'default') === val;
        const bg = c.hex || (kind === 'suit' ? p.col : p.visor);
        return `<button type="button" data-pcolor-kind="${kind}" data-pcolor-val="${val}" title="${c.name}" style="width:28px;height:28px;border-radius:8px;background:${bg};border:${isSel ? '2.5px solid #ffffff' : '1.5px solid rgba(148,163,184,0.4)'};cursor:pointer;box-shadow:${isSel ? '0 0 0 2px #38f2ff' : 'none'};"></button>`;
      }).join('');

      body.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;background:#0f1724;border:1px solid rgba(148,163,184,0.24);border-radius:12px;padding:12px;margin-bottom:12px;">
          ${renderPilotPortraitSVG(pid, 92, custom)}
          <div style="flex:1;min-width:0;">
            <div style="font-size:15px;font-weight:900;color:#f8fafc;">${this.getPilotDisplayName(pid)} <span style="color:#fde047;font-size:12px;">Lv ${lv}/${MAX_PILOT_LEVEL}</span></div>
            <div style="font-size:12px;color:#fde047;letter-spacing:1.5px;margin:2px 0;">${stars}</div>
            <div style="font-size:11.5px;font-weight:800;color:#7dd3fc;">${p.badge}${lv > 1 ? ` • (+${(lv - 1) * 20}% Boosted!)` : ''}</div>
            <div style="margin-top:8px;">
              ${lv < MAX_PILOT_LEVEL
                ? `<button type="button" id="upgradePilotLvBtn" class="arena-btn plat" ${this.platinum < upCost ? 'disabled style="opacity:0.45;"' : ''}>⬆ Upgrade to Lv ${lv + 1} (${upCost} PC)</button>`
                : `<span class="max-pill">★ MAX PILOT LEVEL (Lv 5)</span>`
              }
            </div>
          </div>
        </div>

        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:4px;">CUSTOM PILOT CALLSIGN / NAME</label>
          <input id="pilotNameInput" type="text" maxlength="18" value="${(custom.name || '').replace(/"/g, '&quot;')}" placeholder="${p.name}" style="width:100%;box-sizing:border-box;background:#0c131f;border:1px solid rgba(148,163,184,0.38);border-radius:8px;padding:7px 10px;color:#f1f5f9;font-size:13px;font-weight:700;" />
        </div>

        <div style="margin-bottom:10px;">
          <div style="font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:5px;">ARMOR SUIT COLOR</div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">${swatchRow('suit', custom.suit)}</div>
        </div>

        <div style="margin-bottom:6px;">
          <div style="font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:5px;">VISOR / OPTIC GLOW COLOR</div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">${swatchRow('visor', custom.visor)}</div>
        </div>
      `;

      const nameIn = document.getElementById('pilotNameInput');
      if (nameIn) {
        nameIn.addEventListener('input', () => {
          custom.name = nameIn.value.slice(0, 18);
          this.saveProfile();
          if (titleEl) titleEl.textContent = `Customize ${this.getPilotDisplayName(pid)} (${p.title})`;
          this.renderHangarUI();
        });
      }
      body.querySelectorAll('[data-pcolor-kind]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-pcolor-kind');
          custom[k] = btn.getAttribute('data-pcolor-val');
          this.saveProfile();
          this.audio.uiClick();
          this.renderPilotCustomModal();
          this.renderHangarUI();
        };
      });
      const upBtn = document.getElementById('upgradePilotLvBtn');
      if (upBtn) {
        upBtn.onclick = () => {
          if (lv >= MAX_PILOT_LEVEL || this.platinum < upCost) return;
          this.platinum -= upCost;
          this.pilotLevels[pid] = lv + 1;
          this.saveProfile();
          this.audio.rankUp();
          this.renderPilotCustomModal();
          this.renderHangarUI();
        };
      }
    }

    openSupplyCrate(crateId, isFree) {
      const cr = CRATE_TYPES[crateId];
      if (!cr) return;
      if (isFree) {
        if (!this.freeCrates[crateId] || this.freeCrates[crateId] <= 0) return;
        this.freeCrates[crateId]--;
      } else {
        if (this.platinum < cr.costPt) return;
        this.platinum -= cr.costPt;
      }

      // Roll reward from unowned pools (Mechs, Weapons, Pilots, Skins, Micro Upgrades, or PC Jackpots!)
      const lockedMechs = MECH_ORDER.filter((id) => !this.unlockedMechs.includes(id));
      const lockedWeaps = WEAPON_ORDER.filter((id) => !this.unlockedWeapons.includes(id));
      const lockedPilots = PILOT_ORDER.filter((id) => !this.ownedPilots.includes(id));
      const lockedSkins = SKIN_ORDER.filter((id) => !this.ownedSkins.includes(id) && !MECH_SKINS[id].requiresRank);
      const lockedMicros = MICRO_ORDER.filter((id) => !this.ownedMicros.includes(id));

      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      let reward = null;
      const roll = Math.random();

      if (crateId === 'cyber') {
        if (roll < 0.34 && lockedMechs.length) {
          const id = pick(lockedMechs);
          this.unlockedMechs.push(id);
          reward = { title: MECH_DEFS[id].name, sub: 'NEW MECH UNLOCKED!', col: '#c084fc', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getMechThumbDataURL(id)}" />` };
        } else if (roll < 0.64 && lockedWeaps.length) {
          const id = pick(lockedWeaps);
          this.unlockedWeapons.push(id);
          reward = { title: WEAPON_DEFS[id].name, sub: 'NEW WEAPON UNLOCKED!', col: '#38f2ff', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getWeaponThumbDataURL(id, 1)}" />` };
        } else if (roll < 0.82 && lockedPilots.length) {
          const id = pick(lockedPilots);
          this.ownedPilots.push(id);
          reward = { title: PILOTS[id].name, sub: `NEW PILOT • ${PILOTS[id].badge}`, col: PILOTS[id].col, img: renderPilotPortraitSVG(id, 88) };
        } else if (lockedSkins.length) {
          const id = pick(lockedSkins);
          this.ownedSkins.push(id);
          reward = { title: MECH_SKINS[id].name, sub: 'NEW MECH SKIN UNLOCKED!', col: '#fde047', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getMechThumbDataURL(this.deck[this.activeDeckSlot].mechId, id)}" />` };
        } else {
          this.platinum += 350;
          reward = { title: '+350 Platinum Coins!', sub: 'CYBER VAULT CACHE!', col: '#fde047', img: renderCrateSVG('cyber', 84) };
        }
      } else if (crateId === 'gold') {
        if (roll < 0.22 && lockedMechs.length) {
          const id = pick(lockedMechs);
          this.unlockedMechs.push(id);
          reward = { title: MECH_DEFS[id].name, sub: 'RARE MECH DROP!', col: '#facc15', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getMechThumbDataURL(id)}" />` };
        } else if (roll < 0.44 && lockedWeaps.length) {
          const id = pick(lockedWeaps);
          this.unlockedWeapons.push(id);
          reward = { title: WEAPON_DEFS[id].name, sub: 'RARE WEAPON DROP!', col: '#38f2ff', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getWeaponThumbDataURL(id, 1)}" />` };
        } else if (roll < 0.62 && lockedPilots.length) {
          const id = pick(lockedPilots);
          this.ownedPilots.push(id);
          reward = { title: PILOTS[id].name, sub: `NEW PILOT • ${PILOTS[id].badge}`, col: PILOTS[id].col, img: renderPilotPortraitSVG(id, 88) };
        } else if (roll < 0.78 && lockedMicros.length) {
          const id = pick(lockedMicros);
          this.ownedMicros.push(id);
          reward = { title: MICRO_UPGRADES[id].name, sub: 'MICRO UPGRADE CHIP!', col: MICRO_UPGRADES[id].accent, img: renderMicroIconSVG(id, 84) };
        } else if (roll < 0.90 && lockedSkins.length) {
          const id = pick(lockedSkins);
          this.ownedSkins.push(id);
          reward = { title: MECH_SKINS[id].name, sub: 'CUSTOM MECH SKIN!', col: '#fde047', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getMechThumbDataURL(this.deck[this.activeDeckSlot].mechId, id)}" />` };
        } else {
          const amt = 140 + Math.floor(Math.random() * 130);
          this.platinum += amt;
          reward = { title: `+${amt} Platinum Coins!`, sub: 'GOLD VAULT CACHE!', col: '#fde047', img: renderCrateSVG('gold', 84) };
        }
      } else {
        if (roll < 0.24 && lockedSkins.length) {
          const id = pick(lockedSkins);
          this.ownedSkins.push(id);
          reward = { title: MECH_SKINS[id].name, sub: 'NEW MECH SKIN!', col: '#fbbf24', img: `<img class="s-thumb" style="width:96px;height:96px;" src="${R.getMechThumbDataURL(this.deck[this.activeDeckSlot].mechId, id)}" />` };
        } else if (roll < 0.46 && lockedMicros.length) {
          const id = pick(lockedMicros);
          this.ownedMicros.push(id);
          reward = { title: MICRO_UPGRADES[id].name, sub: 'MICRO UPGRADE CHIP!', col: MICRO_UPGRADES[id].accent, img: renderMicroIconSVG(id, 84) };
        } else if (roll < 0.62 && lockedPilots.length) {
          const id = pick(lockedPilots);
          this.ownedPilots.push(id);
          reward = { title: PILOTS[id].name, sub: `NEW PILOT • ${PILOTS[id].badge}`, col: PILOTS[id].col, img: renderPilotPortraitSVG(id, 88) };
        } else {
          const amt = 60 + Math.floor(Math.random() * 70);
          this.platinum += amt;
          reward = { title: `+${amt} Platinum Coins!`, sub: 'PLATINUM COIN CACHE!', col: '#fde047', img: renderCrateSVG('bronze', 84) };
        }
      }

      this.saveProfile();
      this.renderHangarUI();

      // Show animated shaking crate -> explosive reward reveal modal!
      const modal = document.getElementById('crateOpenModal');
      const titleEl = document.getElementById('crateModalTitle');
      const bodyEl = document.getElementById('crateRevealBody');
      if (titleEl) titleEl.textContent = `OPENING ${cr.name.toUpperCase()}...`;
      if (bodyEl) {
        bodyEl.innerHTML = `<div class="crate-shake-anim">${renderCrateSVG(crateId, 110)}</div><div style="font-size:12px;color:#cbd5e1;font-weight:700;">Unlocking Vault Seals...</div>`;
      }
      if (modal) modal.style.display = 'flex';
      this.audio.uiClick();

      setTimeout(() => {
        if (titleEl) titleEl.textContent = reward.sub;
        if (bodyEl) {
          bodyEl.innerHTML = `
            <div class="reward-pop-anim" style="display:flex;flex-direction:column;align-items:center;gap:10px;">
              ${reward.img}
              <div style="font-size:21px;font-weight:900;color:${reward.col};">${reward.title}</div>
              <div style="font-size:12px;color:#94a3b8;">Added straight to your Hangar Armory!</div>
            </div>
          `;
        }
        this.audio.rankUp();
      }, 650);
    }

    openMicroUpgradesModal() {
      this.audio.uiClick();
      this.renderMicroUpgradesModal();
      const el = document.getElementById('microUpgradesModal');
      if (el) el.style.display = 'flex';
    }

    renderMicroUpgradesModal() {
      const ptEl = document.getElementById('microPtVal');
      if (ptEl) ptEl.textContent = `Platinum Coins: ${this.platinum} PC`;

      // 1) Top 4 Active Micro Upgrade Chip Slots (Click any filled slot to unequip!)
      const slotsEl = document.getElementById('microSlotsBar');
      if (slotsEl) {
        let slotsHtml = '';
        for (let i = 0; i < MAX_EQUIPPED_MICROS; i++) {
          const mid = this.equippedMicros[i];
          const u = mid ? MICRO_UPGRADES[mid] : null;
          if (u) {
            slotsHtml += `
              <button type="button" class="micro-slot filled" data-unequip-micro="${u.id}" title="Click to unequip ${u.name}">
                ${renderMicroIconSVG(u.id, 36)}
                <div class="micro-slot-txt">
                  <div class="micro-slot-lbl">CHIP SLOT 0${i + 1} • ACTIVE</div>
                  <div class="micro-slot-name">${u.name}</div>
                  <div class="micro-slot-sub" style="color:${u.accent};">${u.badge}</div>
                </div>
              </button>
            `;
          } else {
            slotsHtml += `
              <div class="micro-slot">
                <div style="width:34px;height:34px;border-radius:8px;border:1px dashed rgba(148,163,184,0.35);display:flex;align-items:center;justify-content:center;font-weight:900;color:#64748b;flex-shrink:0;">+</div>
                <div class="micro-slot-txt">
                  <div class="micro-slot-lbl" style="color:#64748b;">CHIP SLOT 0${i + 1}</div>
                  <div class="micro-slot-name" style="color:#64748b;">Empty Slot</div>
                  <div class="micro-slot-sub">Buy &amp; equip a chip below</div>
                </div>
              </div>
            `;
          }
        }
        slotsEl.innerHTML = slotsHtml;
        slotsEl.querySelectorAll('[data-unequip-micro]').forEach((btn) => {
          btn.onclick = () => {
            const id = btn.getAttribute('data-unequip-micro');
            this.equippedMicros = this.equippedMicros.filter((x) => x !== id);
            this.saveProfile();
            this.audio.uiClick();
            this.renderMicroUpgradesModal();
            this.renderHangarUI();
          };
        });
      }

      // 2) Category Filter Pills
      const catEl = document.getElementById('microCatBar');
      if (catEl) {
        catEl.innerHTML = MICRO_CATEGORIES.map((cat) => {
          const cnt = cat === 'All'
            ? MICRO_ORDER.length
            : MICRO_ORDER.filter((id) => MICRO_UPGRADES[id].category === cat).length;
          return `<button type="button" class="cat-btn ${this.microCat === cat ? 'active' : ''}" data-micro-cat="${cat}">${cat} (${cnt})</button>`;
        }).join('');
        catEl.querySelectorAll('[data-micro-cat]').forEach((btn) => {
          btn.onclick = () => {
            this.microCat = btn.getAttribute('data-micro-cat');
            this.audio.uiClick();
            this.renderMicroUpgradesModal();
          };
        });
      }

      // 3) Micro Upgrade Cards Grid
      const gridEl = document.getElementById('microUpgradesGrid');
      if (gridEl) {
        const list = MICRO_ORDER.filter((id) => this.microCat === 'All' || MICRO_UPGRADES[id].category === this.microCat);
        gridEl.innerHTML = list.map((id) => {
          const u = MICRO_UPGRADES[id];
          const owned = this.ownedMicros.includes(id);
          const equipped = this.equippedMicros.includes(id);
          const canBuy = this.platinum >= u.costPt;
          const slotsFull = this.equippedMicros.length >= MAX_EQUIPPED_MICROS;
          const tierCls = 'tier-' + (u.tier || 'Rare').toLowerCase();
          return `
            <div class="micro-card ${tierCls} ${equipped ? 'equipped' : ''}">
              <div class="micro-card-top">
                ${renderMicroIconSVG(id, 48)}
                <div class="micro-card-meta">
                  <div class="micro-card-name">
                    <span>${u.name}</span>
                    <span class="tier-pill ${tierCls}">${u.category}</span>
                  </div>
                  <span class="micro-badge" style="color:${u.accent};border-color:${u.accent}55;">${u.badge}</span>
                </div>
              </div>
              <div class="micro-applies">Applies to: ${u.appliesTo}</div>
              <div class="micro-desc">${u.desc}</div>
              <div class="micro-actions">
                ${!owned ? `
                  <button type="button" class="arena-btn ${canBuy ? 'plat' : ''}" data-buy-micro="${id}" ${canBuy ? '' : 'disabled style="opacity:0.45;"'}>
                    Buy ${u.costPt} PC
                  </button>
                ` : equipped ? `
                  <button type="button" class="arena-btn cyan" data-toggle-micro="${id}">✓ Equipped (Unequip)</button>
                ` : `
                  <button type="button" class="arena-btn ${slotsFull ? '' : 'amber'}" data-toggle-micro="${id}" ${slotsFull ? 'title="Unequip a chip above first (Max 4 active)"' : ''}>
                    ${slotsFull ? 'Slots Full (4/4)' : 'Equip Chip'}
                  </button>
                `}
                <span style="font-size:10.5px;font-weight:800;color:${owned ? '#4ade80' : '#94a3b8'};">${owned ? (equipped ? 'ACTIVE IN BATTLE' : 'OWNED') : `${u.tier}`}</span>
              </div>
            </div>
          `;
        }).join('');

        gridEl.querySelectorAll('[data-buy-micro]').forEach((btn) => {
          btn.onclick = () => {
            const id = btn.getAttribute('data-buy-micro');
            const u = MICRO_UPGRADES[id];
            if (!u || this.ownedMicros.includes(id) || this.platinum < u.costPt) return;
            this.platinum -= u.costPt;
            this.ownedMicros.push(id);
            if (this.equippedMicros.length < MAX_EQUIPPED_MICROS) {
              this.equippedMicros.push(id);
            }
            this.saveProfile();
            this.audio.coin();
            this.renderMicroUpgradesModal();
            this.renderHangarUI();
          };
        });

        gridEl.querySelectorAll('[data-toggle-micro]').forEach((btn) => {
          btn.onclick = () => {
            const id = btn.getAttribute('data-toggle-micro');
            if (!this.ownedMicros.includes(id)) return;
            if (this.equippedMicros.includes(id)) {
              this.equippedMicros = this.equippedMicros.filter((x) => x !== id);
              this.audio.uiClick();
            } else {
              if (this.equippedMicros.length >= MAX_EQUIPPED_MICROS) {
                this.audio.uiClick();
                return;
              }
              this.equippedMicros.push(id);
              this.audio.capture();
            }
            this.saveProfile();
            this.renderMicroUpgradesModal();
            this.renderHangarUI();
          };
        });
      }
    }

    // ---- All 44 Mech Signature Abilities (Space / Q) ----
    triggerAbility(m) {
      if (!m || !m.alive || m.abilityCd > 0 || m.stunTimer > 0) return;
      const def = MECH_DEFS[m.mechId];
      if (!def) return;
      const isP = !!m.isPlayer;
      m.abilityCd = this.getAbilityCd(m, def);
      const key = def.abilityKey;
      const pilotB = isP ? (this.getPlayerPilot().bonuses || {}) : {};
      const traitShMul = (def.traitKey === 'shieldMul') ? def.traitVal : 1.0;
      const shieldHpMul = ((isP && this.hasMicro('shield_matrix')) ? 1.45 : 1.0) * (pilotB.shieldMul || 1.0) * traitShMul;
      const shieldDurMul = (isP && this.hasMicro('shield_matrix')) ? 1.30 : 1.0;
      const buffDurMul = (isP && this.hasMicro('stealth_capacitor')) ? 1.40 : 1.0;
      const empRadMul = (isP && this.hasMicro('emp_amplifier')) ? 1.35 : 1.0;
      const empStunAdd = (isP && this.hasMicro('emp_amplifier')) ? 0.8 : 0.0;

      if (key === 'jump' || key === 'skystrike' || key === 'skyjump') {
        const hasNitro = isP && this.hasMicro('jumpjet_nitro');
        m.jumpTimer = 0.68 * (hasNitro ? 1.38 : 1.0);
        m.jumpMaxTimer = m.jumpTimer;
        m.jumpSkyStrike = key === 'skystrike' || key === 'skyjump';
        if (key === 'skystrike') m.stealthTimer = 2.6 * buffDurMul;
        const baseSpd = key === 'skyjump' ? 710 : key === 'skystrike' ? 670 : 620;
        const spd = baseSpd * (hasNitro ? 1.32 : 1.0);
        m.jumpVx = Math.cos(m.aimAngle) * spd;
        m.jumpVy = Math.sin(m.aimAngle) * spd;
        const jCol = hasNitro ? '#fde047' : key === 'skyjump' ? '#e879f9' : '#38f2ff';
        if (m.isPlayer) {
          this.audio.dash();
          if (hasNitro) this.showBanner(key === 'skyjump' ? 'AEROJUMP NITRO SKY-LEAP!' : 'JUMPJET NITRO BOOST!', '#fde047', 1.4);
          else if (key === 'skyjump') this.showBanner('AEROJUMP SKY-LEAP!', '#e879f9', 1.3);
        }
        this.abilityFx.push({ type: 'launchring', x: m.x, y: m.y, maxR: hasNitro ? 105 : 74, color: jCol, life: 0.36, maxLife: 0.36 });
        this.spawnBurst(m.x, m.y, jCol, hasNitro ? 28 : 18);
      } else if (key === 'overdrive') {
        m.overdriveTimer = 4.5 * buffDurMul;
        if (m.isPlayer) { this.audio.ability(); this.showBanner('TURBO SURGE ACTIVE!', '#f59e0b', 1.4); }
        this.spawnBurst(m.x, m.y, '#f59e0b', 16);
      } else if (key === 'predator') {
        m.predatorTimer = 6.0 * buffDurMul;
        if (m.isPlayer) { this.audio.ability(); this.showBanner('FURY OVERDRIVE: +45% DMG & HEAL ON KILL!', '#fb923c', 1.6); }
        this.spawnBurst(m.x, m.y, '#f97316', 18);
      } else if (key === 'stealth') {
        m.stealthTimer = 5.0 * buffDurMul;
        if (m.isPlayer) { this.audio.ability(); this.showBanner('OPTICAL STEALTH ENGAGED!', '#c084fc', 1.4); }
        this.spawnBurst(m.x, m.y, '#c084fc', 14);
      } else if (key === 'valorsurge') {
        // WARCREST: Golden Squad War Banner (Allies + Self get Overdrive + Overshield!)
        const vSh = Math.round(150 * shieldHpMul);
        for (const ally of this.mechs) {
          if (ally.alive && ally.team === m.team && Math.hypot(ally.x - m.x, ally.y - m.y) < 270) {
            ally.overdriveTimer = Math.max(ally.overdriveTimer || 0, 4.5 * buffDurMul);
            ally.shieldHp = Math.max(ally.shieldHp, vSh);
            ally.shieldTimer = Math.max(ally.shieldTimer, 5.0 * shieldDurMul);
            ally.shieldFullDome = true;
          }
        }
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: 270, color: '#fde047', life: 0.44, maxLife: 0.44 });
        this.spawnBurst(m.x, m.y, '#fde047', 22);
        if (m.isPlayer) { this.audio.ability(); this.showBanner('VALOR BANNER: SQUAD OVERDRIVE + SHIELD!', '#fde047', 1.6); }
      } else if (key === 'barrier' || key === 'reflectwall') {
        const bx = m.x + Math.cos(m.aimAngle) * 82;
        const by = m.y + Math.sin(m.aimAngle) * 82;
        const isReflect = key === 'reflectwall';
        this.barriers.push({ x: bx, y: by, angle: m.aimAngle + Math.PI * 0.5, width: isReflect ? 185 : 200, team: m.team, owner: m, reflect: isReflect, life: (isReflect ? 6.8 : 7.5) * shieldDurMul });
        if (isReflect) {
          m.overdriveTimer = Math.max(m.overdriveTimer || 0, 2.4 * buffDurMul);
          if (m.isPlayer) this.showBanner('MIRROR WALL: REFLECTS ENEMY FIRE!', '#2dd4bf', 1.5);
        }
        if (m.isPlayer) this.audio.ability();
        this.spawnBurst(bx, by, isReflect ? '#2dd4bf' : '#38f2ff', 18);
      } else if (key === 'dash' || key === 'stormdash' || key === 'dash_armor' || key === 'shockram' || key === 'talondash') {
        const hasAfterburner = isP && this.hasMicro('dash_afterburner');
        m.dashTimer = (key === 'shockram' ? 0.32 : 0.35) * (hasAfterburner ? 1.24 : 1.0);
        m.dashStorm = key === 'stormdash';
        m.dashShockRam = key === 'shockram';
        const dashSpd = (key === 'shockram' ? 1320 : key === 'talondash' ? 1200 : 1120) * (hasAfterburner ? 1.18 : 1.0);
        m.dashVx = Math.cos(m.aimAngle) * dashSpd;
        m.dashVy = Math.sin(m.aimAngle) * dashSpd;
        m.dashHitIds = new Set();
        if (key === 'dash_armor') {
          const sh = Math.round(260 * shieldHpMul);
          m.shieldHp = Math.max(m.shieldHp, sh);
          m.shieldTimer = 5.5 * shieldDurMul;
          m.shieldFullDome = true;
          if (m.isPlayer) this.showBanner(`ARMORED DASH (+${sh} SHIELD)!`, '#ef4444', 1.4);
        } else if (key === 'shockram') {
          // RAMJET: Drop 3 blazing plasma trail mines along launch!
          for (let k = -1; k <= 1; k++) {
            const a = m.aimAngle + Math.PI + k * 0.45;
            this.mines.push({ x: m.x + Math.cos(a) * 32, y: m.y + Math.sin(a) * 32, team: m.team, owner: m, life: 7.5 });
          }
          if (m.isPlayer) this.showBanner('SONIC RAM + PLASMA TRAIL!', '#fbbf24', 1.4);
        } else if (key === 'talondash') {
          // HAWKTALON: Fire 3 homing micro-darts + 4s Backshot Crit Boost!
          m.talonCritTimer = 4.2 * buffDurMul;
          let tgt = null, bestD = 840;
          for (const en of this.mechs) {
            if (!en.alive || en.team === m.team) continue;
            const d = Math.hypot(en.x - m.x, en.y - m.y);
            if (d < bestD) { bestD = d; tgt = en; }
          }
          for (let k = -1; k <= 1; k++) {
            const fa = m.aimAngle + k * 0.34;
            this.projectiles.push({
              x: m.x, y: m.y, prevX: m.x, prevY: m.y,
              vx: Math.cos(fa) * 860, vy: Math.sin(fa) * 860, speed: 860,
              damage: 42, owner: m, team: m.team, weaponShort: 'TALON', kind: 'missile',
              color: '#fb923c', radius: 4.6, life: 1.0,
              splash: 38, pierce: false, wallPierce: 0, overWalls: true,
              freeze: false, overheat: false, implosion: false,
              chain: 0, bouncesLeft: 0, guided: true, homingTarget: tgt, hitIds: new Set(), hitWalls: new Set(),
            });
          }
          if (m.isPlayer) this.showBanner('TALON DIVE: 3 DARTS + CRIT BOOST!', '#fb923c', 1.4);
        }
        if (m.isPlayer) this.audio.dash();
        this.spawnBurst(m.x, m.y, hasAfterburner ? '#fb923c' : key === 'dash_armor' ? '#ef4444' : m.dashStorm ? '#22d3ee' : '#fde047', hasAfterburner ? 26 : 18);
      } else if (key === 'shield' || key === 'dome' || key === 'blastshield' || key === 'arcbarricade' || key === 'novabulwark') {
        const baseSh = key === 'blastshield' ? 520 : key === 'novabulwark' ? 480 : key === 'arcbarricade' ? 460 : key === 'dome' ? 420 : 380;
        m.shieldHp = Math.round(baseSh * shieldHpMul);
        m.shieldTimer = 7.5 * shieldDurMul;
        m.shieldFullDome = key !== 'shield' && key !== 'arcbarricade';
        m.shieldBlast = key === 'blastshield';
        m.shieldArcReflect = key === 'arcbarricade';
        if (m.isPlayer) {
          this.audio.ability();
          this.showBanner(`${def.abilityName.toUpperCase()} (+${m.shieldHp} SHIELD)`, key === 'arcbarricade' ? '#60a5fa' : '#38f2ff', 1.5);
        }
        this.spawnBurst(m.x, m.y, key === 'novabulwark' ? '#f97316' : '#38f2ff', 22);
        if (key === 'blastshield') this.triggerRadialEMP(m, 230, 120, 1.5);
        if (key === 'novabulwark') {
          // SIEGEBREAKER: 360° High-Explosive Artillery Knockback Shockwave!
          const nRad = Math.round(265 * empRadMul);
          this.shockwaves.push({ x: m.x, y: m.y, r: 18, maxR: nRad, color: '#f97316', life: 0.44, maxLife: 0.44 });
          this.abilityFx.push({ type: 'launchring', x: m.x, y: m.y, maxR: nRad, color: '#fde047', life: 0.42, maxLife: 0.42 });
          for (const en of this.mechs) {
            if (!en.alive || en.team === m.team) continue;
            const d = Math.hypot(en.x - m.x, en.y - m.y);
            if (d < nRad) {
              const ka = Math.atan2(en.y - m.y, en.x - m.x);
              en.vx += Math.cos(ka) * 620; en.vy += Math.sin(ka) * 620;
              this.applyDamage(en, 145, m, 'NOVA');
              this.addFloatText(en.x, en.y - 26, 'NOVA BLAST!', '#fb923c', 14);
            }
          }
        }
      } else if (key === 'arcnova') {
        // STORMKING: Chain-Lightning Storm hitting up to 5 enemies in 340px!
        const aRad = Math.round(340 * empRadMul);
        this.shockwaves.push({ x: m.x, y: m.y, r: 18, maxR: aRad, color: '#fde047', life: 0.42, maxLife: 0.42 });
        this.empWaves.push({ x: m.x, y: m.y, angle: 0, arc: Math.PI, r: 22, maxR: aRad, team: m.team, life: 0.36, maxLife: 0.36 });
        if (m.isPlayer) { this.audio.arc(); this.showBanner('ARC NOVA LIGHTNING STORM!', '#fde047', 1.5); }
        let hits = 0;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team || hits >= 5) continue;
          if (Math.hypot(en.x - m.x, en.y - m.y) < aRad) {
            hits++;
            en.stunTimer = Math.max(en.stunTimer, 1.5 + empStunAdd);
            this.beamTrails.push({ x1: m.x, y1: m.y, x2: en.x, y2: en.y, color: '#fde047', style: 'daze', life: 0.38, maxLife: 0.38 });
            this.applyDamage(en, 110, m, 'ARC NOVA');
            this.addFloatText(en.x, en.y - 26, 'ZAPPED!', '#fde047', 14);
          }
        }
      } else if (key === 'jammer') {
        // SCRAMBLER: Long-Range Cyber Hacker Beam (Drains Ammo + Hacked Vulnerability!)
        let best = null, bestD = 1100;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          const diff = Math.abs(angleDiff(m.aimAngle, Math.atan2(en.y - m.y, en.x - m.x)));
          if (d < bestD && diff < 0.95) { bestD = d; best = en; }
        }
        if (best) {
          best.leftAmmo = 0; best.rightAmmo = 0;
          best.leftReload = this.getReloadTime(best, WEAPON_DEFS[best.leftWeapon]);
          best.rightReload = this.getReloadTime(best, WEAPON_DEFS[best.rightWeapon]);
          best.overheatTimer = 5.5 + empStunAdd;
          best.slowTimer = Math.max(best.slowTimer, 3.0);
          this.beamTrails.push({ x1: m.x, y1: m.y, x2: best.x, y2: best.y, color: '#ec4899', style: 'daze', life: 0.44, maxLife: 0.44 });
          this.shockwaves.push({ x: best.x, y: best.y, r: 10, maxR: 84, color: '#ec4899', life: 0.32, maxLife: 0.32 });
          this.applyDamage(best, 65, m, 'HACK');
          this.addFloatText(best.x, best.y - 28, 'HACKED! AMMO DRAINED', '#f472b6', 14);
          if (m.isPlayer) { this.audio.emp(); this.showBanner(`HACKER PULSE JAMMED ${best.callsign}!`, '#f472b6', 1.5); }
        } else {
          m.abilityCd = 0.6;
          if (m.isPlayer) this.showBanner('AIM TOWARD AN ENEMY TO HACK!', '#fbbf24', 1.1);
        }
      } else if (key === 'blinkstrike') {
        // BLINKFANG: Forward Aim Teleport through Cover + Departure Shadow Burst + Stealth!
        const sx = m.x, sy = m.y;
        const dist = 260;
        const nx = clamp(m.x + Math.cos(m.aimAngle) * dist, 70, this.map.width - 70);
        const ny = clamp(m.y + Math.sin(m.aimAngle) * dist, 70, this.map.height - 70);
        this.abilityFx.push({ type: 'portal', x: sx, y: sy, maxR: 92, color: '#a855f7', life: 0.50, maxLife: 0.50 });
        this.shockwaves.push({ x: sx, y: sy, r: 14, maxR: 155, color: '#a855f7', life: 0.36, maxLife: 0.36 });
        for (const en of this.mechs) {
          if (en.alive && en.team !== m.team && Math.hypot(en.x - sx, en.y - sy) < 155) {
            en.slowTimer = Math.max(en.slowTimer, 2.5);
            this.applyDamage(en, 115, m, 'BLINK');
            this.addFloatText(en.x, en.y - 26, 'SHADOW BURST!', '#c084fc', 14);
          }
        }
        m.x = nx; m.y = ny;
        resolveCircleWalls(m, def.radius, this.map);
        m.stealthTimer = Math.max(m.stealthTimer, 2.6 * buffDurMul);
        this.abilityFx.push({ type: 'portal', x: m.x, y: m.y, maxR: 58, color: '#e879f9', life: 0.45, maxLife: 0.45 });
        this.beamTrails.push({ x1: sx, y1: sy, x2: m.x, y2: m.y, color: '#a855f7', style: 'daze', life: 0.32, maxLife: 0.32 });
        this.spawnBurst(m.x, m.y, '#c084fc', 18);
        if (m.isPlayer) { this.audio.teleport(); this.showBanner('BLINK STRIKE + SHADOW STEALTH!', '#c084fc', 1.4); }
      } else if (key === 'shock') {
        this.triggerRadialEMP(m, 270, 55, 3.0);
      } else if (key === 'mines') {
        for (let k = -1; k <= 1; k++) {
          const a = m.aimAngle + Math.PI + k * 0.65;
          this.mines.push({
            x: m.x + Math.cos(a) * 44, y: m.y + Math.sin(a) * 44,
            team: m.team, owner: m, life: 22,
          });
        }
        if (m.isPlayer) { this.audio.ability(); this.showBanner('3 PROXIMITY MINES ARMED!', '#fde047', 1.4); }
      } else if (key === 'heal') {
        // M.D.: Emerald Nano-Repair Field!
        m.healAuraTimer = 5.2;
        if (m.isPlayer) { this.audio.capture(); this.showBanner('REPAIR FIELD ONLINE — HEALING SQUAD!', '#4ade80', 1.6); }
        this.spawnBurst(m.x, m.y, '#4ade80', 18);
      } else if (key === 'caustic') {
        // REDOX: Caustic Acid Nova!
        const cRad = Math.round(285 * empRadMul);
        this.abilityFx.push({ type: 'caustic', x: m.x, y: m.y, maxR: cRad, color: '#a3e635', life: 0.56, maxLife: 0.56 });
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: cRad, color: '#a3e635', life: 0.42, maxLife: 0.42 });
        if (m.isPlayer) this.audio.emp();
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          if (Math.hypot(en.x - m.x, en.y - m.y) < cRad) {
            en.overheatTimer = 5.0 + empStunAdd;
            en.slowTimer = Math.max(en.slowTimer, 3.2 + empStunAdd);
            this.applyDamage(en, 88, m, 'ACID');
            this.addFloatText(en.x, en.y - 26, 'CORRODED!', '#a3e635', 14);
          }
        }
      } else if (key === 'overcharge') {
        // BRICKHOUSE: Squad +55% Damage Overcharge Aura!
        m.overchargeTimer = 6.0 * buffDurMul;
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: 215, color: '#fde047', life: 0.38, maxLife: 0.38 });
        if (m.isPlayer) { this.audio.ability(); this.showBanner('OVERCHARGE AURA: +55% SQUAD DAMAGE!', '#fde047', 1.6); }
        this.spawnBurst(m.x, m.y, '#fde047', 18);
      } else if (key === 'mark') {
        // ORION: Homing Hunter's Mark (+60% incoming damage & death blast!)
        let best = null, bestD = 1150;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          const diff = Math.abs(angleDiff(m.aimAngle, Math.atan2(en.y - m.y, en.x - m.x)));
          if (d < bestD && diff < 0.95) { bestD = d; best = en; }
        }
        if (best) {
          best.markedTimer = 7.0;
          best.markedBy = m;
          this.beamTrails.push({ x1: m.x, y1: m.y, x2: best.x, y2: best.y, color: '#f97316', style: 'mark', life: 0.44, maxLife: 0.44 });
          this.shockwaves.push({ x: best.x, y: best.y, r: 10, maxR: 72, color: '#f97316', life: 0.30, maxLife: 0.30 });
          this.addFloatText(best.x, best.y - 28, 'HUNTER MARKED (+60%)!', '#f97316', 14);
          if (m.isPlayer) { this.audio.railgun(); this.showBanner(`HUNTER MARK LOCKED ON ${best.callsign}!`, '#f97316', 1.5); }
        } else {
          m.abilityCd = 0.6;
          if (m.isPlayer) this.showBanner('AIM TOWARD AN ENEMY TO MARK!', '#fbbf24', 1.1);
        }
      } else if (key === 'tacdome' || key === 'fortress') {
        // AEGIS / BLOCKHORN: Deploy Giant Stationary 360° Protective Dome (+ Squad Overcharge for Blockhorn!)
        this.domes.push({ x: m.x + Math.cos(m.aimAngle) * 70, y: m.y + Math.sin(m.aimAngle) * 70, r: 160, team: m.team, life: 9.0 * shieldDurMul });
        if (key === 'fortress') m.overchargeTimer = 6.5 * buffDurMul;
        if (m.isPlayer) { this.audio.ability(); this.showBanner(key === 'fortress' ? 'SIEGE BUNKER + OVERCHARGE ONLINE!' : 'SANCTUM TACTICAL DOME DEPLOYED!', '#38f2ff', 1.6); }
      } else if (key === 'warp') {
        // SEEKER / SPECTRE: Teleport behind nearest enemy Mech + instant overshield!
        let tgt = null, bestD = 1150;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          if (d < bestD) { bestD = d; tgt = en; }
        }
        if (tgt) {
          const sx = m.x, sy = m.y;
          this.abilityFx.push({ type: 'portal', x: sx, y: sy, maxR: 54, color: '#38f2ff', life: 0.52, maxLife: 0.52 });
          this.spawnBurst(sx, sy, '#38f2ff', 18);
          const behindA = (tgt.aimAngle || 0) + Math.PI;
          m.x = clamp(tgt.x + Math.cos(behindA) * 95, 70, this.map.width - 70);
          m.y = clamp(tgt.y + Math.sin(behindA) * 95, 70, this.map.height - 70);
          resolveCircleWalls(m, def.radius, this.map);
          m.aimAngle = Math.atan2(tgt.y - m.y, tgt.x - m.x);
          m.shieldHp = Math.max(m.shieldHp, Math.round(160 * shieldHpMul));
          m.shieldTimer = 4.5 * shieldDurMul;
          m.shieldFullDome = true;
          this.abilityFx.push({ type: 'portal', x: m.x, y: m.y, maxR: 62, color: '#c084fc', life: 0.52, maxLife: 0.52 });
          this.beamTrails.push({ x1: sx, y1: sy, x2: m.x, y2: m.y, color: '#38f2ff', style: 'daze', life: 0.34, maxLife: 0.34 });
          this.spawnBurst(m.x, m.y, '#38f2ff', 22);
          if (m.isPlayer) { this.audio.teleport(); this.showBanner(`WARP AMBUSH ON ${tgt.callsign}!`, '#38f2ff', 1.5); }
        } else {
          m.abilityCd = 0.6;
          if (m.isPlayer) this.showBanner('NO ENEMY IN WARP RANGE!', '#fbbf24', 1.1);
        }
      } else if (key === 'daze') {
        // HEMLOCK: Hypersonic Venom-EMP Daze Lance!
        let best = null, bestD = 1150;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          const diff = Math.abs(angleDiff(m.aimAngle, Math.atan2(en.y - m.y, en.x - m.x)));
          if (d < bestD && diff < 0.95) { bestD = d; best = en; }
        }
        if (best) {
          const dazeSec = 2.8 + empStunAdd;
          best.stunTimer = Math.max(best.stunTimer, dazeSec);
          best.leftAmmo = 0; best.rightAmmo = 0;
          this.beamTrails.push({ x1: m.x, y1: m.y, x2: best.x, y2: best.y, color: '#4ade80', style: 'daze', life: 0.44, maxLife: 0.44 });
          this.shockwaves.push({ x: best.x, y: best.y, r: 10, maxR: 82, color: '#4ade80', life: 0.32, maxLife: 0.32 });
          this.applyDamage(best, 75, m, 'DAZE');
          this.addFloatText(best.x, best.y - 28, `DAZED ${dazeSec.toFixed(1)}s!`, '#bef264', 15);
          if (m.isPlayer) { this.audio.emp(); this.showBanner(`DAZE DART HIT ${best.callsign}!`, '#4ade80', 1.5); }
        } else {
          m.abilityCd = 0.6;
          if (m.isPlayer) this.showBanner('AIM TOWARD AN ENEMY FOR DAZE DART!', '#fbbf24', 1.1);
        }
      } else if (key === 'barrage') {
        // SCORPIUS: Guided 5-Missile Tail Barrage arcing over walls!
        let tgt = null, bestD = 960;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          if (d < bestD) { bestD = d; tgt = en; }
        }
        const shrapnel = isP && this.hasMicro('blast_shrapnel');
        for (let k = -2; k <= 2; k++) {
          const fa = m.aimAngle + k * 0.22;
          this.projectiles.push({
            x: m.x, y: m.y, prevX: m.x, prevY: m.y,
            vx: Math.cos(fa) * 760, vy: Math.sin(fa) * 760, speed: 760,
            damage: shrapnel ? 67 : 58, owner: m, team: m.team, weaponShort: 'TAIL', kind: 'tail',
            color: '#f97316', radius: 5.8, life: 1.35,
            splash: shrapnel ? 100 : 72, pierce: false, wallPierce: 0, overWalls: true,
            freeze: false, overheat: false, implosion: false,
            chain: 0, bouncesLeft: 0, guided: true, homingTarget: tgt, hitIds: new Set(), hitWalls: new Set(),
          });
        }
        this.muzzleFlashes.push({ x: m.x + Math.cos(m.aimAngle) * 18, y: m.y + Math.sin(m.aimAngle) * 18, angle: m.aimAngle, color: '#f97316', size: 22, life: 0.12, maxLife: 0.12 });
        if (m.isPlayer) { this.audio.missile(); this.showBanner('STINGTAIL BARRAGE LAUNCHED!', '#f97316', 1.5); }
      } else if (key === 'flash') {
        // SOLIS: Blinding Solar Flare Nova!
        const fRad = Math.round(295 * empRadMul);
        this.abilityFx.push({ type: 'solar', x: m.x, y: m.y, maxR: fRad, color: '#fde047', life: 0.52, maxLife: 0.52 });
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: fRad, color: '#fde047', life: 0.44, maxLife: 0.44 });
        if (m.isPlayer) { this.audio.emp(); this.showBanner('SOLAR FLARE NOVA!', '#fde047', 1.5); }
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          if (Math.hypot(en.x - m.x, en.y - m.y) < fRad) {
            en.stunTimer = Math.max(en.stunTimer, 2.2 + empStunAdd);
            en.overheatTimer = 5.0;
            this.applyDamage(en, 80, m, 'SOLAR');
            this.addFloatText(en.x, en.y - 26, 'BLINDED!', '#fde047', 14);
          }
        }
      } else if (key === 'vortex') {
        // VORTEX: Blade Cyclone (360° Shield + AoE Plasma Storm Burst!)
        const vRad = Math.round(250 * empRadMul);
        const vSh = Math.round(440 * shieldHpMul);
        m.shieldHp = Math.max(m.shieldHp, vSh);
        m.shieldTimer = 6.5 * shieldDurMul;
        m.shieldFullDome = true;
        this.abilityFx.push({ type: 'cyclone', x: m.x, y: m.y, maxR: vRad, color: '#38f2ff', life: 0.54, maxLife: 0.54 });
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: vRad, color: '#38f2ff', life: 0.42, maxLife: 0.42 });
        for (const en of this.mechs) {
          if (en.alive && en.team !== m.team && Math.hypot(en.x - m.x, en.y - m.y) < vRad) {
            this.applyDamage(en, 135, m, 'VORTEX');
            this.addFloatText(en.x, en.y - 26, 'CYCLONE SLASH!', '#38f2ff', 14);
          }
        }
        if (m.isPlayer) { this.audio.ability(); this.showBanner(`BLADE CYCLONE (+${vSh} SHIELD)!`, '#38f2ff', 1.6); }
      } else if (key === 'reanimate') {
        // DEATHWALKER: Reanimator Core (Phase Cloak + Predator Boost + Instant Self-Repair!)
        m.phaseTimer = 4.5 * buffDurMul;
        m.stealthTimer = 4.5 * buffDurMul;
        m.predatorTimer = 5.5 * buffDurMul;
        m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.35));
        this.abilityFx.push({ type: 'portal', x: m.x, y: m.y, maxR: 92, color: '#e879f9', life: 0.55, maxLife: 0.55 });
        this.abilityFx.push({ type: 'reviver_spark', x: m.x, y: m.y, maxR: 105, color: '#e879f9', life: 6.5, maxLife: 6.5, seed: Math.random() * 100 });
        this.shockwaves.push({ x: m.x, y: m.y, r: 16, maxR: 155, color: '#e879f9', life: 0.42, maxLife: 0.42 });
        this.spawnBurst(m.x, m.y, '#e879f9', 16);
        this.spawnBurst(m.x, m.y, '#f472b6', 12);
        if (m.isPlayer) { this.audio.ability(); this.showBanner('REANIMATOR CORE: CLOAK + HEAL + BOOST!', '#f43f5e', 1.7); }
      } else if (key === 'heal_shield') {
        // SALVOR: Trauma Pulse (Squad Heal Field + Overshield!)
        m.healAuraTimer = 5.5;
        const shAmt = Math.round(180 * shieldHpMul);
        for (const ally of this.mechs) {
          if (ally.alive && ally.team === m.team && Math.hypot(ally.x - m.x, ally.y - m.y) < 250) {
            ally.shieldHp = Math.max(ally.shieldHp, shAmt);
            ally.shieldTimer = Math.max(ally.shieldTimer, 6.0 * shieldDurMul);
            ally.shieldFullDome = true;
          }
        }
        this.shockwaves.push({ x: m.x, y: m.y, r: 14, maxR: 250, color: '#34d399', life: 0.42, maxLife: 0.42 });
        this.spawnBurst(m.x, m.y, '#34d399', 22);
        if (m.isPlayer) { this.audio.capture(); this.showBanner('TRAUMA PULSE: SQUAD HEAL + OVERSHIELD!', '#34d399', 1.6); }
      } else if (key === 'holo_burst') {
        // MIMIC: Optical Stealth + Speed/Fire-Rate Overdrive!
        m.stealthTimer = 5.0 * buffDurMul;
        m.overdriveTimer = 5.5 * buffDurMul;
        this.abilityFx.push({ type: 'portal', x: m.x, y: m.y, maxR: 68, color: '#2dd4bf', life: 0.45, maxLife: 0.45 });
        this.spawnBurst(m.x, m.y, '#2dd4bf', 20);
        if (m.isPlayer) { this.audio.ability(); this.showBanner('HOLO-OVERDRIVE: STEALTH + RAPID FIRE!', '#2dd4bf', 1.6); }
      } else if (key === 'siphon') {
        // PARASITE: Bio-Siphon Tether (125 DMG + Slow + Steal 175 HP!)
        let best = null, bestD = 1150;
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          const d = Math.hypot(en.x - m.x, en.y - m.y);
          if (d < bestD) { bestD = d; best = en; }
        }
        if (best) {
          best.slowTimer = Math.max(best.slowTimer, 3.4);
          this.beamTrails.push({ x1: m.x, y1: m.y, x2: best.x, y2: best.y, color: '#fb7185', style: 'siphon', life: 0.52, maxLife: 0.52 });
          this.shockwaves.push({ x: best.x, y: best.y, r: 10, maxR: 72, color: '#fb7185', life: 0.30, maxLife: 0.30 });
          this.applyDamage(best, 125, m, 'SIPHON');
          m.hp = Math.min(m.maxHp, m.hp + 175);
          this.addFloatText(m.x, m.y - 26, '+175 SIPHON!', '#a3e635', 15);
          if (m.isPlayer) { this.audio.arc(); this.showBanner(`BIO-SIPHON DRAINED ${best.callsign}!`, '#fb7185', 1.5); }
        } else {
          m.abilityCd = 0.6;
          if (m.isPlayer) this.showBanner('NO ENEMY IN SIPHON RANGE!', '#fbbf24', 1.1);
        }
      } else if (key === 'apex_siege') {
        // TITAN-X: Heavy 230-dmg Siege Cannon + 420 HP Full Dome Shield!
        const a = m.aimAngle;
        const tSh = Math.round(420 * shieldHpMul);
        const shrapnel = isP && this.hasMicro('blast_shrapnel');
        m.shieldHp = Math.max(m.shieldHp, tSh);
        m.shieldTimer = 7.5 * shieldDurMul;
        m.shieldFullDome = true;
        this.projectiles.push({
          x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30,
          prevX: m.x, prevY: m.y,
          vx: Math.cos(a) * 1050, vy: Math.sin(a) * 1050, speed: 1050,
          damage: shrapnel ? 265 : 230, owner: m, team: m.team, weaponShort: 'TITAN', kind: 'titan',
          color: '#fde047', radius: 9.0, life: 1.1,
          splash: shrapnel ? 165 : 120, pierce: false, wallPierce: 0, overWalls: false,
          freeze: false, overheat: true, implosion: false,
          chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
        });
        this.muzzleFlashes.push({ x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30, angle: a, color: '#fde047', size: 28, life: 0.14, maxLife: 0.14 });
        if (m.isPlayer) { this.audio.railgun(); this.showBanner(`APEX SIEGE: CANNON + ${tSh} DOME!`, '#fde047', 1.7); }
      } else if (key === 'ionpod') {
        // GATECRASHER: Piercing Ion Blast straight THROUGH solid cover walls!
        const a = m.aimAngle;
        const shrapnel = isP && this.hasMicro('blast_shrapnel');
        this.projectiles.push({
          x: m.x + Math.cos(a) * 28, y: m.y + Math.sin(a) * 28,
          prevX: m.x, prevY: m.y,
          vx: Math.cos(a) * 1050, vy: Math.sin(a) * 1050, speed: 1050,
          damage: shrapnel ? 196 : 170, owner: m, team: m.team, weaponShort: 'ION', kind: 'ion',
          color: '#f97316', radius: 9.5, life: 1.15,
          splash: shrapnel ? 165 : 120, pierce: true, wallPierce: 0, overWalls: true, freeze: false, overheat: true, implosion: false,
          chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
        });
        this.muzzleFlashes.push({ x: m.x + Math.cos(a) * 28, y: m.y + Math.sin(a) * 28, angle: a, color: '#f97316', size: 26, life: 0.14, maxLife: 0.14 });
        if (m.isPlayer) { this.audio.railgun(); this.showBanner('ION POD BEAM FIRED!', '#f97316', 1.3); }
      } else if (key === 'quadcannon') {
        // ONYX: Built-in Shoulder Quad Heavy Siege Cannon!
        const a = m.aimAngle;
        const shrapnel = isP && this.hasMicro('blast_shrapnel');
        this.projectiles.push({
          x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30,
          prevX: m.x, prevY: m.y,
          vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, speed: 980,
          damage: shrapnel ? 265 : 230, owner: m, team: m.team, weaponShort: 'QUAD', kind: 'quad',
          color: '#ef4444', radius: 10.5, life: 1.2,
          splash: shrapnel ? 186 : 135, pierce: false, wallPierce: 0, overWalls: false, freeze: false, overheat: false, implosion: false,
          chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
        });
        this.muzzleFlashes.push({ x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30, angle: a, color: '#ef4444', size: 30, life: 0.15, maxLife: 0.15 });
        if (m.isPlayer) { this.audio.rpg(); this.camShake = 7; this.showBanner('QUAD SIEGE CANNON FIRED!', '#ef4444', 1.3); }
      } else if (key === 'phase') {
        // ECLIPSE: Apex Phase Cloak (5.5s stealth + CC immunity + speed + dmg!)
        m.stealthTimer = 5.5 * buffDurMul;
        m.phaseTimer = 5.5 * buffDurMul;
        m.stunTimer = 0; m.slowTimer = 0;
        if (m.isPlayer) { this.audio.ability(); this.showBanner('PHASE CLOAK: UNSTOPPABLE STEALTH!', '#c084fc', 1.6); }
        this.spawnBurst(m.x, m.y, '#c084fc', 20);
      } else if (key === 'emp') {
        const eRad = Math.round(380 * empRadMul);
        this.empWaves.push({ x: m.x, y: m.y, angle: m.aimAngle, arc: 0.72, r: 22, maxR: eRad, team: m.team, life: 0.42, maxLife: 0.42 });
        if (m.isPlayer) this.audio.emp();
        for (const en of this.mechs) {
          if (!en.alive || en.team === m.team) continue;
          if (Math.hypot(en.x - m.x, en.y - m.y) < eRad) {
            const angTo = Math.atan2(en.y - m.y, en.x - m.x);
            if (Math.abs(angleDiff(m.aimAngle, angTo)) < 0.72) {
              en.shieldHp = 0; en.shieldTimer = 0; en.stunTimer = 2.3 + empStunAdd;
              en.leftAmmo = 0; en.rightAmmo = 0;
              en.leftReload = this.getReloadTime(en, WEAPON_DEFS[en.leftWeapon]);
              en.rightReload = this.getReloadTime(en, WEAPON_DEFS[en.rightWeapon]);
              this.applyDamage(en, 60, m, 'EMP');
              this.addFloatText(en.x, en.y - 26, 'CIRCUIT WIPE!', '#c084fc', 14);
            }
          }
        }
      }
    }

    triggerRadialEMP(m, radius, dmg, stunSec) {
      if (m && m.isPlayer && this.hasMicro('emp_amplifier')) {
        radius = Math.round(radius * 1.35);
        stunSec += 0.8;
      }
      this.empWaves.push({ x: m.x, y: m.y, angle: 0, arc: Math.PI, r: 20, maxR: radius, team: m.team, life: 0.40, maxLife: 0.40 });
      if (m.isPlayer || Math.hypot(m.x - this.player.x, m.y - this.player.y) < 600) this.audio.emp();
      for (const en of this.mechs) {
        if (!en.alive || en.team === m.team) continue;
        if (Math.hypot(en.x - m.x, en.y - m.y) < radius) {
          en.stunTimer = Math.max(en.stunTimer, stunSec);
          this.applyDamage(en, dmg, m, 'PULSE');
          this.addFloatText(en.x, en.y - 26, 'STUNNED!', '#38f2ff', 14);
        }
      }
    }

    manualReload(m) {
      if (!m || !m.alive) return;
      const lw = WEAPON_DEFS[m.leftWeapon], rw = WEAPON_DEFS[m.rightWeapon];
      if (m.leftAmmo < this.getMagSize(m, lw) && m.leftReload <= 0) m.leftReload = this.getReloadTime(m, lw);
      if (m.rightAmmo < this.getMagSize(m, rw) && m.rightReload <= 0) m.rightReload = this.getReloadTime(m, rw);
      this.audio.uiClick();
    }

    // ---- Fire Dual-Arm Weapon (All 44 Weapon Behaviors!) ----
    fireArm(m, side, targetRef = null) {
      if (!m.alive || m.stunTimer > 0) return;
      const isLeft = side === 'left';
      const wid = isLeft ? m.leftWeapon : m.rightWeapon;
      const w = WEAPON_DEFS[wid];
      if (!w) return;
      const rldTime = this.getReloadTime(m, w);

      if (isLeft) {
        if (m.leftCd > 0 || m.leftReload > 0) return;
        if (m.leftAmmo <= 0) { m.leftReload = rldTime; return; }
      } else {
        if (m.rightCd > 0 || m.rightReload > 0) return;
        if (m.rightAmmo <= 0) { m.rightReload = rldTime; return; }
      }

      const overBarrels = !!(m.isPlayer && this.hasMicro('overcharged_barrels'));
      const shrapnel = !!(m.isPlayer && this.hasMicro('blast_shrapnel'));
      const wallbreaker = !!(m.isPlayer && this.hasMicro('wallbreaker_rounds'));
      const pilotB = m.isPlayer ? (this.getPlayerPilot().bonuses || {}) : {};
      const mDef = MECH_DEFS[m.mechId] || {};
      const aiP = (!m.isPlayer && this.aiProfile) ? this.aiProfile : null;
      const traitRof = (mDef.traitKey === 'rofMul') ? mDef.traitVal : 1.0;
      const rateMul = (m.overdriveTimer > 0 ? 0.68 : 1.0) * (overBarrels ? 0.86 : 1.0) * (pilotB.rofMul || 1.0) * traitRof * (aiP ? aiP.fireCdMul : 1.0);
      let dmgBoost = m.predatorTimer > 0 ? 1.45 : m.phaseTimer > 0 ? 1.30 : 1.0;
      if (mDef.traitKey === 'allDmgMul') dmgBoost *= mDef.traitVal;
      else if (mDef.traitKey === 'apexCore') dmgBoost *= 1.10;
      else if (mDef.traitKey === 'cqbMul' && w.category === 'Close Quarters') dmgBoost *= mDef.traitVal;
      if (aiP) dmgBoost *= aiP.dmgMul;
      if (shrapnel && w.splash) dmgBoost *= 1.15;
      if (pilotB.allDmgMul) dmgBoost *= pilotB.allDmgMul;
      if (pilotB.weapDmgMul) {
        if ((pilotB.weapCat && w.category === pilotB.weapCat) || (pilotB.weapCats && pilotB.weapCats.includes(w.category))) {
          dmgBoost *= pilotB.weapDmgMul;
        }
      }
      // Check Brickhouse Overcharge Aura from self or nearby teammates!
      for (const ally of this.mechs) {
        if (ally.alive && ally.team === m.team && ally.overchargeTimer > 0 && Math.hypot(ally.x - m.x, ally.y - m.y) < 225) {
          dmgBoost = Math.max(dmgBoost, 1.55);
          break;
        }
      }
      const lv = m.isPlayer ? (this.weaponLevels[wid] || 1) : (isLeft ? (m.leftLevel || 1) : (m.rightLevel || 1));
      const cubeMul = 1 + (m.powerCubes || 0) * 0.12;
      const dmg = Math.round(w.damage * (1 + (lv - 1) * 0.06) * dmgBoost * cubeMul);

      if (isLeft) {
        m.leftCd = w.fireInterval * rateMul; m.leftAmmo--; m.leftRecoil = 1.0;
        if (m.leftAmmo <= 0) m.leftReload = rldTime;
      } else {
        m.rightCd = w.fireInterval * rateMul; m.rightAmmo--; m.rightRecoil = 1.0;
        if (m.rightAmmo <= 0) m.rightReload = rldTime;
      }

      const sideSign = isLeft ? -1 : 1;
      const ang = m.aimAngle;
      const sx = m.x + Math.cos(ang) * 27 - Math.sin(ang) * 20.5 * sideSign;
      const sy = m.y + Math.sin(ang) * 27 + Math.cos(ang) * 20.5 * sideSign;
      const traitSpd = (mDef.traitKey === 'projSpdMul') ? mDef.traitVal : 1.0;
      const traitSplash = (mDef.traitKey === 'splashMul') ? mDef.traitVal : 1.0;
      const pSpeed = w.projSpeed * (overBarrels ? 1.25 : 1.0) * traitSpd;
      const pRange = w.range * (overBarrels ? 1.10 : 1.0) * (traitSpd > 1 ? 1.08 : 1.0);
      const pSplash = w.splash ? Math.round(w.splash * (shrapnel ? 1.38 : 1.0) * (pilotB.splashMul || 1.0) * traitSplash) : 0;
      const pWallPierce = wallbreaker ? ((w.wallPierce || 0) + (w.wallPierce > 0 ? 2 : 1)) : (w.wallPierce || 0);

      const count = w.pellets || w.burst || 1;
      for (let b = 0; b < count; b++) {
        const sp = (Math.random() - 0.5) * w.spread + (w.burst ? (b - (count - 1) * 0.5) * 0.16 : 0);
        const fireAng = ang + sp;
        const homingTarget = w.homing ? (m.isPlayer && this.lockPct >= 0.80 ? this.lockTarget : targetRef) : null;

        this.projectiles.push({
          x: sx, y: sy, prevX: sx, prevY: sy,
          vx: Math.cos(fireAng) * pSpeed,
          vy: Math.sin(fireAng) * pSpeed,
          speed: pSpeed, damage: dmg, owner: m, team: m.team,
          weaponShort: w.short, kind: w.kind, color: w.color, radius: w.radius,
          life: pRange / pSpeed,
          splash: pSplash, pierce: !!w.pierce, wallPierce: pWallPierce, overWalls: !!w.overWalls,
          freeze: !!w.freeze, overheat: !!w.overheat, implosion: !!w.implosion,
          chain: w.chain || 0, bouncesLeft: w.bounce || 0,
          guided: !!w.homing, homingTarget, hitIds: new Set(), hitWalls: new Set(),
        });
      }

      // Broadcast player weapon fire to live players in the arena!
      if (m.isPlayer && this.net && this.screen === 'arena') {
        this.net.sendFire({
          side, wid, x: Math.round(sx), y: Math.round(sy),
          a: Number(ang.toFixed(3)), spd: Math.round(pSpeed), dmg,
        });
      }

      // Dynamic Directional Muzzle Flash at Barrel Tip!
      if (this.gfxMode !== 'eco') {
        const mfSize = (w.pierce || w.splash || (w.pellets || 1) >= 4) ? 18 : 11;
        this.muzzleFlashes.push({
          x: sx, y: sy, angle: ang, color: w.color || '#fde047',
          size: mfSize, life: 0.085, maxLife: 0.085,
        });
        if (this.muzzleFlashes.length > 36) this.muzzleFlashes.shift();
      }

      if (this.gfxMode !== 'eco' && (w.kind === 'missile' || w.kind === 'rpg' || w.kind === 'mortar' || w.kind === 'cryo' || w.kind === 'helix' || w.kind === 'storm' || w.kind === 'nade' || w.kind === 'voltaic' || w.kind === 'cryo_rpg' || w.kind === 'gemini' || w.kind === 'savant' || w.kind === 'scorpion_rack' || w.kind === 'meteor')) {
        this.spawnSmoke(sx, sy, 2, 7, 32);
      }
      // Eject spinning brass shell casings on kinetic / shotgun / minigun / carbine / chaingun fire!
      if (this.gfxMode !== 'eco' && (w.kind === 'kinetic' || w.kind === 'shotgun' || w.kind === 'minigun' || w.kind === 'chaingun' || w.kind === 'carbine' || w.kind === 'strikeback' || w.kind === 'frag')) {
        const cAng = ang + sideSign * (Math.PI * 0.55) + (Math.random() - 0.5) * 0.4;
        this.particles.push({
          x: sx, y: sy,
          vx: Math.cos(cAng) * (85 + Math.random() * 55),
          vy: Math.sin(cAng) * (85 + Math.random() * 55),
          life: 0.42, maxLife: 0.42, color: '#facc15', size: 2.3,
        });
      }

      const distP = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (m.isPlayer || distP < 620) {
        if (w.kind === 'rail' || w.kind === 'em' || w.kind === 'rail16' || w.kind === 'quantum' || w.kind === 'tetra' || w.kind === 'gauss' || w.kind === 'raillance') this.audio.railgun();
        else if (w.kind === 'shotgun' || w.kind === 'frag' || w.kind === 'ember' || w.kind === 'repeater' || w.kind === 'revoker' || w.kind === 'stormbreaker') this.audio.shotgun();
        else if (w.kind === 'arc' || w.kind === 'graviton' || w.kind === 'voltaic') this.audio.arc();
        else if (w.kind === 'disc' || w.kind === 'ripper') this.audio.disc();
        else if (w.kind === 'missile' || w.kind === 'cryo' || w.kind === 'mortar' || w.kind === 'helix' || w.kind === 'gemini' || w.kind === 'savant' || w.kind === 'scorpion_rack' || w.kind === 'meteor') this.audio.missile();
        else if (w.kind === 'rpg' || w.kind === 'storm' || w.kind === 'nade' || w.kind === 'cryo_rpg') this.audio.rpg();
        else if (w.kind === 'plasma' || w.kind === 'beam' || w.kind === 'stasis' || w.kind === 'podgun' || w.kind === 'fusion' || w.kind === 'disruptor') this.audio.plasma();
        else if (w.kind === 'pulse' || w.kind === 'viper' || w.kind === 'overdriver' || w.kind === 'strikeback') this.audio.pulse();
        else this.audio.autocannon();
      }
    }

    // ---- Apply Damage + Live Platinum Coins on Kill! ----
    applyDamage(victim, rawDmg, attacker, weaponShort, hitFromAngle = null) {
      if (!victim.alive || this.matchOver) return;

      // Overheat (+20%) & Orion Hunter's Mark (+60%) Damage Amplification!
      if (victim.overheatTimer > 0) rawDmg = Math.round(rawDmg * 1.20);
      if (victim.markedTimer > 0) rawDmg = Math.round(rawDmg * 1.60);

      // Shield Check (360° Full Dome OR Ares Frontal Wide Shield!)
      if (victim.shieldHp > 0) {
        let blocks = victim.shieldFullDome;
        if (!blocks && hitFromAngle !== null) {
          const incomingDir = hitFromAngle + Math.PI;
          blocks = Math.abs(angleDiff(victim.aimAngle, incomingDir)) < 1.18;
        }
        if (blocks) {
          const absorbed = Math.min(victim.shieldHp, rawDmg);
          victim.shieldHp -= absorbed;
          rawDmg -= absorbed;
          if (victim.isPlayer || (attacker && attacker.isPlayer)) this.audio.shieldBlock();
          this.spawnBurst(victim.x, victim.y, '#38f2ff', 5);
          // Shieldcore Arc Barricade zaps attackers back with blue arc lightning!
          if (victim.shieldArcReflect && attacker && attacker.alive && attacker !== victim && Math.hypot(attacker.x - victim.x, attacker.y - victim.y) < 480) {
            this.beamTrails.push({ x1: victim.x, y1: victim.y, x2: attacker.x, y2: attacker.y, color: '#60a5fa', style: 'daze', life: 0.18, maxLife: 0.18 });
            attacker.hp = Math.max(1, attacker.hp - 24);
            attacker.hitFlash = 0.08;
            if (victim.isPlayer) this.addFloatText(attacker.x, attacker.y - 24, 'ARC ZAP -24', '#60a5fa', 12);
          }
          // Fortress Blast Shield explodes when shattered!
          if (victim.shieldHp <= 0 && victim.shieldBlast) {
            victim.shieldBlast = false;
            this.triggerRadialEMP(victim, 250, 175, 1.8);
          }
          if (rawDmg <= 0) {
            if (attacker && attacker.isPlayer) this.addFloatText(victim.x, victim.y - 22, 'SHIELD', '#67e8f9', 11);
            return;
          }
        }
      }

      // Flanking Backshot Crit + Assassin Crit Optics & Viper Pilot Bonus!
      let isCrit = false;
      if (hitFromAngle !== null) {
        const incomingDir = hitFromAngle + Math.PI;
        const hasOptics = !!(attacker && attacker.isPlayer && this.hasMicro('backshot_optics'));
        const attPilotB = (attacker && attacker.isPlayer) ? (this.getPlayerPilot().bonuses || {}) : {};
        const critThreshold = hasOptics ? 1.50 : 1.85;
        if (Math.abs(angleDiff(victim.aimAngle, incomingDir)) > critThreshold) {
          const baseCrit = hasOptics ? 1.85 : (CFG.BACKSHOT_CRIT_MULT || 1.45);
          const attDef = attacker ? MECH_DEFS[attacker.mechId] : null;
          const traitCrit = (attDef && attDef.traitKey === 'critAdd') ? attDef.traitVal : 0;
          const talonBonus = (attacker && (attacker.talonCritTimer || 0) > 0) ? 0.35 : 0;
          rawDmg = Math.round(rawDmg * (baseCrit + (attPilotB.backshotAdd || 0) + traitCrit + talonBonus));
          isCrit = true;
          if (attacker && attacker.isPlayer && this.mode !== 'testrange') {
            this.missionStats.crits = (this.missionStats.crits || 0) + 1;
          }
        }
      }

      // Unique Mech Chassis Armor Trait + Reactive Titanium Plating & Pilot Damage Reduction
      const vicDef = MECH_DEFS[victim.mechId];
      if (vicDef && vicDef.traitKey === 'dmgRed') rawDmg = Math.max(1, Math.round(rawDmg * (1 - vicDef.traitVal)));
      else if (vicDef && vicDef.traitKey === 'apexCore') rawDmg = Math.max(1, Math.round(rawDmg * 0.90));
      if (victim.isPlayer) {
        if (this.hasMicro('reactive_armor')) rawDmg = Math.max(1, Math.round(rawDmg * 0.88));
        const vicPilotB = this.getPlayerPilot().bonuses || {};
        if (vicPilotB.dmgTakenMul) rawDmg = Math.max(1, Math.round(rawDmg * vicPilotB.dmgTakenMul));
      }

      victim.hp -= rawDmg;
      victim.hitFlash = 0.11;
      this.spawnBurst(victim.x, victim.y, isCrit ? '#fde047' : '#fb923c', isCrit ? 9 : 5);

      if (attacker && attacker.isPlayer) {
        victim.playerHitTime = this.elapsed;
        this.triggerHitMarker(victim.hp <= 0 ? 'kill' : isCrit ? 'crit' : 'hit');
        this.addFloatText(
          victim.x + (Math.random() - 0.5) * 16, victim.y - 24,
          isCrit ? `CRIT -${rawDmg}!` : `-${rawDmg}`,
          isCrit ? '#fde047' : '#ffffff', isCrit ? 16 : 13
        );
      } else if (victim.isPlayer) {
        this.camShake = Math.min(10, this.camShake + 3.0);
        if (attacker && typeof attacker.x === 'number') {
          this.addDamageArc(attacker.x, attacker.y, isCrit);
        } else if (hitFromAngle !== null) {
          this.addDamageArc(victim.x - Math.cos(hitFromAngle) * 100, victim.y - Math.sin(hitFromAngle) * 100, isCrit);
        }
      }

      // Mech Eliminated!
      if (victim.hp <= 0) {
        victim.alive = false;
        victim.respawnTimer = CFG.RESPAWN_DELAY || 3.0;
        this.audio.explosion();
        this.spawnBurst(victim.x, victim.y, '#ef4444', 36);
        this.spawnSmoke(victim.x, victim.y, 10, 18, 70);
        this.shockwaves.push({ x: victim.x, y: victim.y, r: 14, maxR: 145, color: '#fb923c', life: 0.42, maxLife: 0.42 });
        this.scorchMarks.push({ x: victim.x, y: victim.y, r: 44 });
        if (this.scorchMarks.length > 55) this.scorchMarks.shift();

        if (attacker && attacker.team === 'blue') this.blueKills++;
        else if (attacker && attacker.team === 'red') this.redKills++;

        // Orion Hunter's Mark death explosion!
        if (victim.markedTimer > 0) {
          this.shockwaves.push({ x: victim.x, y: victim.y, r: 16, maxR: 165, color: '#f97316', life: 0.36, maxLife: 0.36 });
          for (const near of this.mechs) {
            if (near.alive && near.team === victim.team && Math.hypot(near.x - victim.x, near.y - victim.y) < 165) {
              this.applyDamage(near, 115, victim.markedBy || attacker, 'MARK');
            }
          }
        }

        // Fury Overdrive + Signature Kill-Heal Chassis Trait!
        if (attacker && attacker.alive) {
          const attDef = MECH_DEFS[attacker.mechId];
          const traitHeal = (attDef && attDef.traitKey === 'killHeal') ? attDef.traitVal : 0;
          const predHeal = attacker.predatorTimer > 0 ? 0.22 : 0;
          const totalHealFrac = traitHeal + predHeal;
          if (totalHealFrac > 0) {
            const hAmt = Math.round(attacker.maxHp * totalHealFrac);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + hAmt);
            this.addFloatText(attacker.x, attacker.y - 28, `+${hAmt} HEAL`, '#4ade80', 13);
          }
        }

        this.pushKillFeed(attacker, victim, weaponShort);

        // GEM GRAB: Scatter all held Gems when a carrier is destroyed!
        if (this.mode === 'gemgrab' && (victim.gems || 0) > 0) {
          const dropCount = victim.gems;
          victim.gems = 0;
          for (let g = 0; g < dropCount; g++) {
            const ga = (g / dropCount) * Math.PI * 2 + Math.random() * 0.4;
            const gd = 28 + Math.random() * 44;
            this.gems.push({
              x: clamp(victim.x + Math.cos(ga) * gd, 60, this.map.width - 60),
              y: clamp(victim.y + Math.sin(ga) * gd, 60, this.map.height - 60),
              phase: Math.random() * 6.28,
            });
          }
          this.addFloatText(victim.x, victim.y - 36, `DROPPED ${dropCount} SHARDS!`, '#e879f9', 15);
        }

        // SHOWDOWN / DUO SHOWDOWN: Drop Power Cubes & check Battle Royale elimination / Duo Respawn!
        if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
          const dropCubes = Math.min(4, 1 + Math.floor((victim.powerCubes || 0) / 2));
          for (let c = 0; c < dropCubes; c++) {
            const ca = (c / dropCubes) * Math.PI * 2;
            this.powerCubes.push({
              x: clamp(victim.x + Math.cos(ca) * 28, 60, this.map.width - 60),
              y: clamp(victim.y + Math.sin(ca) * 28, 60, this.map.height - 60),
              phase: Math.random() * 6.28,
            });
          }
          if (this.mode === 'showdown') {
            const aliveNow = this.mechs.filter((mm) => mm.alive).length;
            if (victim.isPlayer) {
              this.showdownPlace = aliveNow + 1;
              this.finishMatch(this.showdownPlace <= 4 ? 'blue' : 'red');
              return;
            } else if (aliveNow <= 1 && this.player.alive) {
              this.showdownPlace = 1;
              this.finishMatch('blue');
              return;
            }
          } else {
            // DUO SHOWDOWN: Check if victim's teammate (AI or live human!) is still alive for 12s Duo Respawn!
            const mateAlive = victim.team === 'blue'
              ? !!this.getDuoBlueMate(victim)
              : this.mechs.some((mm) => mm.alive && mm.team === victim.team);
            if (mateAlive) {
              victim.respawnTimer = 12.0; // Respawns on partner after 12s if partner survives!
              if (victim.isPlayer) {
                this.showBanner('DESTROYED! RESPAWNING ON YOUR DUO PARTNER IN 12s...', '#2dd4bf', 3.0);
              } else if (victim.team === 'blue') {
                this.showBanner(`PARTNER ${victim.callsign} DOWN — SURVIVE 12s TO RESPAWN THEM!`, '#fde047', 2.8);
              }
            } else {
              // Entire Duo Team eliminated!
              victim.respawnTimer = 9999;
              for (const mm of this.mechs) {
                if (mm.team === victim.team) mm.respawnTimer = 9999;
              }
              const aliveTeams = new Set(this.mechs.filter((mm) => mm.alive).map((mm) => mm.team));
              if (this.getDuoBlueMate(null)) aliveTeams.add('blue');
              if (victim.team === 'blue') {
                this.showdownPlace = aliveTeams.size + 1;
                this.finishMatch(this.showdownPlace <= 2 ? 'blue' : 'red');
                return;
              } else if (aliveTeams.size <= 1 && aliveTeams.has('blue')) {
                this.showdownPlace = 1;
                this.finishMatch('blue');
                return;
              }
            }
          }
        }

        if (victim.isPlayer) {
          this.playerDeaths++;
          this.playerStreak = 0;
          this.camShake = 12;
          if (this.mode === 'survival') {
            this.survivalLives = Math.max(0, (this.survivalLives || 1) - 1);
            if (this.survivalLives <= 0) {
              this.showBanner(`SURVIVAL OVER — REACHED WAVE ${this.survivalWave}!`, '#f87171', 2.8);
              this.finishMatch('red');
              return;
            }
            this.showBanner(`MECH DESTROYED — ${this.survivalLives} ${this.survivalLives === 1 ? 'LIFE' : 'LIVES'} LEFT!`, '#fb923c', 2.4);
          } else {
            this.showBanner('MECH DESTROYED — PICK NEXT BAY (1–3) OR AUTO-DROP IN 3s', '#f87171', 2.8);
          }
        } else if (attacker && attacker.isPlayer) {
          // Vampiric Repair Core Micro Upgrade: Heal 24% Max HP & refund 35% Ability CD on kill!
          if (attacker.alive && this.hasMicro('vampiric_core')) {
            const vHeal = Math.round(attacker.maxHp * 0.24);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + vHeal);
            attacker.abilityCd *= 0.65;
            this.spawnBurst(attacker.x, attacker.y, '#4ade80', 14);
            this.addFloatText(attacker.x, attacker.y - 30, `+${vHeal} VAMPIRIC!`, '#4ade80', 14);
          }
          if (this.mode === 'testrange') {
            victim.respawnTimer = 2.0;
            this.addFloatText(victim.x, victim.y - 36, 'DUMMY DOWN! (RESPAWNS 2s)', '#38f2ff', 14);
            return;
          }
          const killPt = this.scaleRewardPt(CFG.KILL_PLATINUM || 30);
          this.playerKills++;
          this.totalKills++;
          this.missionStats.kills = (this.missionStats.kills || 0) + 1;
          this.platinum += killPt;
          this.roundPtEarned += killPt;
          this.saveProfile();

          this.playerStreak++;
          this.streakTimer = 8.0;
          this.audio.kill();
          this.audio.coin();
          this.addFloatText(victim.x, victim.y - 44, `+${killPt} PC`, '#fde047', 16);
          const streaks = ['', `ELIMINATION! +${killPt} PC`, `DOUBLE KILL! +${killPt} PC`, `TRIPLE KILL! +${killPt} PC`, `RAMPAGE! +${killPt} PC`, `UNSTOPPABLE! +${killPt} PC`];
          this.showBanner(streaks[Math.min(this.playerStreak, streaks.length - 1)], this.playerStreak >= 2 ? '#fde047' : '#4ade80', 1.8);
        } else if (victim.team !== 'blue' && victim.playerHitTime >= 0 && (this.elapsed - victim.playerHitTime) <= 8.5) {
          // ASSIST REWARD: You damaged this enemy recently and someone else finished them off!
          const assistPt = this.scaleRewardPt(CFG.ASSIST_PLATINUM || 10);
          this.playerAssists++;
          this.platinum += assistPt;
          this.roundPtEarned += assistPt;
          this.saveProfile();
          this.audio.coin();
          this.addFloatText(victim.x, victim.y - 44, `ASSIST +${assistPt} PC`, '#38f2ff', 15);
          this.showBanner(`ASSIST ON ${victim.callsign}! +${assistPt} PC`, '#38f2ff', 1.6);
        }

        if (this.mode === 'tdm') {
          const target = CFG.DEATHMATCH_TARGET || 25;
          if (this.blueKills >= target) this.finishMatch('blue');
          else if (this.redKills >= target) this.finishMatch('red');
        }
      }
    }

    finishMatch(winnerTeam, fromRemote = false) {
      if (this.matchOver) return;
      this.matchOver = true;
      this.audio.stopBattleMusic();
      const isSolo = this.mode === 'showdown';
      const isDuo = this.mode === 'duo_showdown';
      const isBR = isSolo || isDuo;
      const aliveTeamsCount = isDuo ? new Set(this.mechs.filter((m) => m.alive).map((m) => m.team)).size : 0;
      const place = isSolo
        ? (this.showdownPlace || this.mechs.filter((m) => m.alive).length)
        : isDuo
          ? (this.showdownPlace || Math.max(1, aliveTeamsCount))
          : null;
      if (!fromRemote && this.net && this.screen === 'arena' && !isSolo && this.mode !== 'testrange') {
        const shouldBroadcastWin = winnerTeam === 'blue' || (isDuo && place <= 2);
        if (shouldBroadcastWin || isDuo) {
          const winPayload = {
            wid: 'w_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
            md: this.mode,
            mp: this.mapId,
            win: shouldBroadcastWin ? 'blue' : winnerTeam,
            place: place,
            by: this.playerName || 'PILOT',
          };
          this.lastWinSync = winPayload;
          if (this.seenWinTokens) this.seenWinTokens.add(winPayload.wid);
          this.net.sendMatchEnd(winPayload);
          setTimeout(() => { if (this.matchOver && this.lastWinSync === winPayload && this.net) this.net.sendMatchEnd(winPayload); }, 250);
          setTimeout(() => { if (this.matchOver && this.lastWinSync === winPayload && this.net) this.net.sendMatchEnd(winPayload); }, 700);
        }
      }
      const isBoss = this.mode === 'boss_raid';
      const isSurv = this.mode === 'survival';
      const isPayload = this.mode === 'payload';
      const win = isSurv ? this.survivalWave >= 3 : isSolo ? place <= 4 : isDuo ? place <= 2 : winnerTeam === 'blue';
      if (isSurv && this.survivalWave > this.bestSurvivalWave) {
        this.bestSurvivalWave = this.survivalWave;
      }
      const baseRoundBonus = isSurv
        ? Math.min(260, 20 + this.survivalWave * 15)
        : isBoss
          ? (win ? 190 : 50)
          : isPayload
            ? (win ? 125 : 40)
            : isSolo
              ? (place === 1 ? 135 : place <= 4 ? 80 : place === 5 ? 50 : 30)
              : isDuo
                ? (place === 1 ? 135 : place === 2 ? 80 : place === 3 ? 50 : 30)
                : (win ? (CFG.ROUND_WIN_PLATINUM || 110) : (CFG.ROUND_LOSS_PLATINUM || 35));
      const roundBonus = this.scaleRewardPt(baseRoundBonus);
      this.platinum += roundBonus;
      this.roundPtEarned += roundBonus;
      if (win) {
        this.missionStats.wins = (this.missionStats.wins || 0) + 1;
        if (isBoss) {
          this.missionStats.bossKills = (this.missionStats.bossKills || 0) + 1;
          this.freeCrates.gold = (this.freeCrates.gold || 0) + 1;
        } else if (Math.random() < 0.45) {
          this.freeCrates.bronze = (this.freeCrates.bronze || 0) + 1;
        }
      }

      // ---- FORTNITE-STYLE RANKED PROGRESSION (Steady Pace: ~3-4 Wins Per Rank!) ----
      const prevRank = getRankInfo(this.rankPoints);
      let rankDelta = 0;
      if ((isSolo && place === 5) || (isDuo && place === 3)) {
        rankDelta = 3;
      } else if (win) {
        this.totalWins++;
        this.rankWinStreak++;
        const baseWin = prevRank.index < 6 ? 18 : prevRank.index < 12 ? 16 : prevRank.index < 15 ? 14 : 12;
        const placeBonus = isBR ? (place === 1 ? 9 : place === 2 ? 5 : 2) : 0;
        const perfBonus = Math.min(10, Math.floor(this.playerKills * 1.1 + this.playerAssists * 0.5 + this.playerCaptures * 1.5));
        const streakBonus = this.rankWinStreak >= 2 ? Math.min(6, (this.rankWinStreak - 1) * 2) : 0;
        rankDelta = baseWin + placeBonus + perfBonus + streakBonus;
      } else {
        this.rankLosses++;
        this.rankWinStreak = 0;
        const baseLoss = prevRank.index < 3 ? 12 : prevRank.index < 6 ? 15 : prevRank.index < 12 ? 18 : 21;
        const perfMitigation = Math.min(6, Math.floor(this.playerKills * 0.8 + this.playerCaptures * 1.0));
        rankDelta = -Math.max(7, baseLoss - perfMitigation);
      }

      const nextRp = Math.max(0, this.rankPoints + rankDelta);
      const actualDelta = nextRp - this.rankPoints;
      this.rankPoints = nextRp;
      if (this.rankPoints > this.bestRankPoints) this.bestRankPoints = this.rankPoints;
      const newRank = getRankInfo(this.rankPoints);
      const promoted = newRank.index > prevRank.index;
      const demoted = newRank.index < prevRank.index;

      this.saveProfile();
      this.updateRankBadges();

      const el = document.getElementById('matchOverModal');
      const title = document.getElementById('matchOverTitle');
      const stats = document.getElementById('matchOverStats');
      if (title) {
        if (isSolo) {
          title.textContent = place === 1 ? 'SOLO MECH STRIKE #1 VICTORY!' : place <= 4 ? `MECH STRIKE TOP ${place} — RANKED WIN!` : `ELIMINATED (#${place} / 10)`;
        } else if (isDuo) {
          title.textContent = place === 1 ? 'DUO MECH STRIKE #1 VICTORY!' : place === 2 ? 'DUO MECH STRIKE #2 — RANKED WIN!' : `DUO ELIMINATED (#${place} / 5 TEAMS)`;
        } else {
          const mObj = GAME_MODES.find((gm) => gm.id === this.mode);
          const mName = mObj ? mObj.name.toUpperCase() : 'ROUND';
          title.textContent = win ? `${mName} VICTORY — BLUE WINS!` : `${mName} DEFEAT — RED WINS`;
        }
        title.style.color = win ? '#4ade80' : '#f87171';
      }
      if (stats) {
        const newCap = getRankMaxLevel(this.rankPoints);
        const statusBanner = promoted
          ? `<div class="mo-rank-banner up">▲ RANK UP! ${prevRank.name} → ${newRank.name} (Unlocked Lv ${newCap} Upgrades!)</div>`
          : demoted
            ? `<div class="mo-rank-banner down">▼ RANK DOWN: ${prevRank.name} → ${newRank.name} (Cap: Lv ${newCap})</div>`
            : '';
        const deltaLabel = actualDelta >= 0 ? `+${actualDelta} RP` : `${actualDelta} RP`;
        const streakNote = this.rankWinStreak >= 2 ? ` • ${this.rankWinStreak} Win Streak!` : '';
        const startBarPct = (promoted || demoted) ? (promoted ? 0 : 100) : prevRank.pct;

        const scoreLabel = this.mode === 'control' ? `${Math.round(this.blueScore)}% vs ${Math.round(this.redScore)}%`
          : this.mode === 'tdm' ? `${this.blueKills} vs ${this.redKills}`
          : this.mode === 'gemgrab' ? `${this.getTeamGems('blue')} vs ${this.getTeamGems('red')} Shards`
          : isSolo ? `#${place} of 10 (${this.player.powerCubes || 0} Cells)`
          : isDuo ? `#${place} of 5 Teams (${this.player.powerCubes || 0} Cells)`
          : isBoss ? (win ? `${this.boss ? this.boss.callsign : 'BOSS'} DEFEATED!` : `${this.boss ? Math.ceil((this.boss.hp / this.boss.maxHp) * 100) : 0}% BOSS HP LEFT`)
          : isSurv ? `Wave ${this.survivalWave} (Best: W${this.bestSurvivalWave})`
          : this.mode === 'payload' ? `${Math.round(((this.payload && this.payload.progress) || 0) * 100)}% Escorted`
          : `${Math.ceil(((this.safes[0]?.hp || 0) / 4500) * 100)}% vs ${Math.ceil(((this.safes[1]?.hp || 0) / 4500) * 100)}%`;

        const rematchEl = document.getElementById('rematchBtn');
        if (rematchEl) rematchEl.style.display = isBoss ? 'none' : '';
        const dailyBossNote = isBoss
          ? `<br/><span style="color:#cbd5e1;font-size:11.5px;">Daily Boss Fight Used (1/Day) • ${this.getDailyBossInfo().resetText} • Tomorrow: <strong style="color:#fde047;">${this.getDailyBossInfo().tomorrowName}</strong></span>`
          : '';

        stats.innerHTML = `
          <div class="mo-rank-card" style="border-color:${newRank.col};">
            ${statusBanner}
            <div class="mo-rank-top">
              ${renderRankCrestSVG(newRank, 52)}
              <div>
                <div class="mo-rank-title" style="color:${newRank.accent};">${newRank.name}</div>
                <div class="mo-rank-sub">${newRank.isUnreal ? `Sovereign Rating: ${newRank.rp} RP` : `${newRank.pct}% toward ${newRank.nextName}`}${streakNote}</div>
              </div>
              <div class="mo-rank-delta ${actualDelta >= 0 ? 'up' : 'down'}">${deltaLabel}</div>
            </div>
            <div class="rank-bar-track">
              <div id="moRankFill" class="rank-bar-fill" style="width:${startBarPct}%;background:linear-gradient(90deg,${newRank.col},${newRank.accent});"></div>
            </div>
            <div class="rank-bar-labels">
              <span>${newRank.name}</span>
              <span>${newRank.isUnreal ? `${newRank.rp} RP (APEX)` : `${newRank.pct}% → ${newRank.nextName}`}</span>
            </div>
          </div>

          <div class="mo-grid">
            <div><span>Kills / Assists</span><strong>${this.playerKills} K / ${this.playerAssists} A</strong></div>
            <div><span>Deaths</span><strong>${this.playerDeaths}</strong></div>
            <div><span>Result</span><strong>${scoreLabel}</strong></div>
            <div><span>Mode</span><strong>${(GAME_MODES.find((gm) => gm.id === this.mode) || GAME_MODES[0]).name}</strong></div>
          </div>
          <div class="mo-reward">
            Round Bonus: <strong style="color:#38f2ff;">+${roundBonus} Platinum Coins</strong><br/>
            Total Earned This Round: <strong style="color:#fde047;">+${this.roundPtEarned} PC</strong> • Bank: <strong>${this.platinum} PC</strong>${dailyBossNote}
          </div>
        `;
        setTimeout(() => {
          const fill = document.getElementById('moRankFill');
          if (fill) fill.style.width = newRank.pct + '%';
        }, 60);
      }
      if (el) el.style.display = 'flex';
      if (promoted) this.audio.rankUp();
      else if (demoted) this.audio.rankDown();
      else if (win) this.audio.capture();
    }

    getTeamGems(team) {
      let sum = 0;
      for (const m of this.mechs) {
        if (m.alive && m.team === team) sum += (m.gems || 0);
      }
      return sum;
    }

    // ---- Fast 60px Navigation Grid + A* Pathfinding (Zero Stuck Bots Behind Spawn/Bunker Walls!) ----
    buildNavGrid() {
      if (!this.map) return;
      const cell = 60;
      const cols = Math.ceil(this.map.width / cell);
      const rows = Math.ceil(this.map.height / cell);
      const total = cols * rows;
      const blocked = new Uint8Array(total);
      for (let cy = 0; cy < rows; cy++) {
        const wy = cy * cell + cell * 0.5;
        for (let cx = 0; cx < cols; cx++) {
          const wx = cx * cell + cell * 0.5;
          if (pointHitsWall(wx, wy, 30, this.map)) blocked[cy * cols + cx] = 1;
        }
      }
      this.navGrid = {
        cell, cols, rows, blocked,
        gScore: new Float32Array(total),
        cameFrom: new Int32Array(total),
        visitStamp: new Int32Array(total),
        closedStamp: new Int32Array(total),
        stamp: 0,
      };
      this.navDirty = false;
    }

    findClearPoint(x, y, radius = 30) {
      if (!this.map) return { x, y };
      const bx = clamp(x, 64, this.map.width - 64);
      const by = clamp(y, 64, this.map.height - 64);
      if (!pointHitsWall(bx, by, radius, this.map)) return { x: bx, y: by };
      const rings = [38, 76, 118, 165, 220, 280, 345];
      for (const dist of rings) {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const tx = clamp(bx + Math.cos(a) * dist, 64, this.map.width - 64);
          const ty = clamp(by + Math.sin(a) * dist, 64, this.map.height - 64);
          if (!pointHitsWall(tx, ty, radius, this.map)) return { x: tx, y: ty };
        }
      }
      return { x: bx, y: by };
    }

    hasClearSegment(x1, y1, x2, y2, radius = 26) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(2, Math.ceil(dist / 28));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (pointHitsWall(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, this.map)) return false;
      }
      return true;
    }

    findNearestWalkableCell(cx, cy) {
      const ng = this.navGrid;
      cx = clamp(cx, 0, ng.cols - 1);
      cy = clamp(cy, 0, ng.rows - 1);
      if (!ng.blocked[cy * ng.cols + cx]) return cy * ng.cols + cx;
      for (let rad = 1; rad <= 5; rad++) {
        let best = -1, bestD = Infinity;
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= ng.cols || ny < 0 || ny >= ng.rows) continue;
            const idx = ny * ng.cols + nx;
            if (!ng.blocked[idx]) {
              const d = dx * dx + dy * dy;
              if (d < bestD) { bestD = d; best = idx; }
            }
          }
        }
        if (best >= 0) return best;
      }
      return -1;
    }

    findNavPath(sx, sy, gx, gy, radius = 26) {
      if (this.navDirty || !this.navGrid) this.buildNavGrid();
      const goal = this.findClearPoint(gx, gy, radius + 4);
      if (this.hasClearSegment(sx, sy, goal.x, goal.y, radius)) {
        return [goal];
      }
      const ng = this.navGrid;
      const { cell, cols, rows, blocked, gScore, cameFrom, visitStamp, closedStamp } = ng;
      const startIdx = this.findNearestWalkableCell(Math.floor(sx / cell), Math.floor(sy / cell));
      const goalIdx = this.findNearestWalkableCell(Math.floor(goal.x / cell), Math.floor(goal.y / cell));
      if (startIdx < 0 || goalIdx < 0 || startIdx === goalIdx) return [goal];

      const stamp = ++ng.stamp;
      const gcx = goalIdx % cols, gcy = (goalIdx / cols) | 0;
      const heapN = [];
      const heapF = [];
      const pushHeap = (node, f) => {
        let i = heapN.length;
        heapN.push(node); heapF.push(f);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (heapF[p] <= f) break;
          heapN[i] = heapN[p]; heapF[i] = heapF[p];
          i = p;
        }
        heapN[i] = node; heapF[i] = f;
      };
      const popHeap = () => {
        const top = heapN[0];
        const lastN = heapN.pop(), lastF = heapF.pop();
        const n = heapN.length;
        if (n > 0) {
          let i = 0;
          while (true) {
            let l = (i << 1) + 1, r = l + 1, s = i;
            if (l < n && heapF[l] < lastF) s = l;
            if (r < n && heapF[r] < (s === i ? lastF : heapF[s])) s = r;
            if (s === i) break;
            heapN[i] = heapN[s]; heapF[i] = heapF[s];
            i = s;
          }
          heapN[i] = lastN; heapF[i] = lastF;
        }
        return top;
      };

      visitStamp[startIdx] = stamp;
      gScore[startIdx] = 0;
      cameFrom[startIdx] = -1;
      pushHeap(startIdx, Math.hypot(gcx - (startIdx % cols), gcy - ((startIdx / cols) | 0)));

      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
      ];
      let found = false;
      let iter = 0;
      while (heapN.length > 0 && iter++ < 680) {
        const cur = popHeap();
        if (cur === goalIdx) { found = true; break; }
        if (closedStamp[cur] === stamp) continue;
        closedStamp[cur] = stamp;
        const cx = cur % cols, cy = (cur / cols) | 0;
        const curG = gScore[cur];
        for (let d = 0; d < 8; d++) {
          const dx = dirs[d][0], dy = dirs[d][1];
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
          const nIdx = ny * cols + nx;
          if (blocked[nIdx] || closedStamp[nIdx] === stamp) continue;
          // Prevent diagonal corner clipping across wall corners
          if (dx !== 0 && dy !== 0) {
            if (blocked[cy * cols + nx] || blocked[ny * cols + cx]) continue;
          }
          const tentG = curG + dirs[d][2];
          if (visitStamp[nIdx] !== stamp || tentG < gScore[nIdx]) {
            visitStamp[nIdx] = stamp;
            gScore[nIdx] = tentG;
            cameFrom[nIdx] = cur;
            const h = Math.hypot(gcx - nx, gcy - ny);
            pushHeap(nIdx, tentG + h);
          }
        }
      }

      if (!found) return [goal];

      const raw = [];
      let cur = goalIdx;
      while (cur >= 0 && cur !== startIdx) {
        raw.push({ x: (cur % cols) * cell + cell * 0.5, y: ((cur / cols) | 0) * cell + cell * 0.5 });
        cur = cameFrom[cur];
      }
      raw.reverse();
      if (raw.length > 0) raw[raw.length - 1] = goal;
      else raw.push(goal);

      // String-pull smoothing so bots take clean diagonal lines around wall corners!
      const smooth = [];
      let anchorX = sx, anchorY = sy, idx = 0;
      while (idx < raw.length) {
        let far = idx;
        const maxLook = Math.min(raw.length - 1, idx + 12);
        for (let j = maxLook; j > idx; j--) {
          if (this.hasClearSegment(anchorX, anchorY, raw[j].x, raw[j].y, radius)) {
            far = j;
            break;
          }
        }
        smooth.push(raw[far]);
        anchorX = raw[far].x;
        anchorY = raw[far].y;
        idx = far + 1;
      }
      return smooth;
    }

    // ---- Rank-Scaled Smart Squad AI (Bronze Rookie -> Unreal Pro!) + Test Range Dummies ----
    updateBotAI(m, dt) {
      if (m.isDummy) {
        m.vx = 0;
        if (m.dummyStrafe) {
          const targetY = m.dummyBaseY + Math.sin(this.elapsed * 1.9) * 230;
          m.vy = clamp((targetY - m.y) * 5, -240, 240);
          m.legAngle = m.vy >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        } else {
          m.vy = 0;
        }
        m.aimAngle = Math.PI;
        return;
      }
      if (this.navDirty || !this.navGrid) this.buildNavGrid();
      const def = MECH_DEFS[m.mechId];
      const ai = this.aiProfile || this.getRankAiProfile();
      m.aiThinkCd -= dt;
      m.aiPathCd = (m.aiPathCd || 0) - dt;
      m.aiScanCd = (m.aiScanCd || 0) - dt;
      m.aiDetourTimer = Math.max(0, (m.aiDetourTimer || 0) - dt);

      // Stagger expensive LOS raycasts (~6 Hz per bot) so 10-Mech Solo FFA runs buttery smooth!
      if (m.aiScanCd <= 0 || (m.aiVisEnemy && !m.aiVisEnemy.alive)) {
        m.aiScanCd = 0.14 + Math.random() * 0.08;
        let nEn = null, nDist = Infinity, vEn = null, vDist = Infinity;
        for (const other of this.mechs) {
          if (!other.alive || other.team === m.team) continue;
          const d = Math.hypot(other.x - m.x, other.y - m.y);
          if (other.stealthTimer > 0 && d > 210) continue;
          if (d < nDist) { nDist = d; nEn = other; }
          if (d < 920 && d < vDist && hasLineOfSight(m.x, m.y, other.x, other.y, this.map)) {
            vDist = d; vEn = other;
          }
        }
        m.aiNearEnemy = nEn;
        m.aiVisEnemy = vEn;
        m.aiNearCrate = (this.mode === 'showdown' || this.mode === 'duo_showdown') && !vEn
          ? this.powerCrates.find((cr) => Math.hypot(cr.x - m.x, cr.y - m.y) < 420 && hasLineOfSight(m.x, m.y, cr.x, cr.y, this.map))
          : null;
      }
      const nearestEnemy = (m.aiNearEnemy && m.aiNearEnemy.alive) ? m.aiNearEnemy : null;
      const nearestDist = nearestEnemy ? Math.hypot(nearestEnemy.x - m.x, nearestEnemy.y - m.y) : Infinity;
      const visibleEnemy = (m.aiVisEnemy && m.aiVisEnemy.alive) ? m.aiVisEnemy : null;
      const visDist = visibleEnemy ? Math.hypot(visibleEnemy.x - m.x, visibleEnemy.y - m.y) : Infinity;

      if (m.aiThinkCd <= 0) {
        m.aiThinkCd = ai.thinkMin + Math.random() * ai.thinkSpan;
        m.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
        m.aiAimErr = (Math.random() - 0.5) * 2 * ai.aimJitter;

        let chosen = false;
        const healThresh = lerp(0.24, 0.44, ai.t);
        if (m.hp < m.maxHp * healThresh) {
          let bestPad = null, bestD = 950;
          for (const pad of this.repairPads) {
            if (pad.cooldown > 0) continue;
            const d = Math.hypot(pad.x - m.x, pad.y - m.y);
            if (d < bestD) { bestD = d; bestPad = pad; }
          }
          if (bestPad) { m.aiGoalX = bestPad.x; m.aiGoalY = bestPad.y; chosen = true; }
        }
        // Experienced AI (Gold+) actively contests Map Terminals when nearby!
        if (!chosen && ai.seekTerminals && this.mode !== 'payload' && this.terminals && this.terminals.length && Math.random() < (0.26 + ai.t * 0.22)) {
          let bestT = null, bestTD = 620;
          for (const term of this.terminals) {
            if (term.cooldown > 0) continue;
            const d = Math.hypot(term.x - m.x, term.y - m.y);
            if (d < bestTD) { bestTD = d; bestT = term; }
          }
          if (bestT) { m.aiGoalX = bestT.x; m.aiGoalY = bestT.y; chosen = true; }
        }
        if (!chosen && this.mode === 'control') {
          let bestB = null, bestScore = -Infinity;
          for (const b of this.beacons) {
            const d = Math.hypot(b.x - m.x, b.y - m.y);
            let sc = -d * 0.00052 + (b.owner !== m.team ? 1.9 : 0) + (b.owner === 'neutral' ? 0.65 : 0) + Math.random() * lerp(0.95, 0.35, ai.t);
            if (sc > bestScore) { bestScore = sc; bestB = b; }
          }
          if (bestB) { m.aiGoalX = bestB.x + (Math.random() - 0.5) * 75; m.aiGoalY = bestB.y + (Math.random() - 0.5) * 75; chosen = true; }
        } else if (!chosen && this.mode === 'gemgrab') {
          if ((m.gems || 0) >= 6) {
            // High-shard carrier retreats safely toward home side!
            const safeX = m.team === 'blue' ? 760 : this.map.width - 760;
            m.aiGoalX = safeX + (Math.random() - 0.5) * 180;
            m.aiGoalY = this.map.height * 0.5 + (Math.random() - 0.5) * 320;
            chosen = true;
          } else {
            let bestG = null, bestGD = 1050;
            for (const gm of this.gems) {
              const gd2 = Math.hypot(gm.x - m.x, gm.y - m.y);
              if (gd2 < bestGD) { bestGD = gd2; bestG = gm; }
            }
            if (bestG) { m.aiGoalX = bestG.x; m.aiGoalY = bestG.y; chosen = true; }
            else { m.aiGoalX = this.map.width * 0.5 + (Math.random() - 0.5) * 240; m.aiGoalY = this.map.height * 0.5 + (Math.random() - 0.5) * 240; chosen = true; }
          }
        } else if (!chosen && (this.mode === 'showdown' || this.mode === 'duo_showdown')) {
          const cx = this.map.width * 0.5, cy = this.map.height * 0.5;
          const mate = this.mode === 'duo_showdown' ? this.mechs.find((mm) => mm !== m && mm.alive && mm.team === m.team) : null;
          if (Math.hypot(m.x - cx, m.y - cy) > this.stormRadius - 120) {
            m.aiGoalX = cx + (Math.random() - 0.5) * 180; m.aiGoalY = cy + (Math.random() - 0.5) * 180; chosen = true;
          } else {
            let bestC = null, bestCD = 560;
            for (const pc of this.powerCubes) {
              const cd = Math.hypot(pc.x - m.x, pc.y - m.y);
              if (cd < bestCD) { bestCD = cd; bestC = pc; }
            }
            if (bestC) { m.aiGoalX = bestC.x; m.aiGoalY = bestC.y; chosen = true; }
            else if (mate && Math.hypot(mate.x - m.x, mate.y - m.y) > 320) {
              m.aiGoalX = mate.x + (Math.random() - 0.5) * 110; m.aiGoalY = mate.y + (Math.random() - 0.5) * 110; chosen = true;
            } else if (this.powerCrates.length && Math.random() < 0.55) {
              const cr = this.powerCrates[Math.floor(Math.random() * this.powerCrates.length)];
              m.aiGoalX = cr.x + (Math.random() - 0.5) * 90; m.aiGoalY = cr.y + (Math.random() - 0.5) * 90; chosen = true;
            }
          }
        } else if (!chosen && this.mode === 'boss_raid' && m.team === 'blue' && this.boss && this.boss.alive) {
          const ang = Math.atan2(m.y - this.boss.y, m.x - this.boss.x) + (Math.random() - 0.5) * 1.1;
          m.aiGoalX = clamp(this.boss.x + Math.cos(ang) * 330, 120, this.map.width - 120);
          m.aiGoalY = clamp(this.boss.y + Math.sin(ang) * 330, 120, this.map.height - 120);
          chosen = true;
        } else if (!chosen && this.mode === 'survival' && m.team === 'blue') {
          if (this.boss && this.boss.alive) {
            const ang = Math.atan2(m.y - this.boss.y, m.x - this.boss.x) + (Math.random() - 0.5) * 1.1;
            m.aiGoalX = clamp(this.boss.x + Math.cos(ang) * 320, 120, this.map.width - 120);
            m.aiGoalY = clamp(this.boss.y + Math.sin(ang) * 320, 120, this.map.height - 120);
            chosen = true;
          } else if (nearestEnemy) {
            // Actively push wave enemies and back up the player!
            const pRef = (this.player && this.player.alive && Math.hypot(this.player.x - m.x, this.player.y - m.y) > 520) ? this.player : nearestEnemy;
            m.aiGoalX = pRef.x + (Math.random() - 0.5) * 140;
            m.aiGoalY = pRef.y + (Math.random() - 0.5) * 140;
            chosen = true;
          } else if (this.player && this.player.alive) {
            m.aiGoalX = this.player.x + (Math.random() - 0.5) * 180;
            m.aiGoalY = this.player.y + (Math.random() - 0.5) * 180;
            chosen = true;
          }
        } else if (!chosen && this.mode === 'payload' && this.payload) {
          const pl = this.payload;
          if (m.team === 'blue') {
            // Half the Blue squad stays tight inside the Convoy ring to keep it pushing; the rest vanguard ahead or rally when contested!
            const isVanguard = (m.spawnIdx % 2 === 0) && pl.status === 'moving';
            const slotAng = (m.spawnIdx * 1.57) + (Math.random() - 0.5) * 0.5;
            if (isVanguard) {
              const leadX = pl.x + Math.cos(pl.angle) * 145 + Math.cos(slotAng) * 65;
              const leadY = pl.y + Math.sin(pl.angle) * 145 + Math.sin(slotAng) * 65;
              m.aiGoalX = leadX; m.aiGoalY = leadY;
            } else {
              const rad = Math.min(78, pl.r * 0.58);
              m.aiGoalX = pl.x + Math.cos(slotAng) * rad;
              m.aiGoalY = pl.y + Math.sin(slotAng) * rad;
            }
          } else {
            // Red defenders swarm the Convoy ring to contest & push it back!
            const defAng = pl.angle + (m.spawnIdx - 2) * 0.55;
            const rad = Math.min(92, pl.r * 0.68);
            m.aiGoalX = pl.x + Math.cos(defAng) * rad;
            m.aiGoalY = pl.y + Math.sin(defAng) * rad;
          }
          chosen = true;
        } else if (!chosen && this.mode === 'heist') {
          const ownSafe = this.safes.find((sf) => sf.team === m.team && sf.hp > 0);
          const threatToOwn = ownSafe && nearestEnemy && Math.hypot(nearestEnemy.x - ownSafe.x, nearestEnemy.y - ownSafe.y) < 420 && (m.spawnIdx % 2 === 1);
          const enemySafe = this.safes.find((sf) => sf.team !== m.team && sf.hp > 0);
          if (threatToOwn) {
            m.aiGoalX = nearestEnemy.x; m.aiGoalY = nearestEnemy.y;
            chosen = true;
          } else if (enemySafe) {
            m.aiGoalX = enemySafe.x + (m.team === 'blue' ? -210 : 210) + (Math.random() - 0.5) * 110;
            m.aiGoalY = enemySafe.y + (Math.random() - 0.5) * 220;
            chosen = true;
          }
        }
        if (!chosen && nearestEnemy) {
          if (m.team === 'blue' && this.mode === 'tdm' && this.player && this.player.alive && nearestDist > 760 && Math.hypot(this.player.x - m.x, this.player.y - m.y) > 460) {
            m.aiGoalX = this.player.x + (Math.random() - 0.5) * 160;
            m.aiGoalY = this.player.y + (Math.random() - 0.5) * 160;
          } else {
            m.aiGoalX = nearestEnemy.x; m.aiGoalY = nearestEnemy.y;
          }
        }
        // Always snap AI goal into walkable open space so bots never try to walk into a wall!
        const clrGoal = this.findClearPoint(m.aiGoalX, m.aiGoalY, def.radius + 5);
        m.aiGoalX = clrGoal.x;
        m.aiGoalY = clrGoal.y;
      }

      const gx = m.aiGoalX - m.x, gy = m.aiGoalY - m.y, gd = Math.hypot(gx, gy);

      // Recompute A* navigation path when needed (around starting walls, bunkers & pillars!)
      const goalMoved = Math.hypot((m.aiPathGoalX || 0) - m.aiGoalX, (m.aiPathGoalY || 0) - m.aiGoalY) > 105;
      const needPath = !m.aiPath || m.aiPathIdx >= m.aiPath.length || goalMoved || (m.aiPathCd <= 0 && gd > 70);
      if (needPath && gd > 36) {
        m.aiPath = this.findNavPath(m.x, m.y, m.aiGoalX, m.aiGoalY, def.radius + 2);
        m.aiPathIdx = 0;
        m.aiPathGoalX = m.aiGoalX;
        m.aiPathGoalY = m.aiGoalY;
        m.aiPathCd = 0.45 + Math.random() * 0.28;
      }

      // Advance along path waypoints & cut corners cleanly when next waypoint is visible
      let navX = m.aiGoalX, navY = m.aiGoalY;
      if (m.aiPath && m.aiPathIdx < m.aiPath.length) {
        while (m.aiPathIdx < m.aiPath.length - 1) {
          const wp = m.aiPath[m.aiPathIdx];
          const nextWp = m.aiPath[m.aiPathIdx + 1];
          if (Math.hypot(wp.x - m.x, wp.y - m.y) < 52 || this.hasClearSegment(m.x, m.y, nextWp.x, nextWp.y, def.radius + 2)) {
            m.aiPathIdx++;
          } else {
            break;
          }
        }
        const curWp = m.aiPath[m.aiPathIdx];
        if (curWp) { navX = curWp.x; navY = curWp.y; }
      }

      // Stuck Detector: if bot tries to move but barely progresses, force instant path refresh + slide detour!
      m.aiCheckTimer = (m.aiCheckTimer || 0.45) - dt;
      if (m.aiCheckTimer <= 0) {
        m.aiCheckTimer = 0.42;
        const moved = Math.hypot(m.x - (m.aiCheckX || m.x), m.y - (m.aiCheckY || m.y));
        m.aiCheckX = m.x;
        m.aiCheckY = m.y;
        if (gd > 60 && moved < 22 && m.stunTimer <= 0) {
          m.aiStuckCount = (m.aiStuckCount || 0) + 1;
          m.aiPath = this.findNavPath(m.x, m.y, m.aiGoalX, m.aiGoalY, def.radius + 3);
          m.aiPathIdx = 0;
          m.aiPathCd = 0.35;
          if (m.aiStuckCount >= 2) {
            const hitN = pointHitWallNormal(m.x, m.y, def.radius + 14, this.map);
            const awayAng = hitN ? Math.atan2(hitN.ny, hitN.nx) + (m.aiStrafeDir * 0.9) : (Math.atan2(navY - m.y, navX - m.x) + Math.PI * 0.6 * m.aiStrafeDir);
            m.aiDetourAng = awayAng;
            m.aiDetourTimer = 0.55;
            m.aiStrafeDir = -m.aiStrafeDir;
            // Use mobility ability to leap/dash out of tight jams if available!
            const ak = def.abilityKey;
            if (m.abilityCd <= 0 && (ak === 'jump' || ak === 'skystrike' || ak === 'skyjump' || ak === 'dash' || ak === 'stormdash' || ak === 'dash_armor' || ak === 'talondash' || ak === 'warp')) {
              m.aimAngle = Math.atan2(navY - m.y, navX - m.x);
              this.triggerAbility(m);
            }
          }
        } else {
          m.aiStuckCount = 0;
        }
      }

      const nd = Math.hypot(navX - m.x, navY - m.y);
      let moveAng = nd > 16 ? Math.atan2(navY - m.y, navX - m.x) : m.aimAngle;
      if (m.aiDetourTimer > 0) {
        moveAng = m.aiDetourAng;
      } else if (visibleEnemy && visDist < 460) {
        // In Payload mode, stay focused on reaching the escort ring before circle-strafing!
        const holdObjective = this.mode === 'payload' && gd > 100;
        if (!holdObjective && (gd < 240 || ai.t >= 0.45)) {
          const flankOffset = Math.PI * (0.34 + ai.flankStrafe * 0.24) * m.aiStrafeDir;
          const strafeAng = Math.atan2(visibleEnemy.y - m.y, visibleEnemy.x - m.x) + flankOffset;
          if (!pointHitsWall(m.x + Math.cos(strafeAng) * 56, m.y + Math.sin(strafeAng) * 56, def.radius + 3, this.map)) {
            moveAng = strafeAng;
          }
        }
      }

      // Experienced AI (Gold III+) steers away from active Lava/Cryo/EMP Map Hazards!
      if (ai.avoidHazards && this.map.hazards) {
        for (const h of this.map.hazards) {
          const cycle = (this.elapsed + (h.phase || 0)) % (h.period || 10);
          if (cycle >= (h.period || 10) - 4.8 && Math.hypot(m.x - h.x, m.y - h.y) < h.r + 58) {
            moveAng = Math.atan2(m.y - h.y, m.x - h.x);
            break;
          }
        }
      }

      // Multi-ray local obstacle bumper fallback (smoothly slides past tight wall corners without oscillating!)
      const probeDist = 42;
      if (pointHitsWall(m.x + Math.cos(moveAng) * probeDist, m.y + Math.sin(moveAng) * probeDist, def.radius + 2, this.map)) {
        const offsets = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8, 2.35, -2.35];
        let picked = false;
        for (const off of offsets) {
          const testA = moveAng + off * (m.aiStrafeDir || 1);
          if (!pointHitsWall(m.x + Math.cos(testA) * probeDist, m.y + Math.sin(testA) * probeDist, def.radius + 2, this.map)) {
            moveAng = testA;
            picked = true;
            break;
          }
        }
        if (!picked) moveAng += Math.PI;
      }

      const spd = def.speed * ai.moveMul * (m.overdriveTimer > 0 ? 1.55 : m.phaseTimer > 0 ? 1.45 : m.stealthTimer > 0 ? 1.35 : 1.0) * (m.slowTimer > 0 ? 0.55 : 1.0);
      if (gd > 26 || visibleEnemy) {
        m.vx = lerp(m.vx, Math.cos(moveAng) * spd, clamp(dt * 8, 0, 1));
        m.vy = lerp(m.vy, Math.sin(moveAng) * spd, clamp(dt * 8, 0, 1));
        m.legAngle += angleDiff(m.legAngle, moveAng) * clamp(dt * 9, 0, 1);
      } else {
        m.vx *= Math.exp(-8 * dt); m.vy *= Math.exp(-8 * dt);
      }

      const bossTarget = ((this.mode === 'boss_raid' || this.mode === 'survival') && m.team === 'blue' && this.boss && this.boss.alive && Math.hypot(this.boss.x - m.x, this.boss.y - m.y) < 920) ? this.boss : null;
      const enemySafe = this.mode === 'heist' ? this.safes.find((sf) => sf.team !== m.team && sf.hp > 0 && Math.hypot(sf.x - m.x, sf.y - m.y) < 720 && hasLineOfSight(m.x, m.y, sf.x, sf.y, this.map)) : null;
      const nearCrate = (m.aiNearCrate && this.powerCrates.includes(m.aiNearCrate)) ? m.aiNearCrate : null;
      const target = bossTarget || visibleEnemy || enemySafe || nearCrate || ((WEAPON_DEFS[m.leftWeapon].overWalls || WEAPON_DEFS[m.rightWeapon].overWalls) && nearestDist < 880 ? nearestEnemy : null);
      if (target) {
        // Predictive target leading scales with Rank (Bronze aims straight with jitter; Diamond/Unreal leads moving Mechs!)
        const distT = Math.hypot(target.x - m.x, target.y - m.y);
        const wRef = WEAPON_DEFS[m.leftWeapon] || WEAPON_DEFS.autocannon;
        const leadT = ai.leadFactor * clamp(distT / Math.max(400, wRef.projSpeed || 900), 0, 0.75);
        const aimX = target.x + (target.vx || 0) * leadT;
        const aimY = target.y + (target.vy || 0) * leadT;
        const wantA = Math.atan2(aimY - m.y, aimX - m.x) + (m.aiAimErr || 0);
        m.aimAngle += angleDiff(m.aimAngle, wantA) * clamp(dt * ai.turnRate, 0, 1);
        const fireCone = lerp(0.46, 0.24, ai.t);
        if (Math.abs(angleDiff(m.aimAngle, wantA)) < fireCone) {
          if (bossTarget || visibleEnemy || enemySafe || nearCrate || WEAPON_DEFS[m.leftWeapon].overWalls) this.fireArm(m, 'left', target);
          if (bossTarget || visibleEnemy || enemySafe || nearCrate || WEAPON_DEFS[m.rightWeapon].overWalls) this.fireArm(m, 'right', target);
        }
        if (m.abilityCd <= 0 && Math.random() < ai.abilityChance * dt * 3.5) {
          const k = def.abilityKey;
          if ((k === 'shield' || k === 'dome' || k === 'blastshield' || k === 'arcbarricade' || k === 'novabulwark' || k === 'barrier' || k === 'reflectwall' || k === 'overdrive' || k === 'predator' || k === 'valorsurge' || k === 'overcharge' || k === 'tacdome' || k === 'fortress' || k === 'mark' || k === 'ionpod' || k === 'quadcannon' || k === 'barrage' || k === 'apex_siege' || k === 'daze' || k === 'jammer' || k === 'siphon' || k === 'holo_burst') && visDist < 720) this.triggerAbility(m);
          else if ((k === 'heal' || k === 'heal_shield' || k === 'reanimate') && m.hp < m.maxHp * 0.76) this.triggerAbility(m);
          else if ((k === 'dash' || k === 'stormdash' || k === 'dash_armor' || k === 'shockram' || k === 'talondash') && visibleEnemy && visDist < 420) this.triggerAbility(m);
          else if ((k === 'emp' || k === 'shock' || k === 'arcnova' || k === 'caustic' || k === 'flash' || k === 'vortex') && nearestDist < 310) this.triggerAbility(m);
          else if (k === 'mines' && nearestDist < 420) this.triggerAbility(m);
          else if ((k === 'jump' || k === 'skystrike' || k === 'skyjump' || k === 'stealth' || k === 'phase' || k === 'warp' || k === 'blinkstrike') && nearestDist < 520) this.triggerAbility(m);
        }
      } else {
        m.aimAngle += angleDiff(m.aimAngle, moveAng) * clamp(dt * 6, 0, 1);
      }
    }

    // ---- Main Simulation Step ----
    update(dt) {
      this.elapsed += dt;
      this.camShake = Math.max(0, this.camShake - dt * 28);

      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) {
          const el = document.getElementById('bannerBox');
          if (el) el.style.opacity = '0';
        }
      }
      if (this.streakTimer > 0) {
        this.streakTimer -= dt;
        if (this.streakTimer <= 0) this.playerStreak = 0;
      }

      if (this.screen !== 'arena' || this.matchOver) return;

      // Pre-match 3-2-1 countdown: keep arena rendered & camera locked, freeze combat until GO!
      if (this.countdownTimer > 0) {
        const curNum = Math.ceil(this.countdownTimer);
        if (curNum > 0 && curNum !== this.lastCountdownNum) {
          this.lastCountdownNum = curNum;
          this.audio.countdown(curNum);
        }
        this.countdownTimer = Math.max(0, this.countdownTimer - dt);
        this.mouse.left = false;
        this.mouse.right = false;
        if (this.player) {
          this.cam.x = lerp(this.cam.x, this.player.x, clamp(dt * 10, 0, 1));
          this.cam.y = lerp(this.cam.y, this.player.y, clamp(dt * 10, 0, 1));
          this.mouse.wx = this.cam.x + (this.mouse.x - this.viewW * 0.5) / this.cam.zoom;
          this.mouse.wy = this.cam.y + (this.mouse.y - this.viewH * 0.5) / this.cam.zoom;
          this.player.aimAngle = Math.atan2(this.mouse.wy - this.player.y, this.mouse.wx - this.player.x);
        }
        if (this.countdownTimer <= 0) {
          this.lastCountdownNum = 0;
          this.countdownGoTimer = 0.85;
          this.camShake = 4.5;
          this.audio.countdown(0);
        }
        return;
      }
      if (this.countdownGoTimer > 0) {
        this.countdownGoTimer = Math.max(0, this.countdownGoTimer - dt);
      }
      this.matchElapsed = (this.matchElapsed || 0) + dt;

      if (this.mode !== 'testrange' && this.mode !== 'survival') {
        this.matchTime = Math.max(0, this.matchTime - dt);
        if (this.matchTime <= 0) {
          let blueWon = true;
          if (this.mode === 'control') blueWon = this.blueScore >= this.redScore;
          else if (this.mode === 'tdm') blueWon = this.blueKills >= this.redKills;
          else if (this.mode === 'gemgrab') blueWon = this.getTeamGems('blue') >= this.getTeamGems('red');
          else if (this.mode === 'heist') blueWon = (this.safes[0]?.hp || 0) >= (this.safes[1]?.hp || 0);
          else if (this.mode === 'boss_raid') blueWon = !(this.boss && this.boss.alive);
          else if (this.mode === 'payload') blueWon = !!(this.payload && this.payload.progress >= 1);
          else if (this.mode === 'showdown') {
            this.showdownPlace = this.player.alive ? 1 : this.mechs.filter((m) => m.alive).length + 1;
            blueWon = this.showdownPlace <= 4;
          } else if (this.mode === 'duo_showdown') {
            const blueAlive = !!this.getDuoBlueMate(null);
            this.showdownPlace = blueAlive ? 1 : new Set(this.mechs.filter((m) => m.alive).map((m) => m.team)).size + 1;
            blueWon = this.showdownPlace <= 2;
          }
          this.finishMatch(blueWon ? 'blue' : 'red');
          return;
        }
      }

      this.mouse.wx = this.cam.x + (this.mouse.x - this.viewW * 0.5) / this.cam.zoom;
      this.mouse.wy = this.cam.y + (this.mouse.y - this.viewH * 0.5) / this.cam.zoom;

      for (const m of this.mechs) {
        const def = MECH_DEFS[m.mechId];
        m.hitFlash = Math.max(0, m.hitFlash - dt);
        m.leftCd = Math.max(0, m.leftCd - dt);
        m.rightCd = Math.max(0, m.rightCd - dt);
        m.leftRecoil = Math.max(0, m.leftRecoil - dt * 7);
        m.rightRecoil = Math.max(0, m.rightRecoil - dt * 7);
        m.abilityCd = Math.max(0, m.abilityCd - dt);
        m.overdriveTimer = Math.max(0, m.overdriveTimer - dt);
        m.predatorTimer = Math.max(0, m.predatorTimer - dt);
        m.stealthTimer = Math.max(0, m.stealthTimer - dt);
        m.phaseTimer = Math.max(0, m.phaseTimer - dt);
        m.healAuraTimer = Math.max(0, m.healAuraTimer - dt);
        m.overchargeTimer = Math.max(0, m.overchargeTimer - dt);
        m.markedTimer = Math.max(0, m.markedTimer - dt);
        m.stunTimer = m.phaseTimer > 0 ? 0 : Math.max(0, m.stunTimer - dt);
        m.slowTimer = m.phaseTimer > 0 ? 0 : Math.max(0, m.slowTimer - dt);
        m.overheatTimer = Math.max(0, m.overheatTimer - dt);

        // Passive Nano-Regen & Slow-Immune Chassis Traits + Repair Field!
        if (m.alive) {
          if (m.talonCritTimer > 0) m.talonCritTimer = Math.max(0, m.talonCritTimer - dt);
          if (def.traitKey === 'regen') m.hp = Math.min(m.maxHp, m.hp + def.traitVal * dt);
          else if (def.traitKey === 'apexCore') m.hp = Math.min(m.maxHp, m.hp + 10 * dt);
          if (def.traitKey === 'slowImmune' && m.slowTimer > 0) m.slowTimer = 0;
        }
        if (m.alive && m.healAuraTimer > 0) {
          for (const ally of this.mechs) {
            if (ally.alive && ally.team === m.team && Math.hypot(ally.x - m.x, ally.y - m.y) < 215) {
              ally.hp = Math.min(ally.maxHp, ally.hp + 38 * dt);
            }
          }
        }

        if (m.shieldTimer > 0) {
          m.shieldTimer -= dt;
          if (m.shieldTimer <= 0) { m.shieldHp = 0; m.shieldFullDome = false; m.shieldBlast = false; m.shieldArcReflect = false; }
        }
        if (m.leftReload > 0) { m.leftReload -= dt; if (m.leftReload <= 0) m.leftAmmo = this.getMagSize(m, WEAPON_DEFS[m.leftWeapon]); }
        if (m.rightReload > 0) { m.rightReload -= dt; if (m.rightReload <= 0) m.rightAmmo = this.getMagSize(m, WEAPON_DEFS[m.rightWeapon]); }

        if (!m.alive) {
          if (this.mode === 'showdown') continue; // Solo Showdown: No Respawns!
          if (this.mode === 'survival' && m.team === 'red') continue; // Survival Wave enemies don't respawn mid-wave!
          if (this.mode === 'duo_showdown') {
            const mate = m.team === 'blue'
              ? this.getDuoBlueMate(m)
              : this.mechs.find((mm) => mm.alive && mm.team === m.team);
            if (!mate || m.respawnTimer > 900) continue; // Duo eliminated!
            m.respawnTimer -= dt;
            if (m.respawnTimer <= 0) {
              this.respawnMech(m, m.isPlayer ? this.activeDeckSlot : null);
              // Drop right next to your surviving Duo Partner with a brief 2s spawn shield!
              m.x = clamp(mate.x + (Math.random() - 0.5) * 64, 70, this.map.width - 70);
              m.y = clamp(mate.y + (Math.random() - 0.5) * 64, 70, this.map.height - 70);
              resolveCircleWalls(m, MECH_DEFS[m.mechId].radius, this.map);
              m.powerCubes = mate.powerCubes || 0;
              const bonusHp = Math.round(MECH_DEFS[m.mechId].hp * 0.14 * m.powerCubes);
              m.maxHp += bonusHp; m.hp = m.maxHp;
              m.shieldHp = 220; m.shieldTimer = 2.2; m.shieldFullDome = true;
              this.spawnBurst(m.x, m.y, '#2dd4bf', 18);
              if (m.isPlayer) this.showBanner('DUO RESPAWNED ON PARTNER!', '#2dd4bf', 1.6);
            }
            continue;
          }
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) this.respawnMech(m, m.isPlayer ? this.activeDeckSlot : null);
          continue;
        }

        if (m.stunTimer > 0) {
          m.vx *= Math.exp(-10 * dt); m.vy *= Math.exp(-10 * dt);
        } else if (m.jumpTimer > 0) {
          const hasNitro = !!(m.isPlayer && this.hasMicro('jumpjet_nitro'));
          m.jumpTimer -= dt;
          m.x = clamp(m.x + m.jumpVx * dt, 52, this.map.width - 52);
          m.y = clamp(m.y + m.jumpVy * dt, 52, this.map.height - 52);
          if (this.gfxMode !== 'eco' && Math.random() < (hasNitro ? 0.80 : 0.45)) {
            const trCol = hasNitro ? (Math.random() < 0.5 ? '#fde047' : '#38f2ff') : (m.mechId === 'lacewing' ? '#e879f9' : '#38f2ff');
            this.particles.push({
              x: m.x + (Math.random() - 0.5) * 14, y: m.y + (Math.random() - 0.5) * 14,
              vx: -m.jumpVx * 0.14, vy: -m.jumpVy * 0.14,
              life: 0.30, maxLife: 0.30, color: trCol, size: hasNitro ? 4.8 : 3.4,
            });
          }
          if (m.jumpTimer <= 0) {
            resolveCircleWalls(m, def.radius, this.map);
            const slamCol = hasNitro ? '#fde047' : m.mechId === 'lacewing' ? '#e879f9' : '#38f2ff';
            this.spawnBurst(m.x, m.y, slamCol, hasNitro ? 30 : 20);
            const slamRad = hasNitro ? 190 : 135;
            const slamDmg = Math.round((m.jumpSkyStrike ? 125 : 68) * (hasNitro ? 1.35 : 1.0));
            this.shockwaves.push({ x: m.x, y: m.y, r: 14, maxR: slamRad, color: slamCol, life: 0.36, maxLife: 0.36 });
            this.abilityFx.push({ type: 'launchring', x: m.x, y: m.y, maxR: slamRad * 0.85, color: slamCol, life: 0.32, maxLife: 0.32 });
            for (const en of this.mechs) {
              if (en.alive && en.team !== m.team && Math.hypot(en.x - m.x, en.y - m.y) < slamRad) {
                this.applyDamage(en, slamDmg, m, hasNitro ? 'NITRO SLAM' : 'SLAM');
                if (m.jumpSkyStrike || hasNitro) en.slowTimer = Math.max(en.slowTimer, 3.0);
              }
            }
          }
          continue;
        } else if (m.dashTimer > 0) {
          const hasAfterburner = !!(m.isPlayer && this.hasMicro('dash_afterburner'));
          m.dashTimer -= dt;
          m.x += m.dashVx * dt; m.y += m.dashVy * dt;
          resolveCircleWalls(m, def.radius, this.map);
          if (this.gfxMode !== 'eco' && Math.random() < 0.72) {
            this.abilityFx.push({
              type: 'afterimage', x: m.x, y: m.y, angle: Math.atan2(m.dashVy, m.dashVx),
              maxR: def.radius + 8, color: hasAfterburner ? '#fb923c' : m.dashStorm ? '#22d3ee' : '#fde047',
              life: 0.24, maxLife: 0.24,
            });
          }
          for (const en of this.mechs) {
            if (!en.alive || en.team === m.team || (m.dashHitIds && m.dashHitIds.has(en.id))) continue;
            if (Math.hypot(en.x - m.x, en.y - m.y) < def.radius + MECH_DEFS[en.mechId].radius + 16) {
              if (m.dashHitIds) m.dashHitIds.add(en.id);
              this.applyDamage(en, hasAfterburner ? 225 : 155, m, hasAfterburner ? 'NITRO DASH' : 'DASH');
              const kb = m.dashShockRam ? 0.98 : hasAfterburner ? 0.65 : 0.45;
              en.vx += m.dashVx * kb; en.vy += m.dashVy * kb;
              this.spawnBurst(en.x, en.y, hasAfterburner ? '#fb923c' : '#fde047', hasAfterburner ? 24 : 16);
              if (hasAfterburner) this.shockwaves.push({ x: en.x, y: en.y, r: 12, maxR: 125, color: '#fb923c', life: 0.30, maxLife: 0.30 });
            }
          }
          if (m.dashTimer <= 0 && m.dashStorm) {
            m.stealthTimer = 2.8 * (m.isPlayer && this.hasMicro('stealth_capacitor') ? 1.40 : 1.0);
            this.triggerRadialEMP(m, 230, 50, 2.5);
          }
          continue;
        } else if (m.isPlayer) {
          const up = !!(this.keys['w'] || this.keys['arrowup']);
          const down = !!(this.keys['s'] || this.keys['arrowdown']);
          const left = !!(this.keys['a'] || this.keys['arrowleft']);
          const right = !!(this.keys['d'] || this.keys['arrowright']);
          let mx = (right ? 1 : 0) - (left ? 1 : 0);
          let my = (down ? 1 : 0) - (up ? 1 : 0);
          const ml = Math.hypot(mx, my);
          const servoMul = this.hasMicro('turbo_servos') ? 1.18 : 1.0;
          const pB = this.getPlayerPilot().bonuses || {};
          const pilotSpdMul = (def.hover && pB.hoverSpeedMul) ? pB.hoverSpeedMul : (pB.speedMul || 1.0);
          const stealthSpdMul = this.hasMicro('stealth_capacitor') ? 1.50 : 1.35;
          const slowMul = m.slowTimer > 0 ? (this.hasMicro('turbo_servos') ? 0.78 : 0.55) : 1.0;
          const traitSpdMul = (def.traitKey === 'spdMul') ? def.traitVal : 1.0;
          const spd = def.speed * servoMul * pilotSpdMul * traitSpdMul * (m.overdriveTimer > 0 ? 1.55 : m.phaseTimer > 0 ? 1.45 : m.stealthTimer > 0 ? stealthSpdMul : 1.0) * slowMul;
          if (ml > 0) {
            mx /= ml; my /= ml;
            m.vx = lerp(m.vx, mx * spd, clamp(dt * 12, 0, 1));
            m.vy = lerp(m.vy, my * spd, clamp(dt * 12, 0, 1));
            const wantLegA = Math.atan2(my, mx);
            m.legAngle += angleDiff(m.legAngle, wantLegA) * clamp(dt * 11, 0, 1);
          } else {
            m.vx *= Math.exp(-10 * dt); m.vy *= Math.exp(-10 * dt);
          }
          m.aimAngle = Math.atan2(this.mouse.wy - m.y, this.mouse.wx - m.x);

          if (this.mouse.left) {
            this.fireArm(m, 'left');
            if (this.linkedFire) this.fireArm(m, 'right');
          }
          if (this.mouse.right) this.fireArm(m, 'right');
        } else {
          this.updateBotAI(m, dt);
        }

        m.x += m.vx * dt; m.y += m.vy * dt;
        resolveCircleWalls(m, def.radius, this.map);
        const moveSpd = Math.hypot(m.vx, m.vy);
        if (moveSpd > 20) {
          const prevStepIdx = Math.floor(((m.walkPhase || 0) + 0.16 * Math.PI) / Math.PI);
          m.walkPhase += dt * moveSpd * (def.legs === 2 ? 0.036 : 0.030);
          const curStepIdx = Math.floor((m.walkPhase + 0.16 * Math.PI) / Math.PI);
          if (m.isPlayer) {
            if (def.hover) {
              this.hoverAudioCd = Math.max(0, (this.hoverAudioCd || 0) - dt);
              if (this.hoverAudioCd <= 0) {
                this.hoverAudioCd = 0.46;
                this.audio.footstep('hover');
              }
            } else if (curStepIdx !== prevStepIdx) {
              const wt = (def.legs || 2) >= 6 ? 'heavy' : (def.legs || 2) >= 4 ? 'medium' : 'light';
              this.audio.footstep(wt);
            }
          }
          if (this.gfxMode !== 'eco') {
            if (def.hover) {
              if (Math.random() < 0.22) {
                this.footprints.push({ x: m.x, y: m.y, angle: m.aimAngle, life: 0.9, maxLife: 0.9, hover: true, color: m.team === 'blue' ? def.trim : '#f87171', r: def.radius * 0.72 });
              }
            } else if (curStepIdx !== prevStepIdx) {
              // Stamp armored boot footprint + subtle footfall dust puff right when the Mech's forward foot plants!
              const side = (curStepIdx % 2 === 0) ? 1 : -1;
              const lat = (def.legs || 2) >= 4 ? 17 : 13;
              const fwd = (def.legs || 2) === 2 ? 12 : 8;
              const fx = m.x + Math.cos(m.legAngle) * fwd - Math.sin(m.legAngle) * lat * side;
              const fy = m.y + Math.sin(m.legAngle) * fwd + Math.cos(m.legAngle) * lat * side;
              this.footprints.push({ x: fx, y: fy, angle: m.legAngle, life: 5.5, maxLife: 5.5, hover: false });
              this.smoke.push({
                x: fx, y: fy,
                vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18,
                life: 0.34, maxLife: 0.34, size: (def.legs || 2) >= 6 ? 7.5 : 5.2, dark: 92,
              });
            }
            if (this.footprints.length > 90) this.footprints.shift();
          }
        }
        // Damaged Mechs (< 38% HP) trail dark battlefield smoke!
        if (m.hp < m.maxHp * 0.38 && Math.random() < 0.14) {
          this.spawnSmoke(m.x, m.y, 1, 8, 22);
        }
      }

      // Tick Hit-Marker, Off-Screen Damage Arcs & Explosive Barrels (Chain Fuse + Respawns!)
      if (this.hitMarker && this.hitMarker.timer > 0) {
        this.hitMarker.timer = Math.max(0, this.hitMarker.timer - dt);
      }
      if (this.damageArcs && this.damageArcs.length) {
        for (let i = this.damageArcs.length - 1; i >= 0; i--) {
          this.damageArcs[i].life -= dt;
          if (this.damageArcs[i].life <= 0) this.damageArcs.splice(i, 1);
        }
      }
      for (const brl of (this.barrels || [])) {
        if (brl.alive) {
          if (brl.fuseTimer > 0) {
            brl.fuseTimer -= dt;
            if (brl.fuseTimer <= 0) this.detonateBarrel(brl, brl.lastAttacker);
          }
        } else {
          brl.respawnTimer -= dt;
          if (brl.respawnTimer <= 0) {
            brl.alive = true;
            brl.hp = brl.maxHp;
            brl.fuseTimer = 0;
            brl.lastAttacker = null;
            this.spawnBurst(brl.x, brl.y, '#fbbf24', 8);
          }
        }
      }

      // Dynamic Themed Map Hazards (Lava Vents / Cryo Mist / EMP Coils!)
      for (const h of (this.map.hazards || [])) {
        const cycle = (this.elapsed + (h.phase || 0)) % (h.period || 10);
        const active = cycle >= (h.period || 10) - 3.2;
        if (!active) continue;
        for (const m of this.mechs) {
          if (!m.alive || m.jumpTimer > 0 || m.phaseTimer > 0) continue;
          if (Math.hypot(m.x - h.x, m.y - h.y) <= h.r) {
            if (h.kind === 'lava') {
              m.overheatTimer = Math.max(m.overheatTimer, 1.4);
              this.applyDamage(m, 34 * dt, null, 'LAVA');
            } else if (h.kind === 'cryo') {
              m.slowTimer = Math.max(m.slowTimer, 1.8);
              this.applyDamage(m, 9 * dt, null, 'CRYO');
            } else if (h.kind === 'emp') {
              m.shieldHp = Math.max(0, m.shieldHp - 95 * dt);
              if ((m.hazardEmpCd || 0) <= 0) {
                m.hazardEmpCd = 3.5;
                m.stunTimer = Math.max(m.stunTimer, 0.85);
                if (m.isPlayer) this.addFloatText(m.x, m.y - 26, 'EMP HAZARD!', '#c084fc', 13);
              }
            }
          }
        }
      }
      for (const m of this.mechs) {
        if (m.hazardEmpCd > 0) m.hazardEmpCd = Math.max(0, m.hazardEmpCd - dt);
      }

      // Raid Boss / Survival Mini-Boss AI & Multi-Phase Attacks!
      if ((this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive) {
        this.updateBossTitan(dt);
      }

      // Endless Survival Wave Spawner & Intermission Progression!
      if (this.mode === 'survival') {
        const redAlive = this.mechs.some((mm) => mm.alive && mm.team === 'red') || (this.boss && this.boss.alive);
        if (!redAlive) {
          if (this.survivalNextWaveTimer <= 0) {
            this.survivalNextWaveTimer = 2.4;
            const cleared = this.survivalWave;
            const isBossW = cleared % 5 === 0;
            const wavePt = this.scaleRewardPt(isBossW ? 65 : 20);
            this.platinum += wavePt;
            this.roundPtEarned += wavePt;
            if (isBossW) this.freeCrates.bronze = (this.freeCrates.bronze || 0) + 1;
            if (cleared > this.bestSurvivalWave) this.bestSurvivalWave = cleared;
            this.saveProfile();
            this.audio.capture();
            for (const bm of this.mechs) {
              if (bm.alive && bm.team === 'blue') bm.hp = Math.min(bm.maxHp, bm.hp + Math.round(bm.maxHp * 0.42));
            }
            this.showBanner(`WAVE ${cleared} CLEARED! +${wavePt} PC${isBossW ? ' + FREE CRATE!' : ''} — WAVE ${cleared + 1} INCOMING!`, '#4ade80', 2.2);
          } else {
            this.survivalNextWaveTimer -= dt;
            if (this.survivalNextWaveTimer <= 0) {
              this.survivalWave++;
              this.spawnSurvivalWave(this.survivalWave, false);
            }
          }
        }
      }

      // Payload Hover-Convoy Mode Simulation!
      if (this.mode === 'payload' && this.payload) {
        const pl = this.payload;
        let bIn = 0, rIn = 0;
        for (const m of this.mechs) {
          if (!m.alive || m.jumpTimer > 0) continue;
          if (Math.hypot(m.x - pl.x, m.y - pl.y) <= pl.r) {
            if (m.team === 'blue') {
              bIn++;
              m.hp = Math.min(m.maxHp, m.hp + 10 * dt);
            } else rIn++;
          }
        }
        if (this.remoteMechs) {
          for (const rm of this.remoteMechs.values()) {
            if (!rm.alive || rm.jumpTimer > 0) continue;
            if (Math.hypot(rm.x - pl.x, rm.y - pl.y) <= pl.r) {
              if (rm.team === 'blue') bIn++; else rIn++;
            }
          }
        }
        if (bIn > 0 && rIn === 0) {
          pl.status = 'pushing';
          pl.dist = Math.min(pl.totalLen, pl.dist + (54 + (bIn - 1) * 18) * dt);
        } else if (bIn > 0 && rIn > 0) {
          pl.status = 'contested';
        } else if (rIn > 0 && bIn === 0) {
          pl.status = 'reversing';
          pl.dist = Math.max(0, pl.dist - 28 * dt);
        } else {
          pl.status = 'idle';
        }
        pl.progress = clamp(pl.dist / Math.max(1, pl.totalLen), 0, 1);
        // Position Hover-Convoy smoothly along its multi-waypoint guide track
        let rem = pl.dist;
        for (let si = 0; si < pl.segLens.length; si++) {
          const sl = pl.segLens[si];
          if (rem <= sl || si === pl.segLens.length - 1) {
            const t = clamp(rem / Math.max(1, sl), 0, 1);
            const p0 = pl.waypoints[si], p1 = pl.waypoints[si + 1];
            pl.x = lerp(p0.x, p1.x, t);
            pl.y = lerp(p0.y, p1.y, t);
            pl.angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
            break;
          }
          rem -= sl;
        }
        if (pl.progress >= 1) {
          this.audio.capture();
          this.showBanner('HOVER-CONVOY EXTRACTED — MISSION VICTORY!', '#4ade80', 2.8);
          this.finishMatch('blue');
          return;
        }
      }

      // Soft mech-to-mech separation
      for (let i = 0; i < this.mechs.length; i++) {
        const a = this.mechs[i];
        if (!a.alive || a.jumpTimer > 0) continue;
        const ra = MECH_DEFS[a.mechId].radius;
        for (let j = i + 1; j < this.mechs.length; j++) {
          const b = this.mechs[j];
          if (!b.alive || b.jumpTimer > 0) continue;
          const rb = MECH_DEFS[b.mechId].radius;
          const dx = b.x - a.x, dy = b.y - a.y, minD = ra + rb, d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.01) {
            const d = Math.sqrt(d2), push = (minD - d) * 0.5;
            a.x -= (dx / d) * push; a.y -= (dy / d) * push;
            b.x += (dx / d) * push; b.y += (dy / d) * push;
          }
        }
      }

      // Lock-On Reticle for Javelin / Cryo Jav / Disc Launcher / Rocket Mortar!
      const lw = WEAPON_DEFS[this.player.leftWeapon], rw = WEAPON_DEFS[this.player.rightWeapon];
      const hasLockW = this.player.alive && (lw.homing || rw.homing);
      if (hasLockW) {
        const maxRng = Math.max(lw.homing ? lw.range : 0, rw.homing ? rw.range : 0);
        let best = null, bestD = 240;
        for (const en of this.mechs) {
          if (!en.alive || en.team === 'blue' || en.stealthTimer > 0) continue;
          if (Math.hypot(en.x - this.player.x, en.y - this.player.y) > maxRng) continue;
          const md = Math.hypot(en.x - this.mouse.wx, en.y - this.mouse.wy);
          if (md < bestD) { bestD = md; best = en; }
        }
        if (best && best === this.lockTarget) this.lockPct = Math.min(1, this.lockPct + dt * 2.5);
        else { this.lockTarget = best; this.lockPct = best ? 0.25 : 0; }
      } else {
        this.lockTarget = null; this.lockPct = 0;
      }

      // Update Aegis Tactical Domes
      for (let i = this.domes.length - 1; i >= 0; i--) {
        this.domes[i].life -= dt;
        if (this.domes[i].life <= 0) this.domes.splice(i, 1);
      }

      // Update Stasis Barriers
      for (let i = this.barriers.length - 1; i >= 0; i--) {
        const bar = this.barriers[i];
        bar.life -= dt;
        if (bar.life <= 0) { this.barriers.splice(i, 1); continue; }
        const hx = Math.cos(bar.angle) * bar.width * 0.5;
        const hy = Math.sin(bar.angle) * bar.width * 0.5;
        for (const m of this.mechs) {
          if (!m.alive || m.team === bar.team) continue;
          if (segIntersect(m.x - 18, m.y - 18, m.x + 18, m.y + 18, bar.x - hx, bar.y - hy, bar.x + hx, bar.y + hy)) m.slowTimer = 1.2;
        }
      }

      // Update Cheetah Proximity Mines
      for (let i = this.mines.length - 1; i >= 0; i--) {
        const mn = this.mines[i];
        mn.life -= dt;
        if (mn.life <= 0) { this.mines.splice(i, 1); continue; }
        let boom = false;
        for (const m of this.mechs) {
          if (!m.alive || m.team === mn.team) continue;
          if (Math.hypot(m.x - mn.x, m.y - mn.y) < 52) { boom = true; break; }
        }
        if (boom) {
          const shrap = !!(mn.owner && mn.owner.isPlayer && this.hasMicro('blast_shrapnel'));
          const mRad = shrap ? 152 : 110;
          const mDmg = shrap ? 150 : 130;
          this.audio.explosion();
          this.spawnBurst(mn.x, mn.y, '#fde047', shrap ? 28 : 20);
          if (shrap) this.shockwaves.push({ x: mn.x, y: mn.y, r: 12, maxR: mRad, color: '#fde047', life: 0.30, maxLife: 0.30 });
          for (const m of this.mechs) {
            if (m.alive && m.team !== mn.team && Math.hypot(m.x - mn.x, m.y - mn.y) < mRad) {
              this.applyDamage(m, mDmg, mn.owner, 'MINE');
            }
          }
          this.mines.splice(i, 1);
        }
      }

      // Update Control Point Beacons (A / B / C) + Live Capture Platinum Coins!
      if (this.mode === 'control') {
        let blueOwned = 0, redOwned = 0;
        for (const b of this.beacons) {
          let bCount = 0, rCount = 0;
          for (const m of this.mechs) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - b.x, m.y - b.y) <= b.r) {
              if (m.team === 'blue') {
                bCount++;
                if (m.isPlayer && b.owner !== 'blue') b.playerHelpedTime = this.elapsed;
              } else {
                rCount++;
              }
            }
          }
          if (this.remoteMechs) {
            for (const rm of this.remoteMechs.values()) {
              if (!rm.alive) continue;
              if (Math.hypot(rm.x - b.x, rm.y - b.y) <= b.r) {
                if (rm.team === 'blue') bCount++; else rCount++;
              }
            }
          }
          const prevOwner = b.owner;
          const playerCapping = this.player.alive && Math.hypot(this.player.x - b.x, this.player.y - b.y) <= b.r;
          const capBoost = (playerCapping && this.hasMicro('drone_command')) ? 1.35 : 1.0;
          if (bCount > rCount) {
            b.progress = clamp(b.progress + dt * (0.20 + (bCount - 1) * 0.09) * capBoost, -1, 1);
            if (b.progress >= 1) b.owner = 'blue';
            else if (b.progress > 0 && b.owner === 'red') b.owner = 'neutral';
          } else if (rCount > bCount) {
            b.progress = clamp(b.progress - dt * (0.20 + (rCount - 1) * 0.09), -1, 1);
            if (b.progress <= -1) b.owner = 'red';
            else if (b.progress < 0 && b.owner === 'blue') b.owner = 'neutral';
          }
          if (b.owner !== prevOwner && b.owner !== 'neutral') {
            if (b.owner === 'blue') {
              let capNote = '';
              const playerInPost = this.player.alive && Math.hypot(this.player.x - b.x, this.player.y - b.y) <= b.r + 30;
              const playerHelped = b.playerHelpedTime >= 0 && (this.elapsed - b.playerHelpedTime) <= 10.0;
              if (playerInPost || playerHelped) {
                const capPt = this.scaleRewardPt(CFG.CAPTURE_PLATINUM || 5);
                this.playerCaptures++;
                this.missionStats.captures = (this.missionStats.captures || 0) + 1;
                this.platinum += capPt;
                this.roundPtEarned += capPt;
                this.saveProfile();
                this.audio.coin();
                this.addFloatText(b.x, b.y - 26, `POST CAPTURED +${capPt} PC`, '#38f2ff', 15);
                capNote = ` (+${capPt} PC!)`;
              }
              b.playerHelpedTime = -99;
              this.audio.capture();
              this.showBanner(`POST ${b.id} CAPTURED!${capNote}`, '#38f2ff', 1.8);
            } else {
              b.playerHelpedTime = -99;
              this.showBanner(`POST ${b.id} LOST TO RED SQUAD!`, '#f87171', 1.6);
            }
          }
          if (b.owner === 'blue') blueOwned++;
          else if (b.owner === 'red') redOwned++;
        }
        this.blueScore = Math.min(CFG.CONTROL_POINT_TARGET || 100, this.blueScore + blueOwned * dt * 0.42);
        this.redScore = Math.min(CFG.CONTROL_POINT_TARGET || 100, this.redScore + redOwned * dt * 0.42);
        if (this.blueScore >= (CFG.CONTROL_POINT_TARGET || 100)) this.finishMatch('blue');
        else if (this.redScore >= (CFG.CONTROL_POINT_TARGET || 100)) this.finishMatch('red');
      }

      // Mode-Specific Live Objectives: Gem Grab / Solo Showdown / Heist!
      if (this.mode === 'gemgrab') {
        this.gemSpawnTimer -= dt;
        if (this.gemSpawnTimer <= 0 && this.gems.length < 18) {
          this.gemSpawnTimer = 4.2;
          const ga = Math.random() * Math.PI * 2;
          const gr = 42 + Math.random() * 58;
          this.gems.push({
            x: this.map.width * 0.5 + Math.cos(ga) * gr,
            y: this.map.height * 0.5 + Math.sin(ga) * gr,
            phase: Math.random() * 6.28,
          });
          this.spawnBurst(this.map.width * 0.5, this.map.height * 0.5, '#e879f9', 8);
        }
        for (let gi = this.gems.length - 1; gi >= 0; gi--) {
          const gm = this.gems[gi];
          for (const m of this.mechs) {
            if (!m.alive || Math.hypot(m.x - gm.x, m.y - gm.y) > 36) continue;
            m.gems = (m.gems || 0) + 1;
            this.gems.splice(gi, 1);
            if (m.isPlayer) {
              this.audio.coin();
              this.addFloatText(m.x, m.y - 26, '+1 SHARD!', '#e879f9', 15);
            }
            break;
          }
        }
        const bGems = this.getTeamGems('blue');
        const rGems = this.getTeamGems('red');
        const leadTeam = (bGems >= 10 && bGems > rGems) ? 'blue' : (rGems >= 10 && rGems > bGems) ? 'red' : null;
        if (leadTeam) {
          if (this.gemCountTeam !== leadTeam) {
            this.gemCountTeam = leadTeam;
            this.gemCountdown = 15.0;
            this.audio.capture();
            this.showBanner(leadTeam === 'blue' ? 'BLUE HAS 10+ SHARDS — HOLD FOR 15s!' : 'RED HAS 10+ SHARDS — STOP THEM!', leadTeam === 'blue' ? '#e879f9' : '#f87171', 2.4);
          } else {
            this.gemCountdown -= dt;
            if (this.gemCountdown <= 0) {
              this.finishMatch(leadTeam);
              return;
            }
          }
        } else {
          this.gemCountTeam = null;
          this.gemCountdown = 0;
        }
      } else if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
        // Shrink the Toxic Storm Ring smoothly toward center!
        this.stormRadius = Math.max(150, this.stormRadius - dt * 13.5);
        const cx = this.map.width * 0.5, cy = this.map.height * 0.5;
        for (const m of this.mechs) {
          if (!m.alive) continue;
          if (Math.hypot(m.x - cx, m.y - cy) > this.stormRadius) {
            this.applyDamage(m, 42 * dt, null, 'STORM');
          }
        }
        // Pick up Power Cubes (+14% Max HP + +12% Damage! Shared with Duo Partner in Duo Showdown!)
        for (let ci = this.powerCubes.length - 1; ci >= 0; ci--) {
          const pc = this.powerCubes[ci];
          for (const m of this.mechs) {
            if (!m.alive || Math.hypot(m.x - pc.x, m.y - pc.y) > 36) continue;
            const recipients = this.mode === 'duo_showdown'
              ? this.mechs.filter((mm) => mm.alive && mm.team === m.team)
              : [m];
            for (const rec of recipients) {
              rec.powerCubes = (rec.powerCubes || 0) + 1;
              const bonusHp = Math.round(MECH_DEFS[rec.mechId].hp * 0.14);
              rec.maxHp += bonusHp;
              rec.hp = Math.min(rec.maxHp, rec.hp + bonusHp + 45);
              if (rec.isPlayer) {
                this.audio.coin();
                this.addFloatText(rec.x, rec.y - 26, `CORE CELL ⚡${rec.powerCubes}`, '#4ade80', 15);
                if (this.mode === 'duo_showdown' && this.net && this.hasLiveDuoPartner()) {
                  this.net.sendCubeShare({ md: 'duo_showdown' });
                }
              }
            }
            this.powerCubes.splice(ci, 1);
            break;
          }
        }
      }

      // Repair Pads
      for (const pad of this.repairPads) {
        if (pad.cooldown > 0) { pad.cooldown = Math.max(0, pad.cooldown - dt); continue; }
        for (const m of this.mechs) {
          if (m.alive && m.hp < m.maxHp && Math.hypot(m.x - pad.x, m.y - pad.y) < pad.r + 20) {
            m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.45));
            pad.cooldown = 16;
            if (m.isPlayer) { this.audio.capture(); this.addFloatText(m.x, m.y - 26, '+REPAIR!', '#4ade80', 15); }
            this.spawnBurst(pad.x, pad.y, '#4ade80', 14);
            break;
          }
        }
      }

      // Interactive Map Terminals (Drone Uplinks, Overcharge Surge, Shield Relay, Orbital Strike!)
      for (const term of this.terminals) {
        if (term.cooldown > 0) { term.cooldown = Math.max(0, term.cooldown - dt); continue; }
        for (const m of this.mechs) {
          if (!m.alive || Math.hypot(m.x - term.x, m.y - term.y) > term.r + 22) continue;
          if (term.kind === 'drone') {
            const overlord = !!(m.isPlayer && this.hasMicro('drone_command'));
            const maxTeamDrones = overlord ? 3 : 2;
            const teamDrones = this.drones.filter((d) => d.team === m.team);
            if (teamDrones.length >= maxTeamDrones) continue;
            term.cooldown = 22;
            const spawnCount = overlord ? Math.min(2, maxTeamDrones - teamDrones.length) : 1;
            const dHp = overlord ? 145 : 95;
            for (let sc = 0; sc < spawnCount; sc++) {
              this.drones.push({
                id: 'drone_' + Math.random().toString(36).slice(2, 8),
                team: m.team,
                owner: m,
                x: term.x + (sc - (spawnCount - 1) * 0.5) * 26, y: term.y,
                vx: 0, vy: 0,
                hp: dHp, maxHp: dHp,
                radius: 14,
                life: 28,
                fireCd: 0.35,
                fireInterval: overlord ? 0.30 : 0.44,
                aimAngle: m.aimAngle || 0,
                phase: Math.random() * 6.28,
              });
            }
            this.spawnBurst(term.x, term.y, '#38f2ff', 18);
            this.shockwaves.push({ x: term.x, y: term.y, r: 8, maxR: 70, color: '#38f2ff', life: 0.28, maxLife: 0.28 });
            if (m.team === 'blue') {
              this.audio.ability();
              this.addFloatText(term.x, term.y - 26, spawnCount > 1 ? '2× OVERLORD DRONES!' : 'DRONE DEPLOYED!', '#38f2ff', 15);
              if (m.isPlayer) this.showBanner(spawnCount > 1 ? 'DRONE OVERLORD: 2× UPGRADED DRONES CALLED IN!' : 'ALLIED SUPPORT DRONE CALLED IN!', '#38f2ff', 1.7);
            }
          } else if (term.kind === 'overcharge') {
            term.cooldown = 24;
            m.overdriveTimer = Math.max(m.overdriveTimer, 8.5);
            m.overchargeTimer = Math.max(m.overchargeTimer, 8.5);
            this.spawnBurst(term.x, term.y, '#facc15', 18);
            if (m.isPlayer) {
              this.audio.ability();
              this.addFloatText(m.x, m.y - 26, 'POWER SURGE!', '#fde047', 16);
              this.showBanner('OVERCHARGE CORE: +DMG & SPEED SURGE!', '#fde047', 1.6);
            }
          } else if (term.kind === 'shield') {
            term.cooldown = 20;
            m.shieldHp = Math.max(m.shieldHp, 190);
            m.shieldTimer = Math.max(m.shieldTimer, 9.0);
            m.shieldFullDome = true;
            this.spawnBurst(term.x, term.y, '#60a5fa', 18);
            if (m.isPlayer) {
              this.audio.shieldBlock();
              this.addFloatText(m.x, m.y - 26, '+190 OVERSHIELD!', '#60a5fa', 15);
              this.showBanner('SHIELD RELAY: 360° OVERSHIELD ACTIVE!', '#60a5fa', 1.6);
            }
          } else if (term.kind === 'strike') {
            // Find nearest alive enemy Mech to target with a 3-blast Orbital Strike!
            let targetEn = null, bestD = Infinity;
            for (const en of this.mechs) {
              if (!en.alive || en.team === m.team) continue;
              const d = Math.hypot(en.x - m.x, en.y - m.y);
              if (d < bestD) { bestD = d; targetEn = en; }
            }
            if (!targetEn) continue;
            term.cooldown = 26;
            for (let s = 0; s < 3; s++) {
              const ox = (s === 0 ? 0 : (Math.random() - 0.5) * 150);
              const oy = (s === 0 ? 0 : (Math.random() - 0.5) * 150);
              const dly = 1.05 + s * 0.42;
              this.orbitalStrikes.push({
                x: clamp(targetEn.x + ox, 80, this.map.width - 80),
                y: clamp(targetEn.y + oy, 80, this.map.height - 80),
                r: 92,
                delay: dly,
                maxDelay: dly,
                team: m.team,
                owner: m,
              });
            }
            this.spawnBurst(term.x, term.y, '#fb7185', 16);
            if (m.isPlayer) {
              this.audio.emp();
              this.addFloatText(term.x, term.y - 26, 'ORBITAL STRIKE INBOUND!', '#fb7185', 15);
              this.showBanner(`ORBITAL STRIKE TARGETING ${targetEn.callsign}!`, '#fb7185', 1.8);
            }
          }
          break;
        }
      }

      // Update Orbital Strikes
      for (let i = this.orbitalStrikes.length - 1; i >= 0; i--) {
        const st = this.orbitalStrikes[i];
        st.delay -= dt;
        if (st.delay <= 0) {
          this.audio.explosion();
          this.spawnBurst(st.x, st.y, st.team === 'blue' ? '#38f2ff' : '#f97316', 26);
          this.spawnSmoke(st.x, st.y, 6, 15, 62);
          this.shockwaves.push({ x: st.x, y: st.y, r: 12, maxR: st.r + 22, color: '#fde047', life: 0.34, maxLife: 0.34 });
          for (const en of this.mechs) {
            if (en.alive && en.team !== st.team && Math.hypot(en.x - st.x, en.y - st.y) < st.r + 18) {
              this.applyDamage(en, 115, st.owner, 'STRIKE');
            }
          }
          this.orbitalStrikes.splice(i, 1);
        }
      }

      // Update Low-Health Flying Support Drones (Hover over cover, assist squad & shoot enemies!)
      for (let i = this.drones.length - 1; i >= 0; i--) {
        const d = this.drones[i];
        d.life -= dt;
        d.fireCd = Math.max(0, d.fireCd - dt);
        if (d.life <= 0 || d.hp <= 0) {
          this.spawnBurst(d.x, d.y, d.team === 'blue' ? '#38f2ff' : '#fb7185', 14);
          this.drones.splice(i, 1);
          continue;
        }

        // Find nearest alive enemy Mech (or enemy Drone) to engage
        let tgt = null, bestD = 560;
        for (const en of this.mechs) {
          if (!en.alive || en.team === d.team || en.stealthTimer > 0) continue;
          const dist = Math.hypot(en.x - d.x, en.y - d.y);
          if (dist < bestD) { bestD = dist; tgt = en; }
        }
        if (!tgt) {
          for (const od of this.drones) {
            if (od.team === d.team || od.hp <= 0) continue;
            const dist = Math.hypot(od.x - d.x, od.y - d.y);
            if (dist < bestD) { bestD = dist; tgt = od; }
          }
        }

        // Orbit around owner/teammate or strafe near enemy target
        let goalX = d.x, goalY = d.y;
        const anchor = (d.owner && d.owner.alive) ? d.owner : this.mechs.find((mm) => mm.alive && mm.team === d.team);
        if (tgt) {
          const orbitA = Math.atan2(d.y - tgt.y, d.x - tgt.x) + dt * 1.4;
          goalX = tgt.x + Math.cos(orbitA) * 230;
          goalY = tgt.y + Math.sin(orbitA) * 230;
        } else if (anchor) {
          const a = this.elapsed * 1.6 + d.phase;
          goalX = anchor.x + Math.cos(a) * 110;
          goalY = anchor.y + Math.sin(a) * 110;
        }
        const dx = goalX - d.x, dy = goalY - d.y, gd = Math.hypot(dx, dy);
        if (gd > 10) {
          const spd = 285;
          d.vx = lerp(d.vx, (dx / gd) * spd, clamp(dt * 6, 0, 1));
          d.vy = lerp(d.vy, (dy / gd) * spd, clamp(dt * 6, 0, 1));
        }
        d.x = clamp(d.x + d.vx * dt, 50, this.map.width - 50);
        d.y = clamp(d.y + d.vy * dt, 50, this.map.height - 50);

        if (tgt) {
          const wantA = Math.atan2(tgt.y - d.y, tgt.x - d.x);
          d.aimAngle += angleDiff(d.aimAngle, wantA) * clamp(dt * 12, 0, 1);
          if (d.fireCd <= 0 && bestD < 500) {
            d.fireCd = d.fireInterval || 0.44;
            const pSpd = 880;
            this.projectiles.push({
              x: d.x + Math.cos(wantA) * 12,
              y: d.y + Math.sin(wantA) * 12,
              prevX: d.x, prevY: d.y,
              vx: Math.cos(wantA) * pSpd,
              vy: Math.sin(wantA) * pSpd,
              speed: pSpd,
              damage: 18,
              owner: d.owner || d,
              team: d.team,
              weaponShort: 'DRONE',
              color: d.team === 'blue' ? '#38f2ff' : '#fb7185',
              radius: 3.2,
              life: 0.65,
              splash: 0, pierce: false, overWalls: false,
              freeze: false, overheat: false, implosion: false,
              chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(),
            });
          }
        } else if (gd > 10) {
          d.aimAngle = Math.atan2(d.vy, d.vx);
        }
      }

      // Update Projectiles (Homing, Disc Ricochet, Arc Chain Lightning, Freeze, Overheat!)
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.prevX = pr.x; pr.prevY = pr.y;

        // In-Flight Proximity Lock-On for Guided Rockets fired without a target (or whose target died/stealthed)!
        if (pr.guided && (!pr.homingTarget || !pr.homingTarget.alive || (pr.homingTarget.stealthTimer || 0) > 0)) {
          let bestT = null, bestD = 310;
          for (const en of this.mechs) {
            if (!en.alive || en.team === pr.team || (en.stealthTimer || 0) > 0) continue;
            const d = Math.hypot(en.x - pr.x, en.y - pr.y);
            if (d < bestD) { bestD = d; bestT = en; }
          }
          if (!bestT && (this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive && pr.team !== 'red') {
            const bd = Math.hypot(this.boss.x - pr.x, this.boss.y - pr.y);
            if (bd < 340) bestT = this.boss;
          }
          if (bestT) {
            pr.homingTarget = bestT;
            this.spawnBurst(pr.x, pr.y, '#fde047', 6);
            if (pr.owner && pr.owner.isPlayer) {
              this.addFloatText(pr.x, pr.y - 16, 'LOCK!', '#fde047', 11);
            }
          }
        }

        if (pr.homingTarget && pr.homingTarget.alive && (pr.homingTarget.stealthTimer || 0) <= 0) {
          const curA = Math.atan2(pr.vy, pr.vx);
          const wantA = Math.atan2(pr.homingTarget.y - pr.y, pr.homingTarget.x - pr.x);
          const newA = curA + clamp(angleDiff(curA, wantA), -dt * 6.4, dt * 6.4);
          pr.vx = Math.cos(newA) * pr.speed;
          pr.vy = Math.sin(newA) * pr.speed;
          if (this.gfxMode !== 'eco' && Math.random() < 0.5) {
            this.particles.push({ x: pr.x, y: pr.y, vx: 0, vy: 0, life: 0.24, maxLife: 0.24, color: '#cbd5e1', size: 2.5 });
          }
        }

        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
        if (pr.pierce && this.gfxMode !== 'eco') {
          this.beamTrails.push({ x1: pr.prevX, y1: pr.prevY, x2: pr.x, y2: pr.y, color: pr.color, life: 0.24, maxLife: 0.24 });
          if (this.beamTrails.length > 60) this.beamTrails.shift();
        }
        if (pr.life <= 0) { this.projectiles.splice(i, 1); continue; }

        // Flux Curtains, Mirror Walls & Sanctum Tactical Domes block or reflect enemy fire!
        let blocked = false;
        if (!pr.overWalls) {
          for (const bar of this.barriers) {
            if (bar.team === pr.team) continue;
            const hx = Math.cos(bar.angle) * bar.width * 0.5, hy = Math.sin(bar.angle) * bar.width * 0.5;
            if (segIntersect(pr.prevX, pr.prevY, pr.x, pr.y, bar.x - hx, bar.y - hy, bar.x + hx, bar.y + hy)) {
              if (bar.reflect && !pr.reflected) {
                // LYNX-7 MIRROR WALL: Bounce enemy shot right back at them!
                pr.reflected = true;
                pr.team = bar.team;
                pr.owner = bar.owner || pr.owner;
                pr.vx = -pr.vx * 1.15;
                pr.vy = -pr.vy * 1.15;
                pr.color = '#2dd4bf';
                pr.life = Math.max(pr.life, 0.7);
                if (pr.hitIds) pr.hitIds.clear();
                this.audio.reflect();
                this.spawnBurst(pr.x, pr.y, '#2dd4bf', 8);
              } else {
                blocked = true; this.spawnBurst(pr.x, pr.y, '#38f2ff', 5);
              }
              break;
            }
          }
          if (!blocked) {
            for (const dome of this.domes) {
              if (dome.team === pr.team) continue;
              const prevIn = Math.hypot(pr.prevX - dome.x, pr.prevY - dome.y) < dome.r;
              const curIn = Math.hypot(pr.x - dome.x, pr.y - dome.y) < dome.r;
              if (!prevIn && curIn) {
                blocked = true; this.spawnBurst(pr.x, pr.y, '#38f2ff', 6); break;
              }
            }
          }
        }
        if (blocked) { this.projectiles.splice(i, 1); continue; }

        // Wall Collision, Sniper 4-Wall Penetration, or Disc Launcher Ricochet Bounce!
        if (!pr.overWalls) {
          if (pr.wallPierce > 0) {
            let wallStopped = false;
            for (let step = 1; step <= 3; step++) {
              const frac = step / 3;
              const sx = lerp(pr.prevX, pr.x, frac);
              const sy = lerp(pr.prevY, pr.y, frac);
              const norm = pointHitWallNormal(sx, sy, pr.radius * 0.5, this.map);
              if (!norm) continue;
              if (norm.wallIdx < 0) {
                // Always stop at outer arena perimeter wall
                this.spawnBurst(sx, sy, pr.color, 6);
                wallStopped = true;
                break;
              }
              if (!pr.hitWalls.has(norm.wallIdx)) {
                this.damageDestructibleWall(norm.wallIdx, pr.damage, pr.owner);
                if (pr.hitWalls.size < pr.wallPierce) {
                  // Punch straight through this wall (up to 4 walls)!
                  pr.hitWalls.add(norm.wallIdx);
                  this.spawnBurst(sx, sy, pr.color, 8);
                  this.spawnBurst(sx, sy, '#ffffff', 4);
                } else {
                  // Already punched through 4 walls — 5th wall stops the shot!
                  this.spawnBurst(sx, sy, pr.color, 10);
                  wallStopped = true;
                  break;
                }
              }
            }
            if (wallStopped) {
              this.projectiles.splice(i, 1);
              continue;
            }
          } else {
            const norm = pointHitWallNormal(pr.x, pr.y, pr.radius * 0.6, this.map);
            if (norm) {
              if (norm.wallIdx >= 0) {
                this.damageDestructibleWall(norm.wallIdx, pr.splash > 0 ? Math.round(pr.damage * 1.45) : pr.damage, pr.owner);
              }
              if (pr.bouncesLeft > 0) {
                pr.bouncesLeft--;
                const dot = pr.vx * norm.nx + pr.vy * norm.ny;
                pr.vx -= 2 * dot * norm.nx;
                pr.vy -= 2 * dot * norm.ny;
                pr.x = pr.prevX + norm.nx * 4;
                pr.y = pr.prevY + norm.ny * 4;
                this.spawnBurst(pr.x, pr.y, '#2dd4bf', 6);
              } else {
                if (pr.splash > 0) this.explodeSplash(pr);
                else this.spawnBurst(pr.x, pr.y, pr.color, 4);
                this.projectiles.splice(i, 1);
                continue;
              }
            }
          }
        }

        let hitConsumed = false;
        const flyAngle = Math.atan2(pr.vy, pr.vx);
        for (const m of this.mechs) {
          if (!m.alive || m.team === pr.team || pr.hitIds.has(m.id)) continue;
          const r = MECH_DEFS[m.mechId].radius;
          if (Math.hypot(pr.x - m.x, pr.y - m.y) < r + pr.radius + 4) {
            pr.hitIds.add(m.id);
            if (pr.freeze && m.phaseTimer <= 0) m.slowTimer = Math.max(m.slowTimer, 3.2);
            if (pr.overheat) m.overheatTimer = 3.5;
            this.applyDamage(m, pr.damage, pr.owner, pr.weaponShort, flyAngle);

            // Graviton Beam 6-hit Singularity Implosion Blast!
            if (pr.implosion && m.alive) {
              m.gravStacks = (m.gravStacks || 0) + 1;
              if (m.gravStacks >= 6) {
                m.gravStacks = 0;
                this.shockwaves.push({ x: m.x, y: m.y, r: 10, maxR: 110, color: '#a855f7', life: 0.30, maxLife: 0.30 });
                this.addFloatText(m.x, m.y - 32, 'IMPLOSION -120!', '#e879f9', 15);
                this.applyDamage(m, 120, pr.owner, 'GRAV');
              }
            }

            // Arc Torrent Chain Lightning jumps to nearby enemy mechs!
            if (pr.chain > 0) {
              let jumps = 0;
              for (const near of this.mechs) {
                if (jumps >= pr.chain) break;
                if (!near.alive || near.team === pr.team || near === m) continue;
                if (Math.hypot(near.x - m.x, near.y - m.y) < 230) {
                  jumps++;
                  this.arcBolts.push({ x1: m.x, y1: m.y, x2: near.x, y2: near.y, life: 0.16 });
                  this.applyDamage(near, Math.round(pr.damage * 0.7), pr.owner, pr.weaponShort);
                }
              }
            }

            if (pr.splash > 0) this.explodeSplash(pr, m);
            if (!pr.pierce) { hitConsumed = true; break; }
          }
        }
        // Check hits against live rival human players (e.g. Solo Mech Strike / Proving Ground)
        if (!hitConsumed && !pr.fromRemote && this.remoteMechs && this.remoteMechs.size > 0) {
          for (const rm of this.remoteMechs.values()) {
            if (!rm.alive || rm.team === pr.team || pr.hitIds.has(rm.id)) continue;
            const rr = (MECH_DEFS[rm.mechId] || MECH_DEFS.lancer).radius;
            if (Math.hypot(pr.x - rm.x, pr.y - rm.y) < rr + pr.radius + 5) {
              pr.hitIds.add(rm.id);
              rm.hitFlash = 0.14;
              this.spawnBurst(rm.x, rm.y, pr.color || '#fde047', 8);
              if (pr.owner && pr.owner.isPlayer) {
                this.addFloatText(rm.x, rm.y - 24, `-${pr.damage}`, '#fde047', 14);
                this.audio.hitMarker('hit');
                if (this.net) {
                  this.net.sendHit({ to: rm.remoteId, dmg: pr.damage, w: pr.weaponShort, fromName: this.playerName || 'YOU' });
                }
              }
              if (pr.splash > 0) this.explodeSplash(pr, rm);
              if (!pr.pierce) { hitConsumed = true; break; }
            }
          }
        }
        // Projectiles can hit the Raid Boss / Survival Mini-Boss (With 2.0× Rear Weak Spot Crits! Untargetable while Tremor-X is burrowed!)
        if (!hitConsumed && (this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive && !(this.boss.burrowTimer > 0) && pr.team !== 'red' && !pr.hitIds.has(this.boss.id)) {
          const bs = this.boss;
          if (Math.hypot(pr.x - bs.x, pr.y - bs.y) < bs.radius + pr.radius + 6) {
            pr.hitIds.add(bs.id);
            const incomingDir = flyAngle + Math.PI;
            const weakSpot = Math.abs(angleDiff(bs.aimAngle, incomingDir)) > 1.72;
            let bDmg = weakSpot ? Math.round(pr.damage * 2.0) : pr.damage;
            if ((bs.shieldHp || 0) > 0) {
              const abs = Math.min(bs.shieldHp, bDmg);
              bs.shieldHp -= abs;
              bDmg -= abs;
              this.spawnBurst(pr.x, pr.y, '#38f2ff', 6);
            }
            if (bDmg > 0) bs.hp = Math.max(0, bs.hp - bDmg);
            bs.hitFlash = 0.10;
            this.spawnBurst(pr.x, pr.y, weakSpot ? '#fde047' : '#fb923c', weakSpot ? 12 : 6);
            if (pr.owner && pr.owner.isPlayer) {
              this.triggerHitMarker(bs.hp <= 0 ? 'kill' : weakSpot ? 'crit' : 'hit');
              this.addFloatText(pr.x, pr.y - 24, bDmg <= 0 ? 'SHIELD' : weakSpot ? `WEAK SPOT -${bDmg}!` : `-${bDmg}`, weakSpot ? '#fde047' : '#ffffff', weakSpot ? 17 : 13);
            }
            if (pr.splash > 0) this.explodeSplash(pr);
            if (bs.hp <= 0) {
              bs.alive = false;
              this.audio.explosion();
              this.camShake = 18;
              this.spawnBurst(bs.x, bs.y, '#fde047', 65);
              this.spawnSmoke(bs.x, bs.y, 14, 24, 95);
              this.shockwaves.push({ x: bs.x, y: bs.y, r: 20, maxR: 320, color: '#fde047', life: 0.65, maxLife: 0.65 });
              if (this.mode === 'boss_raid') {
                this.showBanner(`${bs.callsign} DESTROYED! +190 PC + FREE GOLD CRATE!`, '#fde047', 3.0);
                this.finishMatch('blue');
                return;
              } else {
                this.showBanner(`MINI-BOSS ${bs.callsign} DESTROYED!`, '#fde047', 2.2);
              }
            }
            if (!pr.pierce) hitConsumed = true;
          }
        }
        // Projectiles can detonate Volatile Explosive Chokepoint Barrels!
        if (!hitConsumed && this.barrels && this.barrels.length) {
          for (const brl of this.barrels) {
            if (!brl.alive || pr.hitIds.has(brl.id)) continue;
            if (Math.hypot(pr.x - brl.x, pr.y - brl.y) < brl.r + pr.radius + 4) {
              pr.hitIds.add(brl.id);
              this.damageBarrel(brl, pr.damage, pr.owner);
              if (pr.splash > 0) this.explodeSplash(pr);
              if (!pr.pierce) { hitConsumed = true; break; }
            }
          }
        }
        // Projectiles can also hit Heist Safes & Showdown Power Crates!
        if (!hitConsumed && this.mode === 'heist') {
          for (const sf of this.safes) {
            if (sf.team === pr.team || sf.hp <= 0 || pr.hitIds.has(sf.id)) continue;
            if (Math.hypot(pr.x - sf.x, pr.y - sf.y) < sf.r + pr.radius + 4) {
              pr.hitIds.add(sf.id);
              sf.hp = Math.max(0, sf.hp - pr.damage);
              this.spawnBurst(pr.x, pr.y, sf.team === 'blue' ? '#38f2ff' : '#f97316', 7);
              if (pr.owner && pr.owner.isPlayer) {
                this.audio.hit(false);
                this.addFloatText(sf.x + (Math.random() - 0.5) * 28, sf.y - 36, `-${pr.damage}`, '#fde047', 14);
              }
              if (sf.hp <= 0) {
                this.audio.explosion();
                this.spawnBurst(sf.x, sf.y, '#fde047', 45);
                this.finishMatch(sf.team === 'red' ? 'blue' : 'red');
                return;
              }
              if (!pr.pierce) { hitConsumed = true; break; }
            }
          }
        }
        if (!hitConsumed && (this.mode === 'showdown' || this.mode === 'duo_showdown')) {
          for (let ci = this.powerCrates.length - 1; ci >= 0; ci--) {
            const cr = this.powerCrates[ci];
            if (pr.hitIds.has(cr.id)) continue;
            if (Math.hypot(pr.x - cr.x, pr.y - cr.y) < cr.r + pr.radius + 4) {
              pr.hitIds.add(cr.id);
              cr.hp -= pr.damage;
              this.spawnBurst(cr.x, cr.y, '#4ade80', 6);
              if (cr.hp <= 0) {
                this.audio.explosion();
                this.spawnBurst(cr.x, cr.y, '#86efac', 16);
                this.powerCubes.push({ x: cr.x, y: cr.y, phase: Math.random() * 6.28 });
                this.powerCrates.splice(ci, 1);
              }
              if (!pr.pierce) { hitConsumed = true; break; }
            }
          }
        }

        // Projectiles can also shoot down low-health Enemy Support Drones!
        if (!hitConsumed) {
          for (let di = this.drones.length - 1; di >= 0; di--) {
            const dr = this.drones[di];
            if (dr.team === pr.team || dr.hp <= 0 || pr.hitIds.has(dr.id)) continue;
            if (Math.hypot(pr.x - dr.x, pr.y - dr.y) < dr.radius + pr.radius + 5) {
              pr.hitIds.add(dr.id);
              dr.hp -= pr.damage;
              this.spawnBurst(dr.x, dr.y, '#fde047', 6);
              if (dr.hp <= 0) {
                this.audio.explosion();
                this.spawnBurst(dr.x, dr.y, '#fb923c', 20);
                if (pr.owner && pr.owner.isPlayer) {
                  const drPt = this.scaleRewardPt(10);
                  this.missionStats.drones = (this.missionStats.drones || 0) + 1;
                  this.platinum += drPt;
                  this.roundPtEarned += drPt;
                  this.saveProfile();
                  this.audio.coin();
                  this.addFloatText(dr.x, dr.y - 20, `DRONE DOWN +${drPt} PC`, '#fde047', 14);
                }
                this.drones.splice(di, 1);
              }
              if (!pr.pierce) { hitConsumed = true; break; }
            }
          }
        }
        if (hitConsumed) this.projectiles.splice(i, 1);
      }

      // Decay FX
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.empWaves.length - 1; i >= 0; i--) {
        const ew = this.empWaves[i];
        ew.life -= dt;
        ew.r = lerp(ew.maxR, 20, Math.max(0, ew.life / ew.maxLife));
        if (ew.life <= 0) this.empWaves.splice(i, 1);
      }
      for (let i = this.arcBolts.length - 1; i >= 0; i--) {
        this.arcBolts[i].life -= dt;
        if (this.arcBolts[i].life <= 0) this.arcBolts.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        sw.r = lerp(sw.maxR, 12, Math.max(0, sw.life / sw.maxLife));
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.beamTrails.length - 1; i >= 0; i--) {
        this.beamTrails[i].life -= dt;
        if (this.beamTrails[i].life <= 0) this.beamTrails.splice(i, 1);
      }
      for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
        this.muzzleFlashes[i].life -= dt;
        if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
      }
      for (let i = this.abilityFx.length - 1; i >= 0; i--) {
        this.abilityFx[i].life -= dt;
        if (this.abilityFx[i].life <= 0) this.abilityFx.splice(i, 1);
      }
      for (let i = this.smoke.length - 1; i >= 0; i--) {
        const sm = this.smoke[i];
        sm.x += sm.vx * dt; sm.y += sm.vy * dt;
        sm.vx *= Math.exp(-2.8 * dt); sm.vy *= Math.exp(-2.8 * dt);
        sm.size += 16 * dt;
        sm.life -= dt;
        if (sm.life <= 0) this.smoke.splice(i, 1);
      }
      for (let i = this.footprints.length - 1; i >= 0; i--) {
        this.footprints[i].life -= dt;
        if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 38 * dt; ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }
      let kfDirty = false;
      for (let i = this.killFeed.length - 1; i >= 0; i--) {
        this.killFeed[i].life -= dt;
        if (this.killFeed[i].life <= 0) { this.killFeed.splice(i, 1); kfDirty = true; }
      }
      if (kfDirty) this.renderKillFeed();

      // Smooth Camera with Slight Mouse Look-Ahead (Follows Duo Partner — AI or Live Human — while awaiting Duo Respawn!)
      const duoSpec = (!this.player.alive && this.mode === 'duo_showdown')
        ? this.getDuoBlueMate(this.player)
        : null;
      const camTarget = duoSpec || this.player;
      const lookX = this.player.alive ? (this.mouse.x - this.viewW * 0.5) * 0.16 : 0;
      const lookY = this.player.alive ? (this.mouse.y - this.viewH * 0.5) * 0.16 : 0;
      this.cam.x = lerp(this.cam.x, camTarget.x + lookX, clamp(dt * 8, 0, 1));
      this.cam.y = lerp(this.cam.y, camTarget.y + lookY, clamp(dt * 8, 0, 1));

      this.hudTimer += dt;
      if (this.hudTimer >= 0.16) {
        this.hudTimer = 0;
        this.updateHUD();
        this.drawMinimap();
      }
    }

    damageDestructibleWall(wallIdx, dmg, owner) {
      const w = this.map && this.map.walls[wallIdx];
      if (!w || !w.destructible || w.destroyed) return;
      const oDef = owner ? MECH_DEFS[owner.mechId] : null;
      if (oDef && oDef.traitKey === 'wallMul') dmg = Math.round(dmg * oDef.traitVal);
      w.hp -= dmg;
      if (w.hp <= 0) {
        w.destroyed = true;
        w.hp = 0;
        this.navDirty = true;
        const cx = w.x + w.w * 0.5, cy = w.y + w.h * 0.5;
        this.audio.explosion();
        this.spawnBurst(cx, cy, '#fbbf24', 28);
        this.spawnSmoke(cx, cy, 8, 18, 70);
        this.shockwaves.push({ x: cx, y: cy, r: 14, maxR: 130, color: '#fb923c', life: 0.36, maxLife: 0.36 });
        this.addFloatText(cx, cy - 18, 'COVER SHATTERED!', '#fde047', 15);
        if (owner && owner.isPlayer && this.mode !== 'testrange') {
          this.missionStats.walls = (this.missionStats.walls || 0) + 1;
          this.saveProfile();
        }
      }
    }

    createRaidBoss(bossType, hp, radius = 68) {
      const names = {
        colossus: 'IRONCLAD MK-IX',
        hydra: 'CRYO-LEVIATHAN 07',
        valkyrie: 'SKYREAVER-9',
        tremor: 'TREMOR-X',
        aeon: 'AEON CARRIER',
      };
      const b = {
        id: 'boss_' + bossType,
        bossType,
        callsign: names[bossType] || 'IRONCLAD MK-IX',
        team: 'red',
        x: this.map.width - 540, y: this.map.height * 0.5,
        vx: 0, vy: 0, radius,
        hp, maxHp: hp, shieldHp: (bossType === 'hydra' || bossType === 'aeon') ? 800 : 0, phase: 1, alive: true,
        aimAngle: Math.PI, legAngle: Math.PI, walkPhase: 0,
        cannonCd: 1.4, specialCd: 4.2, attackIdx: 0,
        laserState: 'idle', laserTimer: 0, laserAngle: Math.PI, laserSweepDir: 1,
        jumpTimer: 0, jumpVx: 0, jumpVy: 0,
        burrowTimer: 0, burrowVx: 0, burrowVy: 0,
        hitFlash: 0,
      };
      resolveCircleWalls(b, b.radius + 10, this.map);
      return b;
    }

    spawnSurvivalWave(waveNum, silent = false) {
      // Remove dead red mechs from prior waves so entity list stays lean!
      this.mechs = this.mechs.filter((m) => m.team === 'blue');
      const pool = this.survivalAiPool || [{ mechId: 'paragon', l: 'autocannon', r: 'plasma' }];
      const count = Math.min(8, 3 + Math.floor(waveNum * 0.85));
      const wLv = Math.min(MAX_UPGRADE_LEVEL, 1 + Math.floor(waveNum * 0.9));
      for (let i = 0; i < count; i++) {
        const tpl = pool[(waveNum * 3 + i) % pool.length];
        const en = this.createMechEntity({
          id: `wave_${waveNum}_${i}`,
          callsign: `W${waveNum}-${RED_NAMES[i % RED_NAMES.length]}`,
          team: 'red', isPlayer: false,
          mechId: tpl.mechId, leftWeapon: tpl.l, rightWeapon: tpl.r,
          rank: wLv, botWeapLv: wLv, spawnIdx: i,
        });
        this.mechs.push(en);
      }
      if (waveNum % 5 === 0) {
        const bossTypes = ['colossus', 'hydra', 'valkyrie', 'tremor', 'aeon'];
        const bt = bossTypes[(Math.floor(waveNum / 5) - 1) % bossTypes.length];
        this.boss = this.createRaidBoss(bt, 3200 + waveNum * 420, 56);
        if (!silent) this.showBanner(`⚠ WAVE ${waveNum} MINI-BOSS: ${this.boss.callsign}!`, '#f43f5e', 2.5);
      } else {
        this.boss = null;
        if (!silent) this.showBanner(`🔥 WAVE ${waveNum} — ${count} ENEMY MECHS INCOMING!`, '#fb923c', 2.0);
      }
    }

    updateBossTitan(dt) {
      const b = this.boss;
      if (!b || !b.alive) return;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.cannonCd = Math.max(0, b.cannonCd - dt);
      b.specialCd = Math.max(0, b.specialCd - dt);
      const bType = b.bossType || 'colossus';

      // Phase Escalation at 65% HP (Phase 2) & 30% HP (Phase 3 Overdrive!)
      const hpPct = b.hp / b.maxHp;
      const wantPhase = hpPct <= 0.30 ? 3 : hpPct <= 0.65 ? 2 : 1;
      if (wantPhase > b.phase) {
        b.phase = wantPhase;
        this.audio.emp();
        this.camShake = 14;
        if (bType === 'hydra') b.shieldHp = 900;
        this.shockwaves.push({ x: b.x, y: b.y, r: 22, maxR: 340, color: wantPhase === 3 ? '#f43f5e' : '#f59e0b', life: 0.55, maxLife: 0.55 });
        this.showBanner(`⚠ ${b.callsign} ENTERING PHASE ${wantPhase} OVERDRIVE!`, wantPhase === 3 ? '#f43f5e' : '#f59e0b', 2.4);
        for (let k = 0; k < 2; k++) {
          this.drones.push({
            id: 'boss_dr_' + Math.random().toString(36).slice(2, 7), team: 'red', owner: b,
            x: b.x + (k === 0 ? -70 : 70), y: b.y + (k === 0 ? -70 : 70),
            vx: 0, vy: 0, hp: 110, maxHp: 110, radius: 14, life: 32, fireCd: 0.5, aimAngle: b.aimAngle, phase: k * 3.1,
          });
        }
      }

      // TREMOR-X Subterranean Burrow & Explosive Eruption!
      if (b.burrowTimer > 0) {
        b.burrowTimer -= dt;
        b.x = clamp(b.x + b.burrowVx * dt, 150, this.map.width - 150);
        b.y = clamp(b.y + b.burrowVy * dt, 150, this.map.height - 150);
        if (Math.random() < 0.45) this.spawnSmoke(b.x, b.y, 1, 16, 40);
        if (b.burrowTimer <= 0) {
          resolveCircleWalls(b, b.radius, this.map);
          this.audio.barrelBoom();
          this.camShake = 14;
          const eRad = 240;
          this.shockwaves.push({ x: b.x, y: b.y, r: 22, maxR: eRad, color: '#f97316', life: 0.52, maxLife: 0.52 });
          this.abilityFx.push({ type: 'launchring', x: b.x, y: b.y, maxR: eRad * 0.85, color: '#fde047', life: 0.45, maxLife: 0.45 });
          this.spawnBurst(b.x, b.y, '#f59e0b', 30);
          this.spawnSmoke(b.x, b.y, 8, 22, 80);
          for (const m of this.mechs) {
            if (!m.alive || m.team !== 'blue' || m.jumpTimer > 0) continue;
            const md = Math.hypot(m.x - b.x, m.y - b.y);
            if (md < eRad) {
              const ka = Math.atan2(m.y - b.y, m.x - b.x);
              m.vx += Math.cos(ka) * 680; m.vy += Math.sin(ka) * 680;
              this.applyDamage(m, 185, b, 'TREMOR ERUPT', ka);
            }
          }
          this.showBanner('💥 TREMOR-X ERUPTED FROM UNDERGROUND!', '#fb923c', 1.6);
        }
        return;
      }

      // Valkyrie Prime Airborne Jump-Leap Motion!
      if (b.jumpTimer > 0) {
        b.jumpTimer -= dt;
        b.x = clamp(b.x + b.jumpVx * dt, 140, this.map.width - 140);
        b.y = clamp(b.y + b.jumpVy * dt, 140, this.map.height - 140);
        if (b.jumpTimer <= 0) {
          resolveCircleWalls(b, b.radius, this.map);
          this.audio.explosion();
          this.camShake = 13;
          this.shockwaves.push({ x: b.x, y: b.y, r: 20, maxR: 310, color: '#f43f5e', life: 0.45, maxLife: 0.45 });
          this.abilityFx.push({ type: 'launchring', x: b.x, y: b.y, maxR: 260, color: '#fde047', life: 0.40, maxLife: 0.40 });
          for (const m of this.mechs) {
            if (m.alive && m.team === 'blue' && Math.hypot(m.x - b.x, m.y - b.y) < 310) {
              this.applyDamage(m, 115 + b.phase * 20, b, 'VALKYRIE SLAM');
            }
          }
        }
        return;
      }

      // Track nearest alive Blue Mech
      let tgt = null, bestD = Infinity;
      for (const m of this.mechs) {
        if (!m.alive || m.team !== 'blue') continue;
        const d = Math.hypot(m.x - b.x, m.y - b.y);
        if (d < bestD) { bestD = d; tgt = m; }
      }

      if (tgt) {
        const wantA = Math.atan2(tgt.y - b.y, tgt.x - b.x);
        const turnRate = b.laserState === 'fire' ? 0.55 : (bType === 'valkyrie' ? 2.1 : 1.35) + b.phase * 0.25;
        b.aimAngle += clamp(angleDiff(b.aimAngle, wantA), -turnRate * dt, turnRate * dt);
        const dist = Math.hypot(tgt.x - b.x, tgt.y - b.y);
        const moveSpd = (b.laserState === 'fire' ? 35 : (bType === 'valkyrie' ? 145 : bType === 'hydra' ? 118 : 85) + b.phase * 18);
        if (dist > (bType === 'hydra' ? 380 : 310)) {
          b.vx = lerp(b.vx, Math.cos(wantA) * moveSpd, clamp(dt * 4, 0, 1));
          b.vy = lerp(b.vy, Math.sin(wantA) * moveSpd, clamp(dt * 4, 0, 1));
          const bWantLeg = Math.atan2(b.vy, b.vx);
          b.legAngle += angleDiff(b.legAngle || 0, bWantLeg) * clamp(dt * 6, 0, 1);
          b.walkPhase += dt * Math.hypot(b.vx, b.vy) * 0.028;
        } else {
          b.vx *= Math.exp(-5 * dt); b.vy *= Math.exp(-5 * dt);
        }
        b.x = clamp(b.x + b.vx * dt, 180, this.map.width - 180);
        b.y = clamp(b.y + b.vy * dt, 180, this.map.height - 180);
        resolveCircleWalls(b, b.radius, this.map);

        // Boss Primary Fire (Customized per Boss Type & Rank-Scaled!)
        const bCdMul = this.aiProfile ? this.aiProfile.bossCdMul : 1.0;
        if (b.cannonCd <= 0 && b.laserState === 'idle') {
          b.cannonCd = (bType === 'aeon' ? 0.82 : b.phase === 3 ? 0.72 : b.phase === 2 ? 0.92 : 1.15) * bCdMul;
          for (const side of [-1, 1]) {
            const sx = b.x + Math.cos(b.aimAngle) * 58 - Math.sin(b.aimAngle) * 44 * side;
            const sy = b.y + Math.sin(b.aimAngle) * 58 + Math.cos(b.aimAngle) * 44 * side;
            const isH = bType === 'hydra', isV = bType === 'valkyrie', isT = bType === 'tremor', isA = bType === 'aeon';
            const spd = isV ? 1280 : isA ? 940 : isT ? 660 : isH ? 760 : 820;
            this.projectiles.push({
              x: sx, y: sy, prevX: sx, prevY: sy,
              vx: Math.cos(b.aimAngle) * spd, vy: Math.sin(b.aimAngle) * spd, speed: spd,
              damage: (isT ? 62 : isV ? 58 : 48) + b.phase * 10, owner: b, team: 'red', weaponShort: b.callsign.split(' ')[0],
              kind: isV ? 'rail' : isH ? 'cryo' : isT ? 'rpg' : 'plasma',
              color: isA ? '#c084fc' : isT ? '#f59e0b' : isH ? '#38bdf8' : isV ? '#fde047' : (b.phase === 3 ? '#f43f5e' : '#f97316'),
              radius: isT ? 8.2 : isV ? 6.5 : 7.5, life: 1.5,
              splash: isT ? 92 : isV ? 0 : 55, pierce: isV, wallPierce: 0, overWalls: isT,
              freeze: isH, overheat: isT, implosion: false, chain: 0, bouncesLeft: 0,
              homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
            });
          }
          if (bType === 'valkyrie') this.audio.railgun(); else if (bType === 'aeon') this.audio.plasma(); else this.audio.rpg();
        }

        // Boss Unique Special Attacks!
        if (b.laserState === 'charge') {
          b.laserTimer -= dt;
          if (b.laserTimer <= 0) {
            b.laserState = 'fire';
            b.laserTimer = 1.9;
            this.audio.railgun();
            this.showBanner(`⚠ ${b.callsign} MEGA-LASER SWEEP — TAKE COVER!`, '#f43f5e', 1.6);
          }
        } else if (b.laserState === 'fire') {
          b.laserTimer -= dt;
          b.laserAngle += b.laserSweepDir * (0.48 + b.phase * 0.12) * dt;
          b.aimAngle = b.laserAngle;
          const lx = Math.cos(b.laserAngle), ly = Math.sin(b.laserAngle);
          for (const m of this.mechs) {
            if (!m.alive || m.team !== 'blue' || m.jumpTimer > 0) continue;
            const rx = m.x - b.x, ry = m.y - b.y;
            const proj = rx * lx + ry * ly;
            if (proj > 40 && proj < 1350) {
              const signedPerp = rx * (-ly) + ry * lx;
              const perp = bType === 'aeon'
                ? Math.min(Math.abs(signedPerp - 34), Math.abs(signedPerp + 34))
                : Math.abs(signedPerp);
              if (perp < MECH_DEFS[m.mechId].radius + 14 && hasLineOfSight(b.x, b.y, m.x, m.y, this.map)) {
                this.applyDamage(m, (135 + b.phase * 25) * dt, b, 'TITAN LASER');
              }
            }
          }
          if (b.laserTimer <= 0) b.laserState = 'idle';
        } else if (b.specialCd <= 0) {
          b.specialCd = (b.phase === 3 ? 4.3 : b.phase === 2 ? 5.5 : 6.6) * bCdMul;
          const atk = b.attackIdx % 3;
          b.attackIdx++;
          if (bType === 'hydra') {
            if (atk === 0) {
              // Hydra Cryo-Plasma Fan Volley (9 freezing plasma orbs!)
              for (let k = -4; k <= 4; k++) {
                const fa = b.aimAngle + k * 0.18;
                this.projectiles.push({
                  x: b.x, y: b.y, prevX: b.x, prevY: b.y,
                  vx: Math.cos(fa) * 680, vy: Math.sin(fa) * 680, speed: 680,
                  damage: 56, owner: b, team: 'red', weaponShort: 'HYDRA', kind: 'cryo',
                  color: '#38f2ff', radius: 6.5, life: 1.65, splash: 64,
                  pierce: false, wallPierce: 0, overWalls: false, freeze: true, overheat: false,
                  implosion: false, chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
                });
              }
              this.audio.missile();
              this.showBanner('⚠ LEVIATHAN CRYO FAN BARRAGE!', '#38f2ff', 1.5);
            } else if (atk === 1) {
              // Hydra Cryo Shield + 2 Shield Drones!
              b.shieldHp = Math.min(900, (b.shieldHp || 0) + 600);
              for (let k = 0; k < 2; k++) {
                this.drones.push({
                  id: 'hydra_dr_' + Math.random().toString(36).slice(2, 7), team: 'red', owner: b,
                  x: b.x + (k === 0 ? -75 : 75), y: b.y + (k === 0 ? 60 : -60),
                  vx: 0, vy: 0, hp: 105, maxHp: 105, radius: 14, life: 28, fireCd: 0.45, aimAngle: b.aimAngle, phase: k * 2.5,
                });
              }
              this.shockwaves.push({ x: b.x, y: b.y, r: 20, maxR: 220, color: '#38f2ff', life: 0.42, maxLife: 0.42 });
              this.audio.ability();
              this.showBanner('⚠ LEVIATHAN SHIELD + DRONE SWARM!', '#38bdf8', 1.6);
            } else {
              // Freezing Singularity Nova!
              b.laserState = 'charge'; b.laserTimer = 1.2;
              b.laserSweepDir = Math.random() < 0.5 ? 1 : -1;
              b.laserAngle = wantA - b.laserSweepDir * 0.48;
              this.audio.emp();
              this.showBanner('⚠ LEVIATHAN CHARGING CRYO BEAM!', '#38f2ff', 1.2);
            }
          } else if (bType === 'valkyrie') {
            if (atk === 0) {
              // Valkyrie Prime High-Speed Sky-Leap directly toward target!
              b.jumpTimer = 0.85;
              const jDist = Math.min(680, bestD);
              b.jumpVx = Math.cos(wantA) * (jDist / 0.85);
              b.jumpVy = Math.sin(wantA) * (jDist / 0.85);
              this.audio.dash();
              this.abilityFx.push({ type: 'launchring', x: b.x, y: b.y, maxR: 150, color: '#f43f5e', life: 0.4, maxLife: 0.4 });
              this.showBanner('⚠ SKYREAVER-9 SKY-LEAP INCOMING!', '#f43f5e', 1.5);
            } else if (atk === 1) {
              // 5-Blast Targeted Orbital Strike Rain!
              for (let s = 0; s < 5; s++) {
                const ox = s === 0 ? 0 : (Math.random() - 0.5) * 260;
                const oy = s === 0 ? 0 : (Math.random() - 0.5) * 260;
                const dly = 1.15 + s * 0.34;
                this.orbitalStrikes.push({
                  x: clamp(tgt.x + ox, 90, this.map.width - 90),
                  y: clamp(tgt.y + oy, 90, this.map.height - 90),
                  r: 96, delay: dly, maxDelay: dly, team: 'red', owner: b,
                });
              }
              this.audio.emp();
              this.showBanner('⚠ SKYREAVER-9 ORBITAL STRIKE RAIN!', '#fb7185', 1.8);
            } else {
              // Wing-Mounted Homing Missile Salvo!
              for (let k = -2; k <= 2; k++) {
                const fa = b.aimAngle + k * 0.28;
                this.projectiles.push({
                  x: b.x, y: b.y, prevX: b.x, prevY: b.y,
                  vx: Math.cos(fa) * 690, vy: Math.sin(fa) * 690, speed: 690,
                  damage: 64, owner: b, team: 'red', weaponShort: 'VALK', kind: 'missile',
                  color: '#fde047', radius: 6.0, life: 1.7, splash: 82,
                  pierce: false, wallPierce: 0, overWalls: true, freeze: false, overheat: true,
                  implosion: false, chain: 0, bouncesLeft: 0, homingTarget: tgt, hitIds: new Set(), hitWalls: new Set(),
                });
              }
              this.audio.missile();
            }
          } else if (bType === 'tremor') {
            // TREMOR-X Subterranean Drill-Worm Signature Attacks!
            if (atk === 0 || atk === 2) {
              // Dive underground and race straight beneath the target Mech before erupting!
              b.burrowTimer = 1.65;
              const bDist = Math.min(720, bestD);
              b.burrowVx = Math.cos(wantA) * (bDist / 1.65);
              b.burrowVy = Math.sin(wantA) * (bDist / 1.65);
              this.audio.explosion();
              this.spawnSmoke(b.x, b.y, 7, 20, 75);
              this.showBanner('⚠ TREMOR-X BURROWED UNDERGROUND — WATCH FOR ERUPTION!', '#f59e0b', 1.8);
            } else {
              // 10-Way Radial Seismic Magma Shard Ring!
              for (let k = 0; k < 10; k++) {
                const fa = b.aimAngle + (k / 10) * Math.PI * 2;
                this.projectiles.push({
                  x: b.x, y: b.y, prevX: b.x, prevY: b.y,
                  vx: Math.cos(fa) * 610, vy: Math.sin(fa) * 610, speed: 610,
                  damage: 58, owner: b, team: 'red', weaponShort: 'TREMOR', kind: 'rpg',
                  color: '#fb923c', radius: 6.8, life: 1.6, splash: 78,
                  pierce: false, wallPierce: 0, overWalls: false, freeze: false, overheat: true,
                  implosion: false, chain: 0, bouncesLeft: 0, homingTarget: null, hitIds: new Set(), hitWalls: new Set(),
                });
              }
              this.audio.barrelBoom();
              this.showBanner('⚠ TREMOR-X SEISMIC FISSURE RING!', '#fb923c', 1.5);
            }
          } else if (bType === 'aeon') {
            // AEON CARRIER Twin-Core Mothership Signature Attacks!
            if (atk === 0) {
              // Launch 3-4 Assault Drones + Reinforce Carrier Shield!
              b.shieldHp = Math.min(950, (b.shieldHp || 0) + 550);
              const dCnt = b.phase >= 2 ? 4 : 3;
              for (let k = 0; k < dCnt; k++) {
                const da = (k / dCnt) * Math.PI * 2;
                this.drones.push({
                  id: 'aeon_dr_' + Math.random().toString(36).slice(2, 7), team: 'red', owner: b,
                  x: b.x + Math.cos(da) * 84, y: b.y + Math.sin(da) * 84,
                  vx: 0, vy: 0, hp: 100, maxHp: 100, radius: 14, life: 30, fireCd: 0.42, aimAngle: b.aimAngle, phase: k * 1.9,
                });
              }
              this.shockwaves.push({ x: b.x, y: b.y, r: 24, maxR: 250, color: '#c084fc', life: 0.44, maxLife: 0.44 });
              this.audio.ability();
              this.showBanner(`⚠ AEON CARRIER LAUNCHED ${dCnt} DRONE SWARM!`, '#c084fc', 1.7);
            } else if (atk === 1) {
              // Sweeping Twin Parallel Carrier Plasma Beams!
              b.laserState = 'charge';
              b.laserTimer = 1.25;
              b.laserSweepDir = Math.random() < 0.5 ? 1 : -1;
              b.laserAngle = wantA - b.laserSweepDir * 0.46;
              this.audio.emp();
              this.showBanner('⚠ AEON CARRIER CHARGING TWIN PLASMA BEAMS!', '#38f2ff', 1.4);
            } else {
              // Twin-Core Homing Plasma Orb Barrage!
              for (let k = -3; k <= 3; k++) {
                const fa = b.aimAngle + k * 0.20;
                this.projectiles.push({
                  x: b.x, y: b.y, prevX: b.x, prevY: b.y,
                  vx: Math.cos(fa) * 700, vy: Math.sin(fa) * 700, speed: 700,
                  damage: 54, owner: b, team: 'red', weaponShort: 'AEON', kind: 'plasma',
                  color: '#c084fc', radius: 6.4, life: 1.65, splash: 62,
                  pierce: false, wallPierce: 0, overWalls: true, freeze: false, overheat: false,
                  implosion: false, chain: 0, bouncesLeft: 0, guided: true, homingTarget: tgt, hitIds: new Set(), hitWalls: new Set(),
                });
              }
              this.audio.missile();
              this.showBanner('⚠ AEON CARRIER PLASMA BARRAGE!', '#e879f9', 1.5);
            }
          } else {
            // Colossus MK-IX Signature Attacks
            if (atk === 0) {
              b.laserState = 'charge';
              b.laserTimer = 1.25;
              b.laserSweepDir = Math.random() < 0.5 ? 1 : -1;
              b.laserAngle = wantA - b.laserSweepDir * 0.48;
              this.audio.emp();
              this.showBanner('⚠ IRONCLAD CHARGING THERMAL LASER!', '#fbbf24', 1.2);
            } else if (atk === 1) {
              const mCnt = 5 + b.phase * 2;
              for (let k = 0; k < mCnt; k++) {
                const fa = b.aimAngle + (k - (mCnt - 1) * 0.5) * 0.24;
                this.projectiles.push({
                  x: b.x, y: b.y, prevX: b.x, prevY: b.y,
                  vx: Math.cos(fa) * 620, vy: Math.sin(fa) * 620, speed: 620,
                  damage: 65, owner: b, team: 'red', weaponShort: 'SALVO', kind: 'missile',
                  color: '#f97316', radius: 6.2, life: 1.75,
                  splash: 85, pierce: false, wallPierce: 0, overWalls: true,
                  freeze: false, overheat: false, implosion: false, chain: 0, bouncesLeft: 0,
                  homingTarget: tgt, hitIds: new Set(), hitWalls: new Set(),
                });
              }
              this.audio.missile();
              this.showBanner('⚠ IRONCLAD MISSILE SALVO INCOMING!', '#f97316', 1.5);
            } else {
              const sRad = 320 + b.phase * 45;
              this.audio.explosion();
              this.camShake = 11;
              this.shockwaves.push({ x: b.x, y: b.y, r: 22, maxR: sRad, color: '#f43f5e', life: 0.48, maxLife: 0.48 });
              this.abilityFx.push({ type: 'launchring', x: b.x, y: b.y, maxR: sRad * 0.85, color: '#fde047', life: 0.42, maxLife: 0.42 });
              for (const m of this.mechs) {
                if (!m.alive || m.team !== 'blue' || m.jumpTimer > 0) continue;
                const d = Math.hypot(m.x - b.x, m.y - b.y);
                if (d < sRad) {
                  this.applyDamage(m, 95 + b.phase * 18, b, 'SEISMIC');
                  const ka = Math.atan2(m.y - b.y, m.x - b.x);
                  m.vx += Math.cos(ka) * 520; m.vy += Math.sin(ka) * 520;
                }
              }
            }
          }
        }
      }
    }

    triggerHitMarker(kind = 'hit') {
      if (!this.hitMarker) this.hitMarker = { timer: 0, maxTimer: 0.22, kind: 'hit' };
      const prio = { hit: 1, crit: 2, kill: 3 };
      const curActive = this.hitMarker.timer > 0 ? (prio[this.hitMarker.kind] || 1) : 0;
      if ((prio[kind] || 1) >= curActive) {
        const dur = kind === 'kill' ? 0.34 : kind === 'crit' ? 0.26 : 0.18;
        this.hitMarker.kind = kind;
        this.hitMarker.timer = dur;
        this.hitMarker.maxTimer = dur;
      }
      this.audio.hitMarker(kind);
    }

    addDamageArc(fromX, fromY, crit = false) {
      if (!this.player) return;
      const angle = Math.atan2(fromY - this.player.y, fromX - this.player.x);
      if (!this.damageArcs) this.damageArcs = [];
      this.damageArcs.push({ angle, life: 0.72, maxLife: 0.72, crit: !!crit });
      if (this.damageArcs.length > 8) this.damageArcs.shift();
    }

    damageBarrel(brl, dmg, attacker) {
      if (!brl || !brl.alive) return;
      brl.hp -= dmg;
      brl.lastAttacker = attacker || brl.lastAttacker;
      this.spawnBurst(brl.x, brl.y, '#fb923c', 6);
      if (attacker && attacker.isPlayer) {
        this.triggerHitMarker(brl.hp <= 0 ? 'crit' : 'hit');
      }
      if (brl.hp <= 0) {
        this.detonateBarrel(brl, brl.lastAttacker || attacker);
      }
    }

    detonateBarrel(brl, attacker) {
      if (!brl || !brl.alive) return;
      brl.alive = false;
      brl.hp = 0;
      brl.fuseTimer = 0;
      brl.respawnTimer = this.mode === 'testrange' ? 8.0 : 28.0;
      const blastR = 220;
      this.audio.barrelBoom();
      this.camShake = Math.min(14, this.camShake + 7.5);
      this.spawnBurst(brl.x, brl.y, '#fde047', 34);
      this.spawnBurst(brl.x, brl.y, '#f97316', 26);
      this.spawnSmoke(brl.x, brl.y, 9, 18, 72);
      this.shockwaves.push({ x: brl.x, y: brl.y, r: 16, maxR: blastR, color: '#f97316', life: 0.46, maxLife: 0.46 });
      this.abilityFx.push({ type: 'launchring', x: brl.x, y: brl.y, maxR: blastR * 0.82, color: '#fde047', life: 0.36, maxLife: 0.36 });
      this.scorchMarks.push({ x: brl.x, y: brl.y, r: 54 });
      if (this.scorchMarks.length > 55) this.scorchMarks.shift();
      this.addFloatText(brl.x, brl.y - 24, 'BOOM!', '#fde047', 17);

      // Shatter nearby destructible cracked cover walls!
      for (let wi = 0; wi < this.map.walls.length; wi++) {
        const w = this.map.walls[wi];
        if (!w.destructible || w.destroyed) continue;
        const cx = clamp(brl.x, w.x, w.x + w.w), cy = clamp(brl.y, w.y, w.y + w.h);
        if (Math.hypot(brl.x - cx, brl.y - cy) < blastR) {
          this.damageDestructibleWall(wi, 360, attacker);
        }
      }

      // Blast & knock back nearby Mechs (damages enemies of the shooter, or anyone nearby if neutral)
      for (const m of this.mechs) {
        if (!m.alive) continue;
        if (attacker && m.team === attacker.team && m !== attacker) continue;
        const d = Math.hypot(m.x - brl.x, m.y - brl.y);
        if (d < blastR) {
          const falloff = clamp(1 - (d / blastR) * 0.55, 0.35, 1);
          const selfMul = (m === attacker) ? 0.35 : 1.0;
          const bDmg = Math.round(220 * falloff * selfMul);
          const ka = Math.atan2(m.y - brl.y, m.x - brl.x);
          m.vx += Math.cos(ka) * 520 * falloff;
          m.vy += Math.sin(ka) * 520 * falloff;
          this.applyDamage(m, bDmg, attacker, 'BARREL', ka);
        }
      }

      // Also blast the Raid Boss if lured next to a volatile barrel!
      if ((this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive) {
        const bd = Math.hypot(this.boss.x - brl.x, this.boss.y - brl.y);
        if (bd < blastR + this.boss.radius) {
          const bDmg = 340;
          this.boss.hp = Math.max(0, this.boss.hp - bDmg);
          this.boss.hitFlash = 0.14;
          this.addFloatText(this.boss.x, this.boss.y - 34, `BARREL -${bDmg}!`, '#fde047', 16);
          if (attacker && attacker.isPlayer) this.triggerHitMarker(this.boss.hp <= 0 ? 'kill' : 'crit');
          if (this.boss.hp <= 0) {
            this.boss.alive = false;
            this.audio.explosion();
            if (this.mode === 'boss_raid') this.finishMatch('blue');
          }
        }
      }

      // Chain-detonate any other explosive barrel caught in the blast!
      for (const other of (this.barrels || [])) {
        if (!other.alive || other === brl) continue;
        if (Math.hypot(other.x - brl.x, other.y - brl.y) < 250) {
          other.lastAttacker = attacker || other.lastAttacker;
          if (other.fuseTimer <= 0) other.fuseTimer = 0.13;
        }
      }
    }

    explodeSplash(pr, directVictim = null) {
      this.audio.explosion();
      this.spawnBurst(pr.x, pr.y, pr.color || '#f97316', 18);
      this.spawnSmoke(pr.x, pr.y, 5, 13, 52);
      this.shockwaves.push({ x: pr.x, y: pr.y, r: 10, maxR: Math.max(65, pr.splash), color: pr.color || '#f97316', life: 0.28, maxLife: 0.28 });
      for (const brl of (this.barrels || [])) {
        if (!brl.alive) continue;
        if (Math.hypot(brl.x - pr.x, brl.y - pr.y) < pr.splash + brl.r) {
          this.damageBarrel(brl, Math.round(pr.damage * 0.9), pr.owner);
        }
      }
      for (let wi = 0; wi < this.map.walls.length; wi++) {
        const w = this.map.walls[wi];
        if (!w.destructible || w.destroyed) continue;
        const cx = clamp(pr.x, w.x, w.x + w.w), cy = clamp(pr.y, w.y, w.y + w.h);
        if (Math.hypot(pr.x - cx, pr.y - cy) < pr.splash) {
          this.damageDestructibleWall(wi, Math.round(pr.damage * 0.8), pr.owner);
        }
      }
      for (const m of this.mechs) {
        if (!m.alive || m.team === pr.team || m === directVictim) continue;
        const d = Math.hypot(m.x - pr.x, m.y - pr.y);
        if (d < pr.splash) {
          if (pr.freeze) m.slowTimer = Math.max(m.slowTimer, 2.5);
          this.applyDamage(m, Math.round(pr.damage * 0.65 * (1 - d / (pr.splash * 1.35))), pr.owner, pr.weaponShort);
        }
      }
    }

    // ---- Main Render (Arena OR Full-Screen Live Animated Mech Hangar Stage!) ----
    render() {
      if (this.screen === 'hangar') {
        if (this.hangarCtx && this.hangarCanvas) {
          R.drawHangarStage(this.hangarCtx, this.hangarCanvas.width, this.hangarCanvas.height, this.deck, this.activeDeckSlot, this.mechRanks, this.elapsed, this.weaponLevels, this.baySkins);
        }
        return;
      }

      const ctx = this.ctx;
      const w = this.viewW, h = this.viewH, zoom = this.cam.zoom;
      const sx = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
      const sy = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;

      ctx.fillStyle = this.map.bgCol;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5 + sx, h * 0.5 + sy);
      ctx.scale(zoom, zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      // Compute exact visible world viewport bounds for fast culling (5x less pixel fill & draw calls!)
      const halfW = (w * 0.5) / zoom + 130;
      const halfH = (h * 0.5) / zoom + 130;
      const vMinX = this.cam.x - halfW, vMaxX = this.cam.x + halfW;
      const vMinY = this.cam.y - halfH, vMaxY = this.cam.y + halfH;
      const inView = (x, y, pad = 60) => x + pad >= vMinX && x - pad <= vMaxX && y + pad >= vMinY && y - pad <= vMaxY;

      // Cropped Floor Blit: only draw the visible slice of the 3000x1900 arena floor!
      const fx0 = Math.max(0, Math.floor(vMinX));
      const fy0 = Math.max(0, Math.floor(vMinY));
      const fx1 = Math.min(this.floorCanvas.width, Math.ceil(vMaxX));
      const fy1 = Math.min(this.floorCanvas.height, Math.ceil(vMaxY));
      if (fx1 > fx0 && fy1 > fy0) {
        ctx.drawImage(this.floorCanvas, fx0, fy0, fx1 - fx0, fy1 - fy0, fx0, fy0, fx1 - fx0, fy1 - fy0);
      }
      R.drawDestructibleWalls(ctx, this.map, this.elapsed);
      for (const h of (this.map.hazards || [])) {
        if (inView(h.x, h.y, (h.r || 70) + 20)) R.drawMapHazard(ctx, h, this.elapsed);
      }

      // Subtle Armored Mech Boot Footprints + Hover Anti-Grav Energy Ripples on Arena Deck
      for (const fp of this.footprints) {
        if (!inView(fp.x, fp.y, 40)) continue;
        if (fp.hover) {
          const a = clamp(fp.life / (fp.maxLife || 0.9), 0, 1);
          ctx.save();
          ctx.strokeStyle = fp.color || '#38f2ff';
          ctx.globalAlpha = a * 0.34;
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(fp.x, fp.y, (fp.r || 16) * (1.25 - a * 0.35), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(fp.x, fp.y);
          ctx.rotate(fp.angle);
          ctx.fillStyle = `rgba(6, 9, 14, ${(fp.life / 5.5) * 0.28})`;
          ctx.fillRect(-5.5, -3, 11, 6);
          ctx.restore();
        }
      }

      for (const sc of this.scorchMarks) {
        if (!inView(sc.x, sc.y, sc.r + 10)) continue;
        ctx.fillStyle = 'rgba(6, 8, 10, 0.34)';
        ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(6, 8, 10, 0.28)';
        ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r * 0.56, 0, Math.PI * 2); ctx.fill();
      }

      if (this.mode === 'control') {
        for (const b of this.beacons) if (inView(b.x, b.y, b.r + 30)) R.drawBeacon(ctx, b, this.elapsed);
      } else if (this.mode === 'gemgrab') {
        if (inView(this.map.width * 0.5, this.map.height * 0.5, 110)) R.drawGemMine(ctx, this.map.width * 0.5, this.map.height * 0.5, this.elapsed);
        for (const gm of this.gems) if (inView(gm.x, gm.y, 30)) R.drawGemItem(ctx, gm, this.elapsed);
      } else if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
        for (const cr of this.powerCrates) if (inView(cr.x, cr.y, 45)) R.drawPowerCrate(ctx, cr, this.elapsed);
        for (const pc of this.powerCubes) if (inView(pc.x, pc.y, 35)) R.drawPowerCube(ctx, pc, this.elapsed);
      } else if (this.mode === 'heist') {
        for (const sf of this.safes) if (inView(sf.x, sf.y, 90)) R.drawHeistSafe(ctx, sf, this.elapsed);
      } else if (this.mode === 'payload' && this.payload) {
        R.drawPayloadConvoy(ctx, this.payload, this.elapsed);
      }
      for (const pad of this.repairPads) if (inView(pad.x, pad.y, 55)) R.drawRepairPad(ctx, pad, this.elapsed);
      for (const term of this.terminals) if (inView(term.x, term.y, 65)) R.drawMapTerminal(ctx, term, this.elapsed);
      for (const brl of (this.barrels || [])) if (inView(brl.x, brl.y, 60)) R.drawExplosiveBarrel(ctx, brl, this.elapsed);
      for (const st of this.orbitalStrikes) if (inView(st.x, st.y, (st.r || 120) + 20)) R.drawOrbitalStrike(ctx, st, this.elapsed);
      for (const mn of this.mines) if (inView(mn.x, mn.y, 30)) R.drawMine(ctx, mn, this.elapsed);
      for (const bar of this.barriers) if (inView(bar.x, bar.y, 130)) R.drawStasisBarrier(ctx, bar, this.elapsed);
      for (const dome of this.domes) if (inView(dome.x, dome.y, dome.r + 30)) R.drawTacticalDome(ctx, dome, this.elapsed);

      for (const ew of this.empWaves) if (inView(ew.x, ew.y, ew.maxR + 30)) R.drawEmpWave(ctx, ew, this.elapsed);

      for (const m of this.mechs) {
        if (m.alive && m.jumpTimer <= 0 && inView(m.x, m.y, 95)) R.drawArenaMech(ctx, m, this.elapsed, m.isPlayer);
      }
      if (this.remoteMechs) {
        for (const rm of this.remoteMechs.values()) {
          if (rm.alive && rm.jumpTimer <= 0 && inView(rm.x, rm.y, 95)) R.drawArenaMech(ctx, rm, this.elapsed, false);
        }
      }
      for (const m of this.mechs) {
        if (m.alive && m.jumpTimer > 0 && inView(m.x, m.y, 110)) R.drawArenaMech(ctx, m, this.elapsed, m.isPlayer);
      }
      if (this.remoteMechs) {
        for (const rm of this.remoteMechs.values()) {
          if (rm.alive && rm.jumpTimer > 0 && inView(rm.x, rm.y, 110)) R.drawArenaMech(ctx, rm, this.elapsed, false);
        }
      }
      if (this.player && this.player.alive && this.damageArcs && this.damageArcs.length) {
        R.drawDamageArcs(ctx, this.player.x, this.player.y, MECH_DEFS[this.player.mechId].radius, this.damageArcs);
      }
      if ((this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive && inView(this.boss.x, this.boss.y, 160)) {
        R.drawBossMech(ctx, this.boss, this.elapsed);
      }
      for (const dr of this.drones) {
        if (inView(dr.x, dr.y, 40)) R.drawSupportDrone(ctx, dr, this.elapsed);
      }
      if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
        R.drawStormZone(ctx, this.map.width * 0.5, this.map.height * 0.5, this.stormRadius, this.map.width, this.map.height, this.elapsed, { minX: vMinX, maxX: vMaxX, minY: vMinY, maxY: vMaxY });
      }

      if (this.lockTarget && this.lockPct > 0) R.drawLockReticle(ctx, this.lockTarget, this.lockPct, this.elapsed);

      // Billowing Dark Battlefield Smoke Plumes (culled to visible screen!)
      for (const sm of this.smoke) {
        if (!inView(sm.x, sm.y, sm.size + 10)) continue;
        const a = clamp(sm.life / sm.maxLife, 0, 1) * 0.48;
        ctx.fillStyle = `rgba(${sm.dark}, ${sm.dark + 3}, ${sm.dark + 6}, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.size, 0, Math.PI * 2); ctx.fill();
      }

      // Additive Bloom Layer: Lingering Beams, Special Ability VFX, Muzzle Flashes, Stylized Projectiles & Sparks!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const fx of this.abilityFx) if (inView(fx.x, fx.y, (fx.maxR || 90) + 30)) R.drawAbilityFx(ctx, fx, this.elapsed);
      for (const bt of this.beamTrails) R.drawBeamTrail(ctx, bt, this.elapsed);
      for (const sw of this.shockwaves) if (inView(sw.x, sw.y, sw.maxR + 20)) R.drawShockwave(ctx, sw);

      for (const ab of this.arcBolts) {
        const mx = (ab.x1 + ab.x2) * 0.5 + (Math.random() - 0.5) * 28;
        const my = (ab.y1 + ab.y2) * 0.5 + (Math.random() - 0.5) * 28;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(ab.x1, ab.y1); ctx.lineTo(mx, my); ctx.lineTo(ab.x2, ab.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      for (const mf of this.muzzleFlashes) if (inView(mf.x, mf.y, 40)) R.drawMuzzleFlash(ctx, mf);
      for (const pr of this.projectiles) if (inView(pr.x, pr.y, 60)) R.drawProjectile(ctx, pr, this.elapsed);

      for (const pt of this.particles) {
        if (!inView(pt.x, pt.y, 16)) continue;
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      for (const ft of this.floatTexts) {
        if (!inView(ft.x, ft.y, 60)) continue;
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        ctx.font = `900 ${ft.size}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090d12'; ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // Live Weather & Time-of-Day Lighting Shifts (Sandstorms / Snow Squalls / Volcanic Embers / Night-Ops!)
      R.drawLiveWeather(ctx, this.map.theme, w, h, this.elapsed, this.gfxMode);

      // Screen-Space Tactical Crosshair Hit-Marker (White Hit / Gold Backshot Crit / Crimson Kill X!)
      if (this.hitMarker && this.hitMarker.timer > 0) {
        R.drawHitMarker(ctx, this.mouse.x, this.mouse.y, this.hitMarker);
      }

      // Always-Visible On-Screen Edge Waypoints for Off-Screen Control Posts (A, B, C)!
      if (this.mode === 'control') {
        const padX = 46, padTop = 128, padBot = 165;
        ctx.save();
        for (const b of this.beacons) {
          const sx = (b.x - this.cam.x) * zoom + w * 0.5;
          const sy = (b.y - this.cam.y) * zoom + h * 0.5;
          if (sx >= padX && sx <= w - padX && sy >= padTop && sy <= h - padBot) continue;
          const ix = clamp(sx, padX, w - padX);
          const iy = clamp(sy, padTop, h - padBot);
          const ang = Math.atan2(sy - iy, sx - ix);
          const distM = Math.round(Math.hypot(b.x - this.player.x, b.y - this.player.y) / 24);
          const col = b.owner === 'blue' ? '#38bdf8' : b.owner === 'red' ? '#f87171' : '#e2e8f0';

          ctx.fillStyle = 'rgba(10, 16, 26, 0.88)';
          ctx.beginPath(); ctx.arc(ix, iy, 16, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();

          // Directional pointer arrow toward the off-screen Control Post
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(ix + Math.cos(ang) * 23, iy + Math.sin(ang) * 23);
          ctx.lineTo(ix + Math.cos(ang + 0.35) * 16, iy + Math.sin(ang + 0.35) * 16);
          ctx.lineTo(ix + Math.cos(ang - 0.35) * 16, iy + Math.sin(ang - 0.35) * 16);
          ctx.closePath(); ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(b.id, ix, iy - 3);
          ctx.fillStyle = col;
          ctx.font = '700 8.5px monospace';
          ctx.fillText(distM + 'm', ix, iy + 8);
        }
        ctx.restore();
      }

      // Off-Screen Gold Edge Pointers for Live Human Players so you can always spot where they are!
      if (this.remoteMechs && this.remoteMechs.size > 0) {
        const padX = 52, padTop = 92, padBot = 120;
        ctx.save();
        for (const rm of this.remoteMechs.values()) {
          if (!rm.alive) continue;
          const sx = (rm.x - this.cam.x) * zoom + w * 0.5;
          const sy = (rm.y - this.cam.y) * zoom + h * 0.5;
          if (sx >= padX && sx <= w - padX && sy >= padTop && sy <= h - padBot) continue;
          const ix = clamp(sx, padX, w - padX);
          const iy = clamp(sy, padTop, h - padBot);
          const ang = Math.atan2(sy - iy, sx - ix);
          ctx.fillStyle = 'rgba(10, 16, 26, 0.90)';
          ctx.beginPath(); ctx.arc(ix, iy, 15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2; ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(ix + Math.cos(ang) * 22, iy + Math.sin(ang) * 22);
          ctx.lineTo(ix + Math.cos(ang + 0.36) * 15, iy + Math.sin(ang + 0.36) * 15);
          ctx.lineTo(ix + Math.cos(ang - 0.36) * 15, iy + Math.sin(ang - 0.36) * 15);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 9px "Segoe UI", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★', ix, iy - 3);
          ctx.font = '800 8px "Segoe UI", sans-serif';
          ctx.fillText((rm.callsign || 'LIVE').slice(0, 6), ix, iy + 6);
        }
        ctx.restore();
      }

      // Pre-Match 3, 2, 1, FIGHT! Countdown Overlay
      if (this.countdownTimer > 0 || this.countdownGoTimer > 0) {
        ctx.save();
        const cx = w * 0.5;
        const cy = h * 0.46;
        if (this.countdownTimer > 0) {
          const num = Math.max(1, Math.ceil(this.countdownTimer));
          const frac = this.countdownTimer - Math.floor(this.countdownTimer); // 1 -> 0 each second
          const pop = 1 + Math.pow(frac, 2.2) * 0.48;
          const col = num === 3 ? '#38f2ff' : num === 2 ? '#fde047' : '#fb923c';

          // Subtle dark backdrop so battlefield stays visible underneath
          ctx.fillStyle = 'rgba(6, 11, 20, 0.34)';
          ctx.fillRect(0, 0, w, h);

          // Expanding pulse ring on each count
          const ringR = 54 + (1 - frac) * 58;
          ctx.globalAlpha = clamp(frac * 0.9, 0, 0.9);
          ctx.strokeStyle = col;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;

          // Mode + Map subtitle badge
          const gm = (typeof GAME_MODES !== 'undefined' && GAME_MODES.find((g) => g.id === this.mode));
          const titleTxt = `${gm ? gm.name.toUpperCase() : this.mode.toUpperCase()}  •  ${(this.map?.name || '').toUpperCase()}`;
          ctx.font = '900 15px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#050a14';
          ctx.strokeText(titleTxt, cx, cy - 88);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(titleTxt, cx, cy - 88);

          // Big bold animated countdown digit
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(pop, pop);
          ctx.transform(1, 0, -0.14, 1, 0, 0);
          ctx.font = '900 118px "Segoe UI", sans-serif';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 12;
          ctx.strokeStyle = '#050a14';
          ctx.strokeText(String(num), 0, 0);
          ctx.fillStyle = col;
          ctx.fillText(String(num), 0, 0);
          ctx.restore();

          ctx.font = '900 16px "Segoe UI", sans-serif';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#050a14';
          ctx.strokeText('GET READY!', cx, cy + 78);
          ctx.fillStyle = '#fde047';
          ctx.fillText('GET READY!', cx, cy + 78);
        } else {
          // Brief "FIGHT!" flash right as combat unlocks
          const a = clamp(this.countdownGoTimer / 0.85, 0, 1);
          const pop = 1.0 + (1 - a) * 0.32;
          ctx.globalAlpha = Math.min(1, a * 1.6);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 5 * a;
          ctx.beginPath(); ctx.arc(cx, cy, 70 + (1 - a) * 140, 0, Math.PI * 2); ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(pop, pop);
          ctx.transform(1, 0, -0.14, 1, 0, 0);
          ctx.font = '900 92px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 11;
          ctx.strokeStyle = '#050a14';
          ctx.strokeText('FIGHT!', 0, 0);
          ctx.fillStyle = '#fde047';
          ctx.fillText('FIGHT!', 0, 0);
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // ---- HUD & Minimap ----
    updateHUD() {
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const setBar = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = clamp(pct * 100, 0, 100) + '%'; };

      setTxt('fpsVal', `${this.measuredFps} FPS`);
      const mins = Math.floor(this.matchTime / 60);
      const secs = Math.floor(this.matchTime % 60);
      const clockStr = (this.mode === 'testrange' || this.mode === 'survival') ? (this.mode === 'survival' ? `W${this.survivalWave}` : '∞') : `${mins}:${secs < 10 ? '0' : ''}${secs}`;
      const timerEl = document.getElementById('matchTimer');
      if (timerEl) {
        timerEl.textContent = clockStr;
        timerEl.style.color = (this.mode !== 'testrange' && this.matchTime <= 30) ? '#f87171' : '#fde047';
      }

      if (this.mode === 'control') {
        setTxt('blueTeamLabel', 'BLUE SQUAD');
        setTxt('redTeamLabel', 'RED SQUAD');
        setTxt('clockLabel', 'TIME LEFT');
        setTxt('blueScoreVal', `${Math.round(this.blueScore)}%`);
        setTxt('redScoreVal', `${Math.round(this.redScore)}%`);
        setBar('blueScoreBar', this.blueScore / (CFG.CONTROL_POINT_TARGET || 100));
        setBar('redScoreBar', this.redScore / (CFG.CONTROL_POINT_TARGET || 100));
      } else if (this.mode === 'gemgrab') {
        const bg = this.getTeamGems('blue'), rg = this.getTeamGems('red');
        setTxt('blueTeamLabel', 'BLUE SHARDS');
        setTxt('redTeamLabel', 'RED SHARDS');
        setTxt('clockLabel', this.gemCountTeam ? `${this.gemCountTeam.toUpperCase()} COUNTDOWN: ${Math.ceil(this.gemCountdown)}s!` : 'SHARD RUSH');
        setTxt('blueScoreVal', `${bg}/10 ◆`);
        setTxt('redScoreVal', `${rg}/10 ◆`);
        setBar('blueScoreBar', bg / 10);
        setBar('redScoreBar', rg / 10);
      } else if (this.mode === 'showdown') {
        const aliveCnt = this.mechs.filter((m) => m.alive).length;
        const myCubes = this.player.powerCubes || 0;
        setTxt('blueTeamLabel', 'MECHS ALIVE');
        setTxt('redTeamLabel', 'CORE CELLS');
        setTxt('clockLabel', 'SOLO MECH STRIKE');
        setTxt('blueScoreVal', `${aliveCnt} / 10`);
        setTxt('redScoreVal', `⚡ ${myCubes}`);
        setBar('blueScoreBar', aliveCnt / 10);
        setBar('redScoreBar', Math.min(1, myCubes / 10));
      } else if (this.mode === 'duo_showdown') {
        const aliveTeams = new Set(this.mechs.filter((m) => m.alive).map((m) => m.team)).size;
        const mate = this.mechs.find((m) => m !== this.player && m.team === 'blue');
        const myCubes = this.player.powerCubes || (mate ? mate.powerCubes : 0) || 0;
        let clockLbl = 'DUO MECH STRIKE';
        if (!this.player.alive && mate && mate.alive) clockLbl = `RESPAWN IN ${Math.ceil(this.player.respawnTimer)}s`;
        else if (mate && !mate.alive && mate.respawnTimer < 900) clockLbl = `PARTNER IN ${Math.ceil(mate.respawnTimer)}s`;
        setTxt('blueTeamLabel', 'TEAMS ALIVE');
        setTxt('redTeamLabel', 'DUO CELLS');
        setTxt('clockLabel', clockLbl);
        setTxt('blueScoreVal', `${aliveTeams} / 5`);
        setTxt('redScoreVal', `⚡ ${myCubes}`);
        setBar('blueScoreBar', aliveTeams / 5);
        setBar('redScoreBar', Math.min(1, myCubes / 10));
      } else if (this.mode === 'boss_raid') {
        const bHpPct = this.boss ? Math.ceil((this.boss.hp / this.boss.maxHp) * 100) : 0;
        const aliveBlue = this.mechs.filter((m) => m.alive && m.team === 'blue').length;
        setTxt('blueTeamLabel', 'SQUAD ALIVE');
        setTxt('redTeamLabel', `${this.boss ? this.boss.callsign.split(' ')[0] : 'BOSS'} P${this.boss ? this.boss.phase : 1}`);
        setTxt('clockLabel', 'BOSS RAID');
        setTxt('blueScoreVal', `${aliveBlue} / 5`);
        setTxt('redScoreVal', `${bHpPct}%`);
        setBar('blueScoreBar', aliveBlue / 5);
        setBar('redScoreBar', bHpPct / 100);
      } else if (this.mode === 'survival') {
        const redLeft = this.mechs.filter((m) => m.alive && m.team === 'red').length + (this.boss && this.boss.alive ? 1 : 0);
        setTxt('blueTeamLabel', `LIVES: ${'♥'.repeat(Math.max(0, this.survivalLives || 0))}`);
        setTxt('redTeamLabel', `BEST WAVE: ${Math.max(this.bestSurvivalWave || 0, this.survivalWave || 1)}`);
        setTxt('clockLabel', 'HORDE SURVIVAL');
        setTxt('blueScoreVal', `WAVE ${this.survivalWave}`);
        setTxt('redScoreVal', `${redLeft} LEFT`);
        setBar('blueScoreBar', (this.survivalLives || 0) / 3);
        setBar('redScoreBar', Math.min(1, redLeft / 8));
      } else if (this.mode === 'payload') {
        const pct = Math.round(((this.payload && this.payload.progress) || 0) * 100);
        setTxt('blueTeamLabel', 'HOVER-CONVOY');
        setTxt('redTeamLabel', 'EXTRACTION');
        setTxt('clockLabel', this.payload && this.payload.status === 'contested' ? 'CONTESTED!' : 'CONVOY ESCORT');
        setTxt('blueScoreVal', `${pct}%`);
        setTxt('redScoreVal', `${100 - pct}% LEFT`);
        setBar('blueScoreBar', pct / 100);
        setBar('redScoreBar', (100 - pct) / 100);
      } else if (this.mode === 'testrange') {
        setTxt('blueTeamLabel', 'SANDBOX');
        setTxt('redTeamLabel', '0.8s ABILITY CD');
        setTxt('clockLabel', 'PROVING GROUND');
        setTxt('blueScoreVal', '1–3 SWAP');
        setTxt('redScoreVal', '4 DUMMIES');
        setBar('blueScoreBar', 1);
        setBar('redScoreBar', 1);
      } else if (this.mode === 'heist') {
        const bPct = Math.ceil(((this.safes[0]?.hp || 0) / 4500) * 100);
        const rPct = Math.ceil(((this.safes[1]?.hp || 0) / 4500) * 100);
        setTxt('blueTeamLabel', 'BLUE VAULT');
        setTxt('redTeamLabel', 'RED VAULT');
        setTxt('clockLabel', 'VAULT BREACHER');
        setTxt('blueScoreVal', `${bPct}%`);
        setTxt('redScoreVal', `${rPct}%`);
        setBar('blueScoreBar', bPct / 100);
        setBar('redScoreBar', rPct / 100);
      } else {
        const tgt = CFG.DEATHMATCH_TARGET || 25;
        setTxt('blueTeamLabel', 'BLUE KILLS');
        setTxt('redTeamLabel', 'RED KILLS');
        setTxt('clockLabel', 'TEAM DEATHMATCH');
        setTxt('blueScoreVal', `${this.blueKills}/${tgt}`);
        setTxt('redScoreVal', `${this.redKills}/${tgt}`);
        setBar('blueScoreBar', this.blueKills / tgt);
        setBar('redScoreBar', this.redKills / tgt);
      }

      for (const b of this.beacons) {
        const pill = document.getElementById('beacon_' + b.id);
        if (pill) {
          pill.style.display = this.mode === 'control' ? 'inline-flex' : 'none';
          pill.className = 'b-pill ' + b.owner;
        }
      }

      const p = this.player;
      const def = MECH_DEFS[p.mechId];
      const lw = WEAPON_DEFS[p.leftWeapon], rw = WEAPON_DEFS[p.rightWeapon];

      setTxt('mechTitle', `${def.name} (R${p.rank})`);
      setBar('playerHpBar', p.hp / p.maxHp);
      setTxt('playerHpText', `${Math.max(0, Math.ceil(p.hp))}/${p.maxHp}`);
      setTxt('arenaPtVal', `Platinum Coins: ${this.platinum} PC`);
      setTxt('kdaVal', `${this.playerKills} K / ${this.playerAssists} A / ${this.playerDeaths} D • ${this.platinum} PC`);

      const lMag = this.getMagSize(p, lw), lRld = this.getReloadTime(p, lw);
      const rMag = this.getMagSize(p, rw), rRld = this.getReloadTime(p, rw);
      setTxt('leftWeapName', `L: ${lw.short}`);
      setTxt('leftAmmoText', p.leftReload > 0 ? `RLD ${p.leftReload.toFixed(1)}s` : `${p.leftAmmo}/${lMag}`);
      setBar('leftAmmoBar', p.leftReload > 0 ? 1 - p.leftReload / lRld : p.leftAmmo / lMag);

      setTxt('rightWeapName', `R: ${rw.short}`);
      setTxt('rightAmmoText', p.rightReload > 0 ? `RLD ${p.rightReload.toFixed(1)}s` : `${p.rightAmmo}/${rMag}`);
      setBar('rightAmmoBar', p.rightReload > 0 ? 1 - p.rightReload / rRld : p.rightAmmo / rMag);

      const abReady = p.abilityCd <= 0;
      const abMaxCd = this.getAbilityCd(p, def);
      setTxt('abilityName', `${def.abilityName} (Space)`);
      setTxt('abilityStatus', abReady ? 'READY' : `${p.abilityCd.toFixed(1)}s`);
      setBar('abilityBar', abReady ? 1 : 1 - p.abilityCd / abMaxCd);
    }

    drawMinimap() {
      // Throttle radar redraws to every 2nd frame (~15 Hz) & use pre-baked 256x162 terrain thumbnail!
      this.miniFrameTick = ((this.miniFrameTick || 0) + 1) % 2;
      if (this.miniFrameTick !== 0) return;

      const ctx = this.miniCtx;
      const mw = this.miniCanvas.width, mh = this.miniCanvas.height;
      const sx = mw / this.map.width, sy = mh / this.map.height;

      // 1) Instant 1:1 Pre-Baked Miniature Terrain Snapshot (zero 3000x1900 downscale per frame!)
      if (this.miniFloorCanvas) {
        ctx.drawImage(this.miniFloorCanvas, 0, 0);
      } else {
        ctx.fillStyle = '#08101a';
        ctx.fillRect(0, 0, mw, mh);
      }

      // 2) Animated Cyan Tactical Radar Scanline Sweep
      const scanX = ((this.elapsed * 58) % (mw + 40)) - 20;
      const sg = ctx.createLinearGradient(scanX - 24, 0, scanX + 4, 0);
      sg.addColorStop(0, 'rgba(56, 242, 255, 0)');
      sg.addColorStop(1, 'rgba(56, 242, 255, 0.16)');
      ctx.fillStyle = sg;
      ctx.fillRect(scanX - 24, 0, 28, mh);

      // 3) Highlighted Cover Structures (crisp high-contrast edges)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.38)';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 0.8;
      for (const w of this.map.walls) {
        const wx = w.x * sx, wy = w.y * sy, ww = Math.max(2, w.w * sx), wh = Math.max(2, w.h * sy);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeRect(wx, wy, ww, wh);
      }

      // 4) Repair Pads (bright emerald '+' icons) & Active Interactive Terminals (Drone/Surge/Shield/Strike!)
      ctx.fillStyle = '#4ade80';
      for (const pad of this.repairPads) {
        if (pad.cooldown > 0) continue;
        const px = pad.x * sx, py = pad.y * sy;
        ctx.fillRect(px - 3, py - 1, 6, 2);
        ctx.fillRect(px - 1, py - 3, 2, 6);
      }
      for (const term of this.terminals) {
        if (term.cooldown > 0) continue;
        const tx = term.x * sx, ty = term.y * sy;
        ctx.fillStyle = term.kind === 'drone' ? '#38f2ff' : term.kind === 'overcharge' ? '#facc15' : term.kind === 'shield' ? '#60a5fa' : '#fb7185';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 3.8); ctx.lineTo(tx + 3.8, ty);
        ctx.lineTo(tx, ty + 3.8); ctx.lineTo(tx - 3.8, ty);
        ctx.closePath(); ctx.fill();
      }
      for (const dr of this.drones) {
        ctx.fillStyle = dr.team === 'blue' ? '#7dd3fc' : '#fda4af';
        ctx.beginPath(); ctx.arc(dr.x * sx, dr.y * sy, 2.5, 0, Math.PI * 2); ctx.fill();
      }

      // 5) Active Aegis Domes & Panther Barriers
      for (const dome of this.domes) {
        ctx.strokeStyle = dome.team === 'blue' ? 'rgba(56, 242, 255, 0.85)' : 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(dome.x * sx, dome.y * sy, dome.r * sx, 0, Math.PI * 2); ctx.stroke();
      }

      // 6) Mode-Specific Minimap Objectives (Beacons / Gem Mine / Showdown Storm / Heist Safes!)
      if (this.mode === 'control') {
        for (const b of this.beacons) {
          const bx = b.x * sx, by = b.y * sy;
          const col = b.owner === 'blue' ? '#38bdf8' : b.owner === 'red' ? '#f87171' : '#e2e8f0';
          ctx.fillStyle = b.owner === 'blue' ? 'rgba(56, 189, 248, 0.28)' : b.owner === 'red' ? 'rgba(248, 113, 113, 0.28)' : 'rgba(226, 232, 240, 0.18)';
          ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 9px "Segoe UI", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(b.id, bx, by + 0.5);
        }
      } else if (this.mode === 'gemgrab') {
        ctx.fillStyle = '#e879f9';
        ctx.beginPath(); ctx.arc(mw * 0.5, mh * 0.5, 5, 0, Math.PI * 2); ctx.fill();
        for (const gm of this.gems) {
          ctx.fillStyle = '#f5d0fe';
          ctx.beginPath(); ctx.arc(gm.x * sx, gm.y * sy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (this.mode === 'showdown' || this.mode === 'duo_showdown') {
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(mw * 0.5, mh * 0.5, this.stormRadius * sx, this.stormRadius * sy, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#86efac';
        for (const pc of this.powerCubes) ctx.fillRect(pc.x * sx - 1.5, pc.y * sy - 1.5, 3, 3);
      } else if ((this.mode === 'boss_raid' || this.mode === 'survival') && this.boss && this.boss.alive) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(this.boss.x * sx, this.boss.y * sy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8; ctx.stroke();
      } else if (this.mode === 'payload' && this.payload) {
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(this.payload.x * sx - 5, this.payload.y * sy - 4, 10, 8);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.strokeRect(this.payload.x * sx - 5, this.payload.y * sy - 4, 10, 8);
      } else if (this.mode === 'heist') {
        for (const sf of this.safes) {
          ctx.fillStyle = sf.team === 'blue' ? '#38f2ff' : '#f87171';
          ctx.fillRect(sf.x * sx - 5, sf.y * sy - 5, 10, 10);
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.2;
          ctx.strokeRect(sf.x * sx - 5, sf.y * sy - 5, 10, 10);
        }
      }

      // 7) Explosive Chokepoint Barrels + Player Vision Cone + Oriented Directional Mech Chevron Arrows!
      for (const brl of (this.barrels || [])) {
        if (!brl.alive) continue;
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(brl.x * sx, brl.y * sy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      if (this.player && this.player.alive) {
        const px = this.player.x * sx, py = this.player.y * sy;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(this.player.aimAngle || 0);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
        cg.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
        cg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 32, -0.45, 0.45); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      for (const m of this.mechs) {
        if (!m.alive) continue;
        if (m.team === 'red' && m.stealthTimer > 0) continue;
        const mx = m.x * sx, my = m.y * sy;
        const sz = m.isPlayer ? 5.6 : 4.2;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(m.aimAngle || 0);
        ctx.fillStyle = m.isPlayer ? '#fde047' : m.team === 'blue' ? '#38f2ff' : '#ff4d6d';
        ctx.strokeStyle = '#060a10';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sz, 0);
        ctx.lineTo(-sz * 0.75, sz * 0.72);
        ctx.lineTo(-sz * 0.35, 0);
        ctx.lineTo(-sz * 0.75, -sz * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (this.remoteMechs) {
        for (const rm of this.remoteMechs.values()) {
          if (!rm.alive) continue;
          const rx = rm.x * sx, ry = rm.y * sy;
          ctx.save();
          ctx.translate(rx, ry);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#060a10';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -5.5); ctx.lineTo(5.5, 0); ctx.lineTo(0, 5.5); ctx.lineTo(-5.5, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }

      // Subtle Outer Tactical Radar Bezel Header with live Match Timer
      const tm = Math.floor(this.matchTime / 60);
      const ts = Math.floor(this.matchTime % 60);
      ctx.fillStyle = 'rgba(6, 12, 20, 0.78)';
      ctx.fillRect(0, 0, mw, 14);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 8.5px monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`RADAR • ${this.map.name.toUpperCase()}`, 6, 7);
      ctx.fillStyle = this.matchTime <= 30 ? '#f87171' : '#fde047';
      ctx.textAlign = 'right';
      ctx.fillText(`${tm}:${ts < 10 ? '0' : ''}${ts}`, mw - 6, 7);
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
          this.fpsCount = 0; this.fpsAccum = 0;
        }

        try {
          this.updateLiveMultiplayer(dt);
          if (!this.paused && !this.isModalOpen()) {
            this.update(dt);
          }
          this.render();
        } catch (err) {
          console.error('Arena frame error:', err);
        }
        this.scheduleNextFrame();
      }, interval);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.mechArenaGame = new MechArenaGame();
  });
})(window);
