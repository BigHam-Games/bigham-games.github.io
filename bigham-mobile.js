// ============================================================================
// BigHam Games — Universal Cell Phone Mode & Multi-Touch Virtual Controls
// Adds a toggleable Phone Mode (saved in localStorage, auto-enabled on mobile
// touchscreens) with a Left Analog Move Joystick, Right Twin-Stick Aim & Fire
// (or 3D Look Pad), and Game-Specific Action Buttons — auto-hides in menus!
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_KEY = 'bigham_phone_mode_v1';

  function injectStyles() {
    if (document.getElementById('bigham-mobile-css')) return;
    const style = document.createElement('style');
    style.id = 'bigham-mobile-css';
    style.textContent = `
      body.phone-mode {
        touch-action: manipulation;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      body.phone-mode canvas {
        touch-action: none;
      }
      body.phone-mode #hintBox,
      body.phone-mode .controls-hint,
      body.phone-mode #controlsHint,
      body.phone-mode .key-hints {
        display: none !important;
      }
      /* Compact bottom HUD in Iron Clash when Phone Mode is active so thumbsticks never cover HP/Radar */
      body.phone-mode #arenaBottomDock {
        bottom: 6px !important;
        padding: 0 132px !important;
        justify-content: center !important;
        gap: 6px !important;
      }
      body.phone-mode #combatHud {
        width: min(320px, 52vw) !important;
        padding: 5px 8px !important;
      }
      body.phone-mode #radarBox {
        display: none !important;
      }

      /* Hide all menus/HUD while playing in Phone Mode on non-Mech-Dominion games */
      body.phone-mode.bm-hide-menus #topBar,
      body.phone-mode.bm-hide-menus #leftHud,
      body.phone-mode.bm-hide-menus #bossBarWrap,
      body.phone-mode.bm-hide-menus #radarBox,
      body.phone-mode.bm-hide-menus #hintBox,
      body.phone-mode.bm-hide-menus #bottomBar,
      body.phone-mode.bm-hide-menus #camHint,
      body.phone-mode.bm-hide-menus #lockBanner,
      body.phone-mode.bm-hide-menus .vitals-panel,
      body.phone-mode.bm-hide-menus .top-actions,
      body.phone-mode.bm-hide-menus .minimap-wrap,
      body.phone-mode.bm-hide-menus .hotbar-wrap {
        display: none !important;
      }

      /* Centered Pause / Resume pill when menus are brought back in Phone Mode */
      #bmPausePill {
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 44;
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 11px 22px;
        border-radius: 14px;
        border: 2px solid #38f2ff;
        background: rgba(10, 16, 28, 0.92);
        color: #f8fafc;
        font: 900 15px "Segoe UI", sans-serif;
        letter-spacing: 0.6px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65), 0 0 20px rgba(56, 242, 255, 0.28);
        cursor: pointer;
        pointer-events: auto;
        touch-action: manipulation;
      }
      #bmPausePill small {
        font-size: 11px;
        font-weight: 700;
        color: #93c5fd;
        letter-spacing: 0.25px;
      }
      body.phone-mode #bmPausePill.visible {
        display: flex;
      }
      @media (max-width: 900px) {
        body.phone-mode:not(.bm-desktop-layout) #leftHud,
        body.phone-mode:not(.bm-desktop-layout) .left-hud,
        body.phone-mode:not(.bm-desktop-layout) .minimap-wrap {
          transform: scale(0.76);
          transform-origin: top left;
        }
        body.phone-mode:not(.bm-desktop-layout) .minimap-wrap {
          transform-origin: top right;
        }
        body.phone-mode:not(.bm-desktop-layout) .hangar-stage-wrap {
          height: 155px !important;
        }
        body.phone-mode:not(.bm-desktop-layout) .mode-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        }
        body.phone-mode:not(.bm-desktop-layout) .mode-card.span-6,
        body.phone-mode:not(.bm-desktop-layout) .mode-card.span-4,
        body.phone-mode:not(.bm-desktop-layout) .mode-card.span-3,
        body.phone-mode:not(.bm-desktop-layout) .mode-card.span-12 {
          grid-column: span 2 !important;
        }
        body.phone-mode:not(.bm-desktop-layout) .brawl-topbar {
          flex-wrap: wrap !important;
          gap: 8px !important;
        }
        body.phone-mode:not(.bm-desktop-layout) .shop-grid,
        body.phone-mode:not(.bm-desktop-layout) .micro-grid {
          grid-template-columns: 1fr !important;
        }
      }

      /* Phone Toggle Button Active Glow */
      [data-phone-toggle].phone-active {
        background: linear-gradient(135deg, #0284c7, #0d9488) !important;
        border-color: #38f2ff !important;
        color: #ffffff !important;
        box-shadow: 0 0 12px rgba(56, 242, 255, 0.45);
      }

      /* Floating Multi-Touch Virtual Gamepad Overlay */
      #bighamTouchOverlay {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 48;
        display: none;
        touch-action: none;
      }
      body.phone-mode #bighamTouchOverlay.visible {
        display: block;
      }

      .bm-stick {
        position: fixed;
        width: 118px;
        height: 118px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(15, 23, 42, 0.45) 0%, rgba(15, 23, 42, 0.72) 100%);
        border: 2px solid rgba(56, 242, 255, 0.46);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), inset 0 0 14px rgba(56, 242, 255, 0.14);
        pointer-events: auto;
        touch-action: none;
      }
      .bm-stick.left {
        left: max(12px, env(safe-area-inset-left, 12px));
        bottom: max(14px, env(safe-area-inset-bottom, 14px));
      }
      .bm-stick.right {
        right: max(12px, env(safe-area-inset-right, 12px));
        bottom: max(14px, env(safe-area-inset-bottom, 14px));
        border-color: rgba(251, 146, 60, 0.62);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), inset 0 0 14px rgba(251, 146, 60, 0.18);
      }
      .bm-stick-lbl {
        position: absolute;
        top: 6px;
        left: 0;
        right: 0;
        text-align: center;
        font: 900 9px "Segoe UI", sans-serif;
        letter-spacing: 0.7px;
        color: rgba(226, 232, 240, 0.72);
        pointer-events: none;
      }
      .bm-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 48px;
        height: 48px;
        margin: -24px 0 0 -24px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #e0f2fe, #38bdf8 55%, #0369a1);
        border: 2px solid #ffffff;
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.55);
        pointer-events: none;
        transition: transform 0.04s linear;
      }
      .bm-stick.right .bm-knob {
        background: radial-gradient(circle at 35% 30%, #fef08a, #f97316 55%, #9a3412);
      }

      /* Right-Side Thumb Action Cluster (sits neatly above right stick!) */
      .bm-actions {
        position: fixed;
        right: max(12px, env(safe-area-inset-right, 12px));
        bottom: calc(max(14px, env(safe-area-inset-bottom, 14px)) + 128px);
        display: flex;
        flex-wrap: wrap-reverse;
        justify-content: flex-end;
        gap: 7px;
        max-width: 215px;
        pointer-events: none;
      }
      .bm-btn {
        min-width: 52px;
        height: 44px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1.8px solid rgba(148, 163, 184, 0.55);
        background: rgba(12, 20, 34, 0.84);
        color: #f8fafc;
        font: 900 11px "Segoe UI", sans-serif;
        letter-spacing: 0.3px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
        pointer-events: auto;
        touch-action: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .bm-btn.primary {
        background: linear-gradient(135deg, rgba(2, 132, 199, 0.92), rgba(14, 116, 144, 0.92));
        border-color: #38f2ff;
      }
      .bm-btn.accent {
        background: linear-gradient(135deg, rgba(217, 119, 6, 0.92), rgba(180, 83, 9, 0.92));
        border-color: #fde047;
      }
      .bm-btn.danger {
        background: linear-gradient(135deg, rgba(220, 38, 38, 0.92), rgba(153, 27, 27, 0.92));
        border-color: #fca5a5;
      }
      .bm-btn.mini {
        min-width: 36px;
        height: 34px;
        padding: 0 8px;
        font-size: 10.5px;
      }
      .bm-btn.pressed {
        transform: scale(0.92);
        filter: brightness(1.22);
      }

      /* Left Secondary Quick Pill (e.g. Bay swap / Hangar / Map above Left Stick) */
      .bm-left-extras {
        position: fixed;
        left: max(12px, env(safe-area-inset-left, 12px));
        bottom: calc(max(14px, env(safe-area-inset-bottom, 14px)) + 128px);
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        max-width: 170px;
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);
  }

  const KEY_CODE_MAP = {
    ' ': 'Space',
    'arrowup': 'ArrowUp',
    'arrowdown': 'ArrowDown',
    'arrowleft': 'ArrowLeft',
    'arrowright': 'ArrowRight',
    'shift': 'ShiftLeft',
    'escape': 'Escape',
  };

  function resolveCode(key) {
    const low = String(key).toLowerCase();
    if (KEY_CODE_MAP[low]) return KEY_CODE_MAP[low];
    if (low.length === 1 && low >= 'a' && low <= 'z') return 'Key' + low.toUpperCase();
    if (low.length === 1 && low >= '0' && low <= '9') return 'Digit' + low;
    return key;
  }

  function sendKey(type, key) {
    const code = resolveCode(key);
    const ev = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }

  function init() {
    const cfg = global.BIGHAM_MOBILE_CFG || {
      canvasId: 'gameCanvas',
      aimMode: 'twinstick',
      buttons: [
        { label: '⚡ SPECIAL', key: 'q', style: 'primary' },
        { label: '💨 DASH', key: ' ', style: 'accent' },
        { label: '⚡ USE', key: 'e' },
      ],
      leftButtons: [],
    };

    injectStyles();

    const isLikelyPhone = () =>
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches
        && (Math.min(window.innerWidth, window.innerHeight) <= 900
          || Math.min(screen.width || 9999, screen.height || 9999) <= 1024))
      || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

    let phoneMode = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === '1') phoneMode = true;
      else if (saved === '0') phoneMode = false;
      else phoneMode = isLikelyPhone();
    } catch (_) {
      phoneMode = isLikelyPhone();
    }

    // Build Touch Overlay DOM
    const overlay = document.createElement('div');
    overlay.id = 'bighamTouchOverlay';
    overlay.innerHTML = `
      <div class="bm-left-extras" id="bmLeftExtras"></div>
      <div class="bm-stick left" id="bmMoveStick">
        <div class="bm-stick-lbl">MOVE</div>
        <div class="bm-knob" id="bmMoveKnob"></div>
      </div>
      <div class="bm-actions" id="bmActions"></div>
      ${cfg.aimMode !== 'none' ? `
        <div class="bm-stick right" id="bmAimStick">
          <div class="bm-stick-lbl">${cfg.aimMode === 'look3d' ? 'LOOK' : 'AIM • FIRE'}</div>
          <div class="bm-knob" id="bmAimKnob"></div>
        </div>
      ` : ''}
    `;
    document.body.appendChild(overlay);

    const getCanvas = () => document.getElementById(cfg.canvasId || 'gameCanvas') || document.querySelector('canvas');
    const hideMenusMode = !cfg.desktopViewportWidth && !document.getElementById('hangarScreen');
    const getPauseBtn = () => document.getElementById('pauseBtn') || document.getElementById('btnPause');
    const isGamePaused = () => {
      const pb = getPauseBtn();
      return !!(pb && /resume/i.test(pb.textContent || ''));
    };
    const toggleGamePause = () => {
      const pb = getPauseBtn();
      if (pb) pb.click();
      else sendKey('keydown', 'p');
      setTimeout(syncOverlayVisibility, 0);
    };

    let pausePill = null;
    if (hideMenusMode) {
      pausePill = document.createElement('button');
      pausePill.id = 'bmPausePill';
      pausePill.type = 'button';
      pausePill.innerHTML = '<span>▶ PAUSED</span><small>Tap here to Resume</small>';
      pausePill.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isGamePaused()) toggleGamePause();
      });
      document.body.appendChild(pausePill);

      const pb = getPauseBtn();
      if (pb) pb.addEventListener('click', () => setTimeout(syncOverlayVisibility, 0));

      const isInMiddleZone = (x, y) => {
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        return x >= w * 0.24 && x <= w * 0.76 && y >= h * 0.18 && y <= h * 0.82;
      };

      let midTap = null;
      window.addEventListener('pointerdown', (e) => {
        if (!phoneMode || !hideMenusMode || isMenuBlocking()) return;
        const cv = getCanvas();
        if (!cv || e.target !== cv) return;
        if (!isInMiddleZone(e.clientX, e.clientY)) return;
        midTap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        e.preventDefault();
        e.stopPropagation();
      }, true);

      window.addEventListener('pointerup', (e) => {
        if (!midTap || e.pointerId !== midTap.id) return;
        const tap = midTap;
        midTap = null;
        if (!phoneMode || !hideMenusMode || isMenuBlocking()) return;
        const dist = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
        const dt = performance.now() - tap.t;
        if (dist < 22 && dt < 500) {
          e.preventDefault();
          e.stopPropagation();
          toggleGamePause();
        }
      }, true);

      window.addEventListener('pointercancel', (e) => {
        if (midTap && e.pointerId === midTap.id) midTap = null;
      }, true);

      const blockMidCanvasMouse = (e) => {
        if (!e.isTrusted || !phoneMode || !hideMenusMode || isMenuBlocking()) return;
        const cv = getCanvas();
        if (!cv || e.target !== cv) return;
        if (!isInMiddleZone(e.clientX, e.clientY)) return;
        e.preventDefault();
        e.stopPropagation();
      };
      window.addEventListener('mousedown', blockMidCanvasMouse, true);
      window.addEventListener('click', blockMidCanvasMouse, true);
    }

    // Sync Phone Mode Toggle Buttons
    function updateToggleButtons() {
      document.body.classList.toggle('phone-mode', phoneMode);
      document.body.classList.toggle('bm-desktop-layout', !!(phoneMode && cfg.desktopViewportWidth));
      document.querySelectorAll('[data-phone-toggle]').forEach((btn) => {
        btn.classList.toggle('phone-active', phoneMode);
        btn.textContent = phoneMode ? '📱 Phone: On' : '📱 Phone';
      });
      if (typeof cfg.onPhoneModeChange === 'function') {
        try { cfg.onPhoneModeChange(phoneMode); } catch (_) {}
      }
      syncOverlayVisibility();
    }

    function setPhoneMode(on) {
      phoneMode = !!on;
      try { localStorage.setItem(STORAGE_KEY, phoneMode ? '1' : '0'); } catch (_) {}
      releaseAllKeys();
      updateToggleButtons();
    }

    document.querySelectorAll('[data-phone-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => setPhoneMode(!phoneMode));
    });

    // Track currently pressed virtual keys so we cleanly release on blur / disable
    const heldKeys = new Set();
    function setKeyHeld(key, held) {
      if (held && !heldKeys.has(key)) {
        heldKeys.add(key);
        sendKey('keydown', key);
      } else if (!held && heldKeys.has(key)) {
        heldKeys.delete(key);
        sendKey('keyup', key);
      }
    }
    function releaseAllKeys() {
      for (const k of Array.from(heldKeys)) sendKey('keyup', k);
      heldKeys.clear();
      const cv = getCanvas();
      if (cv && firingActive) {
        firingActive = false;
        cv.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
      }
    }

    // ---- LEFT VIRTUAL MOVE JOYSTICK (Supports 8-Way Diagonal Movement!) ----
    const moveStick = document.getElementById('bmMoveStick');
    const moveKnob = document.getElementById('bmMoveKnob');
    let movePtr = null;
    const moveKeys = cfg.moveKeys || {
      up: ['w', 'ArrowUp'],
      down: ['s', 'ArrowDown'],
      left: ['a', 'ArrowLeft'],
      right: ['d', 'ArrowRight'],
    };

    function applyMoveVec(nx, ny) {
      const dead = 0.24;
      const u = ny < -dead, d = ny > dead, l = nx < -dead, r = nx > dead;
      moveKeys.up.forEach((k) => setKeyHeld(k, u));
      moveKeys.down.forEach((k) => setKeyHeld(k, d));
      moveKeys.left.forEach((k) => setKeyHeld(k, l));
      moveKeys.right.forEach((k) => setKeyHeld(k, r));
    }

    function handleMovePoint(e) {
      const rect = moveStick.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = 42;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      moveKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      applyMoveVec(dx / maxR, dy / maxR);
    }

    moveStick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      movePtr = e.pointerId;
      try { moveStick.setPointerCapture(e.pointerId); } catch (_) {}
      handleMovePoint(e);
    });
    moveStick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== movePtr) return;
      e.preventDefault();
      handleMovePoint(e);
    });
    const endMove = (e) => {
      if (e.pointerId !== movePtr) return;
      movePtr = null;
      moveKnob.style.transform = 'translate(0px, 0px)';
      applyMoveVec(0, 0);
    };
    moveStick.addEventListener('pointerup', endMove);
    moveStick.addEventListener('pointercancel', endMove);

    // ---- RIGHT VIRTUAL AIM & AUTO-FIRE STICK (OR 3D LOOK PAD!) ----
    const aimStick = document.getElementById('bmAimStick');
    const aimKnob = document.getElementById('bmAimKnob');
    let aimPtr = null;
    let firingActive = false;
    let lastLookX = 0, lastLookY = 0;

    if (aimStick && aimKnob) {
      const handleAimPoint = (e) => {
        const rect = aimStick.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const maxR = 42;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        aimKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

        const cv = getCanvas();
        if (!cv) return;
        const cRect = cv.getBoundingClientRect();

        if (cfg.aimMode === 'look3d') {
          const mdx = (e.clientX - lastLookX) * 2.1;
          const mdy = (e.clientY - lastLookY) * 1.6;
          lastLookX = e.clientX;
          lastLookY = e.clientY;
          const fakeX = cRect.left + cRect.width * 0.5 + dx * 3.5;
          const fakeY = cRect.top + cRect.height * 0.5 + dy * 2.5;
          const ev = new MouseEvent('mousemove', { clientX: fakeX, clientY: fakeY, bubbles: true });
          try {
            Object.defineProperty(ev, 'movementX', { value: mdx });
            Object.defineProperty(ev, 'movementY', { value: mdy });
          } catch (_) {}
          cv.dispatchEvent(ev);
          window.dispatchEvent(ev);
        } else {
          // 2D Twin-Stick Aim + Auto-Fire!
          if (dist > 8) {
            const ang = Math.atan2(dy, dx);
            const aimR = Math.min(cRect.width, cRect.height) * 0.34;
            const mx = cRect.left + cRect.width * 0.5 + Math.cos(ang) * aimR;
            const my = cRect.top + cRect.height * 0.5 + Math.sin(ang) * aimR;
            cv.dispatchEvent(new MouseEvent('mousemove', { clientX: mx, clientY: my, bubbles: true }));
            window.dispatchEvent(new MouseEvent('mousemove', { clientX: mx, clientY: my, bubbles: true }));
          }
          if (dist > 14 && !firingActive) {
            firingActive = true;
            cv.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
          }
        }
      };

      aimStick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        aimPtr = e.pointerId;
        lastLookX = e.clientX;
        lastLookY = e.clientY;
        try { aimStick.setPointerCapture(e.pointerId); } catch (_) {}
        handleAimPoint(e);
      });
      aimStick.addEventListener('pointermove', (e) => {
        if (e.pointerId !== aimPtr) return;
        e.preventDefault();
        handleAimPoint(e);
      });
      const endAim = (e) => {
        if (e.pointerId !== aimPtr) return;
        aimPtr = null;
        aimKnob.style.transform = 'translate(0px, 0px)';
        const cv = getCanvas();
        if (cv && firingActive) {
          firingActive = false;
          cv.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
          window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
        }
      };
      aimStick.addEventListener('pointerup', endAim);
      aimStick.addEventListener('pointercancel', endAim);
    }

    // ---- BUILD ACTION BUTTONS (Right Cluster + Left Quick Pills) ----
    function buildBtn(spec) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bm-btn' + (spec.style ? ' ' + spec.style : '');
      btn.textContent = spec.label;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        if (spec.mouseButton !== undefined) {
          const cv = getCanvas();
          if (cv) cv.dispatchEvent(new MouseEvent('mousedown', { button: spec.mouseButton, bubbles: true }));
        } else if (spec.key) {
          setKeyHeld(spec.key, true);
        }
      });
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        if (spec.mouseButton !== undefined) {
          const cv = getCanvas();
          if (cv) {
            cv.dispatchEvent(new MouseEvent('mouseup', { button: spec.mouseButton, bubbles: true }));
            window.dispatchEvent(new MouseEvent('mouseup', { button: spec.mouseButton, bubbles: true }));
          }
        } else if (spec.key) {
          setKeyHeld(spec.key, false);
        }
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      return btn;
    }

    const actionsEl = document.getElementById('bmActions');
    (cfg.buttons || []).forEach((spec) => actionsEl.appendChild(buildBtn(spec)));

    const leftEl = document.getElementById('bmLeftExtras');
    (cfg.leftButtons || []).forEach((spec) => leftEl.appendChild(buildBtn(spec)));

    // ---- SMART AUTO-HIDE OVER HANGAR / MENUS / MODALS / PAUSE ----
    function isMenuBlocking() {
      const hangar = document.getElementById('hangarScreen');
      if (hangar && getComputedStyle(hangar).display !== 'none') return true;
      const pauseOv = document.getElementById('pauseOverlay');
      if (pauseOv && getComputedStyle(pauseOv).display !== 'none') return true;
      const overlays = document.querySelectorAll('.modal-overlay, .modal-backdrop, dialog[open]');
      for (const el of overlays) {
        if (el.tagName === 'DIALOG' && el.open) return true;
        if (el.classList.contains('open')) return true;
        const st = getComputedStyle(el);
        if (st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.1) return true;
      }
      return false;
    }

    function syncOverlayVisibility() {
      const blocking = isMenuBlocking();
      const paused = hideMenusMode && isGamePaused();
      document.body.classList.toggle('bm-hide-menus', !!(phoneMode && hideMenusMode && !paused && !blocking));
      if (pausePill) {
        pausePill.classList.toggle('visible', !!(phoneMode && hideMenusMode && paused && !blocking));
      }
      if (!phoneMode || blocking || paused) {
        if (overlay.classList.contains('visible')) {
          overlay.classList.remove('visible');
          releaseAllKeys();
        }
      } else {
        overlay.classList.add('visible');
      }
    }

    window.addEventListener('blur', releaseAllKeys);
    setInterval(syncOverlayVisibility, 220);
    updateToggleButtons();

    global.BigHamMobile = {
      isEnabled: () => phoneMode,
      setEnabled: setPhoneMode,
      toggle: () => setPhoneMode(!phoneMode),
    };
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
