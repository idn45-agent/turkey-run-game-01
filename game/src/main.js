// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, caught and escaped.
// On the title screen the world runs behind it in attract mode, steered by the autopilot.
//
// ?seed=N fixes the random pattern. ?shot=start|play|cover|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  autopilot, createWorld, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIDE, EVENT_HIT,
  EVENT_OVER, EVENT_PICKUP, EVENT_RUSH, EVENT_STAGE,
} from './world.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM_KEYS, createInput } from './input.js';
import {
  AGAIN_BUTTON, createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE, START_BUTTON,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { muted: true });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let isNewBest = false;
  let accumulator = 0;
  let last = performance.now();
  let attractReset = 0;
  let lastFarmerMode = 'chase';

  function startRun() {
    world.reset();
    screen = SCREEN_PLAY;
    isNewBest = false;
    lastFarmerMode = 'chase';
    audio.unlock();
    audio.gobble();
    status.textContent = 'Giblet is running! Jump the hurdles, duck the knives, hide in the haystacks, reach the forest.';
  }

  function endRun(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    const finalScore = Math.floor(world.state.score);
    if (finalScore > best) {
      best = finalScore;
      isNewBest = true;
      saveBest(best);
    }
    if (escaped) audio.escaped();
    else audio.caught();
    status.textContent = escaped
      ? `Escaped! Score ${finalScore}.`
      : `Caught after ${Math.floor(world.state.distance)} metres. Score ${finalScore}.`;
  }

  function stepWorld(dt, snapshot) {
    const events = world.step(dt, {
      jump: snapshot.jump,
      jumpHeld: snapshot.jumpHeld,
      duck: snapshot.duck,
      hide: snapshot.duck,
    });
    if (events & EVENT_PICKUP) audio.pickup(world.state.combo);
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_HIT) audio.stumble();
    if (events & EVENT_STAGE) audio.stage();
    if (events & EVENT_RUSH) audio.rush();
    if (events & EVENT_HIDE) audio.hide();
    // The farmer's mood has a sound of its own.
    if (world.state.farmerMode !== lastFarmerMode) {
      if (world.state.farmerMode === 'search') audio.search();
      else if (world.state.farmerMode === 'lunge') audio.lunge();
      lastFarmerMode = world.state.farmerMode;
    }
    if (events & EVENT_OVER) endRun(false);
    else if (events & EVENT_ESCAPED) endRun(true);
  }

  function frame(now) {
    const snapshot = input.read();
    if (snapshot.mute) {
      audio.unlock();
      const muted = audio.toggleMute();
      status.textContent = muted ? 'Sound muted.' : 'Sound on.';
    }
    if (snapshot.pause && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      status.textContent = screen === SCREEN_PAUSED ? 'Paused.' : 'Running again.';
    }

    if (screen === SCREEN_TITLE) {
      // Attract mode: the turkey runs itself behind the title; restart it now and then.
      attractReset += 1;
      const pilot = autopilot(world, 1);
      world.step(STEP, pilot);
      if (world.state.phase !== 'run' || attractReset > 60 * 45) {
        world.reset();
        attractReset = 0;
      }
      if (snapshot.confirm || (snapshot.click && inside(START_BUTTON, snapshot.clickX, snapshot.clickY))) {
        startRun();
      }
    } else if (screen === SCREEN_PLAY) {
      const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepWorld(STEP, snapshot);
        snapshot.jump = false;
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      if (snapshot.restart || snapshot.confirm
        || (snapshot.click && inside(AGAIN_BUTTON, snapshot.clickX, snapshot.clickY))) {
        startRun();
      }
    }

    last = now;
    renderer.draw(world.state, screen, best, { muted: audio.muted, isNewBest });
    requestAnimationFrame(frame);
  }

  // A small read-only handle for automated play-tests (score, screen, lives).
  window.__gobble = {
    world,
    get screen() { return screen; },
    get best() { return best; },
  };

  // Keep keyboard focus on the game so Space does not scroll the page.
  canvas.setAttribute('tabindex', '0');
  canvas.focus();
  window.addEventListener('keydown', (event) => {
    if (ACTION_CONFIRM_KEYS.includes(event.code)) event.preventDefault();
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
