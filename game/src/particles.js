// The particle system: dust, feathers, sparks, leaves and flour. Pure logic — the
// world spawns particles, the renderer draws them. A particle is {x, y, vx, vy,
// ttl, max, size, color, kind, gravity, spin}: kind dust | feather | spark | leaf | puff.
export function createParticles() {
  return [];
}

export function spawnBurst(particles, x, y, count, opts) {
  const { kind, colors, speed = 160, up = 120, size = 5, ttl = 0.7, gravity = 500 } = opts;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const power = speed * (0.4 + Math.random() * 0.6);
    particles.push({
      x, y,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power - up,
      ttl: ttl * (0.7 + Math.random() * 0.6),
      max: ttl,
      size: size * (0.7 + Math.random() * 0.6),
      color: colors[Math.floor(Math.random() * colors.length)],
      kind,
      gravity,
      spin: (Math.random() - 0.5) * 10,
      rot: Math.random() * Math.PI * 2,
    });
  }
}

/** Dust kicked up by the turkey's feet while it runs. */
export function spawnRunDust(particles, x, y) {
  particles.push({
    x: x + (Math.random() - 0.5) * 20, y: y - 2,
    vx: -40 - Math.random() * 60, vy: -20 - Math.random() * 40,
    ttl: 0.45, max: 0.45, size: 4 + Math.random() * 4,
    color: 'rgba(200, 170, 120, 0.55)', kind: 'dust', gravity: -60,
    spin: 0, rot: 0,
  });
}

/** A feather burst when the turkey stumbles. */
export function spawnFeatherBurst(particles, x, y) {
  spawnBurst(particles, x, y, 14, {
    kind: 'feather', colors: ['#8a5a28', '#c98a3d', '#f2e3c2', '#ffffff'],
    speed: 200, up: 180, size: 7, ttl: 1.1, gravity: 260,
  });
}

/** Sparkles when corn or a golden feather is collected. */
export function spawnPickupSparkle(particles, x, y, golden) {
  spawnBurst(particles, x, y, golden ? 12 : 6, {
    kind: 'spark', colors: golden ? ['#ffd94a', '#fff3b0', '#ffffff'] : ['#ffe27a', '#f2c230'],
    speed: 120, up: 90, size: 4, ttl: 0.55, gravity: 120,
  });
}

/** A landing thump: a ring of dust. */
export function spawnLandingDust(particles, x, y) {
  spawnBurst(particles, x, y, 8, {
    kind: 'dust', colors: ['rgba(200, 170, 120, 0.6)', 'rgba(180, 150, 100, 0.5)'],
    speed: 130, up: 30, size: 5, ttl: 0.5, gravity: 200,
  });
}

/** Ambient drift: leaves in the farmyard, flour motes in the kitchen. */
export function spawnAmbient(particles, x, y, kind) {
  particles.push({
    x, y,
    vx: -30 - Math.random() * 40, vy: 12 + Math.random() * 24,
    ttl: 2.2, max: 2.2, size: 5 + Math.random() * 4,
    color: kind === 'leaf' ? '#c98a3d' : 'rgba(255, 244, 220, 0.8)',
    kind, gravity: 8, spin: (Math.random() - 0.5) * 4, rot: Math.random() * Math.PI * 2,
  });
}

/** Advance every particle one step; dead ones drop out. */
export function stepParticles(particles, dt, scrollSpeed) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.ttl -= dt;
    if (p.ttl <= 0 || p.x < -80) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += (p.vx - scrollSpeed * 0.6) * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
  }
}
