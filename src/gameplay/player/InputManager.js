export class InputManager {
  constructor({ canvas, game, sound, menuManager, hud, camLabel, playerNameInput }) {
    this.canvas = canvas;
    this.game = game;
    this.sound = sound;
    this.menuManager = menuManager;
    this.hud = hud;
    this.camLabel = camLabel;
    this.playerNameInput = playerNameInput;

    this._bindKeyboard();
    this._bindMouse();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      if (e.repeat && (e.code === 'Space' || e.code === 'KeyQ' || e.code === 'KeyR' || e.code === 'KeyC' || e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE')) {
        return;
      }
      this.game.keys[e.code] = true;

      if (e.code === 'Space') {
        e.preventDefault();
        this.game.beginCharge();
      } else if (e.code === 'KeyQ') {
        this.game.triggerLob();
      } else if (e.code === 'KeyR') {
        this.game.triggerUlti();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        this.game.triggerDash();
      } else if (e.code === 'KeyC') {
        this.camLabel.textContent = this.game.cycleCamera();
      } else if (e.code === 'KeyF') {
        this.game.flipCourt();
      } else if (e.code === 'KeyM') {
        this.menuManager.updateSoundButtons(this.sound.toggle());
      } else if (e.code === 'KeyG' || e.code === 'F2') {
        e.preventDefault();
        const on = this.game.sceneManager.toggleCourtDebug();
        this.hud.showCallout(on ? 'COURT DEBUG: ON' : 'COURT DEBUG: OFF', 'sky');
      } else if (e.code === 'Escape') {
        this.game.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.game.keys[e.code] = false;
      if (e.code === 'Space') this.game.releaseCharge();
    });
  }

  _bindMouse() {
    this.canvas.addEventListener('mousemove', (e) => {
      this.game.mouseActive = true;
      this.game.mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.game.mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.game.state === 'menu' || this.game.state === 'paused' || this.game.state === 'gameover') return;
      if (e.button === 0) this.game.beginCharge();
      else if (e.button === 2) this.game.triggerLob();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.game.releaseCharge();
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.hud.ultiBtn.addEventListener('click', () => this.game.triggerUlti());
    this.hud.ultiBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.game.triggerUlti();
    });
  }

  _bindTouch() {
    if (!('ontouchstart' in window || navigator.maxTouchPoints > 0)) return;

    const touchControls = document.getElementById('touch-controls');
    const touchJoy = document.getElementById('touch-joy');
    const touchKnob = document.getElementById('touch-knob');
    touchControls.classList.remove('hidden');

    let joyId = null;
    let joyCenter = { x: 0, y: 0 };

    touchJoy.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyId = t.identifier;
      const rect = touchJoy.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }, { passive: true });

    touchJoy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) {
          const dx = t.clientX - joyCenter.x;
          const dy = t.clientY - joyCenter.y;
          const maxR = 40;
          const d = Math.min(maxR, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          const nx = (Math.cos(ang) * d) / maxR;
          const ny = (Math.sin(ang) * d) / maxR;
          this.game.touchMove.x = nx;
          this.game.touchMove.z = ny;
          touchKnob.style.transform = `translate(calc(-50% + ${nx * maxR}px), calc(-50% + ${ny * maxR}px))`;
        }
      }
    }, { passive: true });

    const resetJoy = () => {
      joyId = null;
      this.game.touchMove.x = 0;
      this.game.touchMove.z = 0;
      touchKnob.style.transform = 'translate(-50%, -50%)';
    };
    touchJoy.addEventListener('touchend', resetJoy);
    touchJoy.addEventListener('touchcancel', resetJoy);

    document.getElementById('touch-hit').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.game.beginCharge();
    });
    document.getElementById('touch-hit').addEventListener('touchend', (e) => {
      e.preventDefault();
      this.game.releaseCharge();
    });
    document.getElementById('touch-lob').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.game.triggerLob();
    });
    document.getElementById('touch-dash').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.game.triggerDash();
    });
  }
}
