import { CHARACTERS, getCharacterPortraitSrc } from '../characters/characters.js';

// Phase 5: Dedicated 16-Character Select Grid (P1 & CPU Opponent picker!)
export class CharacterSelect {
  constructor({ container, game, sound, onSelect }) {
    this.container = container;
    this.game = game;
    this.sound = sound;
    this.onSelect = onSelect;
    this.activeSlot = 'p1'; // 'p1' | 'cpu'

    this.render();
  }

  render() {
    if (!this.container) return;

    const p1Char = CHARACTERS.find((c) => c.id === this.game.selectedCharId) || CHARACTERS[0];
    const cpuChar = CHARACTERS.find((c) => c.id === this.game.selectedOppId) || CHARACTERS[1];

    this.container.innerHTML = `
      <div class="cs-slot-bar">
        <button class="cs-slot-btn ${this.activeSlot === 'p1' ? 'active-p1' : ''}" data-slot="p1">
          <span>YOU (P1):</span> <strong>${p1Char.name}</strong>
        </button>
        <button class="cs-slot-btn ${this.activeSlot === 'cpu' ? 'active-cpu' : ''}" data-slot="cpu">
          <span>CPU:</span> <strong>${cpuChar.name}</strong>
        </button>
      </div>
      <div class="cs-grid-16" id="cs-grid-16"></div>
    `;

    this.container.querySelectorAll('.cs-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSlot = btn.dataset.slot;
        this.render();
        this.sound.playUIClick();
      });
    });

    const grid = this.container.querySelector('#cs-grid-16');
    CHARACTERS.forEach((char) => {
      const isP1 = char.id === this.game.selectedCharId;
      const isCpu = char.id === this.game.selectedOppId;
      const isSelected = (this.activeSlot === 'p1' && isP1) || (this.activeSlot === 'cpu' && isCpu);

      const tile = document.createElement('button');
      tile.className = `cs-tile ${isP1 ? 'picked-p1' : ''} ${isCpu ? 'picked-cpu' : ''} ${isSelected ? 'selected' : ''}`;
      tile.dataset.charId = char.id;
      tile.title = `${char.name} (${char.role})`;

      const portraitSrc = getCharacterPortraitSrc(char);
      const badges = [
        isP1 ? '<span class="cs-tag tag-p1">P1</span>' : '',
        isCpu ? '<span class="cs-tag tag-cpu">CPU</span>' : '',
        char.spriteSheet ? '<span class="cs-tag tag-2d">2.5D</span>' : '',
      ].join('');

      tile.innerHTML = `
        <div class="cs-tags">${badges}</div>
        <div class="cs-portrait-wrap" style="background:${char.avatarBg}22">
          <img class="cs-portrait" src="${portraitSrc}" alt="${char.name}" loading="lazy" />
        </div>
        <div class="cs-name">${char.name}</div>
      `;

      tile.addEventListener('click', () => {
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
