// The screenshot scenes behind ?shot=start|play|cover|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by the autopilot, so
// the frame is what a real game looks like and the same seed always gives the same frame.
import { FIELD, KNIFE, STEP } from './config.js';
import { autopilot, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const COVER_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Step the world with the autopilot until `stop` says so, or the step budget runs out. */
function playForward(world, seconds, skill, stop) {
  let events = 0;
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const input = autopilot(world, skill);
    events = world.step(SAMPLE, input);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    if (stop && stop(world.state)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. cover: a busy mid-run frame with an oven and a knife on screen.
 * play: a healthy mid-run frame. end: a run the autopilot (playing carelessly) loses.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'cover' && name !== 'end') {
    playForward(world, START_SECONDS, 1);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    playForward(world, END_LIMIT_SECONDS, 0.35);
    const over = world.state.phase === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'cover') {
    // Run until a roasting oven is on screen, then set the frame: one carving knife
    // in flight and a corn arc, so the cover shows the turkey, the farmer, an oven,
    // a knife and corn at once. The knife and corn are placed into the live world
    // and drawn by the game's own renderer; nothing else about the run is faked.
    playForward(world, COVER_LIMIT_SECONDS, 1, (state) => {
      const hasOven = state.obstacles.some((o) => o.kind === 'oven' && o.x > 420 && o.x < 1000);
      return hasOven && state.distance > 120;
    });
    const state = world.state;
    // A carving knife must be clearly in frame: reuse one already flying in the
    // middle of the screen, or place one there (and drop any that already flew past).
    state.knives = state.knives.filter((k) => k.x > 400 && k.x < 1150);
    if (!state.knives.length) {
      state.knives.push({ x: 850, y: FIELD.groundY - KNIFE.flyHeight - KNIFE.height / 2, w: KNIFE.width, h: KNIFE.height, angle: 0.7 });
    }
    if (!state.pickups.some((p) => p.x > 500 && p.x < 1150)) {
      for (let i = 0; i < 5; i += 1) {
        state.pickups.push({
          kind: 'corn', x: 620 + i * 36,
          y: FIELD.groundY - [46, 82, 104, 82, 46][i] - 11,
          w: 22, h: 22, taken: false, bob: 0,
        });
      }
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  playForward(world, PLAY_SECONDS, 1);
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
