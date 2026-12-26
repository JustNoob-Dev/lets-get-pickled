export const MAX_PLAYER_NAME_LEN = 14;

export const BARANGAY_RANDOM_NAMES = [
  'Ate Dink',
  'Mang Smash',
  'Lolo Lob',
  'Kuya Spin',
  'Tita Volley',
  'Kapitan Ace',
  'Bantay Net',
  'Lola Serve',
  'Tito Rally',
  'Nene Drop',
  'Boy Kitchen',
  'Bebang Flick',
  'Kiko Slice',
  'Mika Poach',
  'Jun Drive',
  'Toby Cross',
  'Pao Topspin',
  'Gelo Line',
  'Dada Spin',
  'Rico Smash',
  'Chito Match',
  'Bong Court',
  'Liza Pickle',
  'Noy Paddle',
  'Sari Champ',
  'Tala Fiesta',
  'Kardo Net',
  'Mina Volley',
  'Pogi Dink',
  'Bituin Ace',
];

export function sanitizePlayerName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYER_NAME_LEN);
}

export function pickRandomBarangayName(exclude = '') {
  const pool = BARANGAY_RANDOM_NAMES.filter((n) => n !== exclude);
  const list = pool.length > 0 ? pool : BARANGAY_RANDOM_NAMES;
  return list[Math.floor(Math.random() * list.length)];
}

export class NamePromptModal {
  constructor({ profile, game, lobby, menuManager, sound }) {
    this.profile = profile;
    this.game = game;
    this.lobby = lobby;
    this.menuManager = menuManager;
    this.sound = sound;

    this.input = document.getElementById('name-prompt-input');
    this.btnRandom = document.getElementById('btn-name-random');
    this.btnConfirm = document.getElementById('btn-name-confirm');
    this._onComplete = null;

    this._bind();
  }

  shouldPrompt() {
    return !sanitizePlayerName(this.profile.customName);
  }

  _bind() {
    if (!this.input || !this.btnConfirm) return;

    this.btnRandom?.addEventListener('click', () => {
      const next = pickRandomBarangayName(this.input.value.trim());
      this.input.value = next;
      this.sound?.playUIClick();
    });

    const confirm = () => {
      let clean = sanitizePlayerName(this.input.value);
      if (!clean) {
        clean = pickRandomBarangayName();
        this.input.value = clean;
      }
      this.profile.setCustomName(clean);
      this.game.customPlayerName = this.profile.customName;
      this.lobby?.refresh();
      this.menuManager.closeAll();
      this.sound?.playPurchase();
      const cb = this._onComplete;
      this._onComplete = null;
      if (cb) cb(clean);
    };

    this.btnConfirm.addEventListener('click', confirm);
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirm();
      }
    });
  }

  open(onComplete = null) {
    this._onComplete = onComplete;
    if (this.input) {
      this.input.value = this.profile.customName || '';
    }
    this.menuManager.open('namePrompt');
    setTimeout(() => this.input?.focus(), 40);
  }
}
