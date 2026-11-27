// The pure game logic: no DOM, no canvas, no audio. A world is created from a seeded
// random generator, stepped in fixed 1/60 s slices, and reports what happened as event
// bits. Node tests and the screenshot stager drive it directly; main.js drives it live.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FEATHER, FIELD, GROUND_KINDS, KNIFE, LIVES,
  METRES_PER_PX, OBSTACLE, SCORE, SPEED, STEP, TURKEY, TURKEY_X,
} from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_CLEAR = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_FEATHER = 32;

const GROUND_KEYS = ['hay', 'fence', 'oven', 'puddle'];
const CORN_ARC_HEIGHTS = [46, 82, 104, 82, 46];

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(rng) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    combo: 0,
    corn: 0,
    lives: LIVES,
    speed: SPEED.start,
    scrollX: 0,
    phase: 'run',
    turkey: {
      x: TURKEY_X,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      onGround: true,
      ducking: false,
      holdLeft: 0,
      invuln: 0,
      stomp: 0,
      runCycle: 0,
      stumble: 0,
    },
    farmerGap: FARMER.startGap,
    obstacles: [],
    knives: [],
    pickups: [],
    obstacleTimer: 1.4,
    knifeTimer: KNIFE.interval,
    cornTimer: CORN.interval,
    featherTimer: FEATHER.interval,
    /** Short-lived floating texts the renderer shows: {x, y, text, ttl}. */
    popups: [],
  };

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.combo = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.speed = SPEED.start;
    state.scrollX = 0;
    state.phase = 'run';
    state.turkey.y = FIELD.groundY - TURKEY.height;
    state.turkey.vy = 0;
    state.turkey.onGround = true;
    state.turkey.ducking = false;
    state.turkey.holdLeft = 0;
    state.turkey.invuln = 0;
    state.turkey.stomp = 0;
    state.turkey.runCycle = 0;
    state.turkey.stumble = 0;
    state.farmerGap = FARMER.startGap;
    state.obstacles.length = 0;
    state.knives.length = 0;
    state.pickups.length = 0;
    state.popups.length = 0;
    state.obstacleTimer = 1.4;
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = CORN.interval;
    state.featherTimer = FEATHER.interval;
  }

  function popup(x, y, text) {
    state.popups.push({ x, y, text, ttl: 0.9 });
  }

  function spawnObstacle() {
    const distance = state.distance;
    const weights = [
      ['hay', 0.32],
      ['fence', 0.3],
      ['puddle', 0.18],
      ['oven', distance > 150 ? 0.2 : 0],
    ];
    let roll = rng.next();
    let kind = 'hay';
    for (const [key, weight] of weights) {
      if (roll < weight) { kind = key; break; }
      roll -= weight;
    }
    const def = GROUND_KINDS[kind];
    state.obstacles.push({
      kind,
      x: OBSTACLE.spawnX,
      y: FIELD.groundY - def.height,
      w: def.width,
      h: def.height,
      cleared: false,
      hit: false,
    });
  }

  function spawnCornArc() {
    const baseX = OBSTACLE.spawnX + 40;
    for (let i = 0; i < CORN.arc; i += 1) {
      state.pickups.push({
        kind: 'corn',
        x: baseX + i * 36,
        y: FIELD.groundY - CORN_ARC_HEIGHTS[i] - CORN.size / 2,
        w: CORN.size,
        h: CORN.size,
        taken: false,
        bob: rng.range(0, Math.PI * 2),
      });
    }
  }

  function spawnFeather() {
    state.pickups.push({
      kind: 'feather',
      x: OBSTACLE.spawnX + 60,
      y: FIELD.groundY - 150,
      w: FEATHER.size,
      h: FEATHER.size,
      taken: false,
      bob: 0,
    });
  }

  function spawnKnife() {
    state.knives.push({
      x: OBSTACLE.spawnX,
      y: FIELD.groundY - KNIFE.flyHeight - KNIFE.height / 2,
      w: KNIFE.width,
      h: KNIFE.height,
      angle: 0,
    });
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: t.x + 6, y: t.y + (TURKEY.height - height), w: TURKEY.width - 12, h: height };
  }

  function stumble(events) {
    const t = state.turkey;
    state.lives -= 1;
    state.combo = 0;
    t.invuln = TURKEY.invulnerable;
    t.stumble = 0.55;
    popup(t.x + 20, t.y - 10, 'OUCH!');
    if (state.lives <= 0) {
      state.phase = 'over';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  /** Advance the world one fixed step. `input` is {jump, jumpHeld, duck} for this step. */
  function step(dt, input) {
    if (state.phase !== 'run') return 0;
    let events = 0;
    const t = state.turkey;
    state.time += dt;

    // Speed and distance.
    state.speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.rampPerMetre);
    const runSpeed = t.stumble > 0 ? state.speed * 0.55 : state.speed;
    state.scrollX += runSpeed * dt;
    state.distance += runSpeed * dt * METRES_PER_PX;
    state.score += runSpeed * dt * METRES_PER_PX * SCORE.perMetre;
    t.runCycle += dt * (6 + runSpeed / 90);
    if (t.stumble > 0) t.stumble -= dt;
    if (t.invuln > 0) t.invuln -= dt;

    // Jump / duck / stomp.
    if (input.jump && t.onGround && !t.ducking) {
      t.vy = -TURKEY.jumpSpeed;
      t.onGround = false;
      t.holdLeft = TURKEY.holdTime;
    }
    if (!t.onGround) {
      if (input.jumpHeld && t.holdLeft > 0 && t.vy < 0) {
        t.vy -= TURKEY.holdLift * dt;
        t.holdLeft -= dt;
      }
      if (input.duck && t.vy < 900) t.vy = 900;
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= FIELD.groundY - TURKEY.height) {
        t.y = FIELD.groundY - TURKEY.height;
        t.vy = 0;
        t.onGround = true;
      }
    }
    t.ducking = Boolean(input.duck && t.onGround);

    // Spawning. The gap between obstacles is timed so the px spacing never drops
    // below minSpacingPx: at high speed the turkey must be able to land from one
    // jump before the next hurdle's jump window opens.
    const intervalScale = Math.pow(OBSTACLE.intervalScale, Math.floor(state.distance / 150));
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const bySpacing = OBSTACLE.minSpacingPx / state.speed;
      const byTime = Math.max(OBSTACLE.intervalMin, OBSTACLE.interval * intervalScale);
      state.obstacleTimer = Math.max(bySpacing, byTime) * rng.range(0.85, 1.25);
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && state.distance > 60) {
      // Fairness: never throw a knife while a hurdle is in the approach zone, or the
      // turkey would have to jump and duck at the same moment.
      const hurdleNear = state.obstacles.some((o) => o.x > 180 && o.x < 1050);
      if (hurdleNear) {
        state.knifeTimer = 0.7;
      } else {
        spawnKnife();
        state.knifeTimer = Math.max(KNIFE.intervalMin, KNIFE.interval - state.distance * 0.0012)
          * rng.range(0.9, 1.2);
      }
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornArc();
      state.cornTimer = CORN.interval * rng.range(0.9, 1.3);
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      if (rng.chance(0.55)) spawnFeather();
      state.featherTimer = FEATHER.interval * rng.range(0.9, 1.2);
    }

    // Move everything left with the world.
    for (const o of state.obstacles) o.x -= runSpeed * dt;
    for (const k of state.knives) {
      k.x -= (runSpeed + KNIFE.extraSpeed) * dt;
      k.angle += dt * 9;
    }
    for (const p of state.pickups) {
      p.x -= runSpeed * dt;
      p.bob += dt * 4;
    }
    for (const p of state.popups) {
      p.x -= runSpeed * dt;
      p.y -= 34 * dt;
      p.ttl -= dt;
    }
    state.popups = state.popups.filter((p) => p.ttl > 0);
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -160);
    state.knives = state.knives.filter((k) => k.x + k.w > -160);
    state.pickups = state.pickups.filter((p) => p.x + p.w > -160 && !p.taken);

    // Farmer closes in as feathers are lost.
    const gapTarget = FARMER.startGap - (LIVES - state.lives) * 58;
    const gapDiff = gapTarget - state.farmerGap;
    state.farmerGap += Math.max(-260 * dt, Math.min(260 * dt, gapDiff));

    // Collisions.
    const box = turkeyBox();
    for (const o of state.obstacles) {
      if (!o.cleared && o.x + o.w < TURKEY_X) {
        o.cleared = true;
        const points = GROUND_KINDS[o.kind].points;
        state.score += points;
        popup(o.x + o.w / 2, FIELD.groundY - o.h - 24, `+${points}`);
        events |= EVENT_CLEAR;
      }
      if (!o.hit && t.invuln <= 0 && overlaps(box, o)) {
        o.hit = true;
        events = stumble(events);
      }
    }
    for (const k of state.knives) {
      if (t.invuln <= 0 && overlaps(box, k)) {
        k.x = -9999;
        events = stumble(events);
      }
    }
    for (const p of state.pickups) {
      if (!p.taken && overlaps(box, p)) {
        p.taken = true;
        if (p.kind === 'corn') {
          state.combo += 1;
          state.corn += 1;
          const points = CORN.points + (state.combo - 1) * SCORE.comboStep;
          state.score += points;
          popup(p.x, p.y - 8, `+${points}`);
          events |= EVENT_PICKUP;
        } else {
          state.score += FEATHER.points;
          popup(p.x, p.y - 8, `+${FEATHER.points} FEATHER!`);
          events |= EVENT_FEATHER;
        }
      }
    }

    // Escape!
    if (state.distance >= ESCAPE_DISTANCE) {
      state.phase = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, turkeyBox };
}

