export class MenuManager {
  constructor(sound, sceneManager) {
    this.sound = sound;
    this.sceneManager = sceneManager;

    this.modals = {
      locker: document.getElementById('locker-overlay'),
      shop: document.getElementById('shop-overlay'),
      achievements: document.getElementById('achievements-overlay'),
      courts: document.getElementById('courts-overlay'),
      settings: document.getElementById('settings-overlay'),
      how: document.getElementById('how-overlay'),
      onboarding: document.getElementById('onboarding-overlay'),
    };

    this.btnTime = document.getElementById('btn-time');
    this.btnMenuSound = document.getElementById('btn-menu-sound');
    this.btnHudSound = document.getElementById('btn-sound');

    this.volMaster = document.getElementById('vol-master');
    this.volSfx = document.getElementById('vol-sfx');
    this.volMusic = document.getElementById('vol-music');
    this.valMaster = document.getElementById('val-vol-master');
    this.valSfx = document.getElementById('val-vol-sfx');
    this.valMusic = document.getElementById('val-vol-music');
    this.muteMaster = document.getElementById('mute-master');
    this.muteSfx = document.getElementById('mute-sfx');
    this.muteMusic = document.getElementById('mute-music');

    this._syncAudioUI();
    this._bindAudioAndTimeControls();
  }

  open(name) {
    this.closeAll();
    if (this.modals[name]) this.modals[name].classList.remove('hidden');
    if (name === 'settings') this._syncAudioUI();
    this.sound.playUIClick();
  }

  closeAll() {
    Object.values(this.modals).forEach((el) => el && el.classList.add('hidden'));
  }

  _syncAudioUI() {
    const s = this.sound.getSettings();
    const mPct = Math.round(s.masterVol * 100);
    const sPct = Math.round(s.sfxVol * 100);
    const muPct = Math.round(s.musicVol * 100);

    if (this.volMaster) {
      this.volMaster.value = mPct;
      this.valMaster.textContent = `${mPct}%`;
      this.muteMaster.textContent = s.masterMuted ? 'OFF' : 'ON';
      this.muteMaster.classList.toggle('muted', s.masterMuted);
    }
    if (this.volSfx) {
      this.volSfx.value = sPct;
      this.valSfx.textContent = `${sPct}%`;
      this.muteSfx.textContent = s.sfxMuted ? 'OFF' : 'ON';
      this.muteSfx.classList.toggle('muted', s.sfxMuted);
    }
    if (this.volMusic) {
      this.volMusic.value = muPct;
      this.valMusic.textContent = `${muPct}%`;
      this.muteMusic.textContent = s.musicMuted ? 'OFF' : 'ON';
      this.muteMusic.classList.toggle('muted', s.musicMuted);
    }

    this.updateSoundButtons(!s.masterMuted);
  }

  updateSoundButtons(on) {
    const img = on
      ? '<img src="./assets/ui/sound_on.png" class="ui-icon-img" alt="Sound On" />'
      : '<img src="./assets/ui/sound_off.png" class="ui-icon-img" alt="Sound Off" />';
    this.btnHudSound.innerHTML = img;
    this.btnMenuSound.innerHTML = img;
  }

  _bindAudioAndTimeControls() {
    this.btnTime.addEventListener('click', () => {
      const next = this.sceneManager.getTimeOfDay() === 'afternoon' ? 'evening' : 'afternoon';
      this.sceneManager.setTimeOfDay(next);
      this.btnTime.textContent = next === 'afternoon' ? 'AFTERNOON' : 'EVENING (COURT LIGHTS)';
      this.sound.playUIClick();
    });

    const onToggleMaster = () => {
      this.sound.init();
      this.sound.toggle();
      this._syncAudioUI();
    };
    this.btnMenuSound.addEventListener('click', onToggleMaster);
    this.btnHudSound.addEventListener('click', onToggleMaster);

    const bindSlider = (input, valEl, category) => {
      if (!input) return;
      input.addEventListener('input', () => {
        this.sound.init();
        const pct = Number(input.value);
        valEl.textContent = `${pct}%`;
        this.sound.setVolume(category, pct / 100);
      });
    };
    bindSlider(this.volMaster, this.valMaster, 'master');
    bindSlider(this.volSfx, this.valSfx, 'sfx');
    bindSlider(this.volMusic, this.valMusic, 'music');

    const bindMute = (btn, category) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        this.sound.init();
        this.sound.toggleMute(category);
        this._syncAudioUI();
      });
    };
    bindMute(this.muteMaster, 'master');
    bindMute(this.muteSfx, 'sfx');
    bindMute(this.muteMusic, 'music');
  }
}
