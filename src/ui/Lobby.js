import { CHIBI_ROSTER, COURTS, PADDLE_SHOP } from '../constants.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';
import {
  CHARACTER_BASES,
  OUTFITS,
  HAIRSTYLES,
  ACCESSORIES,
  DEFAULT_CUSTOMIZATION,
  randomizeCustomization,
} from '../characters/CustomizationCatalog.js';
import { PADDLE_TYPES, PADDLE_SKINS } from '../equipment/PaddleCatalog.js';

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

    // Phase 4.1 Customizer & Phase 4.2 Equipment draft state (saved on Confirm!)
    this.draftCustom = this.profile.getCharacterCustomization();
    this.draftUseCustom = this.profile.data.useCustomAppearance;
    this.draftEquipment = this.profile.getEquipment();
    this.tabCustomize = document.getElementById('tab-customize');
    this.tabEquipment = document.getElementById('tab-equipment');
    this.tabRoster = document.getElementById('tab-roster');
    this.panelCustomize = document.getElementById('panel-customize');
    this.panelEquipment = document.getElementById('panel-equipment');
    this.panelRoster = document.getElementById('panel-roster');
    this.custBaseGroup = document.getElementById('cust-base-group');
    this.custOutfitLabel = document.getElementById('cust-outfit-label');
    this.custHairLabel = document.getElementById('cust-hair-label');
    this.custAccGroup = document.getElementById('cust-acc-group');
    this.equipTypeGrid = document.getElementById('equip-type-grid');
    this.equipSkinGrid = document.getElementById('equip-skin-grid');

    if (this.profile.customName) {
      this.playerNameInput.value = this.profile.customName;
      this.game.customPlayerName = this.profile.customName;
    }

    this._bindListeners();
    this.renderCustomizer();
    this.renderEquipment();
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

  _applyPreviewCustom(useCustom = true) {
    this.draftUseCustom = useCustom;
    this.game.customAppearance = useCustom ? { ...this.draftCustom, accessories: [...this.draftCustom.accessories] } : null;
    this.game.setupRoster(true);
    this.renderCustomizer();
    this.refresh();
  }

  renderCustomizer() {
    if (!this.custBaseGroup) return;

    // Male / Female Base Buttons
    this.custBaseGroup.innerHTML = '';
    CHARACTER_BASES.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = `cust-pill ${this.draftCustom.base === b.id ? 'active' : ''}`;
      btn.textContent = `${b.icon} ${b.label}`;
      btn.addEventListener('click', () => {
        this.draftCustom.base = b.id;
        this._applyPreviewCustom(true);
        this.sound.playUIClick();
      });
      this.custBaseGroup.appendChild(btn);
    });

    // Outfit & Hair Labels
    const outfitDef = OUTFITS.find((o) => o.id === this.draftCustom.outfit) || OUTFITS[0];
    const hairDef = HAIRSTYLES.find((h) => h.id === this.draftCustom.hairstyle) || HAIRSTYLES[0];
    this.custOutfitLabel.textContent = outfitDef.label;
    this.custHairLabel.textContent = hairDef.label;

    // Independent Accessory Toggles
    this.custAccGroup.innerHTML = '';
    ACCESSORIES.forEach((acc) => {
      const active = this.draftCustom.accessories.includes(acc.id);
      const btn = document.createElement('button');
      btn.className = `cust-acc-btn ${active ? 'active' : ''}`;
      btn.textContent = `${acc.icon} ${acc.label}`;
      btn.addEventListener('click', () => {
        if (active) {
          this.draftCustom.accessories = this.draftCustom.accessories.filter((id) => id !== acc.id);
        } else {
          this.draftCustom.accessories = [...this.draftCustom.accessories, acc.id];
        }
        this._applyPreviewCustom(true);
        this.sound.playUIClick();
      });
      this.custAccGroup.appendChild(btn);
    });
  }

  _applyPreviewEquipment() {
    this.game.equipment = { ...this.draftEquipment };
    this.game.setupRoster(true);
    this.renderEquipment();
  }

  renderEquipment() {
    if (!this.equipTypeGrid || !this.equipSkinGrid) return;

    this.equipTypeGrid.innerHTML = '';
    PADDLE_TYPES.forEach((type) => {
      const active = this.draftEquipment.paddleType === type.id;
      const card = document.createElement('button');
      card.className = `equip-type-card ${active ? 'active' : ''}`;
      card.dataset.paddleType = type.id;
      card.innerHTML = `
        <div class="equip-type-head">
          <span class="equip-type-title">${type.icon} ${type.label}</span>
          ${active ? '<span class="equip-badge">EQUIPPED</span>' : ''}
        </div>
        <div class="equip-type-tag">${type.tagline}</div>
        <div class="equip-mod-pro">+ ${type.strength}</div>
        <div class="equip-mod-con">- ${type.tradeoff}</div>
      `;
      card.addEventListener('click', () => {
        this.draftEquipment.paddleType = type.id;
        this._applyPreviewEquipment();
        this.sound.playUIClick();
      });
      this.equipTypeGrid.appendChild(card);
    });

    this.equipSkinGrid.innerHTML = '';
    PADDLE_SKINS.forEach((skin) => {
      const active = this.draftEquipment.paddleSkin === skin.id;
      const btn = document.createElement('button');
      btn.className = `equip-skin-btn ${active ? 'active' : ''}`;
      btn.dataset.paddleSkin = skin.id;
      btn.innerHTML = `
        <span class="equip-skin-swatch" style="background:${skin.swatch}"></span>
        <span>${skin.label}</span>
      `;
      btn.addEventListener('click', () => {
        this.draftEquipment.paddleSkin = skin.id;
        this._applyPreviewEquipment();
        this.sound.playUIClick();
      });
      this.equipSkinGrid.appendChild(btn);
    });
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
        this.draftUseCustom = false;
        this.game.customAppearance = null;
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
        this.game.equipment = this.profile.getEquipment();
        this.draftEquipment = this.profile.getEquipment();
        this.game.setupRoster(true);
        this.renderEquipment();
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

    const openLocker = () => {
      this.draftCustom = this.profile.getCharacterCustomization();
      this.draftUseCustom = this.profile.data.useCustomAppearance;
      this.draftEquipment = this.profile.getEquipment();
      this.renderCustomizer();
      this.renderEquipment();
      this.menuManager.open('locker');
    };
    const openShop = () => { this.renderShop(); this.menuManager.open('shop'); };
    const openCourts = () => this.menuManager.open('courts');
    const openSettings = () => this.menuManager.open('settings');
    const openHow = () => this.menuManager.open('how');
    const closeAll = () => this.menuManager.closeAll();

    // Locker Room Tabs (Customize vs Equipment vs Roster)
    const setLockerTab = (mode) => {
      this.tabCustomize.classList.toggle('active', mode === 'customize');
      this.tabEquipment.classList.toggle('active', mode === 'equipment');
      this.tabRoster.classList.toggle('active', mode === 'roster');
      this.panelCustomize.classList.toggle('hidden', mode !== 'customize');
      this.panelEquipment.classList.toggle('hidden', mode !== 'equipment');
      this.panelRoster.classList.toggle('hidden', mode !== 'roster');
      this.sound.playUIClick();
    };
    this.tabCustomize.addEventListener('click', () => setLockerTab('customize'));
    this.tabEquipment.addEventListener('click', () => setLockerTab('equipment'));
    this.tabRoster.addEventListener('click', () => setLockerTab('roster'));

    // Outfit & Hair Prev/Next Cycle Controls
    const cycleList = (list, key, delta) => {
      const idx = list.findIndex((item) => item.id === this.draftCustom[key]);
      const next = (idx + delta + list.length) % list.length;
      this.draftCustom[key] = list[next].id;
      this._applyPreviewCustom(true);
      this.sound.playUIClick();
    };
    document.getElementById('btn-outfit-prev').addEventListener('click', () => cycleList(OUTFITS, 'outfit', -1));
    document.getElementById('btn-outfit-next').addEventListener('click', () => cycleList(OUTFITS, 'outfit', 1));
    document.getElementById('btn-hair-prev').addEventListener('click', () => cycleList(HAIRSTYLES, 'hairstyle', -1));
    document.getElementById('btn-hair-next').addEventListener('click', () => cycleList(HAIRSTYLES, 'hairstyle', 1));

    // Randomize & Reset Appearance
    document.getElementById('btn-cust-random').addEventListener('click', () => {
      this.draftCustom = randomizeCustomization();
      this._applyPreviewCustom(true);
      this.sound.playPaddleHit(0.55, false);
    });
    document.getElementById('btn-cust-reset').addEventListener('click', () => {
      this.draftCustom = { ...DEFAULT_CUSTOMIZATION, accessories: [...DEFAULT_CUSTOMIZATION.accessories] };
      this._applyPreviewCustom(true);
      this.sound.playUIClick();
    });

    document.getElementById('btn-profile-edit').addEventListener('click', openLocker);
    document.getElementById('nav-locker').addEventListener('click', openLocker);
    document.getElementById('btn-locker-close').addEventListener('click', () => {
      this.profile.setCharacterCustomization(this.draftCustom, this.draftUseCustom);
      this.profile.setEquipment(this.draftEquipment);
      this.game.customAppearance = this.draftUseCustom ? this.profile.getCharacterCustomization() : null;
      this.game.equipment = this.profile.getEquipment();
      this.game.setupRoster(true);
      this.refresh();
      closeAll();
      this.sound.playPurchase();
    });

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
