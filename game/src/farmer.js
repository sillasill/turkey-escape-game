// The farmer: he chases, he searches, he corners. Three moods — chase, sprint
// and search — driven by a suspicion meter that grows while the turkey is in the
// open and drains while it hides. His speed is absolute, so every stumble, slide
// through mud or pause to hide lets him close the gap for real.
import { FARMER } from './config.js';

export const FARMER_EVENT_SPOTTED = 1;
export const FARMER_EVENT_SEARCHED = 2;
export const FARMER_EVENT_CAUGHT = 4;

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    suspicion: 0,
    mode: 'chase',
    modeTimer: 0,
    walkPhase: 0,
    seen: false,
  };
}

export function resetFarmer(farmer) {
  farmer.gap = FARMER.startGap;
  farmer.suspicion = 0;
  farmer.mode = 'chase';
  farmer.modeTimer = 0;
  farmer.walkPhase = 0;
  farmer.seen = false;
}

/**
 * One fixed step. `turkeySpeed` is the turkey's absolute scroll speed in px/s,
 * `baseSpeed` the stage's base run speed, `pace` the difficulty's farmer pace.
 * Returns event flags.
 */
export function stepFarmer(farmer, { turkeySpeed, baseSpeed, pace, turkeyHidden, turkeySliding, turkeyX }, dt) {
  let events = 0;
  const gap = farmer.gap;

  // Suspicion: the farmer only spots what he can see.
  if (turkeyHidden) {
    farmer.suspicion = Math.max(0, farmer.suspicion - FARMER.suspicionFall * dt);
  } else if (gap < 700) {
    const rate = turkeySliding ? FARMER.suspicionRise * 0.5 : FARMER.suspicionRise;
    farmer.suspicion = Math.min(100, farmer.suspicion + rate * dt);
  } else {
    farmer.suspicion = Math.max(0, farmer.suspicion - FARMER.suspicionFall * 0.5 * dt);
  }

  if (farmer.mode === 'search') {
    farmer.modeTimer -= dt;
    farmer.walkPhase += dt * 2;
    if (farmer.modeTimer <= 0) {
      // He found nothing, mutters, and walks on — the turkey slips past him.
      farmer.mode = 'chase';
      farmer.suspicion = 20;
      farmer.gap = Math.min(420, farmer.gap + FARMER.searchGapPush);
      events |= FARMER_EVENT_SEARCHED;
    }
    return events;
  }

  if (farmer.mode === 'sprint') {
    farmer.modeTimer -= dt;
    if (farmer.modeTimer <= 0 || farmer.suspicion <= FARMER.spottedReset) {
      farmer.mode = 'chase';
      farmer.suspicion = FARMER.spottedReset;
    }
  } else if (farmer.suspicion >= FARMER.suspicionSpotted) {
    farmer.mode = 'sprint';
    farmer.modeTimer = FARMER.sprintTime;
    events |= FARMER_EVENT_SPOTTED;
  }

  const farmerPace = farmer.mode === 'sprint' ? FARMER.sprintPace : pace;
  const farmerSpeed = baseSpeed * farmerPace;
  if (turkeyHidden) {
    // He knows roughly where the turkey went and closes in on the haystack.
    farmer.gap = Math.max(60, farmer.gap - FARMER.hiddenCloseSpeed * dt);
  } else {
    farmer.gap = farmer.gap + (turkeySpeed - farmerSpeed) * dt;
  }
  // He never runs past the turkey: at the smallest gap he is grabbing at it.
  farmer.gap = Math.max(10, Math.min(420, farmer.gap));
  farmer.walkPhase += dt * (4 + farmerPace * 6);
  farmer.seen = gap < 700 && !turkeyHidden;

  if (farmer.gap <= FARMER.catchGap) events |= FARMER_EVENT_CAUGHT;
  return events;
}

/** Called by the world when the farmer reaches a haystack the turkey hides in. */
export function startFarmerSearch(farmer) {
  if (farmer.mode !== 'search') {
    farmer.mode = 'search';
    farmer.modeTimer = FARMER.searchTime;
  }
}
