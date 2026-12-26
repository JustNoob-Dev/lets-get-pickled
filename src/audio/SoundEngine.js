import { SaveManager } from '../systems/SaveManager.js';

const AUDIO_SETTINGS_KEY = 'brgy_pickleball_audio';

const DEFAULT_SETTINGS = {
  masterVol: 0.85,
  sfxVol: 0.9,
  musicVol: 0.65,
  masterMuted: false,
  sfxMuted: false,
  musicMuted: false,
};

// Procedural Web Audio SoundEngine — Category Gain Buses, Shot-Tier Pickleball SFX,
// Barangay Covered-Court Ambience, Contextual Crowd Cheers & Persisted Audio Settings!
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicAmbGain = null;
    this.ambienceGain = null;

    const saved = SaveManager.loadJSON(AUDIO_SETTINGS_KEY, {});
    this.settings = { ...DEFAULT_SETTINGS, ...saved };

    // Runtime state (single-instance guards prevent duplicate loops!)
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.ambienceSource = null;
    this.ambienceFilter = null;
    this.ambienceActive = false;
    this.ambiencePaused = false;
    this.timeOfDay = 'afternoon';
    this.birdTimer = null;
    this.noiseBuffer = null;

    // Cooldowns (ms) to prevent audio spam or clipping
    this._lastTimes = {
      bounce: 0,
      footstep: 0,
      squeak: 0,
      crowd: 0,
      ui: 0,
    };
  }

  // Backward-compatible getter for HUD sound button state
  get enabled() {
    return !this.settings.masterMuted && !this.settings.sfxMuted;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicAmbGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicAmbGain.connect(this.masterGain);
      this.ambienceGain.connect(this.musicAmbGain);
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain.gain.value = 0;
      this._createNoiseBuffer();
      this._applyGains(true);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.bgmTimer) this._startBgmLoop();
    if (this.ambienceActive && !this.ambienceSource) this._ensureAmbienceNode();
  }

  _createNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise for natural covered-court murmur & breeze
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.06) * 0.5;
    }
    this.noiseBuffer = buffer;
  }

  _saveSettings() {
    SaveManager.saveJSON(AUDIO_SETTINGS_KEY, this.settings);
  }

  _applyGains(immediate = false) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const m = this.settings.masterMuted ? 0 : this.settings.masterVol;
    const s = this.settings.sfxMuted ? 0 : this.settings.sfxVol;
    const mu = this.settings.musicMuted ? 0 : this.settings.musicVol;

    if (immediate) {
      this.masterGain.gain.setValueAtTime(m, now);
      this.sfxGain.gain.setValueAtTime(s, now);
      this.musicAmbGain.gain.setValueAtTime(mu, now);
    } else {
      this.masterGain.gain.setTargetAtTime(m, now, 0.035);
      this.sfxGain.gain.setTargetAtTime(s, now, 0.035);
      this.musicAmbGain.gain.setTargetAtTime(mu, now, 0.04);
    }
  }

  // PUBLIC SETTINGS API
  getSettings() {
    return { ...this.settings };
  }

  setVolume(category, value01) {
    const clamped = Math.max(0, Math.min(1, value01));
    if (category === 'master') this.settings.masterVol = clamped;
    else if (category === 'sfx') this.settings.sfxVol = clamped;
    else if (category === 'music') this.settings.musicVol = clamped;
    this._saveSettings();
    this._applyGains();
  }

  toggleMute(category) {
    if (category === 'master') this.settings.masterMuted = !this.settings.masterMuted;
    else if (category === 'sfx') this.settings.sfxMuted = !this.settings.sfxMuted;
    else if (category === 'music') this.settings.musicMuted = !this.settings.musicMuted;
    this._saveSettings();
    this._applyGains();
    return this.getSettings();
  }

  // Quick master mute toggle for top-bar HUD button (preserves slider values!)
  toggle() {
    this.settings.masterMuted = !this.settings.masterMuted;
    this._saveSettings();
    this._applyGains();
    return !this.settings.masterMuted;
  }

  toggleMusic() {
    this.settings.musicMuted = !this.settings.musicMuted;
    this._saveSettings();
    this._applyGains();
    return !this.settings.musicMuted;
  }

  _canPlay(key, cooldownMs) {
    const now = performance.now();
    if (now - this._lastTimes[key] < cooldownMs) return false;
    this._lastTimes[key] = now;
    return true;
  }

  _canSfx() {
    return !this.settings.masterMuted && !this.settings.sfxMuted && this.settings.masterVol > 0 && this.settings.sfxVol > 0;
  }

  // =========================================================
  // BARANGAY COVERED-COURT AMBIENCE & RESTRAINED FIESTA BGM
  // =========================================================
  _ensureAmbienceNode() {
    if (!this.ctx || !this.noiseBuffer || this.ambienceSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = this.timeOfDay === 'afternoon' ? 420 : 310;
    filter.Q.value = 0.85;

    src.connect(filter);
    filter.connect(this.ambienceGain);
    src.start();

    this.ambienceSource = src;
    this.ambienceFilter = filter;
  }

  setAmbienceState(inMatch, timeOfDay = 'afternoon', isPaused = false) {
    this.ambienceActive = inMatch;
    this.timeOfDay = timeOfDay;
    this.ambiencePaused = isPaused;

    if (this.ctx) {
      if (inMatch && !this.ambienceSource) this._ensureAmbienceNode();
      const now = this.ctx.currentTime;
      if (this.ambienceFilter) {
        this.ambienceFilter.frequency.setTargetAtTime(timeOfDay === 'afternoon' ? 420 : 310, now, 0.2);
      }
      const targetGain = inMatch && !isPaused ? (timeOfDay === 'afternoon' ? 0.14 : 0.11) : 0.0;
      this.ambienceGain.gain.setTargetAtTime(targetGain, now, 0.25);
    }

    // Subtle afternoon tropical bird chirp timer (single instance, never duplicated!)
    if (inMatch && !isPaused && timeOfDay === 'afternoon') {
      if (!this.birdTimer) {
        this.birdTimer = setInterval(() => {
          if (this.ambienceActive && !this.ambiencePaused && this.timeOfDay === 'afternoon' && Math.random() < 0.45) {
            this._playSubtleBirdChirp();
          }
        }, 4200);
      }
    } else if (this.birdTimer) {
      clearInterval(this.birdTimer);
      this.birdTimer = null;
    }
  }

  _playSubtleBirdChirp() {
    if (!this.ctx || this.ctx.state !== 'running' || this.settings.musicMuted || this.settings.masterMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 2400 + Math.random() * 600;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(base * 0.95, now + 0.12);
    g.gain.setValueAtTime(0.014, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.13);
    osc.connect(g);
    g.connect(this.musicAmbGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    const melody = [
      523.25, 0, 659.25, 587.33, 659.25, 0, 783.99, 659.25,
      880.0, 0, 783.99, 659.25, 587.33, 0, 523.25, 0,
      587.33, 0, 659.25, 783.99, 880.0, 0, 1046.5, 880.0,
      783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
    ];
    const bass = [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      174.61, 0, 220.0, 0, 196.0, 0, 146.83, 0,
    ];

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.musicMuted || this.settings.masterMuted || this.ambiencePaused) {
        return;
      }
      const now = this.ctx.currentTime;
      const note = melody[this.bgmStep % melody.length];
      const bNote = bass[this.bgmStep % bass.length];
      const levelScale = this.ambienceActive ? 0.85 : 0.65; // Restrained so paddle SFX always lead!

      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        g.gain.setValueAtTime(0.032 * levelScale, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(g);
        g.connect(this.musicAmbGain);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (bNote > 0) {
        const bOsc = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bNote, now);
        bg.gain.setValueAtTime(0.038 * levelScale, now);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        bOsc.connect(bg);
        bg.connect(this.musicAmbGain);
        bOsc.start(now);
        bOsc.stop(now + 0.23);
      }

      this.bgmStep++;
    }, 185);
  }

  // =========================================================
  // SHOT-TIER PICKLEBALL SFX (HUMAN & AI)
  // =========================================================
  playPaddleShot(shotType = 'normal', isPerfect = false) {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12; // Subtle organic pitch variation

    let startFreq = 510;
    let endFreq = 165;
    let filterFreq = 1250;
    let vol = 0.28;
    let dur = 0.075;

    if (shotType === 'dink') {
      startFreq = 420; endFreq = 210; filterFreq = 950; vol = 0.17; dur = 0.055;
    } else if (shotType === 'serve') {
      startFreq = 460; endFreq = 230; filterFreq = 1150; vol = 0.26; dur = 0.075;
    } else if (shotType === 'lob') {
      startFreq = 450; endFreq = 660; filterFreq = 1350; vol = 0.22; dur = 0.085;
    } else if (shotType === 'power') {
      startFreq = 570; endFreq = 140; filterFreq = 1550; vol = 0.35; dur = 0.085;
    } else if (shotType === 'smash' || shotType === 'ulti') {
      startFreq = 660; endFreq = 120; filterFreq = 1850; vol = 0.42; dur = 0.095;
    }

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = shotType === 'smash' || shotType === 'power' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(startFreq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq * jitter), now + dur * 0.85);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.9, now);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (isPerfect || shotType === 'smash') {
      const ping = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(880 * jitter, now);
      ping.frequency.exponentialRampToValueAtTime(1320 * jitter, now + 0.09);
      pGain.gain.setValueAtTime(0.14, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      ping.connect(pGain);
      pGain.connect(this.sfxGain);
      ping.start(now);
      ping.stop(now + 0.12);
    }
  }

  // Backward-compatible alias for lobby/UI preview pops
  playPaddleHit(power = 0.6, isPerfect = false) {
    const type = isPerfect ? 'smash' : power < 0.4 ? 'dink' : power > 0.8 ? 'power' : 'normal';
    this.playPaddleShot(type, isPerfect);
  }

  playBounce(intensity = 0.6) {
    if (!this._canSfx() || !this._canPlay('bounce', 60)) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((320 + intensity * 110) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(120 * jitter, now + 0.05);

    gain.gain.setValueAtTime(Math.min(0.24, 0.08 + intensity * 0.15), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.058);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playNetHit(isCord = false) {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isCord ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(isCord ? 260 : 145, now);
    osc.frequency.exponentialRampToValueAtTime(isCord ? 110 : 55, now + 0.11);
    gain.gain.setValueAtTime(isCord ? 0.18 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playFootstep(isSprint = false) {
    if (!this._canSfx() || !this._canPlay('footstep', isSprint ? 210 : 280)) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.035);
    g.gain.setValueAtTime(isSprint ? 0.055 : 0.032, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playDashSqueak() {
    if (!this._canSfx() || !this._canPlay('squeak', 320)) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1650 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(2420 * jitter, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(1320 * jitter, now + 0.09);

    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playOutCall() {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [420, 310].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  playCrowdCheer(intensity = 0.6) {
    if (!this._canSfx() || !this._canPlay('crowd', 1400)) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.35);
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    const peak = Math.min(0.22, 0.08 + intensity * 0.14);
    const dur = 0.55 + intensity * 0.5;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  playPoint(won = true) {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = won ? [523.25, 659.25, 783.99] : [349.23, 293.66];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.17, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playMatchResult(won = true) {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23, 293.66, 261.63];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
    if (won) this.playCrowdCheer(1.0);
  }

  playWhistle() {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    osc.frequency.setValueAtTime(2920, now + 0.06);
    osc.frequency.setValueAtTime(2780, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playUltiSound() {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [330, 494, 659, 988].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t + 0.16);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playPurchase() {
    if (!this._canSfx()) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [784, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  playUIClick() {
    if (!this._canSfx() || !this._canPlay('ui', 45)) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }
}
