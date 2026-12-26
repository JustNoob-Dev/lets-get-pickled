// Phase 4.4: First-time & Replayable 4-Step Interactive Onboarding Modal
// All control instructions are verified directly against InputManager.js & PlayerController.js.

const STEPS = [
  {
    badge: 'WELCOME',
    icon: '01',
    title: "Welcome to Let's Get Pickled!",
    desktop: [
      '<strong>Pick your match:</strong> Jump into <strong>2v2 Doubles</strong>, <strong>1v1 Quick Play</strong>, or the 3-round <strong>Tournament Cup</strong>.',
      '<strong>Check Match Setup:</strong> Use the quick pills below Play to adjust your Barangay Court, AI Level, and Scoring (lighting auto-matches Day or Fiesta Night).',
      '<strong>Make it yours:</strong> Customize your chibi & paddle in the <strong>Locker Room</strong> anytime.',
    ],
    touch: [
      '<strong>Pick your match:</strong> Tap <strong>2v2 Doubles</strong>, <strong>1v1 Quick Play</strong>, or <strong>Tournament Cup</strong>.',
      '<strong>Check Match Setup:</strong> Tap the quick pills below Play to change Court, AI Level, and Scoring (lighting auto-matches Day or Fiesta Night).',
      '<strong>Make it yours:</strong> Open <strong>Locker</strong> in the bottom bar to customize your chibi & paddle.',
    ],
  },
  {
    badge: 'SERVE & MOVE',
    icon: '02',
    title: 'Move, Serve & Aim',
    desktop: [
      '<strong>Move:</strong> Use <kbd>WASD</kbd> or <kbd>Arrow Keys</kbd>. Press <kbd>Shift</kbd> or <kbd>E</kbd> to lunge/dash (uses stamina).',
      '<strong>Serving:</strong> Move behind the baseline and press <kbd>SPACE</kbd> or <kbd>Left Click</kbd> to serve into the diagonal box (steer with Mouse or <kbd>WASD</kbd>).',
      '<strong>Returning:</strong> Aim cross-court or down-the-line with your <strong>Mouse cursor</strong> or <kbd>WASD</kbd>. Press <kbd>C</kbd> for camera or <kbd>F</kbd> to flip court.',
    ],
    touch: [
      '<strong>Move & Aim:</strong> Drag the <strong>Left Joystick</strong> to move around the court and steer your shots.',
      '<strong>Serving:</strong> Position behind the baseline and tap the green <strong>HIT</strong> button to serve diagonally.',
      '<strong>Returning & Lunge:</strong> Tap <strong>DASH</strong> to lunge for wide shots (uses stamina).',
    ],
  },
  {
    badge: 'SHOTS & TIMING',
    icon: '03',
    title: 'Dinks, Drives, Lobs & Ulti',
    desktop: [
      '<strong>Dink (Soft Drop):</strong> Quick-tap <kbd>SPACE</kbd> or <kbd>Left Click</kbd> for a gentle kitchen shot.',
      '<strong>Drive & Smash:</strong> Hold <kbd>SPACE</kbd> / <kbd>Left Click</kbd> to charge — release on <strong>Green</strong> for a Normal drive or <strong>Gold</strong> for a Perfect Power/Smash (Red overcharge can sail long!).',
      '<strong>Lob & Ulti:</strong> Press <kbd>Q</kbd> or <kbd>Right Click</kbd> to lob over net rushers. At 100% meter, press <kbd>R</kbd> (or click <strong>ULTI</strong>) for your signature shot!',
    ],
    touch: [
      '<strong>Dink (Soft Drop):</strong> Quick-tap the green <strong>HIT</strong> button for a soft kitchen shot.',
      '<strong>Drive & Smash:</strong> Hold <strong>HIT</strong> and release on <strong>Green</strong> (Normal) or <strong>Gold</strong> (Perfect Power/Smash). Avoid overcharging into Red!',
      '<strong>Lob & Ulti:</strong> Tap <strong>LOB</strong> to arc over net rushers, and tap the glowing <strong>ULTI</strong> button at 100%!',
    ],
  },
  {
    badge: 'RULES & REWARDS',
    icon: '04',
    title: 'Pickleball Rules & Progression',
    desktop: [
      '<strong>Two-Bounce Rule:</strong> Both the serve and the first return must bounce once before either team can volley.',
      '<strong>Kitchen (NVZ):</strong> Never hit a volley out of the air while standing inside the painted Kitchen zone near the net.',
      '<strong>Fair Progression:</strong> Complete matches & achievements to earn <strong>XP & Coins</strong> for cosmetics. All 4 Paddle Types are unlocked from Level 1!',
    ],
    touch: [
      '<strong>Two-Bounce Rule:</strong> Both the serve and the first return must bounce once before either team can volley.',
      '<strong>Kitchen (NVZ):</strong> Never volley out of the air while standing inside the painted Kitchen zone near the net.',
      '<strong>Fair Progression:</strong> Earn <strong>XP & Coins</strong> from matches & awards to unlock cosmetics. All 4 Paddle Types are free from Level 1!',
    ],
  },
];

