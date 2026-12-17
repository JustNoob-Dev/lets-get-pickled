// Procedural Web Audio SFX Engine — crisp pickleball pops, concrete bounces, shoe squeaks & barangay cheers!
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;       // SFX toggle
    this.musicEnabled = true;  // Fiesta BGM toggle
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.bgmTimer) {
      this._startBgmLoop();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.init();
      this._startBgmLoop();
    } else {
      this._stopBgmLoop();
    }
    return this.musicEnabled;
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    // Cheerful bouncy Pinoy fiesta marimba/arcade melody (C major pentatonic + bass!)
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
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const note = melody[this.bgmStep % melody.length];
      const bNote = bass[this.bgmStep % bass.length];

      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        g.gain.setValueAtTime(0.042, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (bNote > 0) {
        const bOsc = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bNote, now);
        bg.gain.setValueAtTime(0.05, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        bOsc.connect(bg);
        bg.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.23);
      }

      this.bgmStep++;
    }, 185);
  }

  _stopBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // Iconic hollow plastic pickleball "POP!"
  playPaddleHit(power = 0.6, isPerfect = false) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    const baseFreq = isPerfect ? 640 : 440 + power * 180;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.065);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + power * 600, now);
    filter.Q.setValueAtTime(1.8, now);

    const vol = Math.min(0.45, 0.2 + power * 0.22);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    // Extra crisp crack on PERFECT / SMASH!
    if (isPerfect) {
      const ping = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(880, now);
      ping.frequency.exponentialRampToValueAtTime(1320, now + 0.09);
      pGain.gain.setValueAtTime(0.16, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      ping.connect(pGain);
      pGain.connect(this.ctx.destination);
      ping.start(now);
      ping.stop(now + 0.12);
    }
  }

  // Hollow ball bounce on painted concrete
  playBounce(intensity = 0.6) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 + intensity * 90, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.05);

    gain.gain.setValueAtTime(Math.min(0.24, 0.09 + intensity * 0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playNetHit() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playDashSqueak() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(2450, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(1350, now + 0.09);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playPoint(won = true) {
    if (!this.enabled) return;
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
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playWhistle() {
    if (!this.enabled) return;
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
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playUltiSound() {
    if (!this.enabled) return;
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
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playPurchase() {
    if (!this.enabled) return;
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
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }
}
