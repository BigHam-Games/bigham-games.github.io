// A Vacant Lantern — Cell Phone Mode & Multi-Touch Virtual Controls
(function () {
  'use strict';

  const STORAGE_KEY = 'hollow_lantern_phone_mode_v1';

  function injectStyles() {
    if (document.getElementById('lantern-mobile-css')) return;
    const style = document.createElement('style');
    style.id = 'lantern-mobile-css';
    style.textContent = `
      body.phone-mode {
        touch-action: manipulation;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      body.phone-mode canvas { touch-action: none; }
      body.phone-mode .hint { display: none !important; }
      [data-phone-toggle].phone-active {
        background: linear-gradient(135deg, #8a5632, #b47843) !important;
        border-color: #ffd789 !important;
        color: #fff8e7 !important;
        box-shadow: 0 0 10px rgba(255, 194, 120, 0.45);
      }

      #lanternTouchOverlay {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 40;
        display: none;
        touch-action: none;
      }
      body.phone-mode #lanternTouchOverlay.visible { display: block; }

      .lt-stick {
        position: fixed;
        left: max(12px, env(safe-area-inset-left, 12px));
        bottom: calc(var(--hotbar-height, 96px) + 12px);
        width: 112px;
        height: 112px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(37, 28, 23, 0.48), rgba(25, 18, 16, 0.78));
        border: 2px solid rgba(255, 194, 120, 0.58);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
        pointer-events: auto;
        touch-action: none;
      }
      .lt-stick-lbl {
        position: absolute;
        top: 6px; left: 0; right: 0;
        text-align: center;
        font: 800 9px system-ui, sans-serif;
        letter-spacing: 0.7px;
        color: rgba(240, 223, 188, 0.72);
        pointer-events: none;
      }
      .lt-knob {
        position: absolute;
        left: 50%; top: 50%;
        width: 46px; height: 46px;
        margin: -23px 0 0 -23px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #ffe6b8, #d9944c 58%, #7a4824);
        border: 2px solid #fff3d6;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
        pointer-events: none;
      }
      .lt-actions {
        position: fixed;
        right: max(12px, env(safe-area-inset-right, 12px));
        bottom: calc(var(--hotbar-height, 96px) + 12px);
        display: grid;
        grid-template-columns: repeat(2, auto);
        gap: 7px;
        justify-items: end;
        pointer-events: none;
      }
      .lt-btn {
        min-width: 68px;
        height: 46px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1.8px solid #a87b56;
        background: rgba(45, 33, 28, 0.88);
        color: #f5e6cc;
        font: 800 11.5px system-ui, sans-serif;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
        pointer-events: auto;
        touch-action: none;
      }
      .lt-btn.primary {
        grid-column: span 2;
        min-width: 142px;
        height: 52px;
        font-size: 13px;
        background: linear-gradient(135deg, #98623c, #6e4226);
        border-color: #ffc278;
        color: #fff8e7;
      }
      .lt-btn.pressed { transform: scale(0.92); filter: brightness(1.2); }
    `;
    document.head.appendChild(style);
  }

  function sendKey(type, key, code) {
    const ev = new KeyboardEvent(type, { key, code: code || key, bubbles: true, cancelable: true });
    window.dispatchEvent(ev);
  }

  function init() {
    injectStyles();

    const isLikelyPhone = () =>
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) <= 900)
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

    const overlay = document.createElement('div');
    overlay.id = 'lanternTouchOverlay';
    overlay.innerHTML = `
      <div class="lt-stick" id="ltMoveStick">
        <div class="lt-stick-lbl">MOVE</div>
        <div class="lt-knob" id="ltMoveKnob"></div>
      </div>
      <div class="lt-actions" id="ltActions"></div>
    `;
    document.body.appendChild(overlay);

    const held = new Set();
    function setKey(key, code, on) {
      if (on && !held.has(key)) { held.add(key); sendKey('keydown', key, code); }
      else if (!on && held.has(key)) { held.delete(key); sendKey('keyup', key, code); }
    }
    function releaseAll() {
      for (const k of Array.from(held)) sendKey('keyup', k, k);
      held.clear();
    }

    const moveStick = document.getElementById('ltMoveStick');
    const moveKnob = document.getElementById('ltMoveKnob');
    let movePtr = null;

    function handleMove(e) {
      const rect = moveStick.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = 38;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      moveKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      const dead = 0.25;
      setKey('ArrowUp', 'ArrowUp', dy / maxR < -dead);
      setKey('ArrowDown', 'ArrowDown', dy / maxR > dead);
      setKey('ArrowLeft', 'ArrowLeft', dx / maxR < -dead);
      setKey('ArrowRight', 'ArrowRight', dx / maxR > dead);
    }

    moveStick.addEventListener('pointerdown', (e) => {
      e.preventDefault(); movePtr = e.pointerId;
      try { moveStick.setPointerCapture(e.pointerId); } catch (_) {}
      handleMove(e);
    });
    moveStick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== movePtr) return;
      e.preventDefault(); handleMove(e);
    });
    const endMove = (e) => {
      if (e.pointerId !== movePtr) return;
      movePtr = null; moveKnob.style.transform = 'translate(0px, 0px)';
      setKey('ArrowUp', 'ArrowUp', false);
      setKey('ArrowDown', 'ArrowDown', false);
      setKey('ArrowLeft', 'ArrowLeft', false);
      setKey('ArrowRight', 'ArrowRight', false);
    };
    moveStick.addEventListener('pointerup', endMove);
    moveStick.addEventListener('pointercancel', endMove);

    const actions = document.getElementById('ltActions');
    const specs = [
      { label: '✨ Interact', key: 'e', code: 'KeyE' },
      { label: '💨 Dash', key: 'Shift', code: 'ShiftLeft' },
      { label: '💚 Heal', key: 'h', code: 'KeyH' },
      { label: '📜 Craft', key: 'r', code: 'KeyR' },
      { label: '⛏ Use / Attack', key: ' ', code: 'Space', primary: true },
    ];
    for (const sp of specs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lt-btn' + (sp.primary ? ' primary' : '');
      btn.textContent = sp.label;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); btn.classList.add('pressed');
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        setKey(sp.key, sp.code, true);
      });
      const up = (e) => {
        e.preventDefault(); btn.classList.remove('pressed');
        setKey(sp.key, sp.code, false);
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      actions.appendChild(btn);
    }

    function isModalOpen() {
      const dialogs = document.querySelectorAll('dialog[open]');
      if (dialogs.length > 0) return true;
      const pauseB = document.getElementById('pause-banner');
      if (pauseB && !pauseB.hidden) return true;
      return false;
    }

    function syncVisibility() {
      if (!phoneMode || isModalOpen()) {
        if (overlay.classList.contains('visible')) {
          overlay.classList.remove('visible');
          releaseAll();
        }
      } else {
        overlay.classList.add('visible');
      }
    }

    function updateButtons() {
      document.body.classList.toggle('phone-mode', phoneMode);
      document.querySelectorAll('[data-phone-toggle]').forEach((b) => {
        b.classList.toggle('phone-active', phoneMode);
        b.textContent = phoneMode ? '📱 Phone: On' : '📱 Phone';
      });
      syncVisibility();
    }

    document.querySelectorAll('[data-phone-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        phoneMode = !phoneMode;
        try { localStorage.setItem(STORAGE_KEY, phoneMode ? '1' : '0'); } catch (_) {}
        releaseAll();
        updateButtons();
      });
    });

    window.addEventListener('blur', releaseAll);
    setInterval(syncVisibility, 220);
    updateButtons();
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init);
  else init();
})();
