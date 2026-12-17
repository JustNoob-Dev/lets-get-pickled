export class MenuManager {
  constructor(sound, sceneManager) {
    this.sound = sound;
    this.sceneManager = sceneManager;

    this.modals = {
      locker: document.getElementById('locker-overlay'),
      shop: document.getElementById('shop-overlay'),
      courts: document.getElementById('courts-overlay'),
      settings: document.getElementById('settings-overlay'),
      how: document.getElementById('how-overlay'),
    };

    this.btnTime = document.getElementById('btn-time');
    this.btnMenuSound = document.getElementById('btn-menu-sound');
    this.btnSettingsMusic = document.getElementById('btn-settings-music');
    this.btnSettingsSound = document.getElementById('btn-settings-sound');
    this.btnHudSound = document.getElementById('btn-sound');

    this._bindAudioAndTimeControls();
  }

  open(name) {
    this.closeAll();
    if (this.modals[name]) this.modals[name].classList.remove('hidden');
  }

  closeAll() {
    Object.values(this.modals).forEach((el) => el && el.classList.add('hidden'));
  }

  updateSoundButtons(on) {
    this.btnHudSound.textContent = on ? '🔊' : '🔇';
    this.btnMenuSound.textContent = on ? '🔊' : '🔇';
    this.btnSettingsSound.textContent = on ? '🔊 SFX: ON' : '🔇 SFX: OFF';
  }

  _bindAudioAndTimeControls() {
    this.btnTime.addEventListener('click', () => {
      const next = this.sceneManager.getTimeOfDay() === 'afternoon' ? 'evening' : 'afternoon';
      this.sceneManager.setTimeOfDay(next);
      this.btnTime.textContent = next === 'afternoon' ? '☀️ HAPON (AFTERNOON)' : '🌙 GABI (COURT LIGHTS)';
    });

    const onToggleSfx = () => this.updateSoundButtons(this.sound.toggle());
    this.btnMenuSound.addEventListener('click', onToggleSfx);
    this.btnSettingsSound.addEventListener('click', onToggleSfx);
    this.btnHudSound.addEventListener('click', onToggleSfx);

    this.btnSettingsMusic.addEventListener('click', () => {
      const on = this.sound.toggleMusic();
      this.btnSettingsMusic.textContent = on ? '🎵 MUSIC: ON' : '🎵 MUSIC: OFF';
    });
  }
}
