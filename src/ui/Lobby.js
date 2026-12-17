import { CHIBI_ROSTER, COURTS, PADDLE_SHOP } from '../constants.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';

export class Lobby {
  constructor({ game, profile, sound, sceneManager, menuManager, getCourtId, onCourtChange }) {
    this.game = game;
    this.profile = profile;
    this.sound = sound;
    this.sceneManager = sceneManager;
    this.menuManager = menuManager;
    this.getCourtId = getCourtId;
    this.onCourtChange = onCourtChange;

    this.menuOverlay = document.getElementById('menu-overlay');
    this.lobbyAvatar = document.getElementById('lobby-avatar');
    this.lobbyPlayerName = document.getElementById('lobby-player-name');
    this.lobbyLevel = document.getElementById('lobby-level');
    this.lobbyXpFill = document.getElementById('lobby-xp-fill');
    this.lobbyCoins = document.getElementById('lobby-coins');
    this.lobbyTrophies = document.getElementById('lobby-trophies');
    this.menuCourtTag = document.getElementById('menu-court-tag');
    this.heroPlateName = document.getElementById('hero-plate-name');
    this.heroPlateRole = document.getElementById('hero-plate-role');
    this.claimBadge = document.getElementById('claim-badge');

    this.statWinrate = document.getElementById('stat-winrate');
    this.statTrophies = document.getElementById('stat-trophies');
    this.statRank = document.getElementById('stat-rank');
    this.valPower = document.getElementById('val-power');
    this.valSpeed = document.getElementById('val-speed');
    this.valSpin = document.getElementById('val-spin');
    this.valDefense = document.getElementById('val-defense');
    this.barPower = document.getElementById('bar-power');
    this.barSpeed = document.getElementById('bar-speed');
    this.barSpin = document.getElementById('bar-spin');
    this.barDefense = document.getElementById('bar-defense');

    this.rosterGrid = document.getElementById('roster-grid');
    this.shopGrid = document.getElementById('shop-grid');
    this.shopCoins = document.getElementById('shop-coins');
    this.playerNameInput = document.getElementById('player-name-input');

    if (this.profile.customName) {
      this.playerNameInput.value = this.profile.customName;
      this.game.customPlayerName = this.profile.customName;
    }

    this._bindListeners();
    this.renderRoster();
    this.renderShop();
    this.refresh();
  }

  setVisible(vis) {
    this.menuOverlay.classList.toggle('hidden', !vis);
  }

  getSelectedChar() {
    return CHIBI_ROSTER.find((c) => c.id === this.game.selectedCharId) || CHIBI_ROSTER[0];
  }

  refresh() {
    const char = this.getSelectedChar();
    const d = this.profile.data;
    const displayName = (this.game.customPlayerName || char.name).toUpperCase();

    this.lobbyAvatar.textContent = char.emoji;
    this.lobbyAvatar.style.background = char.avatarBg;
    this.lobbyPlayerName.textContent = displayName;
    this.lobbyLevel.textContent = `Lvl ${ProgressionManager.getLevel(d.xp)}`;
    this.lobbyXpFill.style.width = `${ProgressionManager.getXpPercent(d.xp)}%`;
    this.lobbyCoins.textContent = d.coins;
    this.lobbyTrophies.textContent = d.trophies;

    this.heroPlateName.textContent = char.name.toUpperCase();
    this.heroPlateRole.textContent = char.role;

    this.statWinrate.textContent = ProgressionManager.getWinRate(d.wins, d.losses);
    this.statTrophies.textContent = d.trophies;
    this.statRank.textContent = ProgressionManager.getRankTitle(d.trophies);

    this.valPower.textContent = char.stats.power;
    this.valSpeed.textContent = char.stats.speed;
    this.valSpin.textContent = char.stats.spin;
    this.valDefense.textContent = char.stats.defense;
    this.barPower.style.width = `${char.stats.power}%`;
    this.barSpeed.style.width = `${char.stats.speed}%`;
    this.barSpin.style.width = `${char.stats.spin}%`;
    this.barDefense.style.width = `${char.stats.defense}%`;

    this.claimBadge.classList.toggle('hidden', !this.profile.canClaimDaily());
    this.menuCourtTag.textContent = COURTS[this.getCourtId()].label.toUpperCase();
    this.playerNameInput.placeholder = `e.g. ${char.name}`;
  }

