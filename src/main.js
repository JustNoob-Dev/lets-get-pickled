import { CHIBI_ROSTER, COURTS, PADDLE_SHOP, TOURNAMENT_ROUNDS } from './constants.js';
import { buildBarangayScene } from './scene.js';
import { SoundEngine } from './audio.js';
import { PickleballGame } from './game.js';

// DOM references
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const menuOverlay = document.getElementById('menu-overlay');
const lockerOverlay = document.getElementById('locker-overlay');
const shopOverlay = document.getElementById('shop-overlay');
const courtsOverlay = document.getElementById('courts-overlay');
const settingsOverlay = document.getElementById('settings-overlay');
const howOverlay = document.getElementById('how-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const gameoverOverlay = document.getElementById('gameover-overlay');

// Lobby elements
const lobbyAvatar = document.getElementById('lobby-avatar');
const lobbyPlayerName = document.getElementById('lobby-player-name');
const lobbyLevel = document.getElementById('lobby-level');
const lobbyXpFill = document.getElementById('lobby-xp-fill');
const lobbyCoins = document.getElementById('lobby-coins');
const lobbyTrophies = document.getElementById('lobby-trophies');
const menuCourtTag = document.getElementById('menu-court-tag');
const heroPlateName = document.getElementById('hero-plate-name');
const heroPlateRole = document.getElementById('hero-plate-role');
const claimBadge = document.getElementById('claim-badge');

// Stats Panel elements
const statWinrate = document.getElementById('stat-winrate');
const statTrophies = document.getElementById('stat-trophies');
const statRank = document.getElementById('stat-rank');
const valPower = document.getElementById('val-power');
const valSpeed = document.getElementById('val-speed');
const valSpin = document.getElementById('val-spin');
const valDefense = document.getElementById('val-defense');
const barPower = document.getElementById('bar-power');
const barSpeed = document.getElementById('bar-speed');
const barSpin = document.getElementById('bar-spin');
const barDefense = document.getElementById('bar-defense');

// Modals & Controls
const rosterGrid = document.getElementById('roster-grid');
const shopGrid = document.getElementById('shop-grid');
const shopCoins = document.getElementById('shop-coins');
const playerNameInput = document.getElementById('player-name-input');
const btnTime = document.getElementById('btn-time');
const btnMenuSound = document.getElementById('btn-menu-sound');
const btnSettingsMusic = document.getElementById('btn-settings-music');
const btnSettingsSound = document.getElementById('btn-settings-sound');
const btnSound = document.getElementById('btn-sound');
const ultiBtn = document.getElementById('ulti-btn');
const ultiFill = document.getElementById('ulti-fill');
const ultiText = document.getElementById('ulti-text');
const btnCam = document.getElementById('btn-cam');
const camLabel = document.getElementById('cam-label');
const btnPause = document.getElementById('btn-pause');

// HUD elements
const hudModeBadge = document.getElementById('hud-mode-badge');
const hudRulesBadge = document.getElementById('hud-rules-badge');
const sbYouName = document.getElementById('sb-you-name');
const sbYouScore = document.getElementById('sb-you-score');
const sbOppScore = document.getElementById('sb-opp-score');
const serveDotYou = document.getElementById('serve-dot-you');
const serveDotOpp = document.getElementById('serve-dot-opp');
const sbServeInfo = document.getElementById('sb-serve-info');
const rallyCountEl = document.getElementById('rally-count');
const speedPill = document.getElementById('speed-pill');
const speedValue = document.getElementById('speed-value');
const calloutContainer = document.getElementById('callout-container');
const serveHint = document.getElementById('serve-hint');
const timingWrap = document.getElementById('timing-wrap');
const timingCursor = document.getElementById('timing-cursor');
const staminaFill = document.getElementById('stamina-fill');
const kitchenWarning = document.getElementById('kitchen-warning');

const touchControls = document.getElementById('touch-controls');
const touchJoy = document.getElementById('touch-joy');
const touchKnob = document.getElementById('touch-knob');
const touchHit = document.getElementById('touch-hit');
const touchLob = document.getElementById('touch-lob');
const touchDash = document.getElementById('touch-dash');

// Player Progression (saved in localStorage!)
function loadProfile() {
  try {
    const raw = localStorage.getItem('brgy_pickleball_profile');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        wins: parsed.wins || 0,
        losses: parsed.losses || 0,
        trophies: parsed.trophies || 0,
        coins: parsed.coins ?? 250,
        xp: parsed.xp ?? 35,
        lastClaimDate: parsed.lastClaimDate || '',
        ownedPaddles: parsed.ownedPaddles || ['default'],
        equippedPaddle: parsed.equippedPaddle || 'default',
      };
    }
  } catch {}
  return {
    wins: 0, losses: 0, trophies: 0, coins: 250, xp: 35,
    lastClaimDate: '', ownedPaddles: ['default'], equippedPaddle: 'default',
  };
}
const profileData = loadProfile();
function saveProfile() {
  try { localStorage.setItem('brgy_pickleball_profile', JSON.stringify(profileData)); } catch {}
}

