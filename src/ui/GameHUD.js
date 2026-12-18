import { COURTS, TOURNAMENT_ROUNDS } from '../constants.js';

export class GameHUD {
  constructor({ getContext }) {
    this.getContext = getContext;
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

    const sideText = serveSide > 0 ? 'RIGHT' : 'LEFT';
    const srvSuffix = ruleMode === 'sideout11' && mode === 'doubles' ? ` · SRV ${serverNumber}` : '';
    this.serveInfo.textContent = (servingTeam === 'you' ? 'YOUR SERVE · ' : 'OPP SERVE · ') + sideText + srvSuffix;
    this.rallyCount.textContent = rallyCount;

    const pct = Math.min(100, Math.round(ultiMeter));
    this.ultiFill.style.width = `${pct}%`;
    const isReady = pct >= 100;
    this.ultiBtn.classList.toggle('ready', isReady);
    this.ultiText.innerHTML = isReady
      ? '<img src="./assets/ui/bolt.png" class="ui-icon-img" alt="" /> ULTI READY (R)!'
      : `<img src="./assets/ui/flame.png" class="ui-icon-img" alt="" /> ULTI ${pct}%`;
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

  // Strictly read-only display of match results and pre-calculated rewardSummary from RewardManager
  showGameOver({ won, youScore, oppScore, maxRally, perfectHits, smashes, rewardSummary }) {
    const { tournamentRoundIdx, selectedCourtId, displayName } = this.getContext();
    const tourneyStage = tournamentRoundIdx >= 0 ? TOURNAMENT_ROUNDS[tournamentRoundIdx] : null;
    const rewards = rewardSummary || {
      xpEarned: 0,
      coinsEarned: 0,
      trophiesEarned: 0,
      levelAfter: 1,
      levelUps: 0,
      levelUpCoins: 0,
      rallyBonusEarned: false,
      unlockedAchievements: [],
      levelInfo: { level: 1, xpInLevel: 0, xpForNextLevel: 100, progressPercent: 0 },
    };

    const rematchBtn = document.getElementById('btn-rematch');
    const isNextTourney = won && tourneyStage && tournamentRoundIdx < TOURNAMENT_ROUNDS.length - 1;
    const isTourneyChamp = won && tourneyStage && tournamentRoundIdx === TOURNAMENT_ROUNDS.length - 1;

    const trophyEl = document.getElementById('go-trophy');
    trophyEl.innerHTML = won
      ? '<img src="./assets/props/trophy.png" class="go-trophy-img" alt="Victory Trophy" />'
      : '';
    trophyEl.classList.toggle('hidden', !won);
    document.getElementById('go-title').textContent = isTourneyChamp
      ? `GRAND CHAMPION, ${displayName.toUpperCase()}!`
      : won
      ? `YOU WIN, ${displayName.toUpperCase()}!`
      : 'GOOD GAME!';
    document.getElementById('go-score').textContent = `${youScore} — ${oppScore}`;
    document.getElementById('go-subtitle').textContent = isNextTourney
      ? `Advancing to ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title}!`
      : won
      ? COURTS[selectedCourtId].victorySub
      : 'Keep practicing your dinks & smashes!';

    rematchBtn.textContent = isNextTourney
      ? `NEXT: ${TOURNAMENT_ROUNDS[tournamentRoundIdx + 1].title}`
      : 'REMATCH';

    document.getElementById('go-stats').innerHTML = `
      <div class="go-stat-box"><div class="go-stat-val">${maxRally}</div><div class="go-stat-lbl">LONGEST RALLY</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${perfectHits}</div><div class="go-stat-lbl">PERFECT HITS</div></div>
      <div class="go-stat-box"><div class="go-stat-val">${smashes}</div><div class="go-stat-lbl">SMASHES</div></div>
    `;

    const rewardsEl = document.getElementById('go-rewards');
    if (rewardsEl) {
      const li = rewards.levelInfo;
      const lvlBadge = rewards.levelUps > 0
        ? `<div class="go-levelup-banner">LEVEL UP! Level ${rewards.levelAfter} (+${rewards.levelUpCoins} Coins)</div>`
        : '';
      const rallyNote = rewards.rallyBonusEarned
        ? `<span class="go-reward-pill pill-sky">Rally Bonus</span>`
        : '';
      const achHtml = rewards.unlockedAchievements && rewards.unlockedAchievements.length > 0
        ? `<div class="go-ach-list">${rewards.unlockedAchievements.map((a) => `<div class="go-ach-item"><strong>${a.name}</strong> (+${a.reward.xp} XP, +${a.reward.coins} Coins)</div>`).join('')}</div>`
        : '';

      rewardsEl.innerHTML = `
        ${lvlBadge}
        <div class="go-reward-pills">
          <span class="go-reward-pill pill-xp"><img src="./assets/props/star_full.png" class="ui-icon-img" alt="" /> +${rewards.xpEarned} XP</span>
          <span class="go-reward-pill pill-coin"><img src="./assets/ui/coin.png" class="ui-icon-img" alt="" /> +${rewards.coinsEarned}</span>
          ${rewards.trophiesEarned > 0 ? `<span class="go-reward-pill pill-trophy"><img src="./assets/props/trophy.png" class="ui-icon-img" alt="" /> +${rewards.trophiesEarned}</span>` : ''}
          ${rallyNote}
        </div>
        <div class="go-xp-row">
          <span class="go-xp-lvl">Lvl ${li.level}</span>
          <div class="go-xp-track"><div class="go-xp-fill" style="width:${li.progressPercent}%"></div></div>
          <span class="go-xp-num">${li.xpInLevel}/${li.xpForNextLevel} XP</span>
        </div>
        ${achHtml}
      `;
    }

    this.gameoverOverlay.classList.remove('hidden');
  }
}
