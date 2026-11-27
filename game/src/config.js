// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const BEST_KEY = 'gobble-dash-best';

/** The turkey runs at this x; the world scrolls past it. */
export const TURKEY_X = 300;

export const TURKEY = {
  width: 64,
  height: 56,
  duckHeight: 34,
  /** px/s upward when a jump starts. */
  jumpSpeed: 820,
  /** Extra lift while the jump key is held, px/s^2. */
  holdLift: 1400,
  gravity: 2800,
  /** Seconds a jump key hold still adds lift. */
  holdTime: 0.2,
  /** Seconds of mercy after a hit before the next hit can land. */
  invulnerable: 1.6,
  /** Seconds of slide after pressing down in the air (a fast landing stomp). */
  stompTime: 0.28,
};

export const LIVES = 3;

/** Distance, in metres, from the farmhouse to the safety of the pine forest. */
export const ESCAPE_DISTANCE = 1200;
/** Metres shown per pixel of world scrolled. */
export const METRES_PER_PX = 0.045;

export const SPEED = {
  start: 380,
  max: 760,
  /** px/s gained per metre of distance. */
  rampPerMetre: 0.22,
};

export const FARMER = {
  /** Gap in px behind the turkey when the run starts. */
  startGap: 210,
  /** Gap in px at which the farmer catches the turkey. */
  catchGap: 52,
  /** Gap in px the farmer falls back to after the turkey stumbles. */
  stumbleGap: 150,
  /** px/s the farmer closes the gap while the turkey is stumbling. */
  lunge: 260,
  /** px/s the gap recovers while the turkey runs clean. */
  recover: 26,
};

export const OBSTACLE = {
  /** Seconds between spawns at the start; the gap in pixels never drops below this. */
  interval: 1.15,
  intervalMin: 0.62,
  /** Spawn interval shrinks by this factor every 150 m. */
  intervalScale: 0.94,
  /** Minimum px between two obstacles, so a jump can always land before the next one. */
  minSpacingPx: 720,
  /** px ahead of the turkey where obstacles appear. */
  spawnX: 1360,
};

/** Ground obstacles the turkey jumps over. width/height in px, points for clearing. */
export const GROUND_KINDS = {
  hay: { width: 66, height: 52, points: 5, label: 'hay bale' },
  fence: { width: 34, height: 74, points: 10, label: 'fence' },
  oven: { width: 96, height: 104, points: 25, label: 'roasting oven' },
  puddle: { width: 110, height: 14, points: 5, label: 'mud puddle' },
};

/** Carving knives the farmer throws at head height: duck under them. */
export const KNIFE = {
  width: 58,
  height: 14,
  /** px/s faster than the world scrolls, so a knife closes in. */
  extraSpeed: 190,
  /** Height of the knife's centre above the ground. */
  flyHeight: 44,
  /** Seconds between throws at the start; shrinks with distance. */
  interval: 3.4,
  intervalMin: 1.7,
};

export const CORN = {
  size: 22,
  points: 10,
  /** Seconds between corn arcs. */
  interval: 1.9,
  /** Kernels per arc. */
  arc: 5,
};

export const FEATHER = {
  size: 26,
  points: 50,
  /** Seconds between golden-feather chances; one appears about every other chance. */
  interval: 9,
};

export const SCORE = {
  /** Points per metre run. */
  perMetre: 1,
  /** Combo grows per corn kernel collected without a stumble; each step adds this many points. */
  comboStep: 2,
};

export const COLOURS = {
  skyTop: '#2b3a67',
  skyMid: '#e8824a',
  skyLow: '#f7c873',
  sun: '#ffd98a',
  hillFar: '#7a5a8a',
  hillNear: '#5d7a4a',
  ground: '#8a6b3f',
  groundTop: '#a8874f',
  fenceWood: '#6e4f2a',
};