let tournamentRoundIdx = -1; // -1 = normal match; 0..2 = 3-Round Barangay Tournament!

function getRankTitle(trophies) {
  if (trophies >= 500) return 'Liga Legend 🏆';
  if (trophies >= 250) return 'Molino Pro ⭐';
  if (trophies >= 100) return 'Barangay Star';
  if (trophies >= 30) return 'Court Regular';
  return 'Baguhan';
}

let selectedCourtId = 'molino2';
let speedHideTimer = null;

// UI Controller passed into PickleballGame
const ui = {
  updateScoreboard({ mode, ruleMode, scores, servingTeam, serverNumber, serveSide, rallyCount, ultiMeter = 0, playerName }) {
    const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
    hudModeBadge.textContent = tourneyStage ? tourneyStage.title : (mode === 'doubles' ? 'DOUBLES' : 'SINGLES');
    hudRulesBadge.textContent =
      ruleMode === 'rally7' ? 'RALLY TO 7' : ruleMode === 'rally11' ? 'RALLY TO 11' : 'SIDE-OUT 11';

    sbYouName.textContent = playerName.toUpperCase();
    sbYouScore.textContent = scores.you;
    sbOppScore.textContent = scores.opp;
    serveDotYou.classList.toggle('active', servingTeam === 'you');
    serveDotOpp.classList.toggle('active', servingTeam === 'opp');

    const sideText = serveSide > 0 ? 'KANAN' : 'KALIWA';
    const srvSuffix = ruleMode === 'sideout11' && mode === 'doubles' ? ` · SRV ${serverNumber}` : '';
    sbServeInfo.textContent =
      (servingTeam === 'you' ? 'SERVE MO · ' : 'SERVE NILA · ') + sideText + srvSuffix;

    rallyCountEl.textContent = rallyCount;

    // Update ULTI meter HUD
    const pct = Math.min(100, Math.round(ultiMeter));
    ultiFill.style.width = `${pct}%`;
    const isReady = pct >= 100;
    ultiBtn.classList.toggle('ready', isReady);
    ultiText.textContent = isReady ? '⚡ ULTI READY (R)!' : `🔥 ULTI ${pct}%`;
  },

  showCallout(text, colorClass = 'gold') {
    const el = document.createElement('div');
    el.className = `callout-pop ${colorClass}`;
    el.textContent = text;
    calloutContainer.appendChild(el);
    setTimeout(() => el.remove(), 1180);
  },

  showSpeed(kmh) {
    speedValue.textContent = kmh;
    speedPill.classList.remove('hidden');
    clearTimeout(speedHideTimer);
    speedHideTimer = setTimeout(() => speedPill.classList.add('hidden'), 1800);
  },

  setServeHint(visible) { serveHint.classList.toggle('hidden', !visible); },
  setTimingVisible(visible) { timingWrap.classList.toggle('hidden', !visible); },
  setTimingCursor(ratio) { timingCursor.style.left = `${Math.min(100, Math.max(0, ratio * 100))}%`; },

  setStamina(val) {
    staminaFill.style.width = `${Math.round(val * 100)}%`;
    staminaFill.style.background =
      val < 0.28 ? 'linear-gradient(90deg, #ff595e, #ff924c)' : 'linear-gradient(90deg, #63c700, #ffd23f)';
  },

  setKitchenWarning(active) { kitchenWarning.classList.toggle('visible', active); },
  setPaused(isPaused) { pauseOverlay.classList.toggle('hidden', !isPaused); },

  showGameOver({ won, youScore, oppScore, maxRally, perfectHits, smashes }) {
    const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
    const coinReward = won ? (tourneyStage ? tourneyStage.rewardCoins : selectedCourtId === 'championship' ? 150 : 75) : 20;
    const trophyReward = won ? (tourneyStage ? tourneyStage.rewardTrophies : selectedCourtId === 'championship' ? 50 : 25) : 0;

    if (won) {
      profileData.wins++;
      profileData.trophies += trophyReward;
      profileData.coins += coinReward;
      profileData.xp += 45;
    } else {
      profileData.losses++;
      profileData.coins += coinReward;
      profileData.xp += 15;
    }
    saveProfile();
    refreshLobbyUI();

    const displayName = game.customPlayerName || game.getHuman()?.profile.name || 'IKAW';
    const rematchBtn = document.getElementById('btn-rematch');
    const isNextTourney = won && tourneyStage && tournamentRoundIdx < TOURNAMENT_ROUNDS.length - 1;
    const isTourneyChamp = won && tourneyStage && tournamentRoundIdx === TOURNAMENT_ROUNDS.length - 1;

    document.getElementById('go-trophy').textContent = isTourneyChamp ? '👑' : won ? '🏆' : '💪';
    document.getElementById('go-title').textContent = isTourneyChamp
      ? `GRAND CHAMPION, ${displayName.toUpperCase()}!`
      : won
      ? `PANALO, ${displayName.toUpperCase()}!`
      : 'BAWI NEXT GAME!';
    document.getElementById('go-score').textContent = `${youScore} — ${oppScore}`;
    document.getElementById('go-subtitle').textContent = isNextTourney
      ? `Pasok sa ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title}! (+${coinReward} 🪙, +${trophyReward} 🏆)`
      : won
      ? `${COURTS[selectedCourtId].victorySub} (+${coinReward} 🪙, +${trophyReward} 🏆)`
      : `Good game! Konting dink at smash pa! (+${coinReward} 🪙)`;

    rematchBtn.textContent = isNextTourney
      ? `NEXT: ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title} ➡️`
      : 'ISA PA! (REMATCH)';

    document.getElementById('go-stats').innerHTML = `
      <div class="go-stat-box"><div class="go-stat-val">${maxRally}</div><div class="go-stat-lbl">LONGEST RALLY</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${perfectHits}</div><div class="go-stat-lbl">PERFECT HITS</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${smashes}</div><div class="go-stat-lbl">SMASHES</div></div>
    `;
    gameoverOverlay.classList.remove('hidden');
  },
};

