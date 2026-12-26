import { TOURNAMENT_ROUNDS } from './constants.js';
import { SceneManager } from './world/SceneManager.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { ProfileManager } from './systems/ProfileManager.js';
import { RewardManager } from './systems/RewardManager.js';
import { UnlockManager } from './systems/UnlockManager.js';
import { Game } from './core/Game.js';
import { GameLoop } from './core/GameLoop.js';
import { InputManager } from './gameplay/player/InputManager.js';
import { GameHUD } from './ui/GameHUD.js';
import { MenuManager } from './ui/MenuManager.js';
import { OnboardingModal } from './ui/OnboardingModal.js';
import { NamePromptModal } from './ui/NamePromptModal.js';
import { Lobby } from './ui/Lobby.js';

// Dev tool: ?debug=heroes mounts the 3D Hero Gallery directly (no menu link)
if (new URLSearchParams(window.location.search).get('debug') === 'heroes') {
  import('./debug/HeroGallery.js').then(({ mountHeroGallery }) => mountHeroGallery());
} else {
  bootstrapGame();
}

function bootstrapGame() {
  const bootParams = new URLSearchParams(window.location.search);
  if (bootParams.get('resetProfile') === '1') {
    localStorage.removeItem('brgy_pickleball_profile');
    localStorage.removeItem('brgy_pickleball_name');
  }
const canvas = document.getElementById('game-canvas');
const camLabel = document.getElementById('cam-label');

let selectedCourtId = 'molino2';
let tournamentRoundIdx = -1;

// Initialize Core Services
const sceneManager = new SceneManager(canvas);
const sound = new SoundEngine();
const profile = new ProfileManager();
const rewardManager = new RewardManager(profile);
const unlockManager = new UnlockManager(profile);
const menuManager = new MenuManager(sound, sceneManager);
const onboarding = new OnboardingModal({ profile, menuManager, sound });

let game = null;
let lobby = null;

const hud = new GameHUD({
  getContext: () => ({
    tournamentRoundIdx,
    selectedCourtId,
    displayName: game?.customPlayerName || game?.getHuman()?.profile.name || 'IKAW',
  }),
});

game = new Game(sceneManager, sound, hud);
game.selectedPaddleId = profile.data.equippedPaddle || 'default';
game.equipment = profile.getEquipment();
game.equippedAuraId = profile.getEquippedAura();
game.customPlayerName = profile.customName;
game.customAppearance = profile.data.useCustomAppearance ? profile.getCharacterCustomization() : null;
game.onMatchComplete = (payload) => {
  const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
  const summary = rewardManager.processMatchCompletion({
    ...payload,
    tourneyStage,
    tourneyRoundIdx: tournamentRoundIdx,
    courtId: selectedCourtId,
  });
  lobby?.refresh();
  return summary;
};
game.setupRoster(true);

lobby = new Lobby({
  game,
  profile,
  rewardManager,
  unlockManager,
  onboarding,
  sound,
  sceneManager,
  menuManager,
  getCourtId: () => selectedCourtId,
  onCourtChange: (id) => { selectedCourtId = id; },
});

const namePrompt = new NamePromptModal({ profile, game, lobby, menuManager, sound });

function runPostTitleFlow() {
  if (namePrompt.shouldPrompt()) {
    namePrompt.open(() => onboarding.maybeOpenOnFirstVisit());
  } else {
    onboarding.maybeOpenOnFirstVisit();
  }
}

// Input Binding
new InputManager({ canvas, game, sound, menuManager, hud, camLabel });

function startMatchFlow(mode, forceCourtId = null) {
  // Decide day/night lighting once at match start (never changes mid-match)
  sceneManager.applyAutoTimeOfDay();
  if (forceCourtId) {
    selectedCourtId = forceCourtId;
    sceneManager.setCourt(selectedCourtId);
    document.querySelectorAll('#court-tabs .court-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.court === selectedCourtId);
    });
    lobby.refresh();
  }
  game.mode = mode;
  menuManager.closeAll();
  lobby.setVisible(false);
  hud.pauseOverlay.classList.add('hidden');
  hud.gameoverOverlay.classList.add('hidden');
  hud.setVisible(true);
  game.startMatch();
}

