// The screenshot scenes behind ?shot=start|play|cover|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by the autopilot, so
// the frame is what a real game looks like and the same seed always gives the same frame.
// cover: the kitchen, an oven and two knives in flight, the stage banner up — the twist
// (a turkey outrunning Thanksgiving dinner) reads in one glance. play: the barn, the
// farmer caught mid-search with his "?" bubble. end: a run the autopilot loses.
import { FIELD, KNIFE, STEP } from './config.js';
import { autopilot, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const COVER_LIMIT_SECONDS = 180;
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
 * score to show. The kitchen cover is staged by driving the autopilot deep into the
 * run (past 800 m) until a roasting oven is on screen, then placing two knives and a
 * corn arc in frame and raising the kitchen banner.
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
    playForward(world, COVER_LIMIT_SECONDS, 1, (state) => {
      const hasOven = state.obstacles.some((o) => o.kind === 'oven' && o.x > 420 && o.x < 1000);
      return state.stageIndex === 2 && hasOven && state.distance > 820;
    });
    const state = world.state;
    // Two carving knives in flight, one after the other — the kitchen's double throw.
    state.knives = state.knives.filter((k) => k.x > 400 && k.x < 1150);
    if (state.knives.length < 2) {
      state.knives.push(
        { x: 850, y: FIELD.groundY - KNIFE.flyHeight - KNIFE.height / 2, w: KNIFE.width, h: KNIFE.height, angle: 0.7 },
        { x: 1080, y: FIELD.groundY - KNIFE.flyHeight - KNIFE.height / 2, w: KNIFE.width, h: KNIFE.height, angle: 0.4 },
      );
    }
    if (!state.pickups.some((p) => p.x > 500 && p.x < 1150)) {
      for (let i = 0; i < 5; i += 1) {
        state.pickups.push({
          kind: 'corn', x: 620 + i * 36,
          y: FIELD.groundY - [80, 120, 150, 120, 80][i] - 11,
          w: 22, h: 22, taken: false, bob: 0,
        });
      }
    }
    // Raise the kitchen banner so the cover names the stage and the twist.
    state.banner = { text: 'THE KITCHEN — the oven is lit!', ttl: 5 };
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // play: the barn, with the farmer caught mid-search ("?") if one is happening.
  playForward(world, PLAY_SECONDS, 1);
  const state = world.state;
  if (state.stageIndex < 1) {
    // Drive a little further until the barn opens.
    playForward(world, 60, 1, (s) => s.stageIndex >= 1);
  }
  if (state.farmerMode !== 'search') {
    state.farmerMode = 'search';
    state.farmerTimer = 1.4;
  }
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
