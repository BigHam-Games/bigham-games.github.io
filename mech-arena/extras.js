// Iron Clash: Mech Dominion — 28 Custom Skins Workshop, 22 Customized Pilots,
// Supply Drop Crates & Missions / Rank Track Catalog!
(function (global) {
  'use strict';

  // =========================================================================
  // 1) CUSTOM MECH PAINT & SKINS WORKSHOP (28 Skins Across 4 Categories!)
  // =========================================================================
  const SKIN_CATEGORIES = ['All', 'Military & Camo', 'Metallic & Gold', 'Neon & Cyber', 'Elemental & Apex'];

  const MECH_SKINS = {
    // ---- Military & Camo (7) ----
    default: {
      id: 'default', name: 'Factory Spec', category: 'Military & Camo', tier: 'Standard', costPt: 0,
      top: null, bot: null, trim: null, pattern: 'none',
      desc: 'Original factory military finish unique to each Mech chassis.',
    },
    tactical_camo: {
      id: 'tactical_camo', name: 'Woodland Camo', category: 'Military & Camo', tier: 'Uncommon', costPt: 140,
      top: '#526b4a', bot: '#243321', trim: '#a3e635', patCol: '#1f2e1b', pattern: 'camo',
      desc: 'Field-ready olive drab & forest splinter camo plating with tactical lime optics.',
    },
    desert_storm: {
      id: 'desert_storm', name: 'Desert Storm', category: 'Military & Camo', tier: 'Uncommon', costPt: 150,
      top: '#c9a679', bot: '#5c452d', trim: '#fbbf24', patCol: '#785a3a', pattern: 'camo',
      desc: 'Arid canyon tan & sandstone camouflage built for Red-Rock desert warfare.',
    },
    arctic_ops: {
      id: 'arctic_ops', name: 'Arctic Frost', category: 'Military & Camo', tier: 'Uncommon', costPt: 170,
      top: '#dbeafe', bot: '#475569', trim: '#38bdf8', patCol: '#94a3b8', pattern: 'camo',
      desc: 'Glacier-white ceramic composite armor with cryo-blue splinter camo.',
    },
    digital_urban: {
      id: 'digital_urban', name: 'Urban Digital', category: 'Military & Camo', tier: 'Rare', costPt: 200,
      top: '#64748b', bot: '#1e293b', trim: '#cbd5e1', patCol: '#334155', pattern: 'digital',
      desc: 'Pixelated slate-and-charcoal digital stealth blocks for city ops.',
    },
    jungle_tiger: {
      id: 'jungle_tiger', name: 'Jungle Tiger', category: 'Military & Camo', tier: 'Rare', costPt: 210,
      top: '#15803d', bot: '#052e16', trim: '#fde047', patCol: '#090d14', pattern: 'tiger',
      desc: 'Predatory emerald-and-obsidian tiger stripe warpaint with gold optics.',
    },
    hazard_ops: {
      id: 'hazard_ops', name: 'Industrial Hazard', category: 'Military & Camo', tier: 'Rare', costPt: 230,
      top: '#eab308', bot: '#422006', trim: '#fef08a', patCol: '#0f172a', pattern: 'hazard',
      desc: 'Heavy demolition yellow-and-black diagonal caution chevrons!',
    },

    // ---- Metallic & Gold (7) ----
    stealth_carbon: {
      id: 'stealth_carbon', name: 'Stealth Carbon', category: 'Metallic & Gold', tier: 'Rare', costPt: 220,
      top: '#334155', bot: '#0c1118', trim: '#94a3b8', patCol: '#070a0f', pattern: 'carbon',
      desc: 'Radar-absorbing matte carbon-fiber crosshatch weave with titanium trim.',
    },
    copper_forge: {
      id: 'copper_forge', name: 'Brushed Bronze', category: 'Metallic & Gold', tier: 'Rare', costPt: 240,
      top: '#d97706', bot: '#451a03', trim: '#fcd34d', patCol: '#78350f', pattern: 'chrome',
      desc: 'Burnished aerospace copper-bronze alloy with dark gunmetal seams.',
    },
    cobalt_steel: {
      id: 'cobalt_steel', name: 'Cobalt Titanium', category: 'Metallic & Gold', tier: 'Epic', costPt: 270,
      top: '#2563eb', bot: '#172554', trim: '#38f2ff', patCol: '#93c5fd', pattern: 'chrome',
      desc: 'Deep anodized sapphire-cobalt metallic finish with high-gloss bevels.',
    },
    emerald_alloy: {
      id: 'emerald_alloy', name: 'Emerald Titanium', category: 'Metallic & Gold', tier: 'Epic', costPt: 280,
      top: '#10b981', bot: '#064e3b', trim: '#a7f3d0', patCol: '#6ee7b7', pattern: 'chrome',
      desc: 'Mirror-anodized jade racing titanium engineered for elite strike squads.',
    },
    chrome_titanium: {
      id: 'chrome_titanium', name: 'Liquid Chrome', category: 'Metallic & Gold', tier: 'Epic', costPt: 300,
      top: '#f8fafc', bot: '#64748b', trim: '#7dd3fc', patCol: '#ffffff', pattern: 'chrome',
      desc: 'Mirror-polished aerospace liquid chrome that reflects arena floodlights!',
    },
    rose_gold: {
      id: 'rose_gold', name: 'Rose Gold Alloy', category: 'Metallic & Gold', tier: 'Epic', costPt: 330,
      top: '#fb7185', bot: '#4c0519', trim: '#fecdd3', patCol: '#fde68a', pattern: 'chrome',
      desc: 'Lustrous rose-gold & champagne metallic luxury battle plating.',
    },
    royal_gold: {
      id: 'royal_gold', name: '24K Gold Alloy', category: 'Metallic & Gold', tier: 'Legendary', costPt: 420,
      top: '#facc15', bot: '#713f12', trim: '#fef08a', patCol: '#ffffff', pattern: 'gold',
      desc: 'Pure solid-gold ceremonial battle armor with radiant mirror sparkles!',
    },

    // ---- Neon & Cyber (7) ----
    cyber_neon: {
      id: 'cyber_neon', name: 'Cyber Neon', category: 'Neon & Cyber', tier: 'Rare', costPt: 250,
      top: '#1e1b4b', bot: '#09071a', trim: '#38f2ff', patCol: '#38f2ff', pattern: 'neon',
      desc: 'Midnight synth-alloy hull etched with blazing electric cyan neon circuits!',
    },
    toxic_bio: {
      id: 'toxic_bio', name: 'Bio-Hazard Toxic', category: 'Neon & Cyber', tier: 'Rare', costPt: 260,
      top: '#1a2e05', bot: '#091202', trim: '#a3e635', patCol: '#84cc16', pattern: 'toxic',
      desc: 'Obsidian containment hull veined with pulsing radioactive acid lines!',
    },
    synthwave: {
      id: 'synthwave', name: 'Vaporwave 84', category: 'Neon & Cyber', tier: 'Epic', costPt: 290,
      top: '#db2777', bot: '#2e1065', trim: '#22d3ee', patCol: '#22d3ee', pattern: 'vapor',
      desc: 'Retro-futuristic hot magenta & electric turquoise synthwave racing stripes!',
    },
    midnight_pulse: {
      id: 'midnight_pulse', name: 'Midnight Pulse', category: 'Neon & Cyber', tier: 'Epic', costPt: 310,
      top: '#18181b', bot: '#050507', trim: '#f43f5e', patCol: '#f43f5e', pattern: 'neon',
      desc: 'Jet-black stealth chassis outlined in blazing crimson laser edges!',
    },
    plasma_grid: {
      id: 'plasma_grid', name: 'Plasma Matrix', category: 'Neon & Cyber', tier: 'Epic', costPt: 320,
      top: '#4c1d95', bot: '#1e0b36', trim: '#e879f9', patCol: '#c084fc', pattern: 'digital',
      desc: 'Hyper-violet cyber plating laced with an illuminated plasma holo-grid!',
    },
    crimson_apex: {
      id: 'crimson_apex', name: 'Crimson Apex', category: 'Neon & Cyber', tier: 'Epic', costPt: 340,
      top: '#dc2626', bot: '#3b080e', trim: '#fde047', patCol: '#fde047', pattern: 'tiger',
      desc: 'Elite tournament scarlet-and-gold champion warpaint!',
    },
    holo_prism: {
      id: 'holo_prism', name: 'Holo Prism', category: 'Neon & Cyber', tier: 'Legendary', costPt: 400,
      top: '#0284c7', bot: '#3b0764', trim: '#38f2ff', patCol: '#f472b6', pattern: 'holo',
      desc: 'Color-shifting prismatic hologram armor with shimmering cyber scanlines!',
    },

    // ---- Elemental & Apex (7) ----
    magma_forge: {
      id: 'magma_forge', name: 'Volcanic Magma', category: 'Elemental & Apex', tier: 'Epic', costPt: 320,
      top: '#451a14', bot: '#180907', trim: '#fb923c', patCol: '#f97316', pattern: 'magma',
      desc: 'Obsidian forge-cast armor veined with superheated molten magma cracks!',
    },
    glacier_crystal: {
      id: 'glacier_crystal', name: 'Frostbite Crystal', category: 'Elemental & Apex', tier: 'Epic', costPt: 330,
      top: '#bae6fd', bot: '#0c4a6e', trim: '#e0f2fe', patCol: '#38bdf8', pattern: 'frost',
      desc: 'Frozen diamond-blue crystalline armor radiating glacial cryo shimmer!',
    },
    storm_volt: {
      id: 'storm_volt', name: 'Thunderstorm', category: 'Elemental & Apex', tier: 'Epic', costPt: 350,
      top: '#312e81', bot: '#0f172a', trim: '#fde047', patCol: '#38f2ff', pattern: 'storm',
      desc: 'Storm-indigo titanium hull crackling with live electric lightning arcs!',
    },
    blood_moon: {
      id: 'blood_moon', name: 'Blood Moon', category: 'Elemental & Apex', tier: 'Legendary', costPt: 390,
      top: '#7f1d1d', bot: '#170406', trim: '#fb7185', patCol: '#ef4444', pattern: 'magma',
      desc: 'Dark eclipse crimson armor pulsing with an ominous scarlet glow!',
    },
    solar_flare: {
      id: 'solar_flare', name: 'Solar Flare', category: 'Elemental & Apex', tier: 'Legendary', costPt: 440,
      top: '#f59e0b', bot: '#7c2d12', trim: '#fef08a', patCol: '#ffffff', pattern: 'gold',
      desc: 'Superheated radiant sun-gold hull crowned with blinding solar flare sparks!',
    },
    dragon_scale: {
      id: 'dragon_scale', name: 'Imperial Dragon', category: 'Elemental & Apex', tier: 'Legendary', costPt: 460,
      top: '#1c1917', bot: '#090807', trim: '#facc15', patCol: '#dc2626', pattern: 'tiger',
      desc: 'Obsidian dragon-forged scale armor trimmed in molten crimson & gold!',
    },
    unreal_cosmic: {
      id: 'unreal_cosmic', name: 'Sovereign Nebula', category: 'Elemental & Apex', tier: 'Sovereign Exclusive', costPt: 0,
      requiresRank: 'unreal',
      top: '#7e22ce', bot: '#1e0b36', trim: '#38f2ff', patCol: '#e879f9', pattern: 'cosmic',
      desc: 'EXCLUSIVE RANK REWARD: Unlocks FREE at Sovereign Rank — pulsing violet-cyan nebula armor & cosmic starlight aura!',
    },
  };

  const SKIN_ORDER = Object.keys(MECH_SKINS);

  // =========================================================================
  // 2) 22 CUSTOMIZED & UPGRADEABLE MECH PILOTS (Unique Portrait Archetypes!)
  // =========================================================================
  const PILOT_CUSTOM_COLORS = [
    { id: 'default', name: 'Default', hex: null },
    { id: 'cyan',    name: 'Cyan',    hex: '#38f2ff' },
    { id: 'gold',    name: 'Gold',    hex: '#facc15' },
    { id: 'crimson', name: 'Crimson', hex: '#f43f5e' },
    { id: 'emerald', name: 'Emerald', hex: '#4ade80' },
    { id: 'violet',  name: 'Violet',  hex: '#c084fc' },
    { id: 'pink',    name: 'Neon Pink', hex: '#f472b6' },
    { id: 'white',   name: 'Arctic',  hex: '#f8fafc' },
    { id: 'obsidian',name: 'Obsidian',hex: '#1e293b' },
  ];

  const PILOTS = {
    rookie: {
      id: 'rookie', name: 'Cadet Vance', title: 'Academy Pilot', tier: 'Standard', costPt: 0,
      avatar: 'cadet', col: '#60a5fa', visor: '#38f2ff',
      badge: '+5% MECH HP',
      desc: 'Reliable frontline Mech pilot giving a steady +5% Max HP bonus to the assigned Bay.',
      bonuses: { hpMul: 1.05 },
    },
    nova: {
      id: 'nova', name: 'Sightline', title: 'Sniper Ace', tier: 'Rare', costPt: 220,
      avatar: 'sniper', col: '#38bdf8', visor: '#e0f2fe',
      badge: '+20% SNIPER DMG • +15% RELOAD',
      desc: 'Long-range marksman specialist: +20% damage with Sniper rifles and 15% faster weapon reloads!',
      bonuses: { weapCat: 'Sniper', weapDmgMul: 1.20, reloadMul: 0.85 },
    },
    viper_p: {
      id: 'viper_p', name: 'Fang', title: 'Scout Striker', tier: 'Rare', costPt: 230,
      avatar: 'respirator', col: '#4ade80', visor: '#bef264',
      badge: '+14% SPEED • +20% BACKSHOT',
      desc: 'Lightning flanker pilot: +14% Mech movement speed and +20% extra damage on flanking Backshot Crits!',
      bonuses: { speedMul: 1.14, backshotAdd: 0.20 },
    },
    pulse_p: {
      id: 'pulse_p', name: 'Dr. Pulse', title: 'Cyber Medic', tier: 'Rare', costPt: 240,
      avatar: 'medic', col: '#34d399', visor: '#a7f3d0',
      badge: '-15% ABILITY CD • +14% HP',
      desc: 'Battlefield biotech engineer: recharges your Bay Mech ability 15% faster with +14% Max HP!',
      bonuses: { cdMul: 0.85, hpMul: 1.14 },
    },
    mechcat_p: {
      id: 'mechcat_p', name: 'Neko-X', title: 'Cyber Recon', tier: 'Rare', costPt: 240,
      avatar: 'neko', col: '#f472b6', visor: '#38f2ff',
      badge: '+18% RELOAD • +12% SPEED',
      desc: 'Hyper-reflex cyber scout with holo-cat headset: +18% faster reloads and +12% movement speed!',
      bonuses: { reloadMul: 0.82, speedMul: 1.12 },
    },
    frost_p: {
      id: 'frost_p', name: 'Cryo-Rex', title: 'Cryo Commander', tier: 'Rare', costPt: 250,
      avatar: 'frost', col: '#7dd3fc', visor: '#e0f2fe',
      badge: '+22% GUIDED DMG • +12% HP',
      desc: 'Arctic ordnance officer: +22% damage on Guided weapons & +12% Mech armor integrity!',
      bonuses: { weapCat: 'Guided', weapDmgMul: 1.22, hpMul: 1.12 },
    },
    zephyra: {
      id: 'zephyra', name: 'Aero-K', title: 'Hover Specialist', tier: 'Epic', costPt: 260,
      avatar: 'aero', col: '#e879f9', visor: '#38f2ff',
      badge: '+18% HOVER SPD • +12% HP',
      desc: 'Anti-grav flight ace: +18% move speed & +12% HP on Hover Mechs (and +8% speed on legged Mechs)!',
      bonuses: { hoverSpeedMul: 1.18, speedMul: 1.08, hpMul: 1.12 },
    },
    breacher_p: {
      id: 'breacher_p', name: 'Kodiak', title: 'CQB Breacher', tier: 'Epic', costPt: 270,
      avatar: 'riot', col: '#ef4444', visor: '#fca5a5',
      badge: '+24% CQB DMG • -8% DMG TAKEN',
      desc: 'Point-blank brawler: +24% Close Quarters shotgun/arc damage and -8% incoming damage!',
      bonuses: { weapCat: 'Close Quarters', weapDmgMul: 1.24, dmgTakenMul: 0.92 },
    },
    ironhide: {
      id: 'ironhide', name: 'Major Steelback', title: 'Heavy Siege Tank', tier: 'Epic', costPt: 280,
      avatar: 'juggernaut', col: '#f59e0b', visor: '#fef08a',
      badge: '+22% MECH HP • +20% SHIELD',
      desc: 'Armored siege veteran: bolts +22% Max HP onto your Bay Mech and strengthens Shields by +20%!',
      bonuses: { hpMul: 1.22, shieldMul: 1.20 },
    },
    barrage_p: {
      id: 'barrage_p', name: 'Sgt. Barrage', title: 'Missile Commander', tier: 'Epic', costPt: 290,
      avatar: 'beret', col: '#f97316', visor: '#fde047',
      badge: '+22% MISSILE/GUIDED DMG',
      desc: 'Ordnance specialist: +22% weapon damage on all Missile & Guided launchers and +18% splash radius!',
      bonuses: { weapCats: ['Missile', 'Guided'], weapDmgMul: 1.22, splashMul: 1.18 },
    },
    pyro_p: {
      id: 'pyro_p', name: 'Blaze', title: 'Thermal Specialist', tier: 'Epic', costPt: 290,
      avatar: 'welder', col: '#fb923c', visor: '#fef08a',
      badge: '+24% SPLASH • +12% ALL DMG',
      desc: 'Volcanic forge demolitionist: +24% explosion splash radius and +12% weapon damage across the board!',
      bonuses: { splashMul: 1.24, allDmgMul: 1.12 },
    },
    volt_p: {
      id: 'volt_p', name: 'Arc-7', title: 'Energy Specialist', tier: 'Epic', costPt: 300,
      avatar: 'android', col: '#a855f7', visor: '#e9d5ff',
      badge: '+22% BEAM DMG • +12% ROF',
      desc: 'Synthetic plasma gunner: +22% Beam & Energy weapon damage and +12% faster fire rate on all weapons!',
      bonuses: { weapCat: 'Beam & Energy', weapDmgMul: 1.22, rofMul: 0.88 },
    },
    drake_p: {
      id: 'drake_p', name: 'Vex', title: 'Cyber Hacker', tier: 'Epic', costPt: 310,
      avatar: 'mohawk', col: '#22d3ee', visor: '#f472b6',
      badge: '+20% ASSAULT DMG • +15% ROF',
      desc: 'Underground tech-rebel: +20% Assault weapon damage and +15% faster fire rate!',
      bonuses: { weapCat: 'Assault', weapDmgMul: 1.20, rofMul: 0.85 },
    },
    shogun_p: {
      id: 'shogun_p', name: 'Kuroblade', title: 'Samurai Duelist', tier: 'Epic', costPt: 320,
      avatar: 'samurai', col: '#dc2626', visor: '#fde047',
      badge: '+15% SPEED • +14% ALL DMG',
      desc: 'Cyber-bushido warrior in horned kabuto armor: +15% speed and +14% damage on every weapon!',
      bonuses: { speedMul: 1.15, allDmgMul: 1.14 },
    },
    valkyrie_p: {
      id: 'valkyrie_p', name: 'Freya', title: 'Sky-Jump Ace', tier: 'Epic', costPt: 330,
      avatar: 'valkyrie', col: '#fb7185', visor: '#fef08a',
      badge: '-18% ABILITY CD • +15% SPD',
      desc: 'Winged aerial striker: recharges Jump-Jets & abilities 18% faster with +15% move speed!',
      bonuses: { cdMul: 0.82, speedMul: 1.15 },
    },
    phantom_p: {
      id: 'phantom_p', name: 'Wraith', title: 'Ghost Infiltrator', tier: 'Epic', costPt: 340,
      avatar: 'hood', col: '#c084fc', visor: '#38f2ff',
      badge: '+25% BACKSHOT • +14% SPD',
      desc: 'Cloaked shadow operative: +25% bonus flanking Backshot Crit damage and +14% speed!',
      bonuses: { backshotAdd: 0.25, speedMul: 1.14 },
    },
    aegis_p: {
      id: 'aegis_p', name: 'Paladin', title: 'Shield Warden', tier: 'Legendary', costPt: 380,
      avatar: 'knight', col: '#38bdf8', visor: '#ffffff',
      badge: '+32% SHIELD • -12% DMG TAKEN',
      desc: 'Templar armor defender: +32% stronger Mech Shields and 12% incoming damage reduction!',
      bonuses: { shieldMul: 1.32, dmgTakenMul: 0.88, hpMul: 1.10 },
    },
    titan_p: {
      id: 'titan_p', name: 'Atlas', title: 'Fortress Captain', tier: 'Legendary', costPt: 400,
      avatar: 'horns', col: '#d97706', visor: '#fde047',
      badge: '+28% MECH HP • +24% SHIELD',
      desc: 'Colossal siege tank commander: massive +28% Max HP and +24% Shield strength!',
      bonuses: { hpMul: 1.28, shieldMul: 1.24 },
    },
    chrono_p: {
      id: 'chrono_p', name: 'Chronos', title: 'Time Engineer', tier: 'Legendary', costPt: 410,
      avatar: 'chrono', col: '#facc15', visor: '#38f2ff',
      badge: '-22% ABILITY CD • +20% RELOAD',
      desc: 'Temporal reactor architect: cuts ability cooldowns by 22% and reloads 20% faster!',
      bonuses: { cdMul: 0.78, reloadMul: 0.80 },
    },
    reaper_p: {
      id: 'reaper_p', name: 'Grim', title: 'Apex Executioner', tier: 'Legendary', costPt: 420,
      avatar: 'skull', col: '#f43f5e', visor: '#fde047',
      badge: '+28% BACKSHOT • +14% ALL DMG',
      desc: 'Chromium-skull bounty hunter: +28% Backshot Crit power and +14% damage with every weapon!',
      bonuses: { backshotAdd: 0.28, allDmgMul: 1.14, rofMul: 0.92 },
    },
    apex_p: {
      id: 'apex_p', name: 'Commander Solaris', title: 'Legendary Ace', tier: 'Legendary', costPt: 450,
      avatar: 'crown', col: '#facc15', visor: '#38f2ff',
      badge: '+15% ALL DMG • +16% HP • -12% CD',
      desc: 'Supreme League Legend: boosts ALL weapon damage by +15%, Mech HP by +16%, and cuts ability cooldown by 12%!',
      bonuses: { allDmgMul: 1.15, hpMul: 1.16, cdMul: 0.88, speedMul: 1.07 },
    },
    emperor_p: {
      id: 'emperor_p', name: 'High Sovereign', title: 'Mythic Supreme', tier: 'Legendary', costPt: 540,
      avatar: 'emperor', col: '#c084fc', visor: '#fde047',
      badge: '+18% ALL DMG • +20% HP • -16% CD',
      desc: 'Apex Galactic Sovereign: +18% ALL weapon damage, +20% ALL Mech HP, -16% ability cooldown & +10% speed!',
      bonuses: { allDmgMul: 1.18, hpMul: 1.20, cdMul: 0.84, speedMul: 1.10 },
    },
  };

  const PILOT_ORDER = Object.keys(PILOTS);
  const MAX_PILOT_LEVEL = 5;

  // Compute scaled Pilot bonuses based on Pilot Level (Lv 1 -> Lv 5: each level strengthens perks!)
  function getScaledPilotBonuses(pilotId, level = 1) {
    const p = PILOTS[pilotId] || PILOTS.rookie;
    const lv = Math.max(1, Math.min(MAX_PILOT_LEVEL, level || 1));
    const scale = 1 + (lv - 1) * 0.20; // +20% stronger bonus per Pilot Level!
    const b = p.bonuses || {};
    const out = {};
    if (b.weapCat) out.weapCat = b.weapCat;
    if (b.weapCats) out.weapCats = b.weapCats;
    if (b.hpMul) out.hpMul = 1 + (b.hpMul - 1) * scale;
    if (b.speedMul) out.speedMul = 1 + (b.speedMul - 1) * scale;
    if (b.hoverSpeedMul) out.hoverSpeedMul = 1 + (b.hoverSpeedMul - 1) * scale;
    if (b.shieldMul) out.shieldMul = 1 + (b.shieldMul - 1) * scale;
    if (b.allDmgMul) out.allDmgMul = 1 + (b.allDmgMul - 1) * scale;
    if (b.weapDmgMul) out.weapDmgMul = 1 + (b.weapDmgMul - 1) * scale;
    if (b.splashMul) out.splashMul = 1 + (b.splashMul - 1) * scale;
    if (b.backshotAdd) out.backshotAdd = b.backshotAdd * scale;
    if (b.reloadMul) out.reloadMul = Math.max(0.55, 1 - (1 - b.reloadMul) * scale);
    if (b.cdMul) out.cdMul = Math.max(0.55, 1 - (1 - b.cdMul) * scale);
    if (b.rofMul) out.rofMul = Math.max(0.62, 1 - (1 - b.rofMul) * scale);
    if (b.dmgTakenMul) out.dmgTakenMul = Math.max(0.72, 1 - (1 - b.dmgTakenMul) * scale);
    return out;
  }

  // =========================================================================
  // 3) SUPPLY DROP CRATES (Bronze / Gold / Cyber Animated Unboxing!)
  // =========================================================================
  const CRATE_TYPES = {
    bronze: {
      id: 'bronze',
      name: 'Bronze Supply Crate',
      costPt: 140,
      col: '#d97706', accent: '#fde68a', dark: '#451a03',
      oddsText: '60–130 PC Cache • Uncommon/Rare Skins • Pilots • Micro Chips',
      desc: 'Field drop crate packed with Platinum Coins and a solid chance at Skins, Micro Upgrades, or Pilots!',
    },
    gold: {
      id: 'gold',
      name: 'Gold Tactical Crate',
      costPt: 320,
      col: '#facc15', accent: '#fef9c3', dark: '#713f12',
      oddsText: 'High Chance: Rare/Epic Weapons, Mechs, Pilots, Skins or 140–270 PC!',
      desc: 'High-value tactical crate with boosted odds for Epic Mechs, Weapons, Pilots, and PC caches!',
    },
    cyber: {
      id: 'cyber',
      name: 'Cyber Legendary Crate',
      costPt: 580,
      col: '#c084fc', accent: '#38f2ff', dark: '#3b0764',
      oddsText: 'GUARANTEED Unlock (Legendary/Epic Mech, Weapon, Pilot or Skin) or 350 PC!',
      desc: 'Top-secret cyber vault crate! Guarantees a brand-new high-tier Mech, Weapon, Pilot, Skin, or 350 PC cache!',
    },
  };
  const CRATE_ORDER = ['bronze', 'gold', 'cyber'];

  // =========================================================================
  // 4) MISSIONS & RANK REWARDS TRACK MILESTONES!
  // =========================================================================
  const MISSIONS = [
    { id: 'm_kills_5',   title: 'Mech Hunter',      desc: 'Destroy 5 enemy Mechs in live matches',            stat: 'kills',     target: 5,  rewardPt: 75,  rewardCrate: 'bronze' },
    { id: 'm_crits_3',   title: 'Flank Assassin',   desc: 'Land 3 Backshot Crits behind enemy Mechs',         stat: 'crits',     target: 3,  rewardPt: 70,  rewardCrate: null },
    { id: 'm_caps_3',    title: 'Beacon Striker',   desc: 'Help capture 3 Relay Beacons',                     stat: 'captures',  target: 3,  rewardPt: 65,  rewardCrate: 'bronze' },
    { id: 'm_drones_2',  title: 'Anti-Air Ace',     desc: 'Shoot down 2 enemy Support Drones',                stat: 'drones',    target: 2,  rewardPt: 70,  rewardCrate: null },
    { id: 'm_walls_3',   title: 'Wall Breacher',    desc: 'Shatter 3 destructible cracked cover walls',       stat: 'walls',     target: 3,  rewardPt: 80,  rewardCrate: 'bronze' },
    { id: 'm_wins_2',    title: 'Arena Victor',     desc: 'Win 2 matches in any Arena game mode',             stat: 'wins',      target: 2,  rewardPt: 110, rewardCrate: 'gold' },
    { id: 'm_boss_1',    title: 'Titan Slayer',     desc: 'Defeat a Raid Boss in Boss Raid mode',             stat: 'bossKills', target: 1,  rewardPt: 170, rewardCrate: 'cyber' },
    { id: 'm_kills_20',  title: 'Iron Legend',      desc: 'Rack up 20 total Mech eliminations',               stat: 'kills',     target: 20, rewardPt: 145, rewardCrate: 'gold' },
  ];

  const TROPHY_ROAD = [
    { id: 'tr_1',  rp: 50,   label: '50 RP',     title: 'First Blood Cache',       rewardPt: 65,  rewardCrate: 'bronze' },
    { id: 'tr_2',  rp: 150,  label: '150 RP',    title: 'Recruit Veteran Drop',    rewardPt: 85,  rewardCrate: 'bronze' },
    { id: 'tr_3',  rp: 300,  label: '300 RP',    title: 'Vanguard Division Crate', rewardPt: 110, rewardCrate: 'gold' },
    { id: 'tr_4',  rp: 500,  label: '500 RP',    title: 'Tactical Armory Bonus',   rewardPt: 135, rewardCrate: 'gold' },
    { id: 'tr_5',  rp: 700,  label: '700 RP',    title: 'Striker Armory Vault',    rewardPt: 160, rewardCrate: 'gold' },
    { id: 'tr_6',  rp: 900,  label: '900 RP',    title: 'Commander Cyber Drop',    rewardPt: 190, rewardCrate: 'cyber' },
    { id: 'tr_7',  rp: 1200, label: '1200 RP',   title: 'Warlord Bounty Vault',    rewardPt: 230, rewardCrate: 'cyber' },
    { id: 'tr_8',  rp: 1500, label: '1500 RP',   title: 'Apex Warchest',           rewardPt: 290, rewardCrate: 'cyber' },
    { id: 'tr_9',  rp: 1700, label: '1700 RP',   title: 'Overlord Treasury',       rewardPt: 360, rewardCrate: 'cyber' },
    { id: 'tr_10', rp: 1900, label: 'SOVEREIGN', title: 'Sovereign Nebula Honors', rewardPt: 500, rewardCrate: 'cyber', unlockSkin: 'unreal_cosmic' },
  ];

  // ---- 22 COMPLETELY CUSTOMIZED PILOT PORTRAIT ARTWORKS (Supports Live Suit & Visor Customization!) ----
  function renderPilotPortraitSVG(pilotId, size = 54, custom = null) {
    const p = PILOTS[pilotId] || PILOTS.rookie;
    const suit = (custom && custom.suit && custom.suit !== 'default') ? custom.suit : p.col;
    const visor = (custom && custom.visor && custom.visor !== 'default') ? custom.visor : p.visor;
    const uid = `pg_${p.id}_${size}_${(suit || '').replace('#', '')}`;
    const av = p.avatar || 'cadet';

    let head = '';
    if (av === 'sniper') {
      // Hooded Sniper + Glowing Monocular Target Scope
      head = `
        <path d="M13 44 C13 15 21 8 32 8 C43 8 51 15 51 44 Z" fill="#1e293b" stroke="${suit}" stroke-width="2"/>
        <path d="M20 26 C20 17 25 14 32 14 C39 14 44 17 44 26 L42 38 L32 41 L22 38 Z" fill="#0f172a"/>
        <circle cx="37" cy="27" r="6.5" fill="#090d14" stroke="${suit}" stroke-width="2"/>
        <circle cx="37" cy="27" r="3.6" fill="${visor}"/>
        <rect x="21" y="25" width="9" height="4" rx="1.5" fill="${visor}" opacity="0.7"/>
        <path d="M24 35h16" stroke="${suit}" stroke-width="2"/>`;
    } else if (av === 'respirator') {
      // Stealth Gas-Mask Respirator + Twin Slanted Eyes
      head = `
        <path d="M18 30 C18 15 24 10 32 10 C40 10 46 15 46 30 L43 42 L21 42 Z" fill="#1e293b" stroke="${suit}" stroke-width="1.8"/>
        <polygon points="21,23 30,26 28,30 20,27" fill="${visor}"/>
        <polygon points="43,23 34,26 36,30 44,27" fill="${visor}"/>
        <circle cx="24" cy="37" r="4.5" fill="#0f172a" stroke="${suit}" stroke-width="1.8"/>
        <circle cx="40" cy="37" r="4.5" fill="#0f172a" stroke="${suit}" stroke-width="1.8"/>
        <rect x="28" y="34" width="8" height="7" rx="2" fill="#334155" stroke="${suit}" stroke-width="1.4"/>`;
    } else if (av === 'medic') {
      // Clean White Bio-Dome Visor + Glowing Medical Cross
      head = `
        <path d="M17 30 C17 14 23 10 32 10 C41 10 47 14 47 30 C47 39 41 43 32 43 C23 43 17 39 17 30 Z" fill="#e2e8f0" stroke="#0b1220" stroke-width="1.8"/>
        <path d="M21 24 Q32 20 43 24 L42 34 Q32 38 22 34 Z" fill="#064e3b" stroke="${suit}" stroke-width="1.6"/>
        <rect x="30" y="13" width="4" height="9" rx="1" fill="${suit}"/>
        <rect x="27.5" y="15.5" width="9" height="4" rx="1" fill="${suit}"/>
        <path d="M25 29h14" stroke="${visor}" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (av === 'neko') {
      // Cyber Cat-Ear Recon Headset + Neon Holo-Glasses
      head = `
        <polygon points="16,22 20,7 27,16" fill="#1e293b" stroke="${suit}" stroke-width="2"/>
        <polygon points="48,22 44,7 37,16" fill="#1e293b" stroke="${suit}" stroke-width="2"/>
        <polygon points="18,19 20.5,11 24,16" fill="${visor}"/>
        <polygon points="46,19 43.5,11 40,16" fill="${visor}"/>
        <path d="M18 30 C18 17 24 13 32 13 C40 13 46 17 46 30 C46 39 40 43 32 43 C24 43 18 39 18 30 Z" fill="#334155" stroke="#090d14" stroke-width="1.6"/>
        <rect x="19" y="24" width="26" height="8" rx="4" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M24 28h5M35 28h5" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`;
    } else if (av === 'frost') {
      // Ice-Crystal Crowned Frost Helm
      head = `
        <polygon points="22,16 26,5 30,14 32,4 34,14 38,5 42,16" fill="${visor}" stroke="#0c4a6e" stroke-width="1.4"/>
        <path d="M18 31 C18 17 24 13 32 13 C40 13 46 17 46 31 L42 42 L22 42 Z" fill="#cbd5e1" stroke="#0c4a6e" stroke-width="1.8"/>
        <polygon points="21,25 43,25 39,33 25,33" fill="${suit}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M26 29h12" stroke="#ffffff" stroke-width="2"/>`;
    } else if (av === 'aero') {
      // Sleek Hover-Flight Winged Visor + Halo Ring
      head = `
        <path d="M8 22 L18 20 L18 30 Z" fill="${suit}"/>
        <path d="M56 22 L46 20 L46 30 Z" fill="${suit}"/>
        <ellipse cx="32" cy="28" rx="14" ry="15" fill="#2e1065" stroke="${suit}" stroke-width="2"/>
        <path d="M20 26 Q32 18 44 26 Q32 34 20 26 Z" fill="${visor}" stroke="#090d14" stroke-width="1.2"/>
        <path d="M22 14 Q32 8 42 14" fill="none" stroke="${visor}" stroke-width="2.2"/>`;
    } else if (av === 'riot') {
      // Heavy Riot Breacher Helm + Slotted Armored Grill
      head = `
        <rect x="16" y="12" width="32" height="31" rx="8" fill="#334155" stroke="${suit}" stroke-width="2"/>
        <rect x="19" y="22" width="26" height="7" rx="2" fill="${visor}"/>
        <rect x="21" y="32" width="22" height="8" rx="2" fill="#0f172a" stroke="${suit}" stroke-width="1.4"/>
        <path d="M25 32v8M32 32v8M39 32v8" stroke="#64748b" stroke-width="1.8"/>`;
    } else if (av === 'juggernaut') {
      // Brutalist Tank Dome Blast-Helm + Heavy Jaw Guard
      head = `
        <path d="M14 32 C14 14 21 9 32 9 C43 9 50 14 50 32 L46 43 L18 43 Z" fill="#475569" stroke="#090d14" stroke-width="2"/>
        <rect x="18" y="24" width="28" height="5" rx="1.5" fill="${visor}"/>
        <path d="M16 33 L24 38 L40 38 L48 33" fill="none" stroke="${suit}" stroke-width="3"/>
        <circle cx="20" cy="18" r="2" fill="${suit}"/><circle cx="44" cy="18" r="2" fill="${suit}"/>`;
    } else if (av === 'beret') {
      // Commander Beret + Tactical Goggles + Headset
      head = `
        <path d="M18 32 C18 19 24 14 32 14 C40 14 46 19 46 32 C46 39 40 43 32 43 C24 43 18 39 18 32 Z" fill="#64748b" stroke="#090d14" stroke-width="1.6"/>
        <path d="M15 20 C17 9 33 7 49 15 C45 21 26 22 15 20 Z" fill="${suit}" stroke="#090d14" stroke-width="1.8"/>
        <rect x="19" y="24" width="11" height="8" rx="3" fill="${visor}" stroke="#090d14" stroke-width="1.5"/>
        <rect x="34" y="24" width="11" height="8" rx="3" fill="${visor}" stroke="#090d14" stroke-width="1.5"/>
        <line x1="30" y1="28" x2="34" y2="28" stroke="#090d14" stroke-width="2"/>`;
    } else if (av === 'welder') {
      // Thermal Blast Welder Mask + Flame Crest
      head = `
        <polygon points="27,13 32,4 37,13" fill="${visor}"/>
        <path d="M16 18 L48 18 L45 41 L32 45 L19 41 Z" fill="#292524" stroke="${suit}" stroke-width="2"/>
        <rect x="21" y="24" width="22" height="7" rx="2" fill="${visor}"/>
        <path d="M24 35h16M26 39h12" stroke="${suit}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (av === 'android') {
      // Synthetic Android Crania + Glowing Arc Nodes
      head = `
        <polygon points="22,10 42,10 47,26 42,42 22,42 17,26" fill="#1e1b4b" stroke="${suit}" stroke-width="2"/>
        <circle cx="26" cy="26" r="4" fill="${visor}"/><circle cx="38" cy="26" r="4" fill="${visor}"/>
        <path d="M25 35 L29 33 L35 33 L39 35" fill="none" stroke="${visor}" stroke-width="2"/>
        <circle cx="14" cy="26" r="3" fill="${visor}"/><circle cx="50" cy="26" r="3" fill="${visor}"/>`;
    } else if (av === 'mohawk') {
      // Neon Cyber-Mohawk + Sharp HUD Shades
      head = `
        <polygon points="29,4 35,4 37,17 27,17" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M19 30 C19 18 24 14 32 14 C40 14 45 18 45 30 L41 42 L23 42 Z" fill="#1e293b" stroke="${suit}" stroke-width="1.8"/>
        <polygon points="18,24 46,24 43,31 32,29 21,31" fill="${suit}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M22 27h20" stroke="#ffffff" stroke-width="1.6"/>`;
    } else if (av === 'samurai') {
      // Horned Kabuto Samurai Helmet + Oni Faceplate!
      head = `
        <path d="M15 20 L8 9 L24 15 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M49 20 L56 9 L40 15 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M16 30 C16 16 23 12 32 12 C41 12 48 16 48 30 L44 43 L20 43 Z" fill="${suit}" stroke="#090d14" stroke-width="1.8"/>
        <polygon points="21,25 30,27 29,31 21,29" fill="${visor}"/>
        <polygon points="43,25 34,27 35,31 43,29" fill="${visor}"/>
        <path d="M23 36 L32 33 L41 36 L38 41 L26 41 Z" fill="#0f172a" stroke="${visor}" stroke-width="1.4"/>`;
    } else if (av === 'valkyrie') {
      // Feathered Winged Valkyrie Crest Helm!
      head = `
        <path d="M18 25 L6 11 L13 28 L8 32 L19 34 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M46 25 L58 11 L51 28 L56 32 L45 34 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M19 30 C19 16 24 11 32 11 C40 11 45 16 45 30 L41 42 L23 42 Z" fill="${suit}" stroke="#090d14" stroke-width="1.8"/>
        <path d="M22 26 L32 31 L42 26 L40 33 L32 36 L24 33 Z" fill="${visor}"/>`;
    } else if (av === 'hood') {
      // Hooded Shadow Shroud + Glowing Phantom Eyes!
      head = `
        <path d="M12 44 C12 13 21 7 32 7 C43 7 52 13 52 44 Z" fill="#1e1b4b" stroke="${suit}" stroke-width="2"/>
        <path d="M20 39 C20 20 25 14 32 14 C39 14 44 20 44 39 Z" fill="#05070c"/>
        <polygon points="23,27 30,29 25,31" fill="${visor}"/>
        <polygon points="41,27 34,29 39,31" fill="${visor}"/>`;
    } else if (av === 'knight') {
      // Templar T-Visor Paladin Helm!
      head = `
        <path d="M17 16 L32 9 L47 16 L45 41 L32 45 L19 41 Z" fill="#e2e8f0" stroke="${suit}" stroke-width="2"/>
        <path d="M21 24 H43 V29 H34.5 V40 H29.5 V29 H21 Z" fill="#0f172a" stroke="${suit}" stroke-width="1.4"/>
        <rect x="23" y="25.5" width="18" height="2.2" fill="${visor}"/>`;
    } else if (av === 'horns') {
      // Twin-Horned Siege Fortress Titan Helm!
      head = `
        <path d="M18 20 C10 17 8 10 14 6 C14 12 18 14 23 15 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M46 20 C54 17 56 10 50 6 C50 12 46 14 41 15 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <rect x="16" y="13" width="32" height="30" rx="7" fill="${suit}" stroke="#090d14" stroke-width="1.8"/>
        <rect x="20" y="24" width="24" height="6" rx="2" fill="#090d14"/>
        <rect x="22" y="25.5" width="20" height="3" fill="${visor}"/>`;
    } else if (av === 'chrono') {
      // Golden Clockwork Halo + Split Chrono-Visor!
      head = `
        <circle cx="32" cy="24" r="20" fill="none" stroke="${suit}" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="32" cy="28" r="14" fill="#1e293b" stroke="${suit}" stroke-width="2"/>
        <circle cx="32" cy="28" r="7" fill="${visor}" stroke="#090d14" stroke-width="1.5"/>
        <path d="M32 23v5l4 2" fill="none" stroke="#090d14" stroke-width="2" stroke-linecap="round"/>`;
    } else if (av === 'skull') {
      // Chromium Cyber-Skull Executioner Mask!
      head = `
        <path d="M18 28 C18 14 24 10 32 10 C40 10 46 14 46 28 C46 34 42 38 40 42 L24 42 C22 38 18 34 18 28 Z" fill="#cbd5e1" stroke="#090d14" stroke-width="1.8"/>
        <circle cx="26" cy="27" r="4.5" fill="#090d14"/><circle cx="38" cy="27" r="4.5" fill="#090d14"/>
        <circle cx="26" cy="27" r="2.2" fill="${suit}"/><circle cx="38" cy="27" r="2.2" fill="${suit}"/>
        <polygon points="32,31 30,35 34,35" fill="#090d14"/>
        <path d="M27 38v4M32 38v4M37 38v4" stroke="#090d14" stroke-width="1.8"/>`;
    } else if (av === 'crown') {
      // Royal Winged Gold Commander Crown!
      head = `
        <polygon points="18,16 22,6 28,13 32,4 36,13 42,6 46,16" fill="${suit}" stroke="#090d14" stroke-width="1.5"/>
        <path d="M18 30 C18 17 24 14 32 14 C40 14 46 17 46 30 L42 42 L22 42 Z" fill="#1e293b" stroke="${suit}" stroke-width="1.8"/>
        <path d="M21 25 L43 25 L40 33 L32 35 L24 33 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>`;
    } else if (av === 'emperor') {
      // Mythic Galactic Overlord Sovereign Crown + Star Optics!
      head = `
        <polygon points="14,18 20,4 27,13 32,2 37,13 44,4 50,18" fill="${visor}" stroke="${suit}" stroke-width="1.6"/>
        <path d="M17 31 C17 17 23 13 32 13 C41 13 47 17 47 31 L42 43 L22 43 Z" fill="#2e1065" stroke="${visor}" stroke-width="2"/>
        <polygon points="21,25 31,28 22,31" fill="${visor}"/>
        <polygon points="43,25 33,28 42,31" fill="${visor}"/>
        <circle cx="32" cy="19" r="2.5" fill="#38f2ff"/>`;
    } else {
      // Classic Tactical Academy Helmet
      head = `
        <path d="M18 30 C18 16 24 11 32 11 C40 11 46 16 46 30 C46 38 40 43 32 43 C24 43 18 38 18 30 Z" fill="#334155" stroke="#0b1220" stroke-width="1.8"/>
        <path d="M21 18 Q32 12 43 18" fill="none" stroke="${suit}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M21 26 L43 26 L41 33 L32 35 L23 33 Z" fill="${visor}" stroke="#090d14" stroke-width="1.4"/>
        <path d="M24 28 L38 28" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="48" y1="25" x2="50" y2="14" stroke="${visor}" stroke-width="1.8" stroke-linecap="round"/>`;
    }

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex-shrink:0;" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${suit}" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#0b1220"/>
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="12" fill="url(#${uid})" stroke="${suit}" stroke-width="2"/>
        <path d="M10 60 C12 45 20 42 32 42 C44 42 52 45 54 60 Z" fill="#1e293b" stroke="${suit}" stroke-width="1.6"/>
        <path d="M24 43 L32 52 L40 43" fill="none" stroke="${visor}" stroke-width="2"/>
        ${head}
      </svg>
    `;
  }

  function renderCrateSVG(crateId, size = 66) {
    const c = CRATE_TYPES[crateId] || CRATE_TYPES.bronze;
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex-shrink:0;" aria-hidden="true">
        <defs>
          <linearGradient id="cg_${c.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${c.accent}"/>
            <stop offset="45%" stop-color="${c.col}"/>
            <stop offset="100%" stop-color="${c.dark}"/>
          </linearGradient>
        </defs>
        <rect x="7" y="13" width="50" height="40" rx="7" fill="url(#cg_${c.id})" stroke="#090d14" stroke-width="2.6"/>
        <rect x="11" y="17" width="42" height="12" rx="3" fill="rgba(9,13,20,0.34)" stroke="${c.accent}" stroke-width="1.2"/>
        <line x1="7" y1="31" x2="57" y2="31" stroke="#090d14" stroke-width="3"/>
        <rect x="25" y="25" width="14" height="13" rx="3" fill="#0f172a" stroke="${c.accent}" stroke-width="2"/>
        <circle cx="32" cy="31.5" r="3.2" fill="${c.accent}"/>
        <path d="M16 13 L22 7 L42 7 L48 13" fill="none" stroke="${c.col}" stroke-width="3" stroke-linejoin="round"/>
      </svg>
    `;
  }

  global.MechArenaExtras = {
    MECH_SKINS,
    SKIN_ORDER,
    SKIN_CATEGORIES,
    PILOTS,
    PILOT_ORDER,
    PILOT_CUSTOM_COLORS,
    MAX_PILOT_LEVEL,
    getScaledPilotBonuses,
    CRATE_TYPES,
    CRATE_ORDER,
    MISSIONS,
    TROPHY_ROAD,
    renderPilotPortraitSVG,
    renderCrateSVG,
  };
})(window);
