// The road ahead: which stage the turkey is in, what spawns and when. Obstacles,
// corn, feathers, falling knives and the forest gate are all placed in world
// coordinates (pixels scrolled since the start) so the renderer and the collisions
// just subtract the scroll. Spawning is distance-based, never time-based, so a
// slow turkey faces the same road as a fast one.
import { CORN, DIFFICULTY, FIELD, GATE_METERS, KNIFE, METERS_PER_PIXEL, OBSTACLES, STAGES } from './config.js';

const WEIGHTS = [
  // farmyard, barn, kitchen: [fence, pumpkin, bale, line, mud, oven, haystack]
  [0.3, 0.25, 0, 0.2, 0.15, 0, 0.1],
  [0.2, 0.2, 0.2, 0.15, 0.1, 0, 0.15],
  [0.15, 0.2, 0.15, 0.1, 0.1, 0.2, 0.1],
];
const KINDS = ['fence', 'pumpkin', 'bale', 'line', 'mud', 'oven', 'haystack'];

export function stageForMeters(meters) {
  for (let index = STAGES.length - 1; index >= 0; index -= 1) {
    if (meters >= STAGES[index].startMeters) return index;
  }
  return 0;
}

export function stageSpeed(stageIndex) {
  return STAGES[stageIndex].speedFactor;
}

export function createLevel(random, difficultyKey) {
  const level = {
    random,
    difficulty: DIFFICULTY[difficultyKey],
    scroll: 0,
    obstacles: [],
    pickups: [],
    knives: [],
    nextObstacleAt: 1000,
    nextKnifeAt: 9,
    gateSpawned: false,
    gateWorldX: GATE_METERS / METERS_PER_PIXEL,
  };
  return level;
}

export function resetLevel(level) {
  level.scroll = 0;
  level.obstacles.length = 0;
  level.pickups.length = 0;
  level.knives.length = 0;
  level.nextObstacleAt = 1000;
  level.nextKnifeAt = 9;
  level.gateSpawned = false;
}

function pickKind(random, stageIndex) {
  const weights = WEIGHTS[stageIndex];
  let roll = random();
  for (let index = 0; index < weights.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return KINDS[index];
  }
  return 'fence';
}

function spawnObstacle(level, stageIndex) {
  const kind = pickKind(level.random, stageIndex);
  const spec = OBSTACLES[kind];
  const worldX = level.nextObstacleAt;
  const obstacle = {
    kind,
    worldX,
    width: spec.width,
    height: spec.height,
    hit: false,
    steamTimer: 1.4 + level.random() * 1.6,
    telegraph: 0,
    steam: 0,
  };
  level.obstacles.push(obstacle);

  // Corn often arcs over a jumpable obstacle; sometimes a ground row instead.
  const roll = level.random();
  if (kind === 'fence' || kind === 'pumpkin' || kind === 'bale') {
    if (roll < 0.55) {
      for (let index = -1; index <= 1; index += 1) {
        level.pickups.push({
          kind: 'corn', worldX: worldX + index * 44, y: FIELD.groundY - 132 + Math.abs(index) * 18,
          width: CORN.size, height: CORN.size, taken: false, bob: level.random() * 6,
        });
      }
    }
  } else if (roll < 0.3) {
    for (let index = 0; index < 3; index += 1) {
      level.pickups.push({
        kind: 'corn', worldX: worldX + 60 + index * 40, y: FIELD.groundY - 40,
        width: CORN.size, height: CORN.size, taken: false, bob: level.random() * 6,
      });
    }
  }

  // Rare treats, placed high so the turkey has to jump for them.
  if (level.random() < 0.05) {
    level.pickups.push({
      kind: 'feather', worldX: worldX + 200, y: FIELD.groundY - 150,
      width: 30, height: 30, taken: false, bob: 0,
    });
  } else if (level.random() < 0.04) {
    level.pickups.push({
      kind: 'pie', worldX: worldX + 200, y: FIELD.groundY - 44,
      width: 34, height: 30, taken: false, bob: 0,
    });
  }
}

function spawnKnife(level, stageIndex) {
  const worldX = level.scroll + 300 + level.random() * 420;
  level.knives.push({
    worldX,
    y: -KNIFE.height,
    speed: (KNIFE.fallSpeed + stageIndex * KNIFE.fallPerStage) * level.difficulty.knifeFactor,
    landed: false,
    stickTimer: 0,
  });
}

/**
 * Advance the level one fixed step. `scrollSpeed` is px/s. Spawns happen ahead of
 * the right edge; anything far behind the turkey is culled.
 */
export function stepLevel(level, dt, scrollSpeed) {
  level.scroll += scrollSpeed * dt;
  const meters = level.scroll * METERS_PER_PIXEL;
  const stageIndex = stageForMeters(meters);
  const stage = STAGES[stageIndex];

  if (!level.gateSpawned && meters >= GATE_METERS - 60) level.gateSpawned = true;

  while (level.nextObstacleAt < level.scroll + FIELD.width + 200) {
    spawnObstacle(level, stageIndex);
    const [low, high] = stage.spawnGap;
    level.nextObstacleAt += (low + level.random() * (high - low)) * level.difficulty.gapFactor;
  }

  if (stage.knives) {
    level.nextKnifeAt -= dt;
    if (level.nextKnifeAt <= 0) {
      spawnKnife(level, stageIndex);
      level.nextKnifeAt = 1.7 + level.random() * 1.1;
    }
  }

  for (const knife of level.knives) {
    if (knife.landed) {
      knife.stickTimer -= dt;
      continue;
    }
    knife.y += knife.speed * dt;
    if (knife.y >= FIELD.groundY - KNIFE.height) {
      knife.y = FIELD.groundY - KNIFE.height;
      knife.landed = true;
      knife.stickTimer = KNIFE.stickTime;
    }
  }

  for (const obstacle of level.obstacles) {
    if (obstacle.kind !== 'oven') continue;
    if (obstacle.telegraph > 0) {
      obstacle.telegraph -= dt;
      if (obstacle.telegraph <= 0) obstacle.steam = 0.9;
    } else if (obstacle.steam > 0) {
      obstacle.steam -= dt;
    } else {
      obstacle.steamTimer -= dt;
      if (obstacle.steamTimer <= 0) {
        obstacle.telegraph = 0.6;
        obstacle.steamTimer = 1.9 + level.random() * 1.2;
      }
    }
  }

  const cullX = level.scroll - 400;
  level.obstacles = level.obstacles.filter((obstacle) => obstacle.worldX + obstacle.width > cullX);
  level.pickups = level.pickups.filter((pickup) => !pickup.taken && pickup.worldX + pickup.width > cullX);
  level.knives = level.knives.filter((knife) => knife.worldX + KNIFE.width > cullX && (!knife.landed || knife.stickTimer > 0));
  return stageIndex;
}

export function distanceMeters(level) {
  return level.scroll * METERS_PER_PIXEL;
}
