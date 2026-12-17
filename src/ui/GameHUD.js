import { COURTS, TOURNAMENT_ROUNDS } from '../constants.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';

export class GameHUD {
  constructor({ profile, getContext, onMatchRecorded }) {
    this.profile = profile;
    this.getContext = getContext;
    this.onMatchRecorded = onMatchRecorded;
    this.speedHideTimer = null;

    this.hudEl = document.getElementById('hud');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.gameoverOverlay = document.getElementById('gameover-overlay');

    this.modeBadge = document.getElementById('hud-mode-badge');
    this.rulesBadge = document.getElementById('hud-rules-badge');
    this.youName = document.getElementById('sb-you-name');
    this.youScore = document.getElementById('sb-you-score');
    this.oppScore = document.getElementById('sb-opp-score');
    this.serveDotYou = document.getElementById('serve-dot-you');
    this.serveDotOpp = document.getElementById('serve-dot-opp');
    this.serveInfo = document.getElementById('sb-serve-info');
    this.rallyCount = document.getElementById('rally-count');
    this.speedPill = document.getElementById('speed-pill');
    this.speedValue = document.getElementById('speed-value');
    this.calloutContainer = document.getElementById('callout-container');
    this.serveHint = document.getElementById('serve-hint');
    this.timingWrap = document.getElementById('timing-wrap');
    this.timingCursor = document.getElementById('timing-cursor');
    this.staminaFill = document.getElementById('stamina-fill');
    this.kitchenWarning = document.getElementById('kitchen-warning');
    this.ultiBtn = document.getElementById('ulti-btn');
    this.ultiFill = document.getElementById('ulti-fill');
    this.ultiText = document.getElementById('ulti-text');
  }

  setVisible(vis) {
    this.hudEl.classList.toggle('hidden', !vis);
  }

  updateScoreboard({ mode, ruleMode, scores, servingTeam, serverNumber, serveSide, rallyCount, ultiMeter = 0, playerName }) {
    const { tournamentRoundIdx } = this.getContext();
    const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
    this.modeBadge.textContent = tourneyStage ? tourneyStage.title : (mode === 'doubles' ? 'DOUBLES' : 'SINGLES');
    this.rulesBadge.textContent =
      ruleMode === 'rally7' ? 'RALLY TO 7' : ruleMode === 'rally11' ? 'RALLY TO 11' : 'SIDE-OUT 11';

    this.youName.textContent = playerName.toUpperCase();
    this.youScore.textContent = scores.you;
    this.oppScore.textContent = scores.opp;
    this.serveDotYou.classList.toggle('active', servingTeam === 'you');
    this.serveDotOpp.classList.toggle('active', servingTeam === 'opp');

    const sideText = serveSide > 0 ? 'KANAN' : 'KALIWA';
    const srvSuffix = ruleMode === 'sideout11' && mode === 'doubles' ? ` · SRV ${serverNumber}` : '';
    this.serveInfo.textContent = (servingTeam === 'you' ? 'SERVE MO · ' : 'SERVE NILA · ') + sideText + srvSuffix;
    this.rallyCount.textContent = rallyCount;

    const pct = Math.min(100, Math.round(ultiMeter));
    this.ultiFill.style.width = `${pct}%`;
    const isReady = pct >= 100;
    this.ultiBtn.classList.toggle('ready', isReady);
    this.ultiText.textContent = isReady ? '⚡ ULTI READY (R)!' : `🔥 ULTI ${pct}%`;
  }

  showCallout(text, colorClass = 'gold') {
    const el = document.createElement('div');
    el.className = `callout-pop ${colorClass}`;
    el.textContent = text;
    this.calloutContainer.appendChild(el);
    setTimeout(() => el.remove(), 1180);
  }

  showSpeed(kmh) {
    this.speedValue.textContent = kmh;
    this.speedPill.classList.remove('hidden');
    clearTimeout(this.speedHideTimer);
    this.speedHideTimer = setTimeout(() => this.speedPill.classList.add('hidden'), 1800);
  }

  setServeHint(vis) { this.serveHint.classList.toggle('hidden', !vis); }
  setTimingVisible(vis) { this.timingWrap.classList.toggle('hidden', !vis); }
  setTimingCursor(ratio) { this.timingCursor.style.left = `${Math.min(100, Math.max(0, ratio * 100))}%`; }

  setStamina(val) {
    this.staminaFill.style.width = `${Math.round(val * 100)}%`;
    this.staminaFill.style.background =
      val < 0.28 ? 'linear-gradient(90deg, #ff595e, #ff924c)' : 'linear-gradient(90deg, #63c700, #ffd23f)';
  }

  setKitchenWarning(active) { this.kitchenWarning.classList.toggle('visible', active); }
  setPaused(isPaused) { this.pauseOverlay.classList.toggle('hidden', !isPaused); }

  showGameOver({ won, youScore, oppScore, maxRally, perfectHits, smashes }) {
    const { tournamentRoundIdx, selectedCourtId, displayName } = this.getContext();
    const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
    const rewards = ProgressionManager.calculateMatchRewards({ won, tourneyStage, courtId: selectedCourtId });

    this.profile.recordMatch(won, rewards);
    if (this.onMatchRecorded) this.onMatchRecorded();

    const rematchBtn = document.getElementById('btn-rematch');
    const isNextTourney = won && tourneyStage && tournamentRoundIdx < TOURNAMENT_ROUNDS.length - 1;
    const isTourneyChamp = won && tourneyStage && tournamentRoundIdx === TOURNAMENT_ROUNDS.length - 1;

    const trophyEl = document.getElementById('go-trophy');
    trophyEl.textContent = isTourneyChamp ? '👑' : won ? '🏆' : '';
    trophyEl.classList.toggle('hidden', !won);
    document.getElementById('go-title').textContent = isTourneyChamp
      ? `GRAND CHAMPION, ${displayName.toUpperCase()}!`
      : won
      ? `PANALO, ${displayName.toUpperCase()}!`
      : 'BAWI NEXT GAME!';
    document.getElementById('go-score').textContent = `${youScore} — ${oppScore}`;
    document.getElementById('go-subtitle').textContent = isNextTourney
      ? `Pasok sa ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title}! (+${rewards.coins} 🪙, +${rewards.trophies} 🏆)`
      : won
      ? `${COURTS[selectedCourtId].victorySub} (+${rewards.coins} 🪙, +${rewards.trophies} 🏆)`
      : `Good game! Konting dink at smash pa! (+${rewards.coins} 🪙)`;

    rematchBtn.textContent = isNextTourney
      ? `NEXT: ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title} ➡️`
      : 'ISA PA! (REMATCH)';

    document.getElementById('go-stats').innerHTML = `
      <div class="go-stat-box"><div class="go-stat-val">${maxRally}</div><div class="go-stat-lbl">LONGEST RALLY</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${perfectHits}</div><div class="go-stat-lbl">PERFECT HITS</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${smashes}</div><div class="go-stat-lbl">SMASHES</div></div>
    `;
    this.gameoverOverlay.classList.remove('hidden');
  }
}
