import * as THREE from 'three';
import { COURT, DIFFICULTY } from '../constants.js';
import { BallPhysics } from '../gameplay/physics/BallPhysics.js';
import { getPaddleModifiers } from '../equipment/PaddleCatalog.js';

const AI_BEHAVIOR = {
  easy: {
    posJitter: 0.62,
    smartAimChance: 0.25,
    letOutChance: 0.15,
    accelRate: 8.5,
  },
  medium: {
    posJitter: 0.26,
    smartAimChance: 0.62,
    letOutChance: 0.60,
    accelRate: 12.0,
  },
  hard: {
    posJitter: 0.08,
    smartAimChance: 0.92,
    letOutChance: 0.90,
    accelRate: 16.0,
  },
};

export class OpponentAI {
  constructor() {
    this.lastRallySeen = -1;
    this.shotMeta = new Map(); // per-actor reaction delay, jitter & out-ball decision for current shot
  }

  _ensureActorState(actor) {
    if (!actor.aiVel) actor.aiVel = new THREE.Vector2(0, 0);
  }

  _refreshShotReactions(players, rallyCount, difficulty) {
    this.lastRallySeen = rallyCount;
    players.forEach((p) => {
      if (p.isHuman) return;
      const diffKey = p.team === 'you' ? 'hard' : difficulty;
      const diff = DIFFICULTY[diffKey] || DIFFICULTY.medium;
      const beh = AI_BEHAVIOR[diffKey] || AI_BEHAVIOR.medium;

      this.shotMeta.set(p.id, {
        reactionTimer: diff.reactionDelay * (0.7 + Math.random() * 0.6),
        jitterX: (Math.random() - 0.5) * 2 * beh.posJitter,
        jitterZ: (Math.random() - 0.5) * 2 * beh.posJitter,
        willDuckOut: Math.random() < beh.letOutChance,
      });
    });
  }

  _isClearlyOut(landing, team) {
    if (!landing) return false;
    const onTeamSide = team === 'you' ? landing.z > 0 : landing.z < 0;
    if (!onTeamSide) return false;
    return Math.abs(landing.x) > COURT.HALF_WIDTH + 0.55 || Math.abs(landing.z) > COURT.HALF_LENGTH + 0.55;
  }