// Initialize 3D Scene, Audio, and Game
const env = buildBarangayScene(canvas);
const sound = new SoundEngine();
const game = new PickleballGame(env, sound, ui);
game.selectedPaddleId = profileData.equippedPaddle || 'default';
game.setupRoster(true);

// Restore saved custom name
const savedName = localStorage.getItem('brgy_pickleball_name') || '';
if (savedName) {
  playerNameInput.value = savedName;
  game.customPlayerName = savedName;
}

function getSelectedChar() {
  return CHIBI_ROSTER.find((c) => c.id === game.selectedCharId) || CHIBI_ROSTER[0];
}

function refreshLobbyUI() {
  const char = getSelectedChar();
  const displayName = (game.customPlayerName || char.name).toUpperCase();

  // Top Bar Profile
  lobbyAvatar.textContent = char.emoji;
  lobbyAvatar.style.background = char.avatarBg;
  lobbyPlayerName.textContent = displayName;
  const lvl = Math.floor(profileData.xp / 100) + 1;
  lobbyLevel.textContent = `Lvl ${lvl}`;
  lobbyXpFill.style.width = `${profileData.xp % 100}%`;
  lobbyCoins.textContent = profileData.coins;
  lobbyTrophies.textContent = profileData.trophies;

  // Center Hero Pedestal Plate
  heroPlateName.textContent = char.name.toUpperCase();
  heroPlateRole.textContent = char.role;

  // Left Player Stats Panel
  const totalGames = profileData.wins + profileData.losses;
  statWinrate.textContent = totalGames > 0 ? `${Math.round((profileData.wins / totalGames) * 100)}%` : '—';
  statTrophies.textContent = profileData.trophies;
  statRank.textContent = getRankTitle(profileData.trophies);

  valPower.textContent = char.stats.power;
  valSpeed.textContent = char.stats.speed;
  valSpin.textContent = char.stats.spin;
  valDefense.textContent = char.stats.defense;
  barPower.style.width = `${char.stats.power}%`;
  barSpeed.style.width = `${char.stats.speed}%`;
  barSpin.style.width = `${char.stats.spin}%`;
  barDefense.style.width = `${char.stats.defense}%`;

  // Daily Reward Claim Badge
  const today = new Date().toISOString().slice(0, 10);
  claimBadge.classList.toggle('hidden', profileData.lastClaimDate === today);

  // Court Tag
  menuCourtTag.textContent = COURTS[selectedCourtId].label.toUpperCase();
  playerNameInput.placeholder = `e.g. ${char.name}`;
}

