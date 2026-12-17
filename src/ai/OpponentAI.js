import * as THREE from 'three';
import { COURT, DIFFICULTY } from '../constants.js';
import { BallPhysics } from '../gameplay/physics/BallPhysics.js';

export class OpponentAI {
  update(dt, { players, ball, mode, difficulty, rallyCount, state, elapsed, onAIHit }) {
    const landing = ball.active ? BallPhysics.predictLanding(ball) : null;
    const ballComingToOpp = ball.active && ball.lastHitterTeam === 'you';
    const ballComingToYou = ball.active && ball.lastHitterTeam === 'opp';

    const human = players.find((p) => p.isHuman);
    const partner = players.find((p) => p.role === 'partner');
    let partnerShouldChase = false;
    if (partner && human && ballComingToYou && landing) {
      const dHuman = Math.hypot(landing.x - human.pos.x, landing.z - human.pos.z);
      const dPartner = Math.hypot(landing.x - partner.pos.x, landing.z - partner.pos.z);
      partnerShouldChase = dPartner + 0.65 < dHuman;
    }

    const opps = players.filter((p) => p.team === 'opp');
    let chasingOppId = opps[0]?.id;
    if (opps.length === 2 && landing) {
      const d0 = Math.hypot(landing.x - opps[0].pos.x, landing.z - opps[0].pos.z);
      const d1 = Math.hypot(landing.x - opps[1].pos.x, landing.z - opps[1].pos.z);
      chasingOppId = d0 <= d1 ? opps[0].id : opps[1].id;
    }

    players.forEach((p) => {
      if (p.isHuman) return;
      const isYouTeam = p.team === 'you';
      const diff = isYouTeam ? DIFFICULTY.hard : DIFFICULTY[difficulty];
      const homeZ = isYouTeam
        ? (rallyCount >= 2 ? COURT.KITCHEN + 0.55 : COURT.HALF_LENGTH - 1.2)
        : (rallyCount >= 2 ? -(COURT.KITCHEN + 0.55) : -(COURT.HALF_LENGTH - 1.2));
      const homeX = mode === 'doubles' ? p.laneSign * 1.45 : 0;

      const shouldChase = isYouTeam ? partnerShouldChase : (ballComingToOpp && p.id === chasingOppId);

      if (state === 'playing' && shouldChase && landing) {
        let tz = landing.z;
        if (rallyCount === 1) {
          tz = isYouTeam ? Math.max(tz, 3.2) : Math.min(tz, -3.2);
        } else if (ball.bouncesOnSide === 0) {
          tz = isYouTeam ? Math.max(tz, COURT.KITCHEN + 0.2) : Math.min(tz, -(COURT.KITCHEN + 0.2));
        }
        p.aiTarget.set(
          THREE.MathUtils.clamp(landing.x, -COURT.HALF_WIDTH - 1.2, COURT.HALF_WIDTH + 1.2),
          0,
          isYouTeam
            ? THREE.MathUtils.clamp(tz, 0.7, COURT.HALF_LENGTH + 1.6)
            : THREE.MathUtils.clamp(tz, -(COURT.HALF_LENGTH + 1.6), -0.7)
        );
      } else {
        p.aiTarget.set(homeX, 0, homeZ);
      }

      const dx = p.aiTarget.x - p.pos.x;
      const dz = p.aiTarget.z - p.pos.z;
      const dist = Math.hypot(dx, dz);
      let moveSpd = 0;

      if (state === 'playing' && dist > 0.12) {
        moveSpd = Math.min(diff.moveSpeed * p.profile.speedBonus, dist / dt);
        p.pos.x += (dx / dist) * moveSpd * dt;
        p.pos.z += (dz / dist) * moveSpd * dt;
      }

      p.facingY = isYouTeam ? Math.PI : 0;
      p.visual.root.position.copy(p.pos);
      p.visual.root.rotation.y = p.facingY;
      p.visual.updateAnimation(dt, moveSpd, elapsed);

      if (state === 'playing' && shouldChase && ball.active && ball.lastHitterTeam !== p.team) {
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

  computeShot(actor, ball, difficulty) {
    const isYouTeam = actor.team === 'you';
    const diff = isYouTeam ? DIFFICULTY.hard : DIFFICULTY[difficulty];
    const dir = isYouTeam ? -1 : 1;

    const style = actor.profile.style;
    const isNearNet = Math.abs(actor.pos.z) < 3.2;
    let shot = 'drive';
    if (isNearNet && ball.pos.y > 1.35 && Math.random() < 0.7) shot = 'smash';
    else if (isNearNet && (style === 'dinker' || Math.random() < 0.45)) shot = 'dink';
    else if (Math.random() < 0.14) shot = 'lob';

    let tx = (Math.random() * 2 - 1) * (COURT.HALF_WIDTH - 0.65);
    if (style === 'angler') tx = (Math.random() < 0.5 ? -1 : 1) * (COURT.HALF_WIDTH - 0.45);
    let tz = dir * (shot === 'dink' ? 1.45 : shot === 'lob' ? 5.65 : (3.6 + Math.random() * 2.2));

    tx += (Math.random() - 0.5) * diff.aimJitter;
    if (Math.random() < diff.errorChance) tz += dir * 1.45;

    const flightTime = (shot === 'dink' ? 0.94 : shot === 'lob' ? 1.45 : shot === 'smash' ? 0.56 : 0.76) / diff.powerScale;
    const trailColor = shot === 'smash' ? 0xff595e : shot === 'dink' ? 0x7dd3fc : (isYouTeam ? 0x38bdf8 : 0xff924c);
    const spinY = shot === 'dink' ? 1.2 : shot === 'smash' ? -2.4 : -1.2;

    return { shot, tx, tz, flightTime, trailColor, spinY };
  }
}