  renderRoster() {
    this.rosterGrid.innerHTML = '';
    CHIBI_ROSTER.forEach((char) => {
      const card = document.createElement('button');
      card.className = `roster-card ${char.id === this.game.selectedCharId ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="roster-avatar" style="background:${char.avatarBg}">${char.emoji}</div>
        <div class="roster-info">
          <div class="roster-name">${char.name}</div>
          <div class="roster-role">${char.role}</div>
          <div class="roster-mini-stats">💪${char.stats.power} · 🏃${char.stats.speed} · 🎾${char.stats.spin}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.game.selectedCharId = char.id;
        this.renderRoster();
        this.game.setupRoster(true);
        this.refresh();
        this.sound.playPaddleHit(0.5, false);
      });
      this.rosterGrid.appendChild(card);
    });
  }

  renderShop() {
    this.shopCoins.textContent = this.profile.data.coins;
    this.shopGrid.innerHTML = '';
    PADDLE_SHOP.forEach((item) => {
      const owned = this.profile.ownsPaddle(item.id);
      const equipped = this.profile.data.equippedPaddle === item.id;
      const card = document.createElement('button');
      card.className = `roster-card ${equipped ? 'selected' : ''}`;
      const pillClass = equipped ? 'equipped' : owned ? 'owned' : '';
      const pillText = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `🪙 ${item.price}`;
      card.innerHTML = `
        <div class="roster-avatar" style="background:${item.previewBg}">${item.emoji}</div>
        <div class="roster-info">
          <div class="roster-name">${item.name}</div>
          <div class="roster-role">${item.desc}</div>
        </div>
        <span class="shop-price-pill ${pillClass}">${pillText}</span>
      `;
      card.addEventListener('click', () => {
        const result = this.profile.buyAndEquipPaddle(item);
        if (result === 'insufficient') {
          this.sound.playNetHit();
          return;
        }
        this.game.selectedPaddleId = item.id;
        this.game.setupRoster(true);
        this.renderShop();
        this.refresh();
        if (result === 'purchased') this.sound.playPurchase();
        else this.sound.playPaddleHit(0.6, true);
      });
      this.shopGrid.appendChild(card);
    });
  }

  _selectCharByOffset(delta) {
    const idx = CHIBI_ROSTER.findIndex((c) => c.id === this.game.selectedCharId);
    const next = (idx + delta + CHIBI_ROSTER.length) % CHIBI_ROSTER.length;
    this.game.selectedCharId = CHIBI_ROSTER[next].id;
    this.game.setupRoster(true);
    this.renderRoster();
    this.refresh();
    this.sound.playPaddleHit(0.45, false);
  }

  _bindListeners() {
    this.playerNameInput.addEventListener('input', () => {
      this.profile.setCustomName(this.playerNameInput.value);
      this.game.customPlayerName = this.profile.customName;
      this.refresh();
    });

    document.getElementById('btn-prev-char').addEventListener('click', () => this._selectCharByOffset(-1));
    document.getElementById('btn-next-char').addEventListener('click', () => this._selectCharByOffset(1));

    const openLocker = () => this.menuManager.open('locker');
    const openShop = () => { this.renderShop(); this.menuManager.open('shop'); };
    const openCourts = () => this.menuManager.open('courts');
    const openSettings = () => this.menuManager.open('settings');
    const openHow = () => this.menuManager.open('how');
    const closeAll = () => this.menuManager.closeAll();

    document.getElementById('btn-profile-edit').addEventListener('click', openLocker);
    document.getElementById('nav-locker').addEventListener('click', openLocker);
    document.getElementById('btn-locker-close').addEventListener('click', closeAll);

    document.getElementById('btn-open-shop').addEventListener('click', openShop);
    document.getElementById('nav-shop').addEventListener('click', openShop);
    document.getElementById('btn-shop-close').addEventListener('click', closeAll);

    document.getElementById('btn-top-court').addEventListener('click', openCourts);
    document.getElementById('nav-courts').addEventListener('click', openCourts);
    document.getElementById('btn-courts-close').addEventListener('click', closeAll);

    document.getElementById('btn-top-settings').addEventListener('click', openSettings);
    document.getElementById('btn-settings-close').addEventListener('click', closeAll);

    document.getElementById('btn-how').addEventListener('click', openHow);
    document.getElementById('btn-how-close').addEventListener('click', closeAll);
    document.getElementById('nav-home').addEventListener('click', closeAll);

    document.getElementById('nav-reward').addEventListener('click', () => {
      if (this.profile.claimDaily()) {
        this.refresh();
        this.sound.playPoint(true);
      } else {
        this.sound.playBounce(0.5);
      }
    });

    document.querySelectorAll('#court-tabs .court-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#court-tabs .court-choice').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.onCourtChange(btn.dataset.court);
        this.sceneManager.setCourt(btn.dataset.court);
        this.refresh();
        this.sound.playPaddleHit(0.5, false);
      });
    });

    document.querySelectorAll('#diff-tabs .mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#diff-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.difficulty = btn.dataset.diff;
      });
    });

    document.querySelectorAll('#rule-tabs .mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#rule-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.ruleMode = btn.dataset.rule;
      });
    });
  }
}