export class OnboardingModal {
  constructor({ profile, menuManager, sound }) {
    this.profile = profile;
    this.menuManager = menuManager;
    this.sound = sound;

    this.stepIdx = 0;
    this.isReplay = false;
    this.controlMode = ('ontouchstart' in window || navigator.maxTouchPoints > 0) ? 'touch' : 'desktop';

    this.badgeEl = document.getElementById('onb-step-badge');
    this.iconEl = document.getElementById('onb-icon');
    this.titleEl = document.getElementById('onb-title');
    this.listEl = document.getElementById('onb-bullets');
    this.dotsEl = document.getElementById('onb-dots');
    this.btnDesktop = document.getElementById('onb-mode-desktop');
    this.btnTouch = document.getElementById('onb-mode-touch');
    this.btnBack = document.getElementById('btn-onb-back');
    this.btnNext = document.getElementById('btn-onb-next');
    this.btnSkip = document.getElementById('btn-onb-skip');

    this._bind();
    this.render();
  }

  _bind() {
    if (!this.btnNext) return;

    this.btnDesktop?.addEventListener('click', () => {
      this.controlMode = 'desktop';
      this.render();
      this.sound.playUIClick();
    });

    this.btnTouch?.addEventListener('click', () => {
      this.controlMode = 'touch';
      this.render();
      this.sound.playUIClick();
    });

    this.btnBack?.addEventListener('click', () => {
      if (this.stepIdx > 0) {
        this.stepIdx -= 1;
        this.render();
        this.sound.playUIClick();
      }
    });

    this.btnNext.addEventListener('click', () => {
      if (this.stepIdx < STEPS.length - 1) {
        this.stepIdx += 1;
        this.render();
        this.sound.playUIClick();
      } else {
        this._finish(false);
      }
    });

    this.btnSkip?.addEventListener('click', () => {
      this._finish(true);
    });
  }

  _finish(skipped) {
    // Only persist onboarding completion; never touch progression, coins, cosmetics, or equipment!
    if (!this.isReplay || this.profile.shouldShowOnboarding()) {
      this.profile.markOnboardingCompleted(skipped);
    }
    this.menuManager.closeAll();
    this.sound.playUIClick();
  }

  open({ isReplay = false } = {}) {
    this.stepIdx = 0;
    this.isReplay = Boolean(isReplay);
    this.render();
    this.menuManager.open('onboarding');
  }

  maybeOpenOnFirstVisit() {
    if (this.profile.shouldShowOnboarding()) {
      this.open({ isReplay: false });
    }
  }

  render() {
    if (!this.titleEl || !this.listEl) return;
    const step = STEPS[this.stepIdx];
    const items = this.controlMode === 'touch' ? step.touch : step.desktop;

    this.badgeEl.textContent = `STEP ${this.stepIdx + 1} / ${STEPS.length} · ${step.badge}`;
    this.iconEl.textContent = step.icon;
    this.titleEl.textContent = step.title;
    this.listEl.innerHTML = items.map((line) => `<li>${line}</li>`).join('');

    this.btnDesktop?.classList.toggle('active', this.controlMode === 'desktop');
    this.btnTouch?.classList.toggle('active', this.controlMode === 'touch');

    this.dotsEl.innerHTML = STEPS.map((_, i) =>
      `<span class="onb-dot ${i === this.stepIdx ? 'active' : ''}"></span>`
    ).join('');

    this.btnBack.disabled = this.stepIdx === 0;
    this.btnBack.classList.toggle('hidden', this.stepIdx === 0);
    this.btnNext.textContent = this.stepIdx === STEPS.length - 1 ? "LET'S PLAY!" : 'NEXT ▶';
  }
}
