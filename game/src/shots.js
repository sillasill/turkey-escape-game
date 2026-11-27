// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what real play looks like and the same seed always
// gives the same frame. The play and chase pilots play well (jump, slide, hide,
// outrun a sprinting farmer); the end pilot is careless, so it is caught.
import { FIELD, KNIFE, STEP } from './config.js';
import { EVENT_OVER, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 36;
const CHASE_SECONDS = 70;
const END_LIMIT_SECONDS = 300;
const SAMPLE = STEP;

function screenX(world, worldX) {
  return worldX - world.level.scroll;
}

/** The nearest obstacle the turkey is about to run into, if any. */
function obstacleAhead(world, maxDistance) {
  const turkey = world.turkey;
  let nearest = null;
  let nearestX = Infinity;
  for (const obstacle of world.level.obstacles) {
    const x = screenX(world, obstacle.worldX);
    if (obstacle.hit) continue;
    if (x + obstacle.width < turkey.x - 20 || x > turkey.x + maxDistance) continue;
    if (x < nearestX) {
      nearestX = x;
      nearest = obstacle;
    }
  }
  return nearest;
}

function haystackUnder(world) {
  const turkey = world.turkey;
  for (const obstacle of world.level.obstacles) {
    if (obstacle.kind !== 'haystack') continue;
    const x = screenX(world, obstacle.worldX);
    if (turkey.x + turkey.width > x + 16 && turkey.x < x + obstacle.width - 16) return true;
  }
  return false;
}

/** A competent player: jump the fences, slide the lines, hide when spotted, outrun a sprint. */
export function goodPilot(world) {
  const turkey = world.turkey;
  const farmer = world.farmer;
  const scrollSpeed = Math.max(1, world.scrollSpeed);
  let jump = false;
  let down = false;
  let lean = 0;

  if (farmer.mode === 'sprint') lean = 1;
  // A knife only matters if it lands just as the turkey arrives: pass before it
  // lands, or hang back until after.
  for (const knife of world.level.knives) {
    if (knife.landed) continue;
    const knifeX = screenX(world, knife.worldX);
    const timeToLand = (FIELD.groundY - KNIFE.height - knife.y) / knife.speed;
    const timeToArrive = (knifeX - turkey.x) / scrollSpeed;
    if (timeToLand > 0 && timeToArrive > -0.1 && Math.abs(timeToLand - timeToArrive) < 0.45) {
      lean = timeToArrive < timeToLand ? 1 : -1;
    }
  }
  const obstacle = obstacleAhead(world, 400);
  if (obstacle && turkey.onGround) {
    const x = screenX(world, obstacle.worldX);
    // Seconds until the turkey's front reaches the obstacle: jump late, at the
    // top of the arc, so one jump clears it — jumping early lands short.
    const timeToImpact = (x - (turkey.x + turkey.width)) / scrollSpeed;
    // Ovens are wide: approach them at speed, or the turkey lands on one.
    if (obstacle.kind === 'oven' && timeToImpact < 1.2) lean = 1;
    if (obstacle.kind === 'line') {
      if (timeToImpact < 0.55) down = true;
    } else if (obstacle.kind !== 'haystack' && obstacle.kind !== 'mud') {
      if (timeToImpact < 0.42 && timeToImpact > -0.05) jump = true;
    }
  }
  // Hide when the farmer is about to spot the turkey and a haystack is at hand.
  if (farmer.suspicion > 55 && haystackUnder(world)) down = true;
  if (turkey.hidden && farmer.suspicion > 28) down = true;
  return { jump, down, lean };
}

/** A careless player: jumps far too late, never hides, never hurries. */
export function carelessPilot(world) {
  const turkey = world.turkey;
  let jump = false;
  const obstacle = obstacleAhead(world, 55);
  if (obstacle && turkey.onGround && obstacle.kind !== 'haystack' && obstacle.kind !== 'mud' && obstacle.kind !== 'line') jump = true;
  return { jump, down: false, lean: 0 };
}

function simulate(world, seconds, pilot, harmless) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const events = stepWorld(world, pilot(world), SAMPLE, harmless);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw and the best score
 * to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  resetWorld(world, world.difficultyKey);
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, goodPilot, false);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
  }
  if (name === 'chase') {
    simulate(world, CHASE_SECONDS, goodPilot, false);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
  }
  if (name === 'end') {
    simulate(world, END_LIMIT_SECONDS, carelessPilot, false);
    if (!world.over) {
      // The careless pilot survived: keep stepping it into the knives until caught.
      simulate(world, END_LIMIT_SECONDS, carelessPilot, false);
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.score) };
  }
  simulate(world, START_SECONDS, goodPilot, true);
  // Keep the turkey left of the title panel so it stays in full view.
  world.turkey.x = 170;
  return { screen: SCREEN_TITLE, best: 0 };
}
