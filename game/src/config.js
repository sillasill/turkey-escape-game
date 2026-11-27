// Tunables for Gobble's Great Escape: field size, turkey physics, farmer behaviour,
// stage layout, spawn pacing and the autumn palette. One place holds every number so
// tuning never means hunting through the rules or the renderer.
export const FIELD = { width: 1280, height: 720, groundY: 600 };
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-great-escape-best';
export const MUTE_KEY = 'gobble-great-escape-muted';
export const METERS_PER_PIXEL = 1 / 10;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 56,
  slideHeight: 34,
  jumpVelocity: 780,
  // A floaty, flapping jump: the turkey stays high long enough to clear a
  // wide oven, not just a thin fence.
  gravity: 1600,
  coyote: 0.09,
  jumpBuffer: 0.12,
  slowFactor: 0.72,
  fastFactor: 1.28,
  slideFactor: 1.08,
};

export const RUN = {
  baseSpeed: 255,
  stumbleSpeed: 0.45,
  stumbleTime: 0.8,
  hitSpeed: 0.4,
  hitTime: 0.6,
  invulnerable: 2.0,
  hiddenSpeed: 0,
};

export const FARMER = {
  startGap: 210,
  catchGap: 26,
  pace: { easy: 0.86, normal: 0.93, hard: 0.99 },
  sprintPace: 1.32,
  searchTime: 2.2,
  searchGapPush: 90,
  hiddenCloseSpeed: 150,
  suspicionRise: 18,
  suspicionFall: 34,
  suspicionSpotted: 100,
  sprintTime: 3.0,
  spottedReset: 35,
};

export const LIVES = 3;
export const MAX_LIVES = 4;

export const STAGES = [
  {
    name: 'The Farmyard',
    startMeters: 0,
    endMeters: 700,
    speedFactor: 1.0,
    spawnGap: [300, 460],
    knives: false,
    oven: false,
    sky: ['#ffd9a0', '#f7b267', '#e07856'],
    ground: '#8a9a4b',
    path: '#b07d4f',
    far: '#6b7c3f',
  },
  {
    name: 'The Barn',
    startMeters: 700,
    endMeters: 1400,
    speedFactor: 1.12,
    spawnGap: [250, 400],
    knives: true,
    oven: false,
    sky: ['#e8a56b', '#c97e42', '#8a5a2b'],
    ground: '#9c6b3f',
    path: '#7d5230',
    far: '#5d3d22',
  },
  {
    name: 'The Kitchen',
    startMeters: 1400,
    endMeters: 2200,
    speedFactor: 1.24,
    spawnGap: [260, 380],
    knives: true,
    oven: true,
    sky: ['#f3e2c7', '#e8c98f', '#c98f4e'],
    ground: '#d9c9a8',
    path: '#bfae8a',
    far: '#a08050',
  },
];

export const GATE_METERS = 2200;

export const OBSTACLES = {
  fence: { width: 26, height: 64, kind: 'fence' },
  pumpkin: { width: 48, height: 44, kind: 'pumpkin' },
  bale: { width: 84, height: 58, kind: 'bale' },
  line: { width: 90, height: 46, kind: 'line' },
  mud: { width: 110, height: 10, kind: 'mud' },
  oven: { width: 100, height: 72, kind: 'oven' },
  haystack: { width: 150, height: 92, kind: 'haystack' },
};

export const KNIFE = { width: 26, height: 74, fallSpeed: 540, fallPerStage: 70, stickTime: 1.3 };
export const CORN = { size: 26, points: 10 };
export const FEATHER_POINTS = 250;
export const STAGE_BONUS = 400;
export const ESCAPE_BONUS = 1000;

export const DIFFICULTY = {
  easy: { label: 'Easy', pace: 0.86, gapFactor: 1.3, knifeFactor: 0.9 },
  normal: { label: 'Normal', pace: 0.93, gapFactor: 1.0, knifeFactor: 1.0 },
  hard: { label: 'Hard', pace: 0.99, gapFactor: 0.8, knifeFactor: 1.15 },
};

export const PALETTE = {
  backdrop: '#2b1a12',
  text: '#3e2723',
  cream: '#fff3d6',
  panel: 'rgba(43, 26, 18, 0.88)',
  panelEdge: '#f7b267',
  muted: '#d9c9a8',
  corn: '#ffd23f',
  turkeyBody: '#8b5a2b',
  turkeyBelly: '#a9743f',
  turkeyHead: '#d9a05b',
  turkeyBeak: '#f39c12',
  turkeyWattle: '#c0392b',
  tail: ['#d35400', '#e67e22', '#f39c12', '#c0392b', '#a93226'],
  farmerHat: '#f4d03f',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#e8b88a',
  farmerBoots: '#5d4037',
  knifeBlade: '#dfe6e9',
  knifeHandle: '#6d4c41',
  ovenBody: '#7f8c8d',
  ovenGlow: '#ff6b35',
  hay: '#e0a83c',
  hayDark: '#b9822a',
  heart: '#e74c3c',
  heartEmpty: '#5d4037',
  alert: '#ff3b30',
  good: '#27ae60',
};