function renderRoster() {
  rosterGrid.innerHTML = '';
  CHIBI_ROSTER.forEach((char) => {
    const card = document.createElement('button');
    card.className = `roster-card ${char.id === game.selectedCharId ? 'selected' : ''}`;
    card.innerHTML = `
      <div class="roster-avatar" style="background:${char.avatarBg}">${char.emoji}</div>
      <div class="roster-info">
        <div class="roster-name">${char.name}</div>
        <div class="roster-role">${char.role}</div>
        <div class="roster-mini-stats">💪${char.stats.power} · 🏃${char.stats.speed} · 🎾${char.stats.spin}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      game.selectedCharId = char.id;
      renderRoster();
      game.setupRoster(true);
      refreshLobbyUI();
      sound.playPaddleHit(0.5, false);
    });
    rosterGrid.appendChild(card);
  });
}

function renderShop() {
  shopCoins.textContent = profileData.coins;
  shopGrid.innerHTML = '';
  PADDLE_SHOP.forEach((item) => {
    const owned = profileData.ownedPaddles.includes(item.id);
    const equipped = profileData.equippedPaddle === item.id;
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
      if (owned) {
        profileData.equippedPaddle = item.id;
        game.selectedPaddleId = item.id;
        saveProfile();
        game.setupRoster(true);
        renderShop();
        sound.playPaddleHit(0.6, true);
      } else if (profileData.coins >= item.price) {
        profileData.coins -= item.price;
        profileData.ownedPaddles.push(item.id);
        profileData.equippedPaddle = item.id;
        game.selectedPaddleId = item.id;
        saveProfile();
        game.setupRoster(true);
        renderShop();
        refreshLobbyUI();
        sound.playPurchase();
      } else {
        sound.playNetHit();
      }
    });
    shopGrid.appendChild(card);
  });
}

function selectCharByOffset(delta) {
  const idx = CHIBI_ROSTER.findIndex((c) => c.id === game.selectedCharId);
  const next = (idx + delta + CHIBI_ROSTER.length) % CHIBI_ROSTER.length;
  game.selectedCharId = CHIBI_ROSTER[next].id;
  game.setupRoster(true);
  renderRoster();
  refreshLobbyUI();
  sound.playPaddleHit(0.45, false);
}

function startGameWithMode(mode, forceCourtId = null) {
  if (forceCourtId) {
    selectedCourtId = forceCourtId;
    env.setCourt(selectedCourtId);
    document.querySelectorAll('#court-tabs .court-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.court === selectedCourtId);
    });
    refreshLobbyUI();
  }
  game.mode = mode;
  closeAllModals();
  menuOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  game.startMatch();
}

function closeAllModals() {
  lockerOverlay.classList.add('hidden');
  shopOverlay.classList.add('hidden');
  courtsOverlay.classList.add('hidden');
  settingsOverlay.classList.add('hidden');
  howOverlay.classList.add('hidden');
}

// Initial Render
renderRoster();
renderShop();
refreshLobbyUI();

// Name input listener
playerNameInput.addEventListener('input', () => {
  const val = playerNameInput.value.trim();
  game.customPlayerName = val;
  localStorage.setItem('brgy_pickleball_name', val);
  refreshLobbyUI();
});

// Lobby Action Buttons
document.getElementById('btn-play-doubles').addEventListener('click', () => {
  tournamentRoundIdx = -1;
  startGameWithMode('doubles');
});
document.getElementById('btn-play-singles').addEventListener('click', () => {
  tournamentRoundIdx = -1;
  startGameWithMode('singles');
});
document.getElementById('btn-play-championship').addEventListener('click', () => {
  // Launch 3-Round Barangay Tournament Cup!
  tournamentRoundIdx = 0;
  const stage = TOURNAMENT_ROUNDS[0];
  game.difficulty = stage.diff;
  startGameWithMode('doubles', stage.courtId);
});
document.getElementById('btn-prev-char').addEventListener('click', () => selectCharByOffset(-1));
document.getElementById('btn-next-char').addEventListener('click', () => selectCharByOffset(1));

// Open/Close Modals
const openLocker = () => { closeAllModals(); lockerOverlay.classList.remove('hidden'); };
const openShop = () => { closeAllModals(); renderShop(); shopOverlay.classList.remove('hidden'); };
const openCourts = () => { closeAllModals(); courtsOverlay.classList.remove('hidden'); };
const openSettings = () => { closeAllModals(); settingsOverlay.classList.remove('hidden'); };
const openHow = () => { closeAllModals(); howOverlay.classList.remove('hidden'); };

document.getElementById('btn-profile-edit').addEventListener('click', openLocker);
document.getElementById('nav-locker').addEventListener('click', openLocker);
document.getElementById('btn-locker-close').addEventListener('click', closeAllModals);

document.getElementById('btn-open-shop').addEventListener('click', openShop);
document.getElementById('nav-shop').addEventListener('click', openShop);
document.getElementById('btn-shop-close').addEventListener('click', closeAllModals);

document.getElementById('btn-top-court').addEventListener('click', openCourts);
document.getElementById('nav-courts').addEventListener('click', openCourts);
document.getElementById('btn-courts-close').addEventListener('click', closeAllModals);

document.getElementById('btn-top-settings').addEventListener('click', openSettings);
document.getElementById('btn-settings-close').addEventListener('click', closeAllModals);

document.getElementById('btn-how').addEventListener('click', openHow);
document.getElementById('btn-how-close').addEventListener('click', closeAllModals);
document.getElementById('nav-home').addEventListener('click', closeAllModals);

// ULTI button click/touch
ultiBtn.addEventListener('click', () => game.triggerUlti());
ultiBtn.addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerUlti(); });

// Daily Bonus Claim!
document.getElementById('nav-reward').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (profileData.lastClaimDate === today) {
    sound.playBounce(0.5);
    return;
  }
  profileData.lastClaimDate = today;
  profileData.coins += 100;
  profileData.trophies += 15;
  profileData.xp += 25;
  saveProfile();
  refreshLobbyUI();
  sound.playPoint(true);
});

// Court Selection Tabs
document.querySelectorAll('#court-tabs .court-choice').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#court-tabs .court-choice').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCourtId = btn.dataset.court;
    env.setCourt(selectedCourtId);
    refreshLobbyUI();
    sound.playPaddleHit(0.5, false);
  });
});

// Difficulty & Scoring Tabs
document.querySelectorAll('#diff-tabs .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#diff-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    game.difficulty = btn.dataset.diff;
  });
});

document.querySelectorAll('#rule-tabs .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rule-tabs .mini-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    game.ruleMode = btn.dataset.rule;
  });
});

// Time of Day Toggle
btnTime.addEventListener('click', () => {
  const next = env.getTimeOfDay() === 'afternoon' ? 'evening' : 'afternoon';
  env.setTimeOfDay(next);
  btnTime.textContent = next === 'afternoon' ? '☀️ HAPON (AFTERNOON)' : '🌙 GABI (COURT LIGHTS)';
});

// Sound & Fiesta BGM Toggle
function updateSoundBtns(on) {
  btnSound.textContent = on ? '🔊' : '🔇';
  btnMenuSound.textContent = on ? '🔊' : '🔇';
  btnSettingsSound.textContent = on ? '🔊 SFX: ON' : '🔇 SFX: OFF';
}
btnMenuSound.addEventListener('click', () => updateSoundBtns(sound.toggle()));
btnSettingsSound.addEventListener('click', () => updateSoundBtns(sound.toggle()));
btnSound.addEventListener('click', () => updateSoundBtns(sound.toggle()));
btnSettingsMusic.addEventListener('click', () => {
  const on = sound.toggleMusic();
  btnSettingsMusic.textContent = on ? '🎵 MUSIC: ON' : '🎵 MUSIC: OFF';
});

// In-Game Pause / Rematch / Lobby Buttons
btnCam.addEventListener('click', () => { camLabel.textContent = game.cycleCamera(); });
btnPause.addEventListener('click', () => game.togglePause());
document.getElementById('btn-resume').addEventListener('click', () => game.togglePause());
document.getElementById('btn-restart').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  game.startMatch();
});
const returnToLobby = () => {
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  game.returnToMenu();
  refreshLobbyUI();
};
document.getElementById('btn-quit').addEventListener('click', returnToLobby);
document.getElementById('btn-go-menu').addEventListener('click', returnToLobby);
document.getElementById('btn-rematch').addEventListener('click', () => {
  gameoverOverlay.classList.add('hidden');
  if (tournamentRoundIdx >= 0 && tournamentRoundIdx < TOURNAMENT_ROUNDS.length - 1 && game.scores.you > game.scores.opp) {
    tournamentRoundIdx++;
    const stage = TOURNAMENT_ROUNDS[tournamentRoundIdx];
    game.difficulty = stage.diff;
    startGameWithMode('doubles', stage.courtId);
  } else {
    game.startMatch();
  }
});

// Keyboard Controls (ignore while typing in name input!)
window.addEventListener('keydown', (e) => {
  if (document.activeElement === playerNameInput) return;
  if (e.repeat && (e.code === 'Space' || e.code === 'KeyQ' || e.code === 'KeyC' || e.code === 'KeyF')) return;
  game.keys[e.code] = true;

  if (e.code === 'Space') {
    e.preventDefault();
    game.beginCharge();
  } else if (e.code === 'KeyQ') {
    game.triggerLob();
  } else if (e.code === 'KeyR') {
    game.triggerUlti();
  } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
    game.triggerDash();
  } else if (e.code === 'KeyC') {
    camLabel.textContent = game.cycleCamera();
  } else if (e.code === 'KeyF') {
    game.flipCourt();
  } else if (e.code === 'KeyM') {
    updateSoundBtns(sound.toggle());
  } else if (e.code === 'Escape') {
    game.togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  game.keys[e.code] = false;
  if (e.code === 'Space') game.releaseCharge();
});

// Mouse Aim & Click Controls
canvas.addEventListener('mousemove', (e) => {
  game.mouseActive = true;
  game.mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  game.mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

canvas.addEventListener('mousedown', (e) => {
  if (game.state === 'menu' || game.state === 'paused' || game.state === 'gameover') return;
  if (e.button === 0) game.beginCharge();
  else if (e.button === 2) game.triggerLob();
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) game.releaseCharge();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch Controls (auto-enable on touch devices)
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  touchControls.classList.remove('hidden');
  let joyId = null;
  let joyCenter = { x: 0, y: 0 };

  touchJoy.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    joyId = t.identifier;
    const rect = touchJoy.getBoundingClientRect();
    joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }, { passive: true });

  touchJoy.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        const dx = t.clientX - joyCenter.x;
        const dy = t.clientY - joyCenter.y;
        const maxR = 40;
        const d = Math.min(maxR, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        const nx = (Math.cos(ang) * d) / maxR;
        const ny = (Math.sin(ang) * d) / maxR;
        game.touchMove.x = nx;
        game.touchMove.z = ny;
        touchKnob.style.transform = `translate(calc(-50% + ${nx * maxR}px), calc(-50% + ${ny * maxR}px))`;
      }
    }
  }, { passive: true });

  const resetJoy = () => {
    joyId = null;
    game.touchMove.x = 0;
    game.touchMove.z = 0;
    touchKnob.style.transform = 'translate(-50%, -50%)';
  };
  touchJoy.addEventListener('touchend', resetJoy);
  touchJoy.addEventListener('touchcancel', resetJoy);

  touchHit.addEventListener('touchstart', (e) => { e.preventDefault(); game.beginCharge(); });
  touchHit.addEventListener('touchend', (e) => { e.preventDefault(); game.releaseCharge(); });
  touchLob.addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerLob(); });
  touchDash.addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerDash(); });
}

window.addEventListener('resize', () => env.resize());

// Main RequestAnimationFrame Loop
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  game.update(dt);
}
requestAnimationFrame(animate);
