import { COURT } from '../../constants.js';

export const PickleballRules = {
  isTwoBounceFault(rallyCount, bouncesOnSide) {
    return rallyCount === 1 && bouncesOnSide === 0;
  },

  isKitchenFault(bouncesOnSide, playerZ) {
    return bouncesOnSide === 0 && Math.abs(playerZ) < COURT.KITCHEN - 0.08;
  },

  isNetCollision(prevZ, currZ, y, x) {
    const crossedNet = (prevZ > 0 && currZ <= 0) || (prevZ < 0 && currZ >= 0);
    return crossedNet && y < COURT.NET_HEIGHT + 0.04 && Math.abs(x) < COURT.HALF_WIDTH + 0.25;
  },

  isFirstBounceOut(ball) {
    const landedOnYouSide = ball.pos.z > 0;
    const expectedReceiverSide = ball.lastHitterTeam === 'you' ? false : true;
    const inWidth = Math.abs(ball.pos.x) <= COURT.HALF_WIDTH + 0.14;
    const inLength = Math.abs(ball.pos.z) <= COURT.HALF_LENGTH + 0.14;
    let isOut = !inWidth || !inLength || landedOnYouSide !== expectedReceiverSide;
    if (!isOut && ball.isServeShot && Math.abs(ball.pos.z) < COURT.KITCHEN - 0.06) {
      isOut = true;
    }
    return isOut;
  },
};
