import { TOURNAMENT_ROUNDS } from './constants.js';
import { SceneManager } from './world/SceneManager.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { ProfileManager } from './systems/ProfileManager.js';
import { Game } from './core/Game.js';
import { GameLoop } from './core/GameLoop.js';
import { GameHUD } from './ui/GameHUD.js';
import { MenuManager } from './ui/MenuManager.js';
import { Lobby } from './ui/Lobby.js';

const canvas = document.getElementById('game-canvas');
const camLabel = document.getElementById('cam-label');
const playerNameInput = document.getElementById('player-name-input');

let selectedCourtId = 'molino2';
let tournamentRoundIdx = -1;

// Core Services
const sceneManager = new SceneManager(canvas);
const sound = new SoundEngine();
const profile = new ProfileManager();
const menuManager = new MenuManager(sound, sceneManager);

let game = null;
let lobby = null;

const hud = new GameHUD({
  profile,
  getContext: () => ({
    tournamentRoundIdx,
    selectedCourtId,
    displayName: game?.customPlayerName || game?.getHuman()?.profile.name || 'IKAW',
  }),
  onMatchRecorded: () => lobby?.refresh(),
});

game = new Game(sceneManager, sound, hud);
game.selectedPaddleId = profile.data.equippedPaddle || 'default';
game.customPlayerName = profile.customName;
game.setupRoster(true);

lobby = new Lobby({
  game,
  profile,
  sound,
  sceneManager,
  menuManager,
  getCourtId: () => selectedCourtId,
  onCourtChange: (id) => { selectedCourtId = id; },
});

function startMatchFlow(mode, forceCourtId = null) {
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

// Lobby Play Triggers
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

// HUD & Pause / Victory Controls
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

hud.ultiBtn.addEventListener('click', () => game.triggerUlti());
hud.ultiBtn.addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerUlti(); });

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (document.activeElement === playerNameInput) return;
  if (e.repeat && (e.code === 'Space' || e.code === 'KeyQ' || e.code === 'KeyR' || e.code === 'KeyC' || e.code === 'KeyF')) return;
  game.keys[e.code] = true;

  if (e.code === 'Space') { e.preventDefault(); game.beginCharge(); }
  else if (e.code === 'KeyQ') game.triggerLob();
  else if (e.code === 'KeyR') game.triggerUlti();
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') game.triggerDash();
  else if (e.code === 'KeyC') camLabel.textContent = game.cycleCamera();
  else if (e.code === 'KeyF') game.flipCourt();
  else if (e.code === 'KeyM') menuManager.updateSoundButtons(sound.toggle());
  else if (e.code === 'Escape') game.togglePause();
});

window.addEventListener('keyup', (e) => {
  game.keys[e.code] = false;
  if (e.code === 'Space') game.releaseCharge();
});

// Mouse Controls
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
window.addEventListener('mouseup', (e) => { if (e.button === 0) game.releaseCharge(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch Controls
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  const touchControls = document.getElementById('touch-controls');
  const touchJoy = document.getElementById('touch-joy');
  const touchKnob = document.getElementById('touch-knob');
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

  document.getElementById('touch-hit').addEventListener('touchstart', (e) => { e.preventDefault(); game.beginCharge(); });
  document.getElementById('touch-hit').addEventListener('touchend', (e) => { e.preventDefault(); game.releaseCharge(); });
  document.getElementById('touch-lob').addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerLob(); });
  document.getElementById('touch-dash').addEventListener('touchstart', (e) => { e.preventDefault(); game.triggerDash(); });
}

window.addEventListener('resize', () => sceneManager.resize());

// Start Main Game Loop
const loop = new GameLoop((dt) => game.update(dt));
loop.start();
