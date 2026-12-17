import { COURT } from '../../constants.js';

export const BallPhysics = {
  // Ballistic arc solver with real topspin/slice (spinY) and lateral curve (spinX)
  computeBallisticVelocity(pos, tx, tz, flightTime, targetY = 0.08, spinX = 0, spinY = 0) {
    const T = Math.max(0.32, flightTime);
    const effG = COURT.GRAVITY - spinY;
    return {
      vx: (tx - pos.x - 0.5 * spinX * T * T) / T,
      vy: (targetY - pos.y + 0.5 * effG * T * T) / T,
      vz: (tz - pos.z) / T,
    };
  },

  step(ball, dt) {
    ball.vel.y -= (COURT.GRAVITY - ball.spinY) * dt;
    ball.vel.x += ball.spinX * dt;
    ball.pos.addScaledVector(ball.vel, dt);
  },

  predictLanding(ball) {
    const a = 0.5 * COURT.GRAVITY;
    const B = -ball.vel.y;
    const c = 0.25 - ball.pos.y;
    const disc = B * B - 4 * a * c;
    if (disc < 0) return { x: ball.pos.x, z: ball.pos.z, t: 0.2 };
    const t = Math.max(0.05, (-B + Math.sqrt(disc)) / (2 * a));
    return {
      x: ball.pos.x + ball.vel.x * t,
      z: ball.pos.z + ball.vel.z * t,
      t,
    };
  },
};