  update(dt, { players, ball, mode, difficulty, rallyCount, state, elapsed, onAIHit }) {
    if (rallyCount !== this.lastRallySeen) {
      this._refreshShotReactions(players, rallyCount, difficulty);
    }

    const landing = ball.active ? BallPhysics.predictLanding(ball) : null;
    const ballComingToOpp = ball.active && ball.lastHitterTeam === 'you';
    const ballComingToYou = ball.active && ball.lastHitterTeam === 'opp';

    // 1. Dynamic Doubles Interceptor Selection (prevents both teammates chasing the same ball)
    const human = players.find((p) => p.isHuman);
    const partner = players.find((p) => p.role === 'partner');
    let partnerShouldChase = false;
    if (partner && human && ballComingToYou && landing) {
      const dHuman = Math.hypot(landing.x - human.pos.x, landing.z - human.pos.z);
      const dPartner = Math.hypot(landing.x - partner.pos.x, landing.z - partner.pos.z);
      const laneBonus = Math.sign(landing.x || 1) === partner.laneSign ? -0.35 : 0.35;
      partnerShouldChase = dPartner + laneBonus + 0.55 < dHuman;
    }

    const opps = players.filter((p) => p.team === 'opp');
    let chasingOppId = opps[0]?.id;
    if (opps.length === 2 && landing) {
      const scoreOpp = (o) => {
        const dist = Math.hypot(landing.x - o.pos.x, landing.z - o.pos.z);
        const laneBias = Math.sign(landing.x || 1) === o.laneSign ? -0.45 : 0.45;
        return dist + laneBias;
      };
      chasingOppId = scoreOpp(opps[0]) <= scoreOpp(opps[1]) ? opps[0].id : opps[1].id;
    }

    // 2. Update each AI actor
    players.forEach((p) => {
      if (p.isHuman) return;
      this._ensureActorState(p);

      const isYouTeam = p.team === 'you';
      const diffKey = isYouTeam ? 'hard' : difficulty;
      const diff = DIFFICULTY[diffKey] || DIFFICULTY.medium;
      const beh = AI_BEHAVIOR[diffKey] || AI_BEHAVIOR.medium;
      const meta = this.shotMeta.get(p.id) || { reactionTimer: 0, jitterX: 0, jitterZ: 0, willDuckOut: false };

      if (meta.reactionTimer > 0 && state === 'playing') {
        meta.reactionTimer = Math.max(0, meta.reactionTimer - dt);
      }
      if (p.aiSwingCooldown > 0) {
        p.aiSwingCooldown = Math.max(0, p.aiSwingCooldown - dt);
      }

      const teamIncoming = isYouTeam ? ballComingToYou : ballComingToOpp;
      const isInterceptor = isYouTeam ? partnerShouldChase : (ballComingToOpp && p.id === chasingOppId);
      const duckOutBall =
        ball.bouncesOnSide === 0 &&
        meta.willDuckOut &&
        this._isClearlyOut(landing, p.team);

      // Compute intelligent target position
      if (state === 'playing' && isInterceptor && landing && meta.reactionTimer <= 0 && !duckOutBall) {
        let tz = landing.z + meta.jitterZ;
        // Respect Two-Bounce Rule on return of serve & Kitchen line on volleys
        if (rallyCount === 1) {
          tz = isYouTeam ? Math.max(tz, 3.25) : Math.min(tz, -3.25);
        } else if (ball.bouncesOnSide === 0) {
          tz = isYouTeam ? Math.max(tz, COURT.KITCHEN + 0.22) : Math.min(tz, -(COURT.KITCHEN + 0.22));
        }
        p.aiTarget.set(
          THREE.MathUtils.clamp(landing.x + meta.jitterX, -COURT.HALF_WIDTH - 1.2, COURT.HALF_WIDTH + 1.2),
          0,
          isYouTeam
            ? THREE.MathUtils.clamp(tz, 0.72, COURT.HALF_LENGTH + 1.5)
            : THREE.MathUtils.clamp(tz, -(COURT.HALF_LENGTH + 1.5), -0.72)
        );
      } else {
        // Balanced defensive / doubles formation positioning ("shift as a pair" + front/back coverage!)
        const dir = isYouTeam ? 1 : -1;
        let homeZ = dir * (rallyCount >= 2 ? COURT.KITCHEN + 0.58 : COURT.HALF_LENGTH - 1.25);
        let homeX = mode === 'doubles' ? p.laneSign * 1.45 : 0;

        if (mode === 'doubles' && ball.active) {
          // Shift laterally with ball to squeeze the middle gap
          const ballShift = THREE.MathUtils.clamp(ball.pos.x * 0.26, -0.75, 0.75);
          homeX = THREE.MathUtils.clamp(p.laneSign * 1.28 + ballShift, -COURT.HALF_WIDTH + 0.55, COURT.HALF_WIDTH - 0.55);

          // If chasing teammate gets pushed deep by a lob, cover mid-court instead of staying stranded at net
          if (teamIncoming && landing && Math.abs(landing.z) > 4.6) {
            homeZ = dir * 3.85;
          }
        } else if (mode === 'singles' && ball.active) {
          // Recover toward center-shade in singles
          homeX = THREE.MathUtils.clamp(ball.pos.x * 0.22, -1.0, 1.0);
        }

        // Anti-clustering separation from teammate in doubles
        if (mode === 'doubles') {
          const mate = players.find((other) => other.team === p.team && other.id !== p.id);
          if (mate) {
            const sepX = homeX - mate.pos.x;
            if (Math.abs(sepX) < 1.35) {
              const pushSign = sepX === 0 ? (p.laneSign || 1) : Math.sign(sepX);
              homeX = THREE.MathUtils.clamp(mate.pos.x + pushSign * 1.35, -COURT.HALF_WIDTH + 0.5, COURT.HALF_WIDTH - 0.5);
            }
          }
        }

        p.aiTarget.set(homeX, 0, homeZ);
      }

      // Smooth, jitter-free, frame-rate-independent movement
      const dx = p.aiTarget.x - p.pos.x;
      const dz = p.aiTarget.z - p.pos.z;
      const dist = Math.hypot(dx, dz);

      let desiredVx = 0;
      let desiredVz = 0;
      const maxSpd = diff.moveSpeed * p.profile.speedBonus;

      if (state === 'playing' && dist > 0.16) {
        const approachScale = Math.min(1, dist / 0.85);
        const spd = maxSpd * approachScale;
        desiredVx = (dx / dist) * spd;
        desiredVz = (dz / dist) * spd;
      }

      const blend = 1 - Math.exp(-beh.accelRate * dt);
      p.aiVel.x += (desiredVx - p.aiVel.x) * blend;
      p.aiVel.y += (desiredVz - p.aiVel.y) * blend;
      if (p.aiVel.lengthSq() < 0.004) p.aiVel.set(0, 0);

      if (state === 'playing') {
        p.pos.x = THREE.MathUtils.clamp(p.pos.x + p.aiVel.x * dt, -COURT.HALF_WIDTH - 1.3, COURT.HALF_WIDTH + 1.3);
        p.pos.z = isYouTeam
          ? THREE.MathUtils.clamp(p.pos.z + p.aiVel.y * dt, 0.55, COURT.HALF_LENGTH + 1.8)
          : THREE.MathUtils.clamp(p.pos.z + p.aiVel.y * dt, -(COURT.HALF_LENGTH + 1.8), -0.55);
      } else {
        p.aiVel.set(0, 0);
      }

      const moveSpd = p.aiVel.length();
      const baseFace = isYouTeam ? Math.PI : 0;
      const lateralNorm = THREE.MathUtils.clamp(p.aiVel.x / Math.max(1, maxSpd), -1, 1);
      const targetFace = baseFace + lateralNorm * (isYouTeam ? 0.25 : -0.25);
      p.facingY += (targetFace - p.facingY) * (1 - Math.exp(-10 * dt));

      p.visual.root.position.copy(p.pos);
      p.visual.root.rotation.y = p.facingY;
      if (p.visual.setMovementState) {
        p.visual.setMovementState({
          leanX: lateralNorm * (isYouTeam ? 1 : -1),
          leanZ: THREE.MathUtils.clamp(p.aiVel.y / Math.max(1, maxSpd), -1, 1) * (isYouTeam ? 1 : -1),
          lungeProgress: 0,
        });
      }
      p.visual.updateAnimation(dt, moveSpd, elapsed);

      // Legal hit check (respects Two-Bounce Rule, Kitchen NVZ, swing recovery, and out-ball ducking)
      if (state === 'playing' && isInterceptor && !duckOutBall && (p.aiSwingCooldown || 0) <= 0 && ball.active && ball.lastHitterTeam !== p.team) {
        const bDist = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
        const onMyHalf = isYouTeam ? ball.pos.z > 0.2 : ball.pos.z < -0.2;
        const canVolley = rallyCount > 1 && Math.abs(p.pos.z) >= COURT.KITCHEN;
        const readyForBounce = ball.bouncesOnSide >= 1 || canVolley;

        if (onMyHalf && readyForBounce && bDist < 1.38 && ball.pos.y < 2.2) {
          onAIHit(p);
        }
      }
    });
  }

