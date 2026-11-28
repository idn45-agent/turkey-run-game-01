// Gobble Dash v2 — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on screen size. The escape runs through three stages — farmyard, barn,
// kitchen — each with its own palette, obstacles and farmer temper.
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

/** The farmer's chase: he closes in when the turkey stumbles, drifts back when it runs clean. */
export const FARMER = {
  /** Gap in px behind the turkey when the run starts. */
  startGap: 210,
  /** Gap in px at which the farmer catches the turkey. */
  catchGap: 52,
  /** px of gap lost per feather (life) lost. */
  gapPerLife: 58,
  /** px/s the gap recovers while the turkey runs clean. */
  recover: 26,
  /** px/s the gap drifts toward its target. */
  drift: 260,
  /** Seconds between SEARCH pauses (scaled down as the stages get hotter). */
  searchInterval: 14,
  /** Seconds a SEARCH lasts: the farmer stops, looks around, knives pause. */
  searchTime: 1.4,
  /** px/s the gap grows while the farmer searches. */
  searchGain: 55,
  /** Seconds a LUNGE lasts after a search: the farmer dashes at the turkey. */
  lungeTime: 0.8,
  /** px/s the gap closes during a lunge. */
  lungeClose: 140,
  /** A lunge only fires when the gap is wider than this. */
  lungeMinGap: 130,
};

export const OBSTACLE = {
  /** Seconds between spawns at the start; the gap in pixels never drops below this. */
  interval: 1.15,
  intervalMin: 0.62,
  /** Spawn interval shrinks by this factor every 150 m. */
  intervalScale: 0.94,
  /** Minimum px between two obstacles, so a jump can always land before the next one. */
  minSpacingPx: 720,
  /** px between the two hurdles of a stage-3 pair. */
  pairSpacingPx: 600,
  /** px ahead of the turkey where obstacles appear. */
  spawnX: 1360,
};

/** Ground obstacles the turkey jumps over. width/height in px, points for clearing. */
export const GROUND_KINDS = {
  hay: { width: 66, height: 52, points: 5, label: 'hay bale', stages: [0, 1] },
  fence: { width: 34, height: 74, points: 10, label: 'fence', stages: [0, 1] },
  pumpkin: { width: 70, height: 44, points: 8, label: 'pumpkin', stages: [0, 1] },
  wheelbarrow: { width: 78, height: 66, points: 12, label: 'wheelbarrow', stages: [1] },
  puddle: { width: 110, height: 14, points: 5, label: 'mud puddle', stages: [0, 1] },
  oven: { width: 96, height: 104, points: 25, label: 'roasting oven', stages: [0, 1, 2] },
  pie: { width: 60, height: 30, points: 8, label: 'pumpkin pie', stages: [2] },
  potstack: { width: 60, height: 96, points: 20, label: 'pot stack', stages: [2] },
  gravy: { width: 120, height: 12, points: 5, label: 'gravy spill', stages: [2] },
};

/** Haystacks the turkey can hide in (stages 0–1): duck beside one and the farmer runs past. */
export const HIDE = {
  width: 90,
  height: 64,
  /** Seconds a hide can last at most. */
  maxTime: 1.6,
  /** px/s the gap grows while the farmer runs past a hidden turkey. */
  gapGain: 90,
  /** Seconds between hide-spot chances. */
  interval: 11,
};

/** Carving knives the farmer throws at head height: duck under them. */
export const KNIFE = {
  width: 58,
  height: 14,
  /** px/s faster than the world scrolls, so a knife closes in. Fast on purpose:
  // a short flight (~1 s) means the road barely changes between the throw and
  // the arrival, so the fairness check below stays true when the blade lands. */
  extraSpeed: 550,
  /** Height of the knife's centre above the ground. */
  flyHeight: 44,
  /** Seconds between throws at the start; shrinks with distance. */
  interval: 3.4,
  intervalMin: 1.7,
  /** Seconds between the two knives of a stage-3 double throw. */
  doubleDelay: 0.35,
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

/** FEAST RUSH: a combo of this many corn in a row doubles corn points and speeds the run. */
export const RUSH = {
  comboNeeded: 8,
  duration: 5,
  scoreMult: 2,
  speedMult: 1.12,
};

export const SCORE = {
  /** Points per metre run. */
  perMetre: 1,
  /** Combo grows per corn kernel collected without a stumble; each step adds this many points. */
  comboStep: 2,
};

/** The three stages of the escape, farmyard to kitchen. */
export const STAGES = [
  {
    index: 0,
    name: 'THE FARMYARD',
    from: 0,
    to: 400,
    banner: 'THE FARMYARD — the farmer is coming!',
    twist: 'THANKSGIVING TONIGHT — RUN, GIBLET!',
    palette: {
      skyTop: '#2b3a67', skyMid: '#e8824a', skyLow: '#f7c873', sun: '#ffd98a',
      hillFar: '#7a5a8a', hillNear: '#5d7a4a', ground: '#8a6b3f', groundTop: '#a8874f',
      fenceWood: '#6e4f2a', accent: '#ffd94a',
    },
    knifeInterval: 3.5,
    searchInterval: 15,
  },
  {
    index: 1,
    name: 'THE BARN',
    from: 400,
    to: 800,
    banner: 'THE BARN — the farmer is searching!',
    twist: '',
    palette: {
      skyTop: '#241a3e', skyMid: '#7a4a6a', skyLow: '#c97a4a', sun: '#ffcf7a',
      hillFar: '#4a2e56', hillNear: '#3d4a2e', ground: '#6b4a2e', groundTop: '#8a6238',
      fenceWood: '#4a3220', accent: '#ff9a3c',
    },
    knifeInterval: 3.0,
    searchInterval: 12,
  },
  {
    index: 2,
    name: 'THE KITCHEN',
    from: 800,
    to: 1200,
    banner: 'THE KITCHEN — the oven is lit!',
    twist: '',
    palette: {
      skyTop: '#3a2418', skyMid: '#b45a2a', skyLow: '#f0a850', sun: '#ffe9b0',
      hillFar: '#5a2e1e', hillNear: '#4a3226', ground: '#7a4a30', groundTop: '#96683f',
      fenceWood: '#3a2418', accent: '#ff6b57',
    },
    knifeInterval: 2.5,
    searchInterval: 10,
  },
];
