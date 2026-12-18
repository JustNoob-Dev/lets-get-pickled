import { CHIBI_ROSTER, COURTS } from '../constants.js';
import { getAutoTimeLabel, getAutoTimeIconSvg } from '../world/TimeOfDay.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';
import { getUnlockItemsByCategory } from '../systems/UnlockCatalog.js';
import { CharacterSelect } from './CharacterSelect.js';
import {
  CHARACTER_BASES,
  OUTFITS,
  HAIRSTYLES,
  ACCESSORIES,
  DEFAULT_CUSTOMIZATION,
} from '../characters/CustomizationCatalog.js';
import { PADDLE_TYPES, PADDLE_SKINS } from '../equipment/PaddleCatalog.js';
import { AURA_CATALOG } from '../equipment/AuraCatalog.js';

export class Lobby {
  constructor({ game, profile, rewardManager, unlockManager, onboarding, sound, sceneManager, menuManager, getCourtId, onCourtChange }) {
    this.game = game;
    this.profile = profile;
    this.rewardManager = rewardManager;
    this.unlockManager = unlockManager;
    this.onboarding = onboarding;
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
    this.setupCourtTxt = document.getElementById('setup-court-txt');
    this.setupDiffTxt = document.getElementById('setup-diff-txt');
    this.setupRulesTxt = document.getElementById('setup-rules-txt');
    this.heroPlateName = document.getElementById('hero-plate-name');
    this.heroPlateRole = document.getElementById('hero-plate-role');
    this.claimBadge = document.getElementById('claim-badge');
    this.lobbyToast = document.getElementById('lobby-toast');
    this.toastTimer = null;

    this.statWinrate = document.getElementById('stat-winrate');
    this.statTrophies = document.getElementById('stat-trophies');
    this.statRank = document.getElementById('stat-rank');
    this.statRecord = document.getElementById('stat-record');
    this.statAwards = document.getElementById('stat-awards');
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
    this.shopLevel = document.getElementById('shop-level');
    this.shopCategory = 'paddleSkins';
    this.progSummaryCard = document.getElementById('prog-summary-card');
    this.achievementsList = document.getElementById('achievements-list');
    this.settingsNameInput = document.getElementById('settings-name-input');

    // Phase 4.1 Customizer & Phase 4.2 Equipment draft state (saved on Confirm!)
    this.draftCustom = this.profile.getCharacterCustomization();
    this.draftUseCustom = this.profile.data.useCustomAppearance;
    this.draftEquipment = this.profile.getEquipment();
    this.draftAura = this.profile.getEquippedAura();
    this.tabCustomize = document.getElementById('tab-customize');
    this.tabCourt = document.getElementById('tab-court');
    this.tabEquipment = document.getElementById('tab-equipment');
    this.tabAura = document.getElementById('tab-aura');
    this.tabRoster = document.getElementById('tab-roster');
    this.panelCustomize = document.getElementById('panel-customize');
    this.panelCourt = document.getElementById('panel-court');
    this.panelEquipment = document.getElementById('panel-equipment');
    this.panelAura = document.getElementById('panel-aura');
    this.panelRoster = document.getElementById('panel-roster');
    this.auraGrid = document.getElementById('aura-grid');
    this.custBaseGroup = document.getElementById('cust-base-group');
    this.custOutfitLabel = document.getElementById('cust-outfit-label');
    this.custHairLabel = document.getElementById('cust-hair-label');
    this.custAccGroup = document.getElementById('cust-acc-group');
    this.equipTypeGrid = document.getElementById('equip-type-grid');
    this.equipSkinGrid = document.getElementById('equip-skin-grid');

    if (this.profile.customName) {
      this.game.customPlayerName = this.profile.customName;
    }

    this._bindListeners();
    this.charSelect = new CharacterSelect({
      container: this.rosterGrid,
      game: this.game,
      profile: this.profile,
      sound: this.sound,
      onSelect: (slot) => {
        if (slot === 'p1') {
          this.draftUseCustom = false;
          this.game.customAppearance = null;
        }
        this.game.setupRoster(true);
        this.refresh();
      },
      onBlocked: (msg) => this.showToast(msg),
    });
    this.renderCustomizer();
    this.renderEquipment();
    this.renderAuras();
    this.renderRoster();
    this.renderShop();
    this.renderAchievements();
    this.refresh();
  }

