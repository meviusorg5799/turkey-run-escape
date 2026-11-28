// GOBBLE RUN — every tuning number, stage layout and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. A stage is a world
// STAGE_WIDTH pixels wide; the camera follows the turkey across it.

export const FIELD = { width: 1280, height: 720, groundY: 616 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const STAGE_WIDTH = 3200;

export const PLAYER = {
  width: 58,
  height: 52,
  runSpeed: 330,
  jumpVelocity: 760,
  gravity: 2100,
  invulnerable: 1.6,
  gobbleCooldown: 4,
  gobbleDistract: 1.8,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

export const FARMER = {
  width: 54,
  height: 96,
  // Chase speed per stage (farmyard, barn, kitchen): he gets faster and keener.
  chaseSpeed: [238, 262, 288],
  searchSpeed: 120,
  catchDistance: 46,
  spotRange: 520,
};

export const KNIFE = {
  width: 26,
  height: 64,
  fallSpeed: 430,
  interval: [0, 1.15, 0.8], // seconds between knives per stage; 0 = none in the farmyard
  points: 15,
};

export const OVEN = {
  width: 150,
  height: 118,
  heatTime: 0.55, // standing in the heat this long costs a life
};

export const CORN = {
  size: 26,
  points: 100,
  perLife: 5, // every 5th cob gives a life back, up to MAX_LIVES
};

export const SCORE = {
  perMeter: 2,
  stageBonus: 500,
  escapeBonus: 1500,
};

/** Fixed stage layouts: obstacles to jump, hay to hide in, ovens, corn, the exit. */
export const STAGES = [
  {
    name: 'Stage 1 · Farmyard',
    short: 'Farmyard',
    sky: ['#f7c873', '#e8833a'],
    ground: '#8a5a2b',
    groundDark: '#6f4520',
    fences: [520, 1180, 1980, 2620],
    crates: [860, 1640, 2320],
    hay: [700, 1450, 2150, 2850],
    ovens: [],
    corn: [430, 980, 1520, 2050, 2480, 2920],
    exitX: 3020,
  },
  {
    name: 'Stage 2 · The Barn',
    short: 'Barn',
    sky: ['#7a4a2b', '#5b3418'],
    ground: '#6b4a26',
    groundDark: '#523619',
    fences: [620, 1500, 2400],
    crates: [480, 1050, 1780, 2200, 2750],
    hay: [800, 1320, 1980, 2620],
    ovens: [],
    corn: [560, 1150, 1700, 2280, 2850],
    exitX: 3020,
  },
  {
    name: 'Stage 3 · The Kitchen',
    short: 'Kitchen',
    sky: ['#f3e2c2', '#e8cfa0'],
    ground: '#c8a878',
    groundDark: '#a8875c',
    fences: [],
    crates: [700, 1450, 2250, 2780],
    hay: [980, 1850, 2550], // flour sacks hide the turkey here
    ovens: [520, 1250, 2050, 2680],
    corn: [420, 1100, 1650, 2400, 2920],
    exitX: 3020,
  },
];

export const PALETTE = {
  backdrop: '#2b1a0e',
  panel: '#fff6e6',
  panelEdge: '#8a5a2b',
  text: '#3a2410',
  textLight: '#fff6e6',
  muted: '#7a5c3a',
  turkeyBody: '#a0522d',
  turkeyDark: '#7c3f1e',
  tail: ['#c0392b', '#e67e22', '#f1c40f', '#e8833a'],
  wattle: '#e74c3c',
  beak: '#f39c12',
  farmerHat: '#f1c40f',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5f8a',
  farmerSkin: '#f0c297',
  knife: '#d7dde6',
  knifeEdge: '#9aa5b1',
  handle: '#5b3418',
  ovenBody: '#4a4a52',
  ovenDoor: '#2c2c33',
  flame: '#ff7a1a',
  flameCore: '#ffd23f',
  corn: '#f7c948',
  cornLeaf: '#58a34c',
  hay: '#e8c35a',
  hayDark: '#c79f3a',
  wood: '#9c6b3c',
  woodDark: '#7c5228',
  danger: '#e74c3c',
  safe: '#58a34c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
