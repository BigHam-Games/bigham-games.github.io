// ============================================================================
// AEGIS TITAN: FRONTLINE 2240 — EASY CUSTOMIZATION CONFIG
// Edit any values below and refresh Firefox to customize your game!
// ============================================================================
(function (global) {
  'use strict';

  global.TITAN_CONFIG = {
    // Laptop cooling & FPS defaults
    DEFAULT_FPS: 30,          // Adjustable in HUD: 20, 30, 45, 60
    DEFAULT_GFX_MODE: 'balanced', // 'eco' | 'balanced' | 'ultra'

    // Massive Natural Multi-Biome World Dimensions (8000 x 6400!)
    WORLD_W: 8000,
    WORLD_H: 6400,
    GRID_SIZE: 54,

    // Hero Tactical Exosuit Stats
    HERO_MAX_HP: 160,
    HERO_MAX_SHIELD: 120,
    HERO_SHIELD_REGEN: 20,
    HERO_SPEED: 265,
    HERO_SPRINT_SPEED: 380,
    HERO_DASH_SPEED: 630,
    STARTING_SCRAP: 340,

    // Weapons
    RIFLE_DAMAGE: 18,
    RIFLE_FIRE_RATE: 0.13,
    RAILGUN_DAMAGE: 95,

    // Enemy Camps & Raids
    AUTO_RAIDS_DEFAULT: true,
    RAID_INTERVAL_SECONDS: 45,
    FREE_BUILD_DEFAULT: false,
  };
})(window);
