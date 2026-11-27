// The game itself: turkey, farmer and level stepped together, collisions, score,
// lives, stages and the two endings. No drawing and no browser in here — the
// renderer reads this state, and main.js turns the event flags into sound.
import {
  CORN, DIFFICULTY, ESCAPE_BONUS, FEATHER_POINTS, FIELD, KNIFE, LIVES, MAX_LIVES, METERS_PER_PIXEL,
  RUN, STAGE_BONUS, STAGES,
} from './config.js';
import { createTurkey, resetTurkey, stepTurkey, TURKEY_EVENT_JUMPED, TURKEY_EVENT_LANDED, TURKEY_EVENT_SLID } from './turkey.js';
import { createFarmer, resetFarmer, startFarmerSearch, stepFarmer, FARMER_EVENT_CAUGHT, FARMER_EVENT_SEARCHED, FARMER_EVENT_SPOTTED } from './farmer.js';
import { createLevel, distanceMeters, resetLevel, stageForMeters, stageSpeed, stepLevel } from './level.js';

export const EVENT_JUMPED = 1;
export const EVENT_LANDED = 2;
export const EVENT_CORN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_STUMBLE = 16;
export const EVENT_HIT = 32;
export const EVENT_SPOTTED = 64;
export const EVENT_CAUGHT = 128;
export const EVENT_OVER = 256;
export const EVENT_ESCAPED = 512;
export const EVENT_STAGE = 1024;
export const EVENT_SEARCHED = 2048;
export const EVENT_SLID = 4096;

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random, difficultyKey) {
  const world = {
    random,
    difficultyKey,
    turkey: createTurkey(),
    farmer: createFarmer(),
    level: createLevel(random, difficultyKey),
    score: 0,
    corn: 0,
    lives: LIVES,
    stageIndex: 0,
    elapsed: 0,
    over: null,
    overReason: '',
    banner: null,
    alertTimer: 0,
    shake: 0,
    scrollSpeed: 0,
    harmless: false,
  };
  return world;
}

export function resetWorld(world, difficultyKey) {
  world.difficultyKey = difficultyKey;
  world.level.difficulty = DIFFICULTY[difficultyKey];
  resetTurkey(world.turkey);
  resetFarmer(world.farmer);
  resetLevel(world.level);
  world.score = 0;
  world.corn = 0;
  world.lives = LIVES;
  world.stageIndex = 0;
  world.elapsed = 0;
  world.over = null;
  world.overReason = '';
  world.banner = null;
  world.alertTimer = 0;
  world.shake = 0;
  world.scrollSpeed = 0;
}

function screenX(world, worldX) {
  return worldX - world.level.scroll;
}

function haystackUnderTurkey(world) {
  const turkey = world.turkey;
  for (const obstacle of world.level.obstacles) {
    if (obstacle.kind !== 'haystack') continue;
    const x = screenX(world, obstacle.worldX);
    if (turkey.x + turkey.width > x + 16 && turkey.x < x + obstacle.width - 16) return true;
  }
  return false;
}

function stumble(world) {
  const turkey = world.turkey;
  if (turkey.stumbleTimer > 0 || turkey.invulnerable > 0) return 0;
  turkey.stumbleTimer = RUN.stumbleTime;
  world.farmer.gap = Math.max(40, world.farmer.gap - 70);
  world.shake = Math.max(world.shake, 0.25);
  return EVENT_STUMBLE;
}

