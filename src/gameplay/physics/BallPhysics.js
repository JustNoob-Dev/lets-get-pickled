import { COURT } from '../../constants.js';

const AIR_DRAG = 0.08; // Subtle perforated-pickleball aerodynamic drag

export const BallPhysics = {
  // Ballistic arc solver with topspin/slice (spinY), lateral curve (spinX), and drag compensation
  computeBallisticVelocity(pos, tx, tz, flightTime, targetY = 0.08, spinX = 0, spinY = 0) {
    const T = Math.max(0.32, flightTime);
    const effG = Math.max(4.5, COURT.GRAVITY - spinY);
    const dragComp = 1 + 0.5 * AIR_DRAG * T;
    return {
      vx: ((tx - pos.x - 0.5 * spinX * T * T) / T) * dragComp,
      vy: (targetY - pos.y + 0.5 * effG * T * T) / T,
      vz: ((tz - pos.z) / T) * dragComp,
    };
  },

  // Velocity-Verlet (midpoint) integration + subtle pickleball air drag
  step(ball, dt) {
    const effG = Math.max(4.5, COURT.GRAVITY - ball.spinY);
    const prevVx = ball.vel.x;
    const prevVy = ball.vel.y;
    const prevVz = ball.vel.z;

    const dragFactor = Math.max(0, 1 - AIR_DRAG * dt);
    ball.vel.x = (ball.vel.x + ball.spinX * dt) * dragFactor;
    ball.vel.y = ball.vel.y - effG * dt;
    ball.vel.z = ball.vel.z * dragFactor;

    // Midpoint position update (eliminates Euler arc drift across framerates)
    ball.pos.x += 0.5 * (prevVx + ball.vel.x) * dt;
    ball.pos.y += 0.5 * (prevVy + ball.vel.y) * dt;
    ball.pos.z += 0.5 * (prevVz + ball.vel.z) * dt;
  },

  // Spin-aware landing predictor (matches topspin, slice, and curve arcs!)
  predictLanding(ball) {
    const effG = Math.max(4.5, COURT.GRAVITY - ball.spinY);
    const a = 0.5 * effG;
    const B = -ball.vel.y;
    const c = 0.25 - ball.pos.y;
    const disc = B * B - 4 * a * c;
    if (disc < 0) return { x: ball.pos.x, z: ball.pos.z, t: 0.2 };
    const t = Math.max(0.05, (-B + Math.sqrt(disc)) / (2 * a));
    const dragAvg = Math.max(0.75, 1 - 0.5 * AIR_DRAG * t);
    return {
      x: ball.pos.x + ball.vel.x * t * dragAvg + 0.5 * ball.spinX * t * t,
      z: ball.pos.z + ball.vel.z * t * dragAvg,
      t,
    };
  },

  // Exact z=0 net-plane interpolation with realistic center-sag (0.86m center -> 0.91m sidelines)
  evaluateNetCrossing(prevPos, currPos) {
    const crossed = (prevPos.z > 0 && currPos.z <= 0) || (prevPos.z < 0 && currPos.z >= 0);
    if (!crossed) return { status: 'none' };

    const denom = Math.abs(prevPos.z) + Math.abs(currPos.z);
    const alpha = denom > 0.0001 ? Math.abs(prevPos.z) / denom : 0.5;
    const crossX = prevPos.x + (currPos.x - prevPos.x) * alpha;
    const crossY = prevPos.y + (currPos.y - prevPos.y) * alpha;

    // Outside net posts? Clears cleanly!
    if (Math.abs(crossX) > COURT.HALF_WIDTH + 0.24) return { status: 'clear', crossX, crossY };

    // Official pickleball net height: 0.86m at center, 0.91m at sidelines
    const edgeRatio = Math.min(1, Math.abs(crossX) / COURT.HALF_WIDTH);
    const netHeight = 0.86 + 0.05 * edgeRatio;

    if (crossY >= netHeight + 0.055) return { status: 'clear', crossX, crossY };
    if (crossY >= netHeight - 0.075) return { status: 'cord', crossX, crossY, netHeight };
    return { status: 'fault', crossX, crossY, netHeight };
  },

  // Realistic spin-affected floor bounce (topspin kicks forward; backspin checks up short!)
  applyFloorBounce(ball) {
    ball.pos.y = COURT.BALL_RADIUS;
    const impactSpeed = Math.abs(ball.vel.y);
    const topspinFactor = Math.max(-0.12, Math.min(0.12, -ball.spinY * 0.03));

    // Topspin bounces slightly lower & kicks forward; backspin pops softly & brakes
    const restitution = COURT.BOUNCE_RESTITUTION - topspinFactor * 0.35;
    const horizKeep = 0.88 + topspinFactor;

    ball.vel.y = impactSpeed * restitution;
    ball.vel.x = ball.vel.x * horizKeep + ball.spinX * 0.14;
    ball.vel.z = ball.vel.z * horizKeep;

    // Spin decays naturally after floor friction
    ball.spinX *= 0.22;
    ball.spinY *= 0.15;

    return Math.min(1, impactSpeed / 10);
  },
};
