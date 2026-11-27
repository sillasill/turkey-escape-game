// The turkey: run, jump, slide and hide. Physics only — no drawing, no world
// knowledge. step() takes the player's intent for this frame and returns what
// happened as bit flags so the world can play the matching sound.
import { FIELD, RUN, TURKEY } from './config.js';

export const TURKEY_EVENT_JUMPED = 1;
export const TURKEY_EVENT_LANDED = 2;
export const TURKEY_EVENT_SLID = 4;

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    sliding: false,
    hidden: false,
    coyote: 0,
    runPhase: 0,
    speedFactor: 1,
    stumbleTimer: 0,
    hitTimer: 0,
    boostTimer: 0,
    invulnerable: 0,
    mudSlow: false,
  };
}

export function resetTurkey(turkey) {
  turkey.x = TURKEY.x;
  turkey.y = FIELD.groundY - TURKEY.height;
  turkey.vy = 0;
  turkey.width = TURKEY.width;
  turkey.height = TURKEY.height;
  turkey.onGround = true;
  turkey.sliding = false;
  turkey.hidden = false;
  turkey.coyote = 0;
  turkey.runPhase = 0;
  turkey.speedFactor = 1;
  turkey.stumbleTimer = 0;
  turkey.hitTimer = 0;
  turkey.boostTimer = 0;
  turkey.invulnerable = 0;
  turkey.mudSlow = false;
}

/**
 * One fixed step. intent: { jump, down, lean } where lean is -1 slow, 0 cruise, 1 fast.
 * `canHide` says a haystack is under the turkey; holding down there hides it instead
 * of sliding. Returns event flags.
 */
export function stepTurkey(turkey, intent, dt, canHide) {
  let events = 0;
  const wasAirborne = !turkey.onGround;

  if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= dt;
  if (turkey.hitTimer > 0) turkey.hitTimer -= dt;
  if (turkey.boostTimer > 0) turkey.boostTimer -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

  // Hiding beats sliding: hold down inside a haystack and the turkey tucks in.
  const wantHide = intent.down && canHide && turkey.onGround;
  turkey.hidden = wantHide;
  const wantSlide = intent.down && !wantHide && turkey.onGround;
  if (wantSlide && !turkey.sliding) events |= TURKEY_EVENT_SLID;
  turkey.sliding = wantSlide;

  // Target run speed: lean, slide, mud, stumble and hits all bend it.
  let target = 1;
  if (turkey.hidden) target = RUN.hiddenSpeed;
  else if (intent.lean < 0) target = TURKEY.slowFactor;
  else if (intent.lean > 0) target = TURKEY.fastFactor;
  if (turkey.sliding) target = TURKEY.slideFactor;
  if (turkey.mudSlow) target *= 0.55;
  if (turkey.stumbleTimer > 0) target = RUN.stumbleSpeed;
  if (turkey.hitTimer > 0) target = RUN.hitSpeed;
  if (turkey.boostTimer > 0) target *= 1.18;
  turkey.speedFactor += (target - turkey.speedFactor) * Math.min(1, dt * 8);

  if (intent.jump && !turkey.hidden && !turkey.sliding && (turkey.onGround || turkey.coyote > 0)) {
    turkey.vy = -TURKEY.jumpVelocity;
    turkey.onGround = false;
    turkey.coyote = 0;
    events |= TURKEY_EVENT_JUMPED;
  }

  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  const groundTop = FIELD.groundY - turkey.height;
  if (turkey.y >= groundTop) {
    turkey.y = groundTop;
    turkey.vy = 0;
    if (wasAirborne) events |= TURKEY_EVENT_LANDED;
    turkey.onGround = true;
    turkey.coyote = TURKEY.coyote;
  } else {
    turkey.onGround = false;
    if (turkey.coyote > 0) turkey.coyote -= dt;
  }

  turkey.height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
  if (turkey.onGround) turkey.y = FIELD.groundY - turkey.height;

  // A slow lean drifts the turkey left, a fast one right, inside its lane.
  const drift = intent.lean * 46 * dt * (turkey.hidden ? 0 : 1);
  turkey.x = Math.min(470, Math.max(190, turkey.x + drift));
  turkey.runPhase += dt * (6 + turkey.speedFactor * 8) * (turkey.onGround && !turkey.hidden ? 1 : 0);
  return events;
}