  computeShot(actor, ball, difficulty, players = []) {
    const isYouTeam = actor.team === 'you';
    const diffKey = isYouTeam ? 'hard' : difficulty;
    const diff = DIFFICULTY[diffKey] || DIFFICULTY.medium;
    const beh = AI_BEHAVIOR[diffKey] || AI_BEHAVIOR.medium;
    const dir = isYouTeam ? -1 : 1;

    const opponents = players.filter((p) => p.team !== actor.team);
    const avgOppZ = opponents.length > 0
      ? opponents.reduce((sum, o) => sum + Math.abs(o.pos.z), 0) / opponents.length
      : 4.0;

    // Tactical shot selection based on court position, ball height, opponent depth & personality
    const style = actor.profile.style;
    const isNearNet = Math.abs(actor.pos.z) < 3.2;
    let shot = 'drive';

    if (isNearNet && ball.pos.y > 1.32 && Math.random() < (style === 'smasher' ? 0.85 : 0.65)) {
      shot = 'smash';
    } else if (isNearNet && (style === 'dinker' || Math.random() < 0.45)) {
      shot = 'dink';
    } else if (avgOppZ < 3.1 && Math.random() < 0.26) {
      // Opponents crowding the kitchen? Tactical lob over their heads!
      shot = 'lob';
    } else if (Math.random() < 0.1) {
      shot = 'lob';
    }

    // Smart open-court targeting (aim away from opponents' current X cluster!)
    let tx = (Math.random() * 2 - 1) * (COURT.HALF_WIDTH - 0.65);
    if (opponents.length > 0 && Math.random() < beh.smartAimChance) {
      const avgOppX = opponents.reduce((sum, o) => sum + o.pos.x, 0) / opponents.length;
      if (Math.abs(avgOppX) > 0.45) {
        // Target open side opposite to opponents
        tx = -Math.sign(avgOppX) * (1.35 + Math.random() * 1.15);
      } else if (opponents.length === 2) {
        // Aim down the middle seam or wide sideline angle
        tx = style === 'angler'
          ? (Math.random() < 0.5 ? -1 : 1) * (COURT.HALF_WIDTH - 0.5)
          : (Math.random() - 0.5) * 0.9;
      }
    } else if (style === 'angler') {
      tx = (Math.random() < 0.5 ? -1 : 1) * (COURT.HALF_WIDTH - 0.5);
    }

    let tz = dir * (shot === 'dink' ? 1.48 : shot === 'lob' ? 5.65 : (3.65 + Math.random() * 2.1));

    // Apply difficulty aim jitter & realistic human errors (scaled gently by equipped paddle stability)
    const paddleMods = actor.paddleMods || getPaddleModifiers(actor.equipment);
    tx += (Math.random() - 0.5) * diff.aimJitter * paddleMods.aimJitterScale;
    if (Math.random() < diff.errorChance) {
      tz += dir * 1.4;
    }

    const applyPowerMod = shot === 'drive' || shot === 'smash';
    const powerScale = diff.powerScale * (applyPowerMod ? paddleMods.powerScale : 1.0);
    const flightTime = (shot === 'dink' ? 0.94 : shot === 'lob' ? 1.46 : shot === 'smash' ? 0.56 : 0.76) / powerScale;
    const trailColor = shot === 'smash' ? 0xff595e : shot === 'dink' ? 0x7dd3fc : (isYouTeam ? 0x38bdf8 : 0xff924c);
    const spinY = shot === 'dink' ? 1.2 : shot === 'smash' ? -2.4 : -1.2;

    return { shot, tx, tz, flightTime, trailColor, spinY };
  }
}