  showToast(message) {
    if (!this.lobbyToast) return;
    this.lobbyToast.textContent = message;
    this.lobbyToast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.lobbyToast.classList.add('hidden'), 2600);
  }

  setVisible(vis) {
    this.menuOverlay.classList.toggle('hidden', !vis);
  }

  getSelectedChar() {
    const visible = CHIBI_ROSTER.filter((c) => !c.hidden);
    return visible.find((c) => c.id === this.game.selectedCharId) || visible[0];
  }

  refresh() {
    const char = this.getSelectedChar();
    const d = this.profile.data;
    const li = ProgressionManager.getLevelInfo(d.xp);
    const achList = this.rewardManager.getAchievementList();
    const completedCount = achList.filter((a) => a.completed).length;
    const displayName = (this.game.customPlayerName || char.name).toUpperCase();

    this.lobbyAvatar.innerHTML = `<img src="${char.portrait || char.spriteSheet}" alt="${char.name}" />`;
    this.lobbyAvatar.style.background = char.avatarBg;
    this.lobbyPlayerName.textContent = displayName;
    this.lobbyLevel.textContent = `Lvl ${li.level}`;
    this.lobbyXpFill.style.width = `${li.progressPercent}%`;
    this.lobbyCoins.textContent = d.coins;
    this.lobbyTrophies.textContent = d.trophies;

    this.heroPlateName.textContent = char.name.toUpperCase();
    this.heroPlateRole.textContent = char.role;

    this.statWinrate.textContent = ProgressionManager.getWinRate(d.wins, d.losses);
    this.statTrophies.textContent = d.trophies;
    this.statRank.textContent = ProgressionManager.getRankTitle(d.trophies);
    if (this.statRecord) this.statRecord.textContent = `${d.wins}W - ${d.losses}L`;
    if (this.statAwards) this.statAwards.textContent = `${completedCount} / ${achList.length}`;

    this.valPower.textContent = char.stats.power;
    this.valSpeed.textContent = char.stats.speed;
    this.valSpin.textContent = char.stats.spin;
    this.valDefense.textContent = char.stats.defense;
    this.barPower.style.width = `${char.stats.power}%`;
    this.barSpeed.style.width = `${char.stats.speed}%`;
    this.barSpin.style.width = `${char.stats.spin}%`;
    this.barDefense.style.width = `${char.stats.defense}%`;

    this.claimBadge.classList.toggle('hidden', !this.profile.canClaimDaily());
    const courtDef = COURTS[this.getCourtId()];
    this.menuCourtTag.textContent = courtDef.label.toUpperCase();
    document.querySelectorAll('#locker-court-grid .cs-court-card, #court-tabs .court-choice').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.court === courtDef.id);
    });

    // Phase 4.4 / Part 1.4: Live Match Setup Summary Pills + non-clickable Auto Time indicators
    const timeMode = this.sceneManager.getTimeOfDay();
    const timeHtml = `${getAutoTimeIconSvg(timeMode)}<span>${getAutoTimeLabel(timeMode)}</span>`;
    if (this.setupCourtTxt) {
      const shortCourt = courtDef.id === 'championship' ? 'Finals' : courtDef.label.replace('Brgy. ', '');
      this.setupCourtTxt.innerHTML = `${shortCourt} · <span class="auto-time-inline">${timeHtml}</span>`;
    }
    const lockerTimeBadge = document.getElementById('locker-auto-time-badge');
    if (lockerTimeBadge) lockerTimeBadge.innerHTML = timeHtml;
    const courtsTimeBadge = document.getElementById('courts-auto-time-badge');
    if (courtsTimeBadge) courtsTimeBadge.innerHTML = timeHtml;
    if (this.setupDiffTxt) {
      const diffMap = { easy: 'Easy', medium: 'Normal', hard: 'Hard' };
      this.setupDiffTxt.textContent = diffMap[this.game.difficulty] || 'Normal';
    }
    if (this.setupRulesTxt) {
      const ruleMap = { rally7: 'Rally 7', rally11: 'Rally 11', sideout11: 'Side-Out 11' };
      this.setupRulesTxt.textContent = ruleMap[this.game.ruleMode] || 'Rally 7';
    }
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

    const outfitDef = OUTFITS.find((o) => o.id === this.draftCustom.outfit) || OUTFITS[0];
    const hairDef = HAIRSTYLES.find((h) => h.id === this.draftCustom.hairstyle) || HAIRSTYLES[0];
    this.custOutfitLabel.textContent = outfitDef.label;
    this.custHairLabel.textContent = hairDef.label;

    this.custAccGroup.innerHTML = '';
    ACCESSORIES.forEach((acc) => {
      const owned = this.unlockManager.isOwned('accessories', acc.id);
      const active = owned && this.draftCustom.accessories.includes(acc.id);
      const btn = document.createElement('button');
      btn.className = `cust-acc-btn ${active ? 'active' : ''} ${owned ? '' : 'locked-item'}`;
      btn.textContent = owned ? acc.label : `Locked · ${acc.label}`;
      btn.title = owned ? `Toggle ${acc.label}` : 'Unlock in Cosmetic Shop';
      btn.addEventListener('click', () => {
        if (!owned) {
          this.sound.playNetHit(false);
          this.showToast(`Unlock ${acc.label} in the Cosmetic Shop!`);
          return;
        }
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
    this.renderRoster();
  }

  renderEquipment() {
    if (!this.equipTypeGrid || !this.equipSkinGrid) return;

    // All 4 Paddle Types are ALWAYS unlocked from Level 1 (zero pay-to-win!)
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
      const owned = this.unlockManager.isOwned('paddleSkins', skin.id);
      const active = owned && this.draftEquipment.paddleSkin === skin.id;
      const btn = document.createElement('button');
      btn.className = `equip-skin-btn ${active ? 'active' : ''} ${owned ? '' : 'locked-item'}`;
      btn.dataset.paddleSkin = skin.id;
      btn.innerHTML = `
        <span class="equip-skin-swatch" style="background:${skin.swatch}"></span>
        <span>${owned ? skin.label : `${skin.label} (Locked)`}</span>
      `;
      btn.addEventListener('click', () => {
        if (!owned) {
          this.sound.playNetHit(false);
          this.showToast(`Unlock ${skin.label} Paddle Skin in the Cosmetic Shop!`);
          return;
        }
        this.draftEquipment.paddleSkin = skin.id;
        this._applyPreviewEquipment();
        this.sound.playUIClick();
      });
      this.equipSkinGrid.appendChild(btn);
    });
  }

  renderRoster() {
    if (this.charSelect) this.charSelect.render();
  }

  renderAuras() {
    if (!this.auraGrid) return;
    this.auraGrid.innerHTML = '';

    // None / Unequip card
    const noneBtn = document.createElement('button');
    noneBtn.className = `aura-card ${!this.draftAura ? 'active' : ''}`;
    noneBtn.dataset.auraId = 'none';
    noneBtn.innerHTML = `
      <span class="aura-swatch" style="background:linear-gradient(135deg,#475569,#1e293b)">OFF</span>
      <div class="aura-info">
        <div class="aura-name">None (Unequip)</div>
        <div class="aura-meta">No action aura</div>
      </div>
      ${!this.draftAura ? '<span class="equip-badge">EQUIPPED</span>' : ''}
    `;
    noneBtn.addEventListener('click', () => {
      this.draftAura = null;
      this.game.clearPreviewAura();
      this.renderAuras();
      this.sound.playUIClick();
    });
    this.auraGrid.appendChild(noneBtn);

    AURA_CATALOG.forEach((aura) => {
      const status = this.unlockManager.getItemStatus('auras', aura.id);
      const owned = status.owned;
      const equipped = owned && this.draftAura === aura.id;

      const card = document.createElement('button');
      card.className = `aura-card ${equipped ? 'active' : ''} ${owned ? '' : 'locked-item'}`;
      card.dataset.auraId = aura.id;
      card.innerHTML = `
        <span class="aura-swatch aura-swatch-art"><img src="${aura.iconImg}" alt="${aura.name}" class="aura-icon-img" loading="lazy" /></span>
        <div class="aura-info">
          <div class="aura-name">${owned ? aura.name : `${aura.name} (Locked)`}</div>
          <div class="aura-meta"><span class="rarity-tag r-${aura.rarity.toLowerCase()}">${aura.rarity}</span> ${owned ? aura.desc : status.requirementText}</div>
        </div>
        ${equipped ? '<span class="equip-badge">EQUIPPED</span>' : !owned ? `<span class="shop-price-pill locked">${aura.price} C</span>` : ''}
      `;
      card.addEventListener('click', () => {
        // Temporary live preview even for locked auras (never alters gameplay!)
        this.game.setPreviewAura(aura.id);
        if (!owned) {
          this.sound.playNetHit(false);
          this.showToast(`Previewing ${aura.name} — unlock in Shop (${status.requirementText}, ${aura.price} Coins)`);
          return;
        }
        this.draftAura = aura.id;
        this.renderAuras();
        this.sound.playUIClick();
      });
      this.auraGrid.appendChild(card);
    });
  }

  _isItemEquipped(category, itemId) {
    if (category === 'paddleSkins') {
      return this.profile.getEquipment().paddleSkin === itemId;
    }
    if (category === 'auras') {
      return this.profile.getEquippedAura() === itemId;
    }
    const cust = this.profile.getCharacterCustomization();
    if (category === 'outfits') return cust.outfit === itemId;
    if (category === 'hairstyles') return cust.hairstyle === itemId;
    if (category === 'accessories') return cust.accessories.includes(itemId);
    return false;
  }

  _equipOwnedItem(category, itemId) {
    if (!this.unlockManager.isOwned(category, itemId)) return;
    if (category === 'paddleSkins') {
      this.profile.setPaddleSkin(itemId);
      this.draftEquipment = this.profile.getEquipment();
      this.game.equipment = this.profile.getEquipment();
    } else if (category === 'auras') {
      this.profile.setEquippedAura(itemId);
      this.draftAura = this.profile.getEquippedAura();
      this.game.equippedAuraId = this.draftAura;
    } else {
      const cust = this.profile.getCharacterCustomization();
      if (category === 'outfits') cust.outfit = itemId;
      else if (category === 'hairstyles') cust.hairstyle = itemId;
      else if (category === 'accessories' && !cust.accessories.includes(itemId)) {
        cust.accessories = [...cust.accessories, itemId];
      }
      this.profile.setCharacterCustomization(cust, true);
      this.draftCustom = this.profile.getCharacterCustomization();
      this.draftUseCustom = true;
      this.game.customAppearance = this.profile.getCharacterCustomization();
    }
    this.game.setupRoster(true);
    this.renderCustomizer();
    this.renderEquipment();
    this.renderAuras();
    this.renderShop();
    this.refresh();
  }

  renderShop() {
    const li = ProgressionManager.getLevelInfo(this.profile.data.xp);
    this.shopCoins.textContent = this.profile.data.coins;
    if (this.shopLevel) this.shopLevel.textContent = `Lvl ${li.level}`;

    document.querySelectorAll('#shop-cat-tabs .shop-cat-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cat === this.shopCategory);
    });

    this.shopGrid.innerHTML = '';
    const items = getUnlockItemsByCategory(this.shopCategory);
    items.forEach((item) => {
      const status = this.unlockManager.getItemStatus(item.category, item.id);
      const equipped = status.owned && this._isItemEquipped(item.category, item.id);

      let pillClass = '';
      let pillText = `${status.price} C`;
      if (equipped) {
        pillClass = 'equipped';
        pillText = 'EQUIPPED';
      } else if (status.owned) {
        pillClass = 'owned';
        pillText = 'EQUIP';
      } else if (!status.meetsRequirement) {
        pillClass = 'locked';
        pillText = 'LOCKED';
      } else if (!status.canAfford) {
        pillClass = 'locked';
        pillText = `${status.price} C`;
      }

      const subText = status.owned ? item.desc : status.requirementText;
      const isAuraRow = item.category === 'auras';
      const card = document.createElement('button');
      if (isAuraRow) {
        const raritySlug = (item.rarity || 'Common').toLowerCase();
        const rightPill = equipped
          ? '<span class="equip-badge">EQUIPPED</span>'
          : status.owned
          ? '<span class="shop-price-pill owned">EQUIP</span>'
          : `<span class="shop-price-pill locked">${status.price} C</span>`;
        card.className = `aura-card shop-aura-row ${equipped ? 'active' : ''} ${status.owned ? '' : 'locked-item'}`;
        card.innerHTML = `
          <span class="aura-swatch aura-swatch-art"><img src="${item.iconImg}" alt="${item.name}" class="aura-icon-img" loading="lazy" /></span>
          <div class="aura-info">
            <div class="aura-name">${status.owned ? item.name : `${item.name} (Locked)`}</div>
            <div class="aura-meta"><span class="rarity-tag r-${raritySlug}">${item.rarity || 'Common'}</span> ${subText}</div>
          </div>
          ${rightPill}
        `;
      } else {
        card.className = `roster-card ${equipped ? 'selected' : ''} ${!status.owned && !status.canUnlock ? 'shop-card-locked' : ''}`;
        const avatarHtml = item.iconImg
          ? `<div class="roster-avatar roster-avatar-art"><img src="${item.iconImg}" alt="${item.name}" class="aura-icon-img" /></div>`
          : `<div class="roster-avatar" style="background:${item.previewBg}">${item.icon}</div>`;
        card.innerHTML = `
          ${avatarHtml}
          <div class="roster-info">
            <div class="roster-name">${item.name}</div>
            <div class="roster-role">${subText}</div>
          </div>
          <span class="shop-price-pill ${pillClass}">${pillText}</span>
        `;
      }
      card.addEventListener('click', () => {
        if (status.owned) {
          this._equipOwnedItem(item.category, item.id);
          this.sound.playPaddleHit(0.6, true);
          return;
        }
        const res = this.unlockManager.purchase(item.category, item.id);
        if (!res.ok) {
          this.sound.playNetHit(false);
          if (res.reason === 'requirement_not_met') {
            this.showToast(`Locked: ${res.requirementText}`);
          } else if (res.reason === 'insufficient_coins') {
            this.showToast(`Need ${res.price} Coins (you have ${res.coins} Coins)`);
          }
          return;
        }
        this._equipOwnedItem(item.category, item.id);
        this.sound.playPurchase();
        this.showToast(`Unlocked & equipped ${item.name}!`);
      });
      this.shopGrid.appendChild(card);
    });
  }

  renderAchievements() {
    if (!this.progSummaryCard || !this.achievementsList) return;
    const d = this.profile.data;
    const li = ProgressionManager.getLevelInfo(d.xp);
    const achList = this.rewardManager.getAchievementList();
    const completedCount = achList.filter((a) => a.completed).length;
    const displayName = (this.game.customPlayerName || this.getSelectedChar().name).toUpperCase();

    this.progSummaryCard.innerHTML = `
      <div class="prog-head-row">
        <div>
          <div class="prog-name">${displayName}</div>
          <div class="prog-sub">Level ${li.level} · ${ProgressionManager.getRankTitle(d.trophies)}</div>
        </div>
        <div class="prog-balances">
          <span>${d.coins} Coins</span>
          <span>${d.trophies} Trophies</span>
        </div>
      </div>
      <div class="go-xp-row">
        <span class="go-xp-lvl">Lvl ${li.level}</span>
        <div class="go-xp-track"><div class="go-xp-fill" style="width:${li.progressPercent}%"></div></div>
        <span class="go-xp-num">${li.xpInLevel}/${li.xpForNextLevel} XP</span>
      </div>
      <div class="prog-metrics-row">
        <span>Total XP: <strong>${li.totalXp}</strong></span>
        <span>Record: <strong>${d.wins}W - ${d.losses}L</strong></span>
        <span>Streak: <strong>${d.matchStats.winStreak}</strong></span>
        <span>Awards: <strong>${completedCount}/${achList.length}</strong></span>
      </div>
    `;

    this.achievementsList.innerHTML = '';
    achList.forEach((ach) => {
      const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
      const row = document.createElement('div');
      row.className = `ach-card ${ach.completed ? 'completed' : ''}`;
      row.innerHTML = `
        <div class="ach-top">
          <div class="ach-title">${ach.completed ? '[DONE] ' : ''}${ach.name}</div>
          <span class="ach-reward-pill ${ach.completed ? 'done' : ''}">
            ${ach.completed ? 'COMPLETED' : `+${ach.reward.xp} XP · +${ach.reward.coins} Coins`}
          </span>
        </div>
        <div class="ach-desc">${ach.description}</div>
        <div class="ach-prog-row">
          <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${pct}%"></div></div>
          <span class="ach-prog-txt">${ach.current} / ${ach.target}</span>
        </div>
      `;
      this.achievementsList.appendChild(row);
    });
  }

  _selectCharByOffset(delta) {
    const visible = CHIBI_ROSTER.filter((c) => !c.hidden);
    let idx = visible.findIndex((c) => c.id === this.game.selectedCharId);
    if (idx < 0) idx = 0;
    for (let step = 0; step < visible.length; step++) {
      idx = (idx + delta + visible.length) % visible.length;
      if (visible[idx].id !== this.game.selectedOppId) break;
    }
    this.game.selectedCharId = visible[idx].id;
    this.draftUseCustom = false;
    this.game.customAppearance = null;
    this.game.setupRoster(true);
    this.renderRoster();
    this.refresh();
    this.sound.playPaddleHit(0.45, false);
  }

  _bindListeners() {
    document.getElementById('btn-prev-char')?.addEventListener('click', () => this._selectCharByOffset(-1));
    document.getElementById('btn-next-char')?.addEventListener('click', () => this._selectCharByOffset(1));

    const openLocker = (initialTab = 'roster') => {
      this.draftCustom = this.profile.getCharacterCustomization();
      this.draftUseCustom = this.profile.data.useCustomAppearance;
      this.draftEquipment = this.profile.getEquipment();
      this.draftAura = this.profile.getEquippedAura();
      this.renderCustomizer();
      this.renderEquipment();
      this.renderAuras();
      this.renderRoster();
      setLockerTab(initialTab, true);
      this.game.selectionCameraMode = true;
      this.menuOverlay?.classList.add('locker-open');
      this.menuManager.open('locker');
    };
    const openShop = () => { this.renderShop(); this.menuManager.open('shop'); };
    const openAchievements = () => { this.renderAchievements(); this.menuManager.open('achievements'); };
    const openCourts = () => this.menuManager.open('courts');
    const openSettings = () => {
      if (this.settingsNameInput) {
        this.settingsNameInput.value = this.profile.customName || '';
      }
      this.menuManager.open('settings');
    };
    const openHow = () => this.menuManager.open('how');
    const closeAll = () => {
      this.game.selectionCameraMode = false;
      this.menuOverlay?.classList.remove('locker-open');
      this.game.clearPreviewAura();
      this.menuManager.closeAll();
    };

    // Selection Screen 4 Tabs: CHARACTER | COURT | AURA | PADDLE
    const setLockerTab = (mode, silent = false) => {
      this.tabCustomize?.classList.toggle('active', mode === 'customize');
      this.tabCourt?.classList.toggle('active', mode === 'court');
      this.tabEquipment?.classList.toggle('active', mode === 'equipment');
      this.tabAura?.classList.toggle('active', mode === 'aura');
      this.tabRoster?.classList.toggle('active', mode === 'roster');
      this.panelCustomize?.classList.toggle('hidden', mode !== 'customize');
      this.panelCourt?.classList.toggle('hidden', mode !== 'court');
      this.panelEquipment?.classList.toggle('hidden', mode !== 'equipment');
      this.panelAura?.classList.toggle('hidden', mode !== 'aura');
      this.panelRoster?.classList.toggle('hidden', mode !== 'roster');
      if (mode === 'aura') {
        this.game.setPreviewAura(this.draftAura);
      } else {
        this.game.clearPreviewAura();
      }
      if (!silent) this.sound.playUIClick();
    };
    this.tabCustomize?.addEventListener('click', () => setLockerTab('customize'));
    this.tabCourt?.addEventListener('click', () => setLockerTab('court'));
    this.tabEquipment?.addEventListener('click', () => setLockerTab('equipment'));
    this.tabAura?.addEventListener('click', () => setLockerTab('aura'));
    this.tabRoster?.addEventListener('click', () => setLockerTab('roster'));

    // Outfit & Hair Prev/Next Cycle Controls (optional — preserved safely if customizer exists)
    const cycleOwnedList = (list, category, key, delta) => {
      const ownedList = list.filter((item) => this.unlockManager.isOwned(category, item.id));
      const pool = ownedList.length > 0 ? ownedList : [list[0]];
      const idx = Math.max(0, pool.findIndex((item) => item.id === this.draftCustom[key]));
      const next = (idx + delta + pool.length) % pool.length;
      this.draftCustom[key] = pool[next].id;
      this._applyPreviewCustom(true);
      this.sound.playUIClick();
    };
    document.getElementById('btn-outfit-prev')?.addEventListener('click', () => cycleOwnedList(OUTFITS, 'outfits', 'outfit', -1));
    document.getElementById('btn-outfit-next')?.addEventListener('click', () => cycleOwnedList(OUTFITS, 'outfits', 'outfit', 1));
    document.getElementById('btn-hair-prev')?.addEventListener('click', () => cycleOwnedList(HAIRSTYLES, 'hairstyles', 'hairstyle', -1));
    document.getElementById('btn-hair-next')?.addEventListener('click', () => cycleOwnedList(HAIRSTYLES, 'hairstyles', 'hairstyle', 1));

    // Randomize (owned items only) & Reset Appearance
    document.getElementById('btn-cust-random')?.addEventListener('click', () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const ownedOutfits = OUTFITS.filter((o) => this.unlockManager.isOwned('outfits', o.id));
      const ownedHairs = HAIRSTYLES.filter((h) => this.unlockManager.isOwned('hairstyles', h.id));
      const ownedAccs = ACCESSORIES.filter((a) => this.unlockManager.isOwned('accessories', a.id));
      this.draftCustom = {
        base: pick(CHARACTER_BASES).id,
        outfit: (pick(ownedOutfits) || OUTFITS[0]).id,
        hairstyle: (pick(ownedHairs) || HAIRSTYLES[0]).id,
        accessories: ownedAccs.filter(() => Math.random() < 0.5).map((a) => a.id),
      };
      this._applyPreviewCustom(true);
      this.sound.playPaddleHit(0.55, false);
    });
    document.getElementById('btn-cust-reset')?.addEventListener('click', () => {
      this.draftCustom = { ...DEFAULT_CUSTOMIZATION, accessories: [...DEFAULT_CUSTOMIZATION.accessories] };
      this._applyPreviewCustom(true);
      this.sound.playUIClick();
    });

    document.getElementById('btn-profile-edit').addEventListener('click', () => openLocker('roster'));
    document.getElementById('btn-open-char-select')?.addEventListener('click', () => openLocker('roster'));
    document.getElementById('nav-locker').addEventListener('click', () => openLocker('roster'));
    document.getElementById('btn-locker-close').addEventListener('click', () => {
      this.profile.setCharacterCustomization(this.draftCustom, this.draftUseCustom);
      this.profile.setEquipment(this.draftEquipment);
      this.profile.setEquippedAura(this.draftAura);
      this.game.customAppearance = this.draftUseCustom ? this.profile.getCharacterCustomization() : null;
      this.game.equipment = this.profile.getEquipment();
      this.game.equippedAuraId = this.profile.getEquippedAura();
      this.game.setupRoster(true);
      this.refresh();
      closeAll();
      this.sound.playPurchase();
    });

    document.getElementById('btn-open-shop')?.addEventListener('click', openShop);
    document.getElementById('nav-shop').addEventListener('click', openShop);
    document.getElementById('btn-shop-close').addEventListener('click', closeAll);
    document.querySelectorAll('#shop-cat-tabs .shop-cat-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopCategory = btn.dataset.cat;
        this.renderShop();
        this.sound.playUIClick();
      });
    });

    document.getElementById('btn-open-achievements')?.addEventListener('click', openAchievements);
    document.getElementById('nav-achievements').addEventListener('click', openAchievements);
    document.getElementById('btn-achievements-close').addEventListener('click', closeAll);

    document.getElementById('btn-top-court').addEventListener('click', openCourts);
    document.getElementById('pill-setup-court')?.addEventListener('click', openCourts);
    document.getElementById('nav-courts').addEventListener('click', openCourts);
    document.getElementById('btn-courts-close').addEventListener('click', closeAll);

    this.settingsNameInput?.addEventListener('input', () => {
      this.profile.setCustomName(this.settingsNameInput.value);
      this.game.customPlayerName = this.profile.customName;
      this.refresh();
    });

    document.getElementById('btn-top-settings').addEventListener('click', openSettings);
    document.getElementById('pill-setup-diff')?.addEventListener('click', openSettings);
    document.getElementById('pill-setup-rules')?.addEventListener('click', openSettings);
    document.getElementById('btn-settings-close').addEventListener('click', closeAll);

    document.getElementById('btn-top-help')?.addEventListener('click', () => {
      this.onboarding?.open({ isReplay: true });
    });
    document.getElementById('btn-replay-tutorial')?.addEventListener('click', () => {
      this.onboarding?.open({ isReplay: true });
    });
    document.getElementById('btn-time')?.addEventListener('click', () => this.refresh());

    document.getElementById('btn-how')?.addEventListener('click', openHow);
    document.getElementById('btn-how-close')?.addEventListener('click', closeAll);
    document.getElementById('nav-home').addEventListener('click', closeAll);

    // Daily Bonus via RewardManager (strictly 1 claim per local calendar day!)
    document.getElementById('nav-reward').addEventListener('click', () => {
      const res = this.rewardManager.claimDailyReward();
      if (res.claimed) {
        this.refresh();
        this.renderShop();
        this.renderAchievements();
        this.sound.playPoint(true);
        const lvlMsg = res.levelUps > 0 ? ` · LEVEL ${res.levelInfo.level}!` : '';
        this.showToast(`Daily Bonus: +${res.coinsEarned} Coins, +${res.xpEarned} XP, +${res.trophiesEarned} Trophies${lvlMsg}`);
      } else {
        this.sound.playBounce(0.5);
        this.showToast('Daily Bonus already claimed today — come back tomorrow!');
      }
    });

    document.querySelectorAll('#court-tabs .court-choice, #locker-court-grid .cs-court-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const courtId = btn.dataset.court;
        this.onCourtChange(courtId);
        this.sceneManager.setCourt(courtId);
        this.refresh();
        this.sound.playPaddleHit(0.5, false);
      });
    });

    document.querySelectorAll('#diff-tabs .mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#diff-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.difficulty = btn.dataset.diff;
        this.refresh();
      });
    });

    document.querySelectorAll('#rule-tabs .mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#rule-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.ruleMode = btn.dataset.rule;
        this.refresh();
      });
    });
  }
}
