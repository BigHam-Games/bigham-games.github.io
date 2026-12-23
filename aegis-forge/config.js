// ============================================================================
// AEGIS FORGE 2199 — EASY CUSTOMIZATION CONFIG
// You can edit any numbers below and refresh Firefox to customize the game!
// ============================================================================
(function (global) {
  'use strict';

  global.AEGIS_CONFIG = {
    // Performance & laptop cooling defaults
    DEFAULT_FPS: 30,         // Options in UI: 20, 30, 45, 60
    DEFAULT_ECO_MODE: true,  // Keeps resolution 1x for cooler laptop temps

    // Hero Exosuit stats
    HERO_MAX_HP: 140,
    HERO_MAX_SHIELD: 100,
    HERO_SHIELD_REGEN: 18,   // Shield/sec after avoiding hits
    HERO_SPEED: 235,
    HERO_SPRINT_SPEED: 330,
    HERO_DASH_SPEED: 560,
    STARTING_SCRAP: 260,

    // Weapons
    RIFLE_DAMAGE: 16,
    RIFLE_FIRE_RATE: 0.14,   // Seconds between plasma bolts
    RAILGUN_DAMAGE: 78,
    RAILGUN_CHARGE_TIME: 0.55,

    // Wave / War Machine settings
    AUTO_WAVES_DEFAULT: true,
    WAVE_PREP_SECONDS: 24,   // Calm building time between war machine waves
    FREE_BUILD_DEFAULT: false,

    // World size
    WORLD_W: 3200,
    WORLD_H: 2400,
    GRID_SIZE: 52,           // Tactical building snap grid spacing
  };
})(window);