/**
 * A simple autopilot for tests and screenshot staging: jump when a ground obstacle is
 * close and the turkey is on the ground, duck when a knife is coming at head height.
 * `skill` 1 plays well; lower values react later and get caught sooner.
 */
export function autopilot(world, skill = 1) {
  const { state } = world;
  const t = state.turkey;
  // Jump so the turkey is near the top of its arc when the obstacle's centre passes
  // it: the trigger is a fixed time-to-arrival, so it scales with run speed. Lower
  // skill reacts later and gets caught sooner.
  const lookAhead = state.speed * 0.39 * skill;
  let jump = false;
  let duck = false;
  let nearTallObstacle = false;
  for (const o of state.obstacles) {
    // Centre-based gap: a wide puddle must be cleared to its far edge, not just its front.
    const gap = o.x + o.w / 2 - (TURKEY_X + TURKEY.width);
    if (gap > 0 && gap < lookAhead && t.onGround) jump = true;
    const frontGap = o.x - (TURKEY_X + TURKEY.width);
    if (frontGap > 0 && frontGap < 100 && o.kind !== 'puddle') nearTallObstacle = true;
  }
  // Never duck into a fence: when a tall obstacle is right ahead, jump over it instead.
  // And never duck while airborne: in the air, Down is a stomp that would slam the
  // turkey down onto whatever it was jumping over.
  if (!nearTallObstacle && t.onGround) {
    for (const k of state.knives) {
      const gap = k.x - (TURKEY_X + TURKEY.width);
      // Hold the duck until the whole 58 px knife has cleared the turkey's box
      // (its tail still overlaps the turkey long after its tip has passed).
      if (gap > -120 && gap < 260 * skill) duck = true;
    }
  }
  // Keep holding the jump while rising, so the hold-lift applies for its full time.
  return { jump, jumpHeld: jump || (!t.onGround && t.vy < 0), duck };
}
