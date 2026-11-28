// Gobble Dash v2 — the pure game logic: no DOM, no canvas, no audio. A world is
// created from a seeded random generator, stepped in fixed 1/60 s slices, and reports
// what happened as event bits. Node tests and the screenshot stager drive it directly;
// main.js drives it live. The escape runs farmyard → barn → kitchen, and the farmer
// does more than chase: he searches, he lunges, and in the kitchen he corners.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FEATHER, FIELD, GROUND_KINDS, HIDE, KNIFE, LIVES,
  METRES_PER_PX, OBSTACLE, RUSH, SCORE, SPEED, STEP, STAGES, TURKEY, TURKEY_X,
} from './config.js';
import { stageFor } from './stages.js';
import {
  createParticles, spawnAmbient, spawnFeatherBurst, spawnLandingDust, spawnPickupSparkle,
  spawnRunDust, stepParticles,
} from './particles.js';

export const EVENT_PICKUP = 1;
export const EVENT_CLEAR = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_FEATHER = 32;
export const EVENT_STAGE = 64;
export const EVENT_RUSH = 128;
export const EVENT_HIDE = 256;

const CORN_ARC_HEIGHTS = [
  [46, 82, 104, 82, 46],
  [60, 100, 128, 100, 60],
  [80, 120, 150, 120, 80],
];

