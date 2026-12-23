// ============================================================================
// IRON CLASH: IRON CLASH — EASY CUSTOMIZATION CONFIG
// Giant Realistic 5v5 Arenas, 14 Unlockable Mechs, 14 Dual-Arm Weapons,
// Full-Screen Animated Mech Hangar & Platinum Coin Economy!
// ============================================================================
(function (global) {
  'use strict';

  global.MECHARENA_CONFIG = {
    // Laptop cooling & performance defaults
    DEFAULT_FPS: 30,              // 20, 30, 45, 60
    DEFAULT_GFX_MODE: 'balanced', // 'eco' | 'balanced' | 'ultra'

    // Match Rules
    TEAM_SIZE: 5,                 // 5v5 Squad Battles
    CONTROL_POINT_TARGET: 100,    // First squad to 100% Control Influence wins!
    DEATHMATCH_TARGET: 25,        // First squad to 25 Kills wins in TDM!
    MATCH_TIME_SECONDS: 230,      // 3:50 tactical match rounds!
    RESPAWN_DELAY: 3.0,

    // Platinum Coin Rewards (Balanced pace: earned on kills, assists, captures & round wins!)
    STARTING_PLATINUM: 200,
    KILL_PLATINUM: 30,            // +30 Platinum Coins (PC) every time you destroy an enemy mech!
    ASSIST_PLATINUM: 10,          // +10 PC when you damage an enemy and a teammate gets the kill!
    CAPTURE_PLATINUM: 5,          // +5 PC whenever you help capture a Control Post!
    ROUND_WIN_PLATINUM: 110,      // +110 PC when your team wins the round!
    ROUND_LOSS_PLATINUM: 35,      // +35 PC participation reward

    // Combat Feel
    BACKSHOT_CRIT_MULT: 1.45,     // Flanking behind enemy mechs deals bonus CRIT damage!
    LINKED_FIRE_DEFAULT: true,    // Left-Click fires BOTH arms (toggle with F)
  };
})(window);
