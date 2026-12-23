// ============================================================================
// RUSTSEA DRIFTER — EASY CUSTOMIZATION CONFIG
// Giant 24,000 x 24,000 Desolate Machine-Wasteland Sea & Massive Islands!
// Play as small robot UNIT-07, pilot a Fast-Running Bipedal Mech on land,
// load your Mech right onto your Armored Carrier Boat to cross the Rust-Sea!
// ============================================================================
(function (global) {
  'use strict';

  global.RUSTSEA_CONFIG = {
    // Laptop cooling & FPS defaults
    DEFAULT_FPS: 30,             // 20, 30, 45, 60
    DEFAULT_GFX_MODE: 'balanced', // 'eco' | 'balanced' | 'ultra'

    // GIANT 24,000 x 24,000 Desolate Archipelago World
    WORLD_SIZE: 24000,
    CHUNK_SIZE: 512,
    MAX_CACHED_CHUNKS: 48,

    // Smog-Day / Rust-Sunset / Ash-Night cycle (seconds)
    DAY_LENGTH_SECONDS: 240,

    // Starting Resources & UNIT-07 Small Robot Stats
    STARTING_SCRAP: 190,
    STARTING_ALLOY: 80,
    STARTING_CORES: 35,
    BOT_MAX_HP: 145,
    BOT_MAX_ENERGY: 100,
    BOT_SPEED: 235,

    // Fast-Running Wasteland Mech Stats (upgradable at Workshop B!)
    MECH_BASE_HP: 420,
    MECH_BASE_SPEED: 430,        // Blazing fast articulated running mech!
    MECH_GUN_DAMAGE: 30,

    // Armored Mech-Carrier Boat Stats (upgradable at Workshop B!)
    BOAT_BASE_HP: 380,
    BOAT_BASE_SPEED: 345,
    BOAT_TURN_SPEED: 2.45,
    BOAT_CANNON_DAMAGE: 38,
  };
})(window);
