import { CHARACTERS, getCharacterPortraitSrc } from '../characters/characters.js';

function renderMiniBar(label, val100, colorClass) {
  const pct = Math.max(10, Math.min(100, Math.round(val100)));
  return `
    <div class="cs-sbar">
      <span class="cs-sbar-lbl">${label}</span>
      <div class="cs-sbar-track"><div class="cs-sbar-fill ${colorClass}" style="width:${pct}%"></div></div>
    </div>
  `;
}

// Compact No-Scroll Character Select: Slim Stat Strip + P1/CPU Segmented Toggle + Auto-Fit Grid
// Live 3D hero stands uncovered on the lobby pedestal (LEFT 35% desktop/landscape, TOP 35% portrait).
export class CharacterSelect {
  constructor({ container, game, profile, sound, onSelect, onBlocked, onSlotChange }) {
    this.container = container;
    this.game = game;
    this.profile = profile;
    this.sound = sound;
    this.onSelect = onSelect;
    this.onBlocked = onBlocked;
    this.onSlotChange = onSlotChange;
    this.activeSlot = 'p1'; // 'p1' | 'cpu'

    this.render();
  }

  render() {
    if (!this.container) return;

    const visibleChars = CHARACTERS.filter((c) => !c.hidden);
    const p1Char = visibleChars.find((c) => c.id === this.game.selectedCharId) || visibleChars[0];
    const cpuChar =
      visibleChars.find((c) => c.id === this.game.selectedOppId && c.id !== p1Char.id) ||
      visibleChars.find((c) => c.id !== p1Char.id) ||
      visibleChars[1];
    if (this.game.selectedCharId !== p1Char.id) this.game.selectedCharId = p1Char.id;
    if (this.game.selectedOppId !== cpuChar.id) this.game.selectedOppId = cpuChar.id;

    const activeChar = this.activeSlot === 'p1' ? p1Char : cpuChar;
    const slotTag = this.activeSlot === 'p1' ? 'P1' : 'CPU';

    this.container.innerHTML = `
      <div class="cs-compact-wrap">
        <div class="cs-stat-strip" id="cs-stat-strip">
          <div class="cs-strip-id">
            <span class="cs-strip-slot ${this.activeSlot === 'p1' ? 'is-p1' : 'is-cpu'}">${slotTag}</span>
            <strong class="cs-strip-name">${activeChar.name.toUpperCase()}</strong>
            <span class="cs-strip-role">${activeChar.role}</span>
            <span class="cs-strip-special">ULTI: <strong>${activeChar.ultiName}</strong></span>
          </div>
          <div class="cs-strip-bars">
            ${renderMiniBar('SPD', activeChar.stats.speed, 'fill-sky')}
            ${renderMiniBar('PWR', activeChar.stats.power, 'fill-amber')}
            ${renderMiniBar('SPN', activeChar.stats.spin, 'fill-lime')}
          </div>
        </div>

        <div class="cs-slot-bar" role="tablist" aria-label="Select Player or CPU Slot">
          <button class="cs-slot-btn ${this.activeSlot === 'p1' ? 'active-p1' : ''}" data-slot="p1">
            <span>P1:</span> <strong>${p1Char.name}</strong>
          </button>
          <button class="cs-slot-btn ${this.activeSlot === 'cpu' ? 'active-cpu' : ''}" data-slot="cpu">
            <span>CPU:</span> <strong>${cpuChar.name}</strong>
          </button>
        </div>

        <div class="cs-grid-16" id="cs-grid-16"></div>
      </div>
    `;

    this.container.querySelectorAll('.cs-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSlot = btn.dataset.slot;
        if (this.onSlotChange) this.onSlotChange(this.activeSlot);
        this.render();
        this.sound.playUIClick();
      });
    });

    const grid = this.container.querySelector('#cs-grid-16');
    visibleChars.forEach((char) => {
      const isP1 = char.id === this.game.selectedCharId;
      const isCpu = char.id === this.game.selectedOppId;
      const isSelected = (this.activeSlot === 'p1' && isP1) || (this.activeSlot === 'cpu' && isCpu);
      const isTakenByOther = (this.activeSlot === 'p1' && isCpu) || (this.activeSlot === 'cpu' && isP1);

      const tile = document.createElement('button');
      tile.className = `cs-tile ${isP1 ? 'picked-p1' : ''} ${isCpu ? 'picked-cpu' : ''} ${isSelected ? 'selected' : ''} ${isTakenByOther ? 'is-taken' : ''}`;
      tile.dataset.charId = char.id;
      tile.title = isTakenByOther
        ? `${char.name} is already picked by ${isCpu ? 'CPU' : 'P1'}`
        : `${char.name} (${char.role})`;

      const portraitSrc = getCharacterPortraitSrc(char);
      const topBadges = [];
      if (isP1) topBadges.push('<span class="cs-tag tag-p1">P1</span>');
      if (isCpu) topBadges.push('<span class="cs-tag tag-cpu">CPU</span>');
      if (isTakenByOther) topBadges.push('<span class="cs-tag tag-locked">TAKEN</span>');

      tile.innerHTML = `
        <div class="cs-tags">${topBadges.join('')}</div>
        <div class="cs-portrait-wrap">
          <img class="cs-portrait" src="${portraitSrc}" alt="${char.name}" loading="lazy" />
          ${isTakenByOther ? '<img class="cs-lock-badge" src="./assets/ui/lock.png" alt="Locked" />' : ''}
        </div>
        <div class="cs-name">${char.name.toUpperCase()}</div>
      `;

      tile.addEventListener('click', () => {
        if (isTakenByOther) {
          this.sound.playNetHit(false);
          if (this.onBlocked) {
            this.onBlocked(`${char.name} is already picked by ${isCpu ? 'CPU' : 'P1'}!`);
          }
          return;
        }
        if (this.activeSlot === 'p1') {
          this.game.selectedCharId = char.id;
          if (this.onSelect) this.onSelect('p1', char);
        } else {
          this.game.selectedOppId = char.id;
          if (this.onSelect) this.onSelect('cpu', char);
        }
        this.render();
        this.sound.playPaddleHit(0.55, false);
      });

      grid.appendChild(tile);
    });
  }
}
