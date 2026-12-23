// ============================================================================
// AEGIS TITAN 3D: FRONTIER 2245 — EASY CUSTOMIZATION CONFIG
// Edit any numbers below and refresh Firefox to customize your 3D game!
// ============================================================================
(function (global) {
  'use strict';

  global.TITAN3D_CONFIG = {
    // Laptop cooling & FPS defaults
    DEFAULT_FPS: 30,            // 20, 30, 45, 60
    DEFAULT_GFX_MODE: 'balanced', // 'eco' | 'balanced' | 'ultra'

    // 3D World Dimensions (world meters)
    WORLD_SIZE: 1200,           // 1200m x 1200m 3D mountain frontier!
    TERRAIN_RES: 180,           // 180x180 high-detail heightmap mesh (64,800 triangles!)
    WATER_LEVEL: -3.2,

    // Hero Exosuit Stats
    HERO_MAX_HP: 160,
    HERO_MAX_SHIELD: 120,
    HERO_SPEED: 34,
    HERO_SPRINT_SPEED: 52,
    HERO_JUMP_FORCE: 28,
    STARTING_SCRAP: 360,

    // Weapons
    RIFLE_DAMAGE: 20,
    RIFLE_FIRE_RATE: 0.14,
    RAILGUN_DAMAGE: 105,

    // Raids & Sandbox
    AUTO_RAIDS_DEFAULT: true,
    RAID_INTERVAL_SECONDS: 45,
    MAX_RAIDS_PER_WINDOW: 10,        // Max 10 raids allowed within 2 minutes!
    RAID_LIMIT_WINDOW_SECONDS: 120,  // 2-minute rolling raid limit window
    MOUSE_SENSITIVITY: 0.0032,
    FREE_BUILD_DEFAULT: false,
  };
})(window);
