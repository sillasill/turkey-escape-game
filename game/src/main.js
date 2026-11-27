// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the run's randomness. ?shot=start|play|chase|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, MUTE_KEY, STEP } from './config.js';
import { createRandom, randomSeed } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_OVER, EVENT_SEARCHED, EVENT_SPOTTED, EVENT_STAGE, EVENT_STUMBLE, resetWorld, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_DIFFICULTY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, titleDifficultyRects } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const DIFFICULTY_KEYS = ['easy', 'normal', 'hard'];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : randomSeed();

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), 'normal');
const renderer = createRenderer(canvas);

function readNumber(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, { screen: scene.screen, best: scene.best, difficulty: world.difficultyKey, muted: false, newBest: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const audio = createAudio(readNumber(MUTE_KEY) === 1);
  let screen = SCREEN_TITLE;
  let best = readNumber(BEST_KEY);
  let difficultyIndex = 1;
  let newBest = false;
  let accumulator = 0;
  let last = performance.now();

  const input = createInput(canvas, {
    onDifficulty(index) {
      if (screen === SCREEN_TITLE) {
        difficultyIndex = index;
        resetWorld(world, DIFFICULTY_KEYS[difficultyIndex]);
      }
    },
    toField: (clientX, clientY) => renderer.toField(clientX, clientY),
  });

  // A handle for automated play-testing: the world and the current screen.
  window.__turkeyGame = {
    world,
    screen: () => screen,
    best: () => best,
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.startMusic();
    audio.gobble();
    newBest = false;
    resetWorld(world, DIFFICULTY_KEYS[difficultyIndex]);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Escape to the forest gate!');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.stopMusic();
    const score = Math.floor(world.score);
    if (score > best) {
      best = score;
      newBest = true;
      saveNumber(BEST_KEY, best);
    }
    if (world.over === 'escaped') audio.escaped();
    else audio.caught();
    announce(world.over === 'escaped'
      ? `Escaped! Score ${score}. Best ${best}.`
      : `Caught for dinner. Score ${score}. Best ${best}.`);
  }

  function playEventSounds(events) {
    if (events & EVENT_CORN) audio.pickup();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_STUMBLE) audio.stumble();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_SPOTTED) audio.spotted();
    if (events & EVENT_CAUGHT) audio.hit();
    if (events & EVENT_STAGE) audio.stageClear();
    if (events & EVENT_SEARCHED) audio.gobble();
    if (events & EVENT_ESCAPED) audio.escaped();
  }

  function handleClicks() {
    const click = input.takeClick();
    if (!click) return;
    if (screen === SCREEN_TITLE) {
      const rects = titleDifficultyRects();
      for (let index = 0; index < rects.length; index += 1) {
        const rect = rects[index];
        if (click.x >= rect.x && click.x <= rect.x + rect.width && click.y >= rect.y && click.y <= rect.y + rect.height) {
          difficultyIndex = index;
          resetWorld(world, DIFFICULTY_KEYS[difficultyIndex]);
          return;
        }
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      saveNumber(MUTE_KEY, audio.isMuted() ? 1 : 0);
    }
    if (actions & ACTION_DIFFICULTY) {
      // Difficulty is applied by the input callback; nothing else to do.
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the turkey runs the farmyard behind the title panel,
      // kept to the left so the panel never covers it.
      world.turkey.x = 170;
      // Jump late, at the top of the arc, so one jump clears each obstacle.
      const intent = { jump: false, down: false, lean: 0 };
      const turkey = world.turkey;
      const scrollSpeed = Math.max(1, world.scrollSpeed);
      for (const obstacle of world.level.obstacles) {
        const x = obstacle.worldX - world.level.scroll;
        if (obstacle.kind === 'fence' || obstacle.kind === 'pumpkin' || obstacle.kind === 'bale') {
          const timeToImpact = (x - (turkey.x + turkey.width)) / scrollSpeed;
          if (timeToImpact < 0.42 && timeToImpact > -0.05 && turkey.onGround) intent.jump = true;
        }
      }
      stepWorld(world, intent, STEP, true);
      return;
    }
    const intent = {
      jump: input.takeJump(STEP),
      down: input.down(),
      lean: input.lean(),
    };
    const events = stepWorld(world, intent, STEP, false);
    playEventSounds(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) {
      announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
    } else if (events & EVENT_CAUGHT) {
      announce('The farmer nearly caught you!');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, { screen, best, difficulty: DIFFICULTY_KEYS[difficultyIndex], muted: audio.isMuted(), newBest });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce("Gobble's Great Escape. Press Space or click to start.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