function hit(world, reason) {
  const turkey = world.turkey;
  if (turkey.invulnerable > 0 || world.over) return 0;
  world.lives -= 1;
  turkey.invulnerable = RUN.invulnerable;
  turkey.hitTimer = RUN.hitTime;
  world.farmer.gap = Math.max(40, world.farmer.gap - 90);
  world.shake = Math.max(world.shake, 0.4);
  if (world.lives <= 0) {
    world.over = 'caught';
    world.overReason = reason;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function farmerCatches(world) {
  const turkey = world.turkey;
  if (turkey.invulnerable > 0 || world.over) return 0;
  world.lives -= 1;
  if (world.lives <= 0) {
    world.over = 'caught';
    world.overReason = 'caught';
    return EVENT_CAUGHT | EVENT_OVER;
  }
  // A narrow escape: the turkey bursts ahead, wings flapping, farmer left behind.
  world.farmer.gap = 340;
  world.farmer.suspicion = 30;
  world.farmer.mode = 'chase';
  turkey.invulnerable = RUN.invulnerable;
  turkey.boostTimer = 1.2;
  world.shake = Math.max(world.shake, 0.4);
  return EVENT_CAUGHT;
}

function collide(world) {
  const turkey = world.turkey;
  const scroll = world.level.scroll;
  turkey.mudSlow = false;
  // Jumpable obstacles are judged at the crossing instant: only the turkey's
  // front edge can trip on them, so a well-timed jump clears the fence even
  // though the fence slides under the turkey's body as it lands past it.
  const frontX = turkey.x + turkey.width - 14;
  const frontW = 14;

  for (const obstacle of world.level.obstacles) {
    const x = obstacle.worldX - scroll;
    if (x > FIELD.width + 80 || x + obstacle.width < -80) continue;
    const top = FIELD.groundY - obstacle.height;
    if (obstacle.kind === 'haystack') continue;
    if (obstacle.kind === 'mud') {
      if (overlaps(turkey.x, turkey.y, turkey.width, turkey.height, x, top, obstacle.width, obstacle.height)) turkey.mudSlow = true;
      continue;
    }
    if (obstacle.kind === 'line') {
      // The line hangs low: only a standing turkey runs into it.
      if (overlaps(turkey.x, turkey.y, turkey.width, turkey.height, x, FIELD.groundY - 46, obstacle.width, 10)) {
        if (!obstacle.hit) {
          obstacle.hit = true;
          return stumble(world);
        }
      }
      continue;
    }
    if (obstacle.kind === 'oven') {
      if (overlaps(frontX, turkey.y, frontW, turkey.height, x, top, obstacle.width, obstacle.height)) {
        return hit(world, 'oven');
      }
      if (obstacle.steam > 0) {
        const steamX = x + obstacle.width / 2 - 23;
        if (overlaps(turkey.x, turkey.y, turkey.width, turkey.height, steamX, FIELD.groundY - obstacle.height - 150, 46, 150)) {
          return hit(world, 'steam');
        }
      }
      continue;
    }
    // fence, bale, pumpkin: a jump that clears the top passes; anything else trips.
    if (!obstacle.hit && overlaps(frontX, turkey.y, frontW, turkey.height, x, top, obstacle.width, obstacle.height)) {
      if (turkey.y + turkey.height <= top + 12) continue;
      obstacle.hit = true;
      return stumble(world);
    }
  }

  for (const knife of world.level.knives) {
    const x = knife.worldX - scroll;
    if (x > FIELD.width + 80 || x + KNIFE.width < -80) continue;
    if (knife.landed) {
      // A stuck blade trips the turkey's front edge, like any ground obstacle.
      if (!knife.hit && overlaps(frontX, turkey.y, frontW, turkey.height, x, knife.y, KNIFE.width, KNIFE.height)) {
        knife.hit = true;
        return stumble(world);
      }
    } else if (overlaps(turkey.x, turkey.y, turkey.width, turkey.height, x, knife.y, KNIFE.width, KNIFE.height)) {
      return hit(world, 'knife');
    }
  }

  for (const pickup of world.level.pickups) {
    if (pickup.taken) continue;
    const x = pickup.worldX - scroll;
    if (x > FIELD.width + 80 || x + pickup.width < -80) continue;
    if (!overlaps(turkey.x, turkey.y, turkey.width, turkey.height, x, pickup.y, pickup.width, pickup.height)) continue;
    pickup.taken = true;
    if (pickup.kind === 'corn') {
      world.corn += 1;
      world.score += CORN.points;
      return EVENT_CORN;
    }
    if (pickup.kind === 'feather') {
      world.score += FEATHER_POINTS;
      world.turkey.boostTimer = 2;
      return EVENT_FEATHER;
    }
    if (pickup.kind === 'pie') {
      if (world.lives < MAX_LIVES) world.lives += 1;
      else world.score += 150;
      return EVENT_FEATHER;
    }
  }
  return 0;
}

/**
 * One fixed step. `intent` is { jump, down, lean }. With `harmless` set (the title
 * screen's backdrop) the turkey runs and the farmer trails it, but nothing can
 * hurt it and nothing scores.
 */
export function stepWorld(world, intent, dt, harmless = false) {
  let events = 0;
  world.elapsed += dt;
  const meters = distanceMeters(world.level);
  const stageIndex = stageForMeters(meters);
  if (stageIndex !== world.stageIndex) {
    world.stageIndex = stageIndex;
    if (!harmless && stageIndex > 0) {
      world.score += STAGE_BONUS;
      world.banner = { text: `Stage ${stageIndex + 1} — ${STAGES[stageIndex].name}`, timer: 2.4 };
      events |= EVENT_STAGE;
    }
  }

  const canHide = haystackUnderTurkey(world);
  const turkeyEvents = stepTurkey(world.turkey, intent, dt, canHide);
  if (turkeyEvents & TURKEY_EVENT_JUMPED) events |= EVENT_JUMPED;
  if (turkeyEvents & TURKEY_EVENT_LANDED) events |= EVENT_LANDED;
  if (turkeyEvents & TURKEY_EVENT_SLID) events |= EVENT_SLID;

  const baseSpeed = RUN.baseSpeed * stageSpeed(stageIndex);
  world.scrollSpeed = baseSpeed * world.turkey.speedFactor;
  stepLevel(world.level, dt, world.scrollSpeed);
  if (!harmless) world.score += world.scrollSpeed * dt * METERS_PER_PIXEL;

  if (harmless) {
    // On the title screen the farmer trails close behind, both in full view.
    world.farmer.gap = 95;
    world.farmer.suspicion = 0;
    world.farmer.walkPhase += dt * 8;
  } else {
    const farmerEvents = stepFarmer(world.farmer, {
      turkeySpeed: world.scrollSpeed,
      baseSpeed,
      pace: world.level.difficulty.pace,
      turkeyHidden: world.turkey.hidden,
      turkeySliding: world.turkey.sliding,
      turkeyX: world.turkey.x,
    }, dt);
    if (farmerEvents & FARMER_EVENT_SPOTTED) {
      world.alertTimer = 1.6;
      events |= EVENT_SPOTTED;
    }
    if (farmerEvents & FARMER_EVENT_SEARCHED) events |= EVENT_SEARCHED;
    if (farmerEvents & FARMER_EVENT_CAUGHT) events |= farmerCatches(world);
    if (world.turkey.hidden && world.farmer.gap <= 75 && world.farmer.mode !== 'search') {
      startFarmerSearch(world.farmer);
    }
    if (!world.over) events |= collide(world);
  }

  if (world.level.gateSpawned && !world.over) {
    const gateX = world.level.gateWorldX - world.level.scroll;
    if (world.turkey.x > gateX + 60) {
      world.over = 'escaped';
      world.overReason = 'escaped';
      if (!harmless) world.score += ESCAPE_BONUS;
      events |= EVENT_ESCAPED | EVENT_OVER;
    }
  }

  if (world.banner && (world.banner.timer -= dt) <= 0) world.banner = null;
  if (world.alertTimer > 0) world.alertTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 1.4);
  return events;
}

export function worldScreenX(world, worldX) {
  return worldX - world.level.scroll;
}
