import { CALLOUTS, pickRandom } from '../../constants.js';

export class ScoreManager {
  constructor() {
    this.reset('doubles', 'rally7');
  }

  reset(mode, ruleMode) {
    this.mode = mode;
    this.ruleMode = ruleMode;
    this.scores = { you: 0, opp: 0 };
    this.servingTeam = 'you';
    this.serverNumber = mode === 'doubles' ? 2 : 1;
    this.serveSide = 1;
    this.rallyCount = 0;
    this.handsCount = 0;
    this.maxRally = 0;
    this.perfectHits = 0;
    this.smashes = 0;
  }

  getServeX() {
    const scoreOfServer = this.servingTeam === 'you' ? this.scores.you : this.scores.opp;
    const isEven = scoreOfServer % 2 === 0;
    this.serveSide = isEven ? 1 : -1;
    const youRightX = 1.45;
    return this.servingTeam === 'you'
      ? (isEven ? youRightX : -youRightX)
      : (isEven ? -youRightX : youRightX);
  }

  awardRally(winnerTeam, initialReason) {
    const targetPoints = this.ruleMode === 'rally7' ? 7 : 11;
    const isSideOut = this.ruleMode === 'sideout11';
    let reason = initialReason;
    let pointScored = false;

    if (!isSideOut) {
      this.scores[winnerTeam]++;
      this.servingTeam = winnerTeam;
      pointScored = true;
    } else if (winnerTeam === this.servingTeam) {
      this.scores[winnerTeam]++;
      pointScored = true;
    } else if (this.mode === 'doubles' && this.serverNumber === 1) {
      this.serverNumber = 2;
      reason = '2ND SERVER!';
    } else {
      this.servingTeam = winnerTeam;
      this.serverNumber = 1;
      reason = pickRandom(CALLOUTS.sideOut);
    }

    let matchOver = false;
    if (pointScored) {
      const y = this.scores.you;
      const o = this.scores.opp;
      if ((y >= targetPoints || o >= targetPoints) && Math.abs(y - o) >= 2) {
        matchOver = true;
      }
    }

    return {
      reason,
      wonByYou: winnerTeam === 'you',
      matchOver,
      youWonMatch: this.scores.you > this.scores.opp,
    };
  }
}
