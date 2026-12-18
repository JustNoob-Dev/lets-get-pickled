import { CHARACTERS, getCharacterPortraitSrc } from '../characters/characters.js';
import { getPaddleTypeDef, getPaddleSkinDef } from '../equipment/PaddleCatalog.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';

const ULTI_DESCS = {
  power: 'Unleashes a blazing high-velocity smash that rockets past defenders!',
  curve: 'Sends a wicked curving spin shot that bends sharply across the net!',
  drop: 'Drops a razor-soft feathered dink that dies dead inside the kitchen!',
};

const STYLE_LABELS = {
  rusher: 'NET RUSHER',
  tactician: 'TACTICIAN',
  smasher: 'AGGRESSIVE',
  defender: 'DEFENSIVE',
};

function renderPips(val100) {
  const filled = Math.max(1, Math.min(10, Math.round(val100 / 10)));
  let html = '';
  for (let i = 0; i < 10; i++) {
    html += `<span class="cs-pip ${i < filled ? 'filled' : ''}"></span>`;
  }
  return { html, score: filled };
}

// Arcade 3-Column Character Select (Left Showcase & Pip Stats | Center 4x4 Chamfered Grid | Right Special & Paddle Card)
export class CharacterSelect {
  constructor({ container, game, profile, sound, onSelect, onBlocked }) {
    this.container = container;
    this.game = game;
    this.profile = profile;
    this.sound = sound;
    this.onSelect = onSelect;
    this.onBlocked = onBlocked;
    this.activeSlot = 'p1'; // 'p1' | 'cpu'

    this.render();
  }

  render() {
    if (!this.container) return;

    const visibleChars = CHARACTERS.filter((c) => !c.hidden);
    const p1Char = visibleChars.find((c) => c.id === this.game.selectedCharId) || visibleChars[0];
    const cpuChar = visibleChars.find((c) => c.id === this.game.selectedOppId && c.id !== p1Char.id) || visibleChars.find((c) => c.id !== p1Char.id) || visibleChars[1];
    if (this.game.selectedCharId !== p1Char.id) this.game.selectedCharId = p1Char.id;
    if (this.game.selectedOppId !== cpuChar.id) this.game.selectedOppId = cpuChar.id;
    const activeChar = this.activeSlot === 'p1' ? p1Char : cpuChar;
    const activePortrait = getCharacterPortraitSrc(activeChar);

    const lvl = this.profile ? ProgressionManager.getLevelInfo(this.profile.data.xp).level : 1;
    const spd = renderPips(activeChar.stats.speed);
    const pwr = renderPips(activeChar.stats.power);
    const spn = renderPips(activeChar.stats.spin);

    const eq = this.game.equipment || { paddleType: 'balanced', paddleSkin: 'classic' };
    const pType = getPaddleTypeDef(eq.paddleType);
    const pSkin = getPaddleSkinDef(eq.paddleSkin);
    const ultiDesc = ULTI_DESCS[activeChar.ultiType] || ULTI_DESCS.power;
    const playStyle = STYLE_LABELS[activeChar.style] || activeChar.role.toUpperCase();
    const slotTag = this.activeSlot === 'p1' ? 'P1' : 'CPU';

    this.container.innerHTML = `
      <div class="cs-3col">
        <!-- LEFT COLUMN: BIG HERO STANDING SHOWCASE + PIP STAT CARD -->
        <div class="cs-col-left">
          <div class="cs-hero-stage">
            <div class="cs-hero-aura-ring"></div>
            <img class="cs-hero-img" src="${activePortrait}" alt="${activeChar.name}" />
          </div>

          <div class="cs-info-card cs-stat-card">
            <div class="cs-card-head">
              <span class="cs-card-title">${slotTag}: ${activeChar.name.toUpperCase()}</span>
              <span class="cs-card-sub">${activeChar.role.toUpperCase()} | LVL ${lvl}</span>
            </div>
            <div class="cs-pip-rows">
              <div class="cs-pip-row">
                <span class="cs-pip-lbl">SPEED:</span>
                <div class="cs-pip-bar">${spd.html}</div>
                <span class="cs-pip-num">${spd.score}/10</span>
              </div>
              <div class="cs-pip-row">
                <span class="cs-pip-lbl">POWER:</span>
                <div class="cs-pip-bar">${pwr.html}</div>
                <span class="cs-pip-num">${pwr.score}/10</span>
              </div>
              <div class="cs-pip-row">
                <span class="cs-pip-lbl">SPIN:</span>
                <div class="cs-pip-bar">${spn.html}</div>
                <span class="cs-pip-num">${spn.score}/10</span>
              </div>
            </div>
            <div class="cs-card-special-line">
              SPECIAL: <strong>${activeChar.ultiName}</strong>
            </div>
          </div>
        </div>

        <!-- CENTER COLUMN: P1/CPU SWITCHER + 4x4 CHAMFERED PORTRAIT GRID -->
        <div class="cs-col-center">
          <div class="cs-slot-bar">
            <button class="cs-slot-btn ${this.activeSlot === 'p1' ? 'active-p1' : ''}" data-slot="p1">
              <span>P1:</span> <strong>${p1Char.name}</strong>
            </button>
            <button class="cs-slot-btn ${this.activeSlot === 'cpu' ? 'active-cpu' : ''}" data-slot="cpu">
              <span>CPU:</span> <strong>${cpuChar.name}</strong>
            </button>
          </div>
          <div class="cs-grid-16" id="cs-grid-16"></div>
        </div>

        <!-- RIGHT COLUMN: SPECIAL MOVE, EQUIPPED PADDLE & PLAYSTYLE -->
        <div class="cs-col-right">
          <div class="cs-info-card cs-detail-card">
            <div class="cs-detail-block">
              <div class="cs-detail-lbl">SPECIAL MOVE: <span class="cs-hl-gold">${activeChar.ultiName}</span></div>
              <p class="cs-detail-desc">${ultiDesc}</p>
            </div>

            <div class="cs-detail-block">
              <div class="cs-detail-lbl">EQUIPPED PADDLE:</div>
              <div class="cs-paddle-name">${pSkin.label.toUpperCase()} (${pType.label.toUpperCase()})</div>
              <p class="cs-detail-desc">${pType.tradeoff}</p>
            </div>

            <div class="cs-detail-block cs-detail-last">
              <div class="cs-detail-lbl">PLAY STYLE: <span class="cs-hl-cyan">${playStyle}</span></div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('.cs-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSlot = btn.dataset.slot;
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
      if (isSelected) topBadges.push('<span class="cs-tag tag-sel">SELECTED</span>');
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