const STAGE_WEIGHTS = [
  [['hay', 0.30], ['fence', 0.28], ['pumpkin', 0.16], ['puddle', 0.14], ['oven', 0.12]],
  [['hay', 0.22], ['fence', 0.24], ['pumpkin', 0.14], ['wheelbarrow', 0.16], ['puddle', 0.12], ['oven', 0.12]],
  [['oven', 0.24], ['potstack', 0.18], ['pie', 0.18], ['gravy', 0.16], ['pumpkin', 0.12], ['fence', 0.12]],
];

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
    stageIndex: 0,
    /** {text, ttl} — the stage-change banner the renderer shows. */
    banner: { text: STAGES[0].twist, ttl: 3.0 },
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
      wasAirborne: false,
    },
    farmerGap: FARMER.startGap,
    /** chase | search | lunge — the farmer's mood. */
    farmerMode: 'chase',
    farmerTimer: 0,
    searchTimer: FARMER.searchInterval,
    hidden: false,
    hideTime: 0,
    hideHold: 0,
    /** FEAST RUSH: combo streak pays double and runs faster. */
    rush: 0,
    shake: 0,
    obstacles: [],
    knives: [],
    pickups: [],
    hides: [],
    particles: createParticles(),
    obstacleTimer: 1.4,
    knifeTimer: KNIFE.interval,
    knifePending: 0,
    cornTimer: CORN.interval,
    featherTimer: FEATHER.interval,
    hideTimer: HIDE.interval,
    ambientTimer: 0.5,
    runDustTimer: 0,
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
    state.stageIndex = 0;
    state.banner = { text: STAGES[0].twist, ttl: 3.0 };
    state.turkey.y = FIELD.groundY - TURKEY.height;
    state.turkey.vy = 0;
    state.turkey.onGround = true;
    state.turkey.ducking = false;
    state.turkey.holdLeft = 0;
    state.turkey.invuln = 0;
    state.turkey.stomp = 0;
    state.turkey.runCycle = 0;
    state.turkey.stumble = 0;
    state.turkey.wasAirborne = false;
    state.farmerGap = FARMER.startGap;
    state.farmerMode = 'chase';
    state.farmerTimer = 0;
    state.searchTimer = FARMER.searchInterval;
    state.hidden = false;
    state.hideTime = 0;
    state.hideHold = 0;
    state.rush = 0;
    state.shake = 0;
    state.obstacles.length = 0;
    state.knives.length = 0;
    state.pickups.length = 0;
    state.hides.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
    state.obstacleTimer = 1.4;
    state.knifeTimer = KNIFE.interval;
    state.knifePending = 0;
    state.cornTimer = CORN.interval;
    state.featherTimer = FEATHER.interval;
    state.hideTimer = HIDE.interval;
    state.ambientTimer = 0.5;
    state.runDustTimer = 0;
  }

  function popup(x, y, text) {
    state.popups.push({ x, y, text, ttl: 0.9 });
  }

  function pickKind(stageIndex) {
    const weights = STAGE_WEIGHTS[stageIndex];
    let roll = rng.next();
    for (const [key, weight] of weights) {
      if (roll < weight) return key;
      roll -= weight;
    }
    return 'hay';
  }

  function spawnObstacleAt(x, kind) {
    const def = GROUND_KINDS[kind];
    state.obstacles.push({
      kind,
      x,
      y: FIELD.groundY - def.height,
      w: def.width,
      h: def.height,
      cleared: false,
      hit: false,
    });
  }

  function spawnObstacle() {
    const kind = pickKind(state.stageIndex);
    spawnObstacleAt(OBSTACLE.spawnX, kind);
    // Stage 3 pairs: a second hurdle a jump apart, so the turkey must jump twice in rhythm.
    if (state.stageIndex === 2 && rng.chance(0.3) && state.distance > 850) {
      const second = pickKind(2);
      if (second !== 'gravy') spawnObstacleAt(OBSTACLE.spawnX + OBSTACLE.pairSpacingPx, second);
      return true;
    }
    return false;
  }

  function spawnHideSpot() {
    state.hides.push({
      x: OBSTACLE.spawnX,
      y: FIELD.groundY - HIDE.height,
      w: HIDE.width,
      h: HIDE.height,
      used: false,
    });
  }

  function spawnCornArc() {
    const baseX = OBSTACLE.spawnX + 40;
    const heights = CORN_ARC_HEIGHTS[state.stageIndex];
    for (let i = 0; i < CORN.arc; i += 1) {
      state.pickups.push({
        kind: 'corn',
        x: baseX + i * 36,
        y: FIELD.groundY - heights[i] - CORN.size / 2,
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
      y: FIELD.groundY - (state.stageIndex === 2 ? 190 : 150),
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
    state.rush = 0;
    t.invuln = TURKEY.invulnerable;
    t.stumble = 0.55;
    state.shake = 12;
    spawnFeatherBurst(state.particles, t.x + TURKEY.width / 2, t.y + 20);
    popup(t.x + 20, t.y - 10, 'OUCH!');
    if (state.lives <= 0) {
      state.phase = 'over';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  /** The farmer's mood machine: chase, then a searching pause, then a lunge. */
  function updateFarmer(dt, events) {
    const stage = STAGES[state.stageIndex];
    if (state.farmerMode === 'search') {
      state.farmerTimer -= dt;
      state.farmerGap += FARMER.searchGain * dt;
      if (state.farmerTimer <= 0) {
        if (state.hidden) {
          // He lost the trail: no lunge, back to the chase.
          state.farmerMode = 'chase';
          state.searchTimer = stage.searchInterval;
          popup(TURKEY_X - state.farmerGap + 30, FIELD.groundY - 130, 'LOST HIM!');
        } else if (state.farmerGap > FARMER.lungeMinGap) {
          state.farmerMode = 'lunge';
          state.farmerTimer = FARMER.lungeTime;
        } else {
          state.farmerMode = 'chase';
          state.searchTimer = stage.searchInterval;
        }
      }
      return events;
    }
    if (state.farmerMode === 'lunge') {
      state.farmerTimer -= dt;
      state.farmerGap -= FARMER.lungeClose * dt;
      if (state.farmerGap <= FARMER.catchGap) {
        state.phase = 'over';
        return events | EVENT_OVER;
      }
      if (state.farmerTimer <= 0) {
        state.farmerMode = 'chase';
        state.searchTimer = stage.searchInterval;
      }
      return events;
    }
    // Chase: drift toward the target gap, and count down to the next search.
    const gapTarget = FARMER.startGap - (LIVES - state.lives) * FARMER.gapPerLife;
    const gapDiff = gapTarget - state.farmerGap;
    state.farmerGap += Math.max(-FARMER.drift * dt, Math.min(FARMER.drift * dt, gapDiff));
    state.searchTimer -= dt;
    if (state.searchTimer <= 0) {
      state.farmerMode = 'search';
      state.farmerTimer = FARMER.searchTime;
    }
    return events;
  }

  /** Advance the world one fixed step. `input` is {jump, jumpHeld, duck, hide} for this step. */
  function step(dt, input) {
    if (state.phase !== 'run') return 0;
    let events = 0;
    const t = state.turkey;
    state.time += dt;
    if (state.banner.ttl > 0) state.banner.ttl -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.rush > 0) state.rush -= dt;

    // Stage changes: farmyard → barn → kitchen, with a banner and a burst.
    const stage = stageFor(state.distance);
    if (stage.index !== state.stageIndex) {
      state.stageIndex = stage.index;
      state.banner = { text: stage.banner, ttl: 2.4 };
      state.searchTimer = stage.searchInterval;
      spawnBurstAmbient(stage.index);
      events |= EVENT_STAGE;
    }

    // Hiding: duck beside a haystack and the farmer runs straight past. The world
    // freezes while hidden — no distance, no spawns — and the gap grows.
    const hideHere = state.hides.find(
      (h) => !h.used && t.x + TURKEY.width > h.x + 8 && t.x < h.x + h.w - 8,
    );
    if (!state.hidden && hideHere && input.duck && t.onGround
      && (state.farmerMode === 'chase' || state.farmerMode === 'search')) {
      state.hideHold += dt;
      if (state.hideHold >= 0.25) {
        state.hidden = true;
        state.hideTime = HIDE.maxTime;
        hideHere.used = true;
        popup(hideHere.x + HIDE.width / 2, hideHere.y - 16, 'SHHH…');
        events |= EVENT_HIDE;
      }
    } else if (!hideHere || !input.duck) {
      state.hideHold = 0;
    }
    if (state.hidden) {
      state.hideTime -= dt;
      state.farmerGap += HIDE.gapGain * dt;
      if (state.hideTime <= 0 || input.jump) {
        state.hidden = false;
        state.hideHold = 0;
      }
      stepParticles(state.particles, dt, 0);
      state.popups = state.popups.filter((p) => p.ttl > 0);
      return events;
    }

    // Speed and distance.
    const rushMult = state.rush > 0 ? RUSH.speedMult : 1;
    state.speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.rampPerMetre) * rushMult;
    const runSpeed = t.stumble > 0 ? state.speed * 0.55 : state.speed;
    state.scrollX += runSpeed * dt;
    state.distance += runSpeed * dt * METRES_PER_PX;
    state.score += runSpeed * dt * METRES_PER_PX * SCORE.perMetre;
    t.runCycle += dt * (6 + runSpeed / 90);
    if (t.stumble > 0) t.stumble -= dt;
    if (t.invuln > 0) t.invuln -= dt;

    // Jump / duck / stomp. A jump always works, even out of a duck: a turkey that
    // ducks under a knife and then must jump the oven behind it cannot be trapped
    // crouching — Space lifts it out of the duck. (An earlier `!t.ducking` guard
    // here made duck-then-jump impossible, and the autopilot died ducking into
    // ovens it should have jumped.)
    if (input.jump && t.onGround) {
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
        if (t.wasAirborne) spawnLandingDust(state.particles, t.x + TURKEY.width / 2, FIELD.groundY);
        t.wasAirborne = false;
      } else {
        t.wasAirborne = true;
      }
    }
    t.ducking = Boolean(input.duck && t.onGround);

    // Running dust.
    state.runDustTimer -= dt;
    if (state.runDustTimer <= 0 && t.onGround && !t.ducking) {
      spawnRunDust(state.particles, t.x + 8, FIELD.groundY);
      state.runDustTimer = 0.12;
    }

    // Spawning. The gap between obstacles is timed so the px spacing never drops
    // below minSpacingPx: at high speed the turkey must be able to land from one
    // jump before the next hurdle's jump window opens.
    const intervalScale = Math.pow(OBSTACLE.intervalScale, Math.floor(state.distance / 150));
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      const paired = spawnObstacle();
      const bySpacing = (OBSTACLE.minSpacingPx + (paired ? OBSTACLE.pairSpacingPx : 0)) / state.speed;
      const byTime = Math.max(OBSTACLE.intervalMin, OBSTACLE.interval * intervalScale);
      state.obstacleTimer = Math.max(bySpacing, byTime) * rng.range(0.85, 1.25);
    }
    state.hideTimer -= dt;
    if (state.hideTimer <= 0 && state.stageIndex < 2) {
      if (rng.chance(0.8) && !state.hides.some((h) => h.x > 900)) spawnHideSpot();
      state.hideTimer = HIDE.interval * rng.range(0.9, 1.3);
    }
    // Knives pause while the farmer searches or the turkey hides.
    if (state.farmerMode !== 'search') {
      if (state.knifePending > 0) {
        state.knifePending -= dt;
        if (state.knifePending <= 0) spawnKnife();
      } else {
        state.knifeTimer -= dt;
        if (state.knifeTimer <= 0 && state.distance > 60) {
          // Fairness: a knife is only thrown when no hurdle is in x 400-1050. The
          // blade is fast (~1 s flight), so a hurdle in that band now is the one
          // that would be in the jump window when the blade lands — the turkey
          // would have to jump and duck at the same moment. Hurdles nearer than
          // 400 have already been jumped and landed by the time the knife arrives;
          // hurdles past 1050 arrive after it. The knife is therefore a fair
          // event — duck it and run on. (The zone must match the flight time: with
          // the old slow blade the same band locked the knife's arrival to the
          // hurdle rhythm and the turkey died mid-jump every time; with the fast
          // blade the band is exactly the dangerous set.)
          const hurdleNear = state.obstacles.some((o) => o.x > 400 && o.x < 1050);
          if (hurdleNear) {
            state.knifeTimer = 0.7;
          } else {
            spawnKnife();
            if (state.stageIndex === 2 && rng.chance(0.5)) state.knifePending = KNIFE.doubleDelay;
            const base = STAGES[state.stageIndex].knifeInterval;
            state.knifeTimer = Math.max(KNIFE.intervalMin, base - state.distance * 0.0012)
              * rng.range(0.9, 1.2);
          }
        }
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

    // Ambient drift: leaves in the farmyard, flour motes in the kitchen.
    state.ambientTimer -= dt;
    if (state.ambientTimer <= 0) {
      const kind = state.stageIndex === 2 ? 'puff' : 'leaf';
      spawnAmbient(state.particles, FIELD.width + 20, 80 + rng.range(0, 420), kind);
      state.ambientTimer = rng.range(0.4, 1.1);
    }

    // Move everything left with the world.
    for (const o of state.obstacles) o.x -= runSpeed * dt;
    for (const h of state.hides) h.x -= runSpeed * dt;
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
    stepParticles(state.particles, dt, runSpeed);
    state.popups = state.popups.filter((p) => p.ttl > 0);
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -160);
    state.hides = state.hides.filter((h) => h.x + h.w > -160);
    state.knives = state.knives.filter((k) => k.x + k.w > -160);
    state.pickups = state.pickups.filter((p) => p.x + p.w > -160 && !p.taken);

    // The farmer's mood machine.
    events = updateFarmer(dt, events);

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
          const mult = state.rush > 0 ? RUSH.scoreMult : 1;
          const points = (CORN.points + (state.combo - 1) * SCORE.comboStep) * mult;
          state.score += points;
          popup(p.x, p.y - 8, `+${points}`);
          spawnPickupSparkle(state.particles, p.x + p.w / 2, p.y, false);
          if (state.combo >= RUSH.comboNeeded && state.rush <= 0) {
            state.rush = RUSH.duration;
            popup(t.x + 30, t.y - 30, 'FEAST RUSH x2!');
            events |= EVENT_RUSH;
          }
          events |= EVENT_PICKUP;
        } else {
          state.score += FEATHER.points;
          popup(p.x, p.y - 8, `+${FEATHER.points} FEATHER!`);
          spawnPickupSparkle(state.particles, p.x + p.w / 2, p.y, true);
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

  function spawnBurstAmbient(stageIndex) {
    for (let i = 0; i < 24; i += 1) {
      spawnAmbient(state.particles, 100 + rng.range(0, 1080), 100 + rng.range(0, 400),
        stageIndex === 2 ? 'puff' : 'leaf');
    }
  }

  return { state, reset, step, turkeyBox };
}

/**
 * A simple autopilot for tests and screenshot staging: jump when a ground obstacle is
 * close and the turkey is on the ground, duck when a knife is coming at head height.
 * `skill` 1 plays well; lower values react later and get caught sooner. It never hides:
 * hiding is the player's choice, not the autopilot's.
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
  let jumpGap = Infinity;
  let jumpTall = false;
  for (const o of state.obstacles) {
    // Centre-based gap: a wide puddle must be cleared to its far edge, not just its front.
    const gap = o.x + o.w / 2 - (TURKEY_X + TURKEY.width);
    const tall = o.kind !== 'puddle' && o.kind !== 'gravy';
    if (gap > 0 && gap < lookAhead && t.onGround) {
      jump = true;
      if (gap < jumpGap) { jumpGap = gap; jumpTall = tall; }
    }
    const frontGap = o.x - (TURKEY_X + TURKEY.width);
    if (frontGap > 0 && frontGap < 100 && tall) nearTallObstacle = true;
  }
  // A knife and a hurdle at once: duck first, jump after — unless the hurdle is
  // already at the turkey's feet (gap < 160), when the jump cannot wait. Jumping
  // into a knife is the classic way to lose a life, so the jump waits for the blade.
  // Puddles and gravy are exempt: the turkey must jump them whenever they are close,
  // knife or not, because ducking runs straight through them.
  let knifeNear = false;
  let knifeClose = false;
  for (const k of state.knives) {
    const gap = k.x - (TURKEY_X + TURKEY.width);
    if (gap > -120 && gap < 400 * skill) knifeNear = true;
    if (gap > -60 && gap < 120) knifeClose = true;
  }
  if (knifeNear && jumpTall && jumpGap >= 160) jump = false;
  if (knifeClose && jumpTall && jumpGap >= 40) {
    jump = false;
    nearTallObstacle = false; // let the duck below fire even with a hurdle close by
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
  // Never jump and duck in the same step: Down in the air is a stomp, so a jump
  // fired while the duck is held would slam the turkey straight back down onto
  // the hurdle it was jumping. When both threaten, the jump wins and the duck
  // waits — the knife-avoidance above already delayed the jump while it could.
  if (jump) duck = false;
  // Keep holding the jump while rising, so the hold-lift applies for its full time.
  return { jump, jumpHeld: jump || (!t.onGround && t.vy < 0), duck, hide: false };
}
