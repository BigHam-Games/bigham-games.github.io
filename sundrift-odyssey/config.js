// ============================================================================
// SUNDRIFT ODYSSEY — EASY CUSTOMIZATION CONFIG
// Giant 24,000 x 24,000 Seamless 2D Open-Sea & Archipelago Adventure!
// Edit any values below and refresh Firefox to customize your adventure.
// ============================================================================
(function (global) {
  'use strict';

  global.SUNDRIFT_CONFIG = {
    // Laptop cooling & FPS defaults
    DEFAULT_FPS: 30,             // 20, 30, 45, 60
    DEFAULT_GFX_MODE: 'balanced', // 'eco' | 'balanced' | 'ultra'

    // GIANT 24,000 x 24,000 World!
    WORLD_SIZE: 24000,
    CHUNK_SIZE: 512,
    MAX_CACHED_CHUNKS: 48,

    // Day / Sunset / Moonlit Night cycle (seconds per full day)
    DAY_LENGTH_SECONDS: 240,

    // Starting Resources & Stats
    STARTING_GOLD: 140,
    STARTING_TIMBER: 60,
    STARTING_STONE: 30,
    HERO_MAX_HP: 140,
    HERO_SPEED: 220,

    // Ship Base Stats (upgradable at Shipyard B!)
    SHIP_BASE_HP: 280,
    SHIP_BASE_SPEED: 295,
    SHIP_TURN_SPEED: 2.35,
    CANNON_BASE_DAMAGE: 32,
  };
})(window);