function returnToLobby() {
  hud.pauseOverlay.classList.add('hidden');
  hud.gameoverOverlay.classList.add('hidden');
  hud.setVisible(false);
  lobby.setVisible(true);
  game.returnToMenu();
  lobby.refresh();
}

// Match Flow Triggers
document.getElementById('btn-play-doubles').addEventListener('click', () => {
  tournamentRoundIdx = -1;
  startMatchFlow('doubles');
});
document.getElementById('btn-play-singles').addEventListener('click', () => {
  tournamentRoundIdx = -1;
  startMatchFlow('singles');
});
document.getElementById('btn-play-championship').addEventListener('click', () => {
  tournamentRoundIdx = 0;
  const stage = TOURNAMENT_ROUNDS[0];
  game.difficulty = stage.diff;
  startMatchFlow('doubles', stage.courtId);
});

document.getElementById('btn-cam').addEventListener('click', () => { camLabel.textContent = game.cycleCamera(); });
document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());
document.getElementById('btn-resume').addEventListener('click', () => game.togglePause());
document.getElementById('btn-restart').addEventListener('click', () => {
  hud.pauseOverlay.classList.add('hidden');
  game.startMatch();
});
document.getElementById('btn-quit').addEventListener('click', returnToLobby);
document.getElementById('btn-go-menu').addEventListener('click', returnToLobby);
document.getElementById('btn-rematch').addEventListener('click', () => {
  hud.gameoverOverlay.classList.add('hidden');
  if (tournamentRoundIdx >= 0 && tournamentRoundIdx < TOURNAMENT_ROUNDS.length - 1 && game.scores.you > game.scores.opp) {
    tournamentRoundIdx++;
    const stage = TOURNAMENT_ROUNDS[tournamentRoundIdx];
    game.difficulty = stage.diff;
    startMatchFlow('doubles', stage.courtId);
  } else {
    game.startMatch();
  }
});

window.addEventListener('resize', () => sceneManager.resize());

// Phase 6: Auto-pause active match on tab switch / window blur (prevents lost points & leaked timers)
const autoPauseIfPlaying = () => {
  if (game && (game.state === 'playing' || game.state === 'serve_wait')) {
    game.togglePause();
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPauseIfPlaying();
});
window.addEventListener('blur', autoPauseIfPlaying);

// Phase 4: Live Title Screen wiring (unlocks Web Audio on first click, opens Lobby or Settings)
const titleOverlay = document.getElementById('title-overlay');
const btnTitlePlay = document.getElementById('btn-title-play');
const btnTitleSettings = document.getElementById('btn-title-settings');
if (new URLSearchParams(window.location.search).get('skipTitle') === '1' && titleOverlay) {
  titleOverlay.classList.add('hidden');
  runPostTitleFlow();
}
btnTitlePlay?.addEventListener('click', () => {
  sound.init();
  sound.playUIClick();
  titleOverlay?.classList.add('hidden');
  runPostTitleFlow();
});
btnTitleSettings?.addEventListener('click', () => {
  sound.init();
  sound.playUIClick();
  menuManager.open('settings');
});

// Preload ONLY Title Screen critical assets for fastest first-paint (other modals lazy-load on demand)
const preloadUrls = [
  './assets/logo.png',
  './assets/processed/courts/molino2.webp',
];
Promise.all(
  preloadUrls.map((url) => new Promise((resolve) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = url;
  }))
).finally(() => {
  const loaderEl = document.getElementById('loading-overlay');
  if (loaderEl) loaderEl.classList.add('hidden');
});

// Start Main Game Loop
const loop = new GameLoop((dt) => game.update(dt), () => sceneManager.renderer.info.render);
loop.start();
}
