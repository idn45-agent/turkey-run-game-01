// Gobble Dash v2 — all drawing: three stages (farmyard dusk, barn twilight, kitchen
// warmth), the turkey, the farmer and his moods, the ovens and knives, the corn, the
// particles, the HUD and every screen. Everything is drawn in code on one canvas;
// there are no image files. The playfield is the fixed 1280x720 logical area.
import { ESCAPE_DISTANCE, FIELD, HIDE, STAGES, TURKEY, TURKEY_X } from './config.js';
import { blendedPalette } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

export const START_BUTTON = { x: 490, y: 520, w: 300, h: 64 };
export const AGAIN_BUTTON = { x: 490, y: 540, w: 300, h: 64 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, state) {
  const { width, height, groundY } = FIELD;
  const { stage, palette: P } = blendedPalette(state.distance);
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, P.skyTop);
  sky.addColorStop(0.55, P.skyMid);
  sky.addColorStop(1, P.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY);

  // Low sun and a few drifting clouds (a warm window glow in the kitchen).
  ctx.fillStyle = P.sun;
  ellipse(ctx, 1060, 150, 58, 58);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
  ellipse(ctx, 1060, 150, 84, 84);
  ctx.fillStyle = 'rgba(255, 240, 220, 0.75)';
  const cloudX = (state.scrollX * 0.05) % 1500;
  for (const [cx, cy, s] of [[220 - cloudX, 90, 1], [700 - cloudX, 130, 0.7], [1150 - cloudX, 70, 0.9]]) {
    ellipse(ctx, cx, cy, 52 * s, 16 * s);
    ellipse(ctx, cx + 34 * s, cy + 6, 38 * s, 13 * s);
  }

  if (stage.index === 2) {
    drawKitchenBack(ctx, state, P, groundY);
  } else {
    drawFarmBack(ctx, state, P, groundY, stage.index);
  }

  // Ground.
  ctx.fillStyle = P.ground;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = P.groundTop;
  ctx.fillRect(0, groundY, width, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 12; i += 1) {
    const x = ((i * 173 - state.scrollX) % 1400 + 1400) % 1400 - 60;
    ellipse(ctx, x, groundY + 52 + (i % 3) * 18, 26, 5);
  }
  // Fence posts scrolling along the back of the field (a tiled counter edge in the kitchen).
  ctx.fillStyle = P.fenceWood;
  for (let i = 0; i < 10; i += 1) {
    const x = ((i * 150 - state.scrollX * 0.85) % 1500 + 1500) % 1500 - 40;
    ctx.fillRect(x, groundY - 44, 8, 44);
  }
  ctx.fillRect(0, groundY - 40, width, 6);
  ctx.fillRect(0, groundY - 22, width, 6);
}

function drawFarmBack(ctx, state, P, groundY, stageIndex) {
  const { width } = FIELD;
  // Far hills, the farmhouse and the barn, then nearer trees.
  ctx.fillStyle = P.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, groundY - 90 - Math.sin((x + state.scrollX * 0.12) * 0.006) * 46);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  if (stageIndex === 0) {
    drawFarmhouse(ctx, 180 - (state.scrollX * 0.2 % 2600), groundY);
    drawBarn(ctx, 980 - (state.scrollX * 0.2 % 2600), groundY);
  } else {
    // The barn, closer and darker, with hanging lanterns.
    drawBarn(ctx, 300 - (state.scrollX * 0.2 % 2600), groundY);
    drawBarn(ctx, 1050 - (state.scrollX * 0.2 % 2600), groundY);
    for (let i = 0; i < 4; i += 1) {
      const lx = ((i * 340 - state.scrollX * 0.35) % 1400 + 1400) % 1400 - 40;
      const flicker = 0.75 + Math.sin(state.time * 5 + i * 2) * 0.2;
      ctx.fillStyle = `rgba(255, 200, 90, ${flicker})`;
      ellipse(ctx, lx, groundY - 190, 12, 16);
      ctx.strokeStyle = '#3a2418';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, groundY - 230);
      ctx.lineTo(lx, groundY - 204);
      ctx.stroke();
    }
  }

  ctx.fillStyle = P.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, groundY - 34 - Math.sin((x + state.scrollX * 0.3) * 0.01) * 16);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  // Pine trees marching past, faster than the hills (hay bales in the barn).
  for (let i = 0; i < 7; i += 1) {
    const spacing = 220;
    const x = ((i * spacing - state.scrollX * 0.55) % (7 * spacing) + 7 * spacing) % (7 * spacing) - 60;
    if (stageIndex === 1) drawHayBaleBack(ctx, x, groundY);
    else drawPine(ctx, x, groundY, 0.8 + (i % 3) * 0.22);
  }

  // The forest gate at the end of the run: pines crowd in as the escape nears.
  const toEscape = Math.max(0, ESCAPE_DISTANCE - state.distance);
  if (toEscape < 260) {
    const alpha = Math.min(1, (260 - toEscape) / 120);
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 5; i += 1) drawPine(ctx, 1180 + i * 46 - toEscape * 2, groundY, 1.5);
    ctx.globalAlpha = 1;
  }
}

function drawKitchenBack(ctx, state, P, groundY) {
  const { width } = FIELD;
  // A long kitchen wall: warm windows, a shelf of plates, hanging pots.
  ctx.fillStyle = P.hillFar;
  ctx.fillRect(0, groundY - 260, width, 260);
  for (let i = 0; i < 3; i += 1) {
    const wx = ((i * 480 - state.scrollX * 0.15) % 1500 + 1500) % 1500 - 80;
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(wx, groundY - 230, 150, 130);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(wx + 10, groundY - 220, 130, 110);
    ctx.fillStyle = '#f0a850';
    ellipse(ctx, wx + 75, groundY - 165, 34, 34);
  }
  // Shelf with plates and jars.
  ctx.fillStyle = '#4a2e1a';
  ctx.fillRect(0, groundY - 150, width, 10);
  for (let i = 0; i < 8; i += 1) {
    const x = ((i * 190 - state.scrollX * 0.3) % 1600 + 1600) % 1600 - 60;
    ctx.fillStyle = i % 2 ? '#e8e0cc' : '#c94f38';
    ellipse(ctx, x, groundY - 168, 16, 18);
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(x + 24, groundY - 186, 18, 26);
  }
  // Hanging copper pots, swaying gently.
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 290 - state.scrollX * 0.45) % 1500 + 1500) % 1500 - 40;
    const sway = Math.sin(state.time * 1.5 + i) * 4;
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + sway, groundY - 260);
    ctx.lineTo(x + sway, groundY - 216);
    ctx.stroke();
    ctx.fillStyle = '#b45a2a';
    ellipse(ctx, x + sway, groundY - 196, 26, 20);
    ctx.fillStyle = '#8a3a1a';
    ellipse(ctx, x + sway, groundY - 196, 16, 12);
  }
}

function drawFarmhouse(ctx, x, groundY) {
  if (x < -260 || x > 1400) return;
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(x, groundY - 150, 180, 150);
  ctx.fillStyle = '#8a4a2e';
  ctx.beginPath();
  ctx.moveTo(x - 14, groundY - 148);
  ctx.lineTo(x + 90, groundY - 210);
  ctx.lineTo(x + 194, groundY - 148);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x + 24, groundY - 118, 34, 34);
  ctx.fillRect(x + 122, groundY - 118, 34, 34);
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(x + 76, groundY - 78, 30, 78);
}

function drawBarn(ctx, x, groundY) {
  if (x < -260 || x > 1400) return;
  ctx.fillStyle = '#a83c2a';
  ctx.fillRect(x, groundY - 130, 170, 130);
  ctx.fillStyle = '#7c2a1d';
  ctx.beginPath();
  ctx.moveTo(x, groundY - 130);
  ctx.lineTo(x + 85, groundY - 178);
  ctx.lineTo(x + 170, groundY - 130);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2e3c2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 55, groundY - 96);
  ctx.lineTo(x + 115, groundY - 96);
  ctx.moveTo(x + 85, groundY - 126);
  ctx.lineTo(x + 85, groundY - 66);
  ctx.stroke();
}

function drawHayBaleBack(ctx, x, groundY) {
  ctx.fillStyle = '#a8822e';
  roundRect(ctx, x - 30, groundY - 46, 60, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6b22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 22, groundY - 32);
  ctx.lineTo(x + 22, groundY - 34);
  ctx.moveTo(x - 22, groundY - 18);
  ctx.lineTo(x + 22, groundY - 20);
  ctx.stroke();
}

function drawPine(ctx, x, groundY, scale) {
  ctx.fillStyle = '#3f5a34';
  const h = 110 * scale;
  ctx.beginPath();
  ctx.moveTo(x, groundY - h);
  ctx.lineTo(x - 34 * scale, groundY - h * 0.45);
  ctx.lineTo(x - 16 * scale, groundY - h * 0.45);
  ctx.lineTo(x - 42 * scale, groundY);
  ctx.lineTo(x + 42 * scale, groundY);
  ctx.lineTo(x + 16 * scale, groundY - h * 0.45);
  ctx.lineTo(x + 34 * scale, groundY - h * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(x - 5 * scale, groundY - 12, 10 * scale, 12);
}

function drawTurkey(ctx, state) {
  const t = state.turkey;
  if (state.hidden) return; // tucked inside the haystack — only a few feathers show.
  const feetY = FIELD.groundY;
  const ducking = t.ducking;
  const squash = ducking ? 0.62 : 1;
  const cx = t.x + TURKEY.width / 2;
  const topY = t.y;
  const centreY = topY + TURKEY.height / 2;

  ctx.save();
  if (t.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (state.rush > 0) {
    ctx.fillStyle = 'rgba(255, 217, 74, 0.25)';
    ellipse(ctx, cx, centreY, 52, 44);
  }
  if (t.stumble > 0) {
    ctx.translate(cx, centreY);
    ctx.rotate(-0.25);
    ctx.translate(-cx, -centreY);
  }
  // Tail fan.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(cx - 26, centreY - 6);
    ctx.rotate(i * 0.32 - 0.5);
    ellipse(ctx, -16, 0, 22, 9);
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3d';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(cx - 26, centreY - 6);
    ctx.rotate(i * 0.32 - 0.5);
    ellipse(ctx, -14, 0, 15, 5);
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a28';
  ellipse(ctx, cx, centreY, 30, 26 * squash);
  ctx.fillStyle = '#a8703a';
  ellipse(ctx, cx + 4, centreY + 4, 22, 18 * squash);
  // Wing.
  ctx.fillStyle = '#6e4420';
  ctx.save();
  ctx.translate(cx - 2, centreY - 2);
  ctx.rotate(t.onGround ? Math.sin(t.runCycle * 2) * 0.25 : -0.9);
  ellipse(ctx, -6, 0, 18, 10);
  ctx.restore();
  // Neck and head.
  const headX = cx + 24;
  const headY = centreY - 26 * squash;
  ctx.fillStyle = '#8a5a28';
  ctx.fillRect(headX - 6, headY, 12, 26 * squash + 4);
  ctx.fillStyle = '#c98a3d';
  ellipse(ctx, headX + 2, headY - 2, 13, 12);
  // Beak, wattle, eye.
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(headX + 12, headY - 4);
  ctx.lineTo(headX + 26, headY + 1);
  ctx.lineTo(headX + 12, headY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23c2e';
  ellipse(ctx, headX + 8, headY + 10, 4, 7);
  ctx.fillStyle = '#1c1c1c';
  ellipse(ctx, headX + 6, headY - 5, 2.6, 2.6);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, headX + 7, headY - 6, 1, 1);
  // Legs: a running scissor, or tucked when flying.
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing = t.onGround ? Math.sin(t.runCycle * 2) * 10 : 8;
  ctx.beginPath();
  ctx.moveTo(cx - 8, centreY + 20 * squash);
  ctx.lineTo(cx - 8 + legSwing, feetY - (feetY - (t.y + TURKEY.height)) + 2);
  ctx.moveTo(cx + 8, centreY + 20 * squash);
  ctx.lineTo(cx + 8 - legSwing, feetY - (feetY - (t.y + TURKEY.height)) + 2);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, state) {
  const gap = state.farmerGap;
  const x = TURKEY_X - gap;
  if (x < -120) return;
  const feetY = FIELD.groundY;
  const searching = state.farmerMode === 'search';
  const lunging = state.farmerMode === 'lunge';
  const cycle = state.turkey.runCycle * 1.15;
  const bob = searching ? 0 : Math.abs(Math.sin(cycle)) * -4;
  const cx = x + 30;
  const topY = feetY - 108 + bob;
  ctx.save();
  // Legs.
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const swing = searching ? 0 : Math.sin(cycle) * 14;
  ctx.beginPath();
  ctx.moveTo(cx - 4, feetY - 46);
  ctx.lineTo(cx - 10 + swing, feetY);
  ctx.moveTo(cx + 6, feetY - 46);
  ctx.lineTo(cx + 12 - swing, feetY);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#3a4a6b';
  ctx.fillRect(cx - 16, feetY - 78, 34, 36);
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(cx - 16, feetY - 78, 34, 16);
  ctx.fillStyle = '#3a4a6b';
  ctx.fillRect(cx - 14, feetY - 96, 7, 20);
  ctx.fillRect(cx + 9, feetY - 96, 7, 20);
  // Shirt sleeves and arms: reaching forward, or shading the eyes while searching.
  ctx.strokeStyle = '#c94f38';
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(cx + 10, feetY - 88);
    ctx.lineTo(cx + 24, feetY - 108);
  } else {
    ctx.moveTo(cx + 10, feetY - 88);
    ctx.lineTo(cx + 30, feetY - 66 + Math.sin(cycle * 2) * 3);
  }
  ctx.stroke();
  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, cx + 2, topY + 12, 13, 14);
  ctx.fillStyle = '#e8e0cc';
  ellipse(ctx, cx + 4, topY + 22, 9, 7);
  ctx.fillStyle = '#e8c53c';
  ctx.beginPath();
  ctx.moveTo(cx - 18, topY + 4);
  ctx.lineTo(cx + 22, topY + 4);
  ctx.lineTo(cx + 12, topY - 8);
  ctx.lineTo(cx - 8, topY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 6, topY - 16, 16, 10);
  // Angry eye and moustache.
  ctx.fillStyle = '#1c1c1c';
  ellipse(ctx, cx + 8, topY + 9, 2, 2);
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 2, topY + 6);
  ctx.lineTo(cx + 12, topY + 8);
  ctx.stroke();
  // Pitchfork in the reaching hand.
  if (!searching) {
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 30, feetY - 66);
    ctx.lineTo(cx + 44, feetY - 118);
    ctx.stroke();
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 3;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(cx + 44 + dx, feetY - 118);
      ctx.lineTo(cx + 44 + dx, feetY - 132);
      ctx.stroke();
    }
  }
  // Mood bubble: ? while searching, ! while lunging.
  if (searching || lunging) {
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, cx + 34, topY - 30, 16, 16);
    ctx.fillStyle = lunging ? '#d23c2e' : '#2b3a67';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lunging ? '!' : '?', cx + 34, topY - 29);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawObstacle(ctx, o, time) {
  if (o.kind === 'hay') {
    ctx.fillStyle = '#d8a93c';
    roundRect(ctx, o.x, o.y, o.w, o.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#b8862a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + 12 + i * 14);
      ctx.lineTo(o.x + o.w - 8, o.y + 10 + i * 14);
      ctx.stroke();
    }
  } else if (o.kind === 'fence') {
    ctx.fillStyle = '#6e4f2a';
    ctx.fillRect(o.x - 4, o.y, 10, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y, 10, o.h);
    ctx.fillRect(o.x - 10, o.y + 10, o.w + 20, 8);
    ctx.fillRect(o.x - 10, o.y + 36, o.w + 20, 8);
    ctx.fillRect(o.x - 10, o.y + 58, o.w + 20, 8);
  } else if (o.kind === 'pumpkin') {
    ctx.fillStyle = '#e8822a';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2 + 4, o.w / 2, o.h / 2);
    ctx.fillStyle = '#c96a1e';
    ellipse(ctx, o.x + o.w / 2 - 14, o.y + o.h / 2 + 4, 8, o.h / 2 - 4);
    ellipse(ctx, o.x + o.w / 2 + 14, o.y + o.h / 2 + 4, 8, o.h / 2 - 4);
    ctx.fillStyle = '#4a7a2e';
    ctx.fillRect(o.x + o.w / 2 - 3, o.y - 8, 6, 12);
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, o.x + o.w / 2 - 10, o.y + 18, 3, 4);
    ellipse(ctx, o.x + o.w / 2 + 10, o.y + 18, 3, 4);
  } else if (o.kind === 'wheelbarrow') {
    ctx.fillStyle = '#7a8a9a';
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + 18);
    ctx.lineTo(o.x + o.w, o.y + 18);
    ctx.lineTo(o.x + o.w - 12, o.y + o.h);
    ctx.lineTo(o.x + 12, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x + o.w - 6, o.y + 22);
    ctx.lineTo(o.x + o.w + 16, o.y + 6);
    ctx.stroke();
    ctx.fillStyle = '#3a3a42';
    ellipse(ctx, o.x + 18, o.y + o.h, 12, 12);
    ctx.fillStyle = '#d8a93c';
    ellipse(ctx, o.x + o.w / 2, o.y + 12, 16, 8);
  } else if (o.kind === 'oven') {
    ctx.fillStyle = '#3a3a42';
    roundRect(ctx, o.x, o.y, o.w, o.h, 8);
    ctx.fill();
    ctx.fillStyle = '#22222a';
    ctx.fillRect(o.x + o.w - 26, o.y - 26, 18, 28);
    // Glowing door and heat shimmer.
    const glow = 0.7 + Math.sin(time * 6) * 0.3;
    ctx.fillStyle = `rgba(255, 120, 30, ${glow})`;
    roundRect(ctx, o.x + 16, o.y + 34, o.w - 32, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#1c1c22';
    ctx.fillRect(o.x + 16, o.y + 34, o.w - 32, 8);
    ctx.fillStyle = '#c8c8d0';
    ctx.fillRect(o.x + o.w / 2 - 4, o.y + 12, 8, 8);
    // Smoke.
    ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
    const puff = (time * 30 + o.x) % 60;
    ellipse(ctx, o.x + o.w - 17, o.y - 30 - puff * 0.5, 8 + puff * 0.12, 6 + puff * 0.1);
  } else if (o.kind === 'pie') {
    ctx.fillStyle = '#c98a3d';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h - 8, o.w / 2, 12);
    ctx.fillStyle = '#e8b25a';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h - 12, o.w / 2 - 4, 10);
    ctx.strokeStyle = '#8a5a28';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 + i * 10, o.y + o.h - 20);
      ctx.lineTo(o.x + o.w / 2 + i * 10 + 5, o.y + o.h - 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#d23c2e';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h - 18, 6, 5);
  } else if (o.kind === 'potstack') {
    ctx.fillStyle = '#3a3a42';
    roundRect(ctx, o.x + 6, o.y + 62, o.w - 12, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#4a4a55';
    roundRect(ctx, o.x + 4, o.y + 32, o.w - 8, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#5a5a68';
    roundRect(ctx, o.x, o.y, o.w, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#c8c8d0';
    ctx.fillRect(o.x + 8, o.y + 10, o.w - 16, 4);
  } else if (o.kind === 'gravy') {
    ctx.fillStyle = '#6e3a1e';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2 + 2);
    ctx.fillStyle = '#8a4a28';
    ellipse(ctx, o.x + o.w / 2 - 16, o.y + o.h / 2, o.w / 4, o.h / 4);
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    ellipse(ctx, o.x + o.w / 2 + 20, o.y + o.h / 2 - 2, 14, 3);
  } else if (o.kind === 'puddle') {
    ctx.fillStyle = '#5a4632';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2 + 2);
    ctx.fillStyle = '#7a5f43';
    ellipse(ctx, o.x + o.w / 2 - 14, o.y + o.h / 2, o.w / 4, o.h / 4);
  }
}

function drawHideSpot(ctx, h, state) {
  // A big haystack to duck behind. When the turkey hides, it vanishes behind the
  // stack — only tail feathers poke out the top.
  ctx.fillStyle = '#d8a93c';
  roundRect(ctx, h.x, h.y, h.w, h.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#b8862a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(h.x + 10, h.y + 16 + i * 16);
    ctx.lineTo(h.x + h.w - 10, h.y + 14 + i * 16);
    ctx.stroke();
  }
  if (state.hidden) {
    ctx.fillStyle = '#7a4a21';
    for (const dx of [-8, 2, 12]) {
      ctx.save();
      ctx.translate(h.x + h.w / 2 + dx, h.y + 2);
      ctx.rotate(dx * 0.04);
      ellipse(ctx, 0, -6, 5, 10);
      ctx.restore();
    }
  } else if (!h.used) {
    const near = Math.abs(state.turkey.x - h.x) < 320;
    if (near) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('↓ HIDE', h.x + h.w / 2, h.y - 12);
      ctx.textAlign = 'left';
    }
  }
}

function drawKnife(ctx, k) {
  ctx.save();
  ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
  ctx.rotate(k.angle);
  ctx.fillStyle = '#d8dce2';
  ctx.beginPath();
  ctx.moveTo(-28, -6);
  ctx.lineTo(16, -7);
  ctx.lineTo(28, 0);
  ctx.lineTo(16, 7);
  ctx.lineTo(-28, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  roundRect(ctx, -30, -5, 14, 10, 3);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, p) {
  const bobY = Math.sin(p.bob) * 3;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ellipse(ctx, p.x + p.w / 2, p.y + p.h / 2 + bobY, 11, 13);
    ctx.fillStyle = '#d8a018';
    ellipse(ctx, p.x + p.w / 2 - 3, p.y + p.h / 2 + bobY, 4, 9);
    ctx.fillStyle = '#4a7a2e';
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2 - 8, p.y + p.h / 2 + 8 + bobY);
    ctx.lineTo(p.x + p.w / 2 + 8, p.y + p.h / 2 + 8 + bobY);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h / 2 + 16 + bobY);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2 + bobY);
    ctx.rotate(0.5);
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, 0, 0, 6, 14);
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, -2, -2, 3, 10);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, p.ttl / p.max);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'feather' || p.kind === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ellipse(ctx, 0, 0, p.size, p.size * 0.7);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFeatherIcon(ctx, x, y, scale, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  ctx.fillStyle = filled ? '#ffd94a' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best, muted) {
  const { width } = FIELD;
  ctx.fillStyle = 'rgba(20, 16, 32, 0.55)';
  roundRect(ctx, 16, 12, width - 32, 58, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 36, 42);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`DIST ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 300, 42);
  if (state.combo >= 2) {
    ctx.fillStyle = state.rush > 0 ? '#ff6b57' : '#ff9a3c';
    ctx.fillText(state.rush > 0 ? `FEAST RUSH x2! ${state.rush.toFixed(1)}s` : `COMBO x${state.combo}`, 580, 42);
  }

  // Progress bar: farmhouse to forest, with stage ticks. It starts past the combo
  // text so the two never overlap.
  const barX = 800;
  const barW = 200;
  const barY = 30;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  roundRect(ctx, barX, barY, Math.max(8, barW * progress), 12, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (const edge of [400, 800]) {
    ctx.fillRect(barX + (barW * edge) / ESCAPE_DISTANCE - 1, barY - 3, 2, 18);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FARM', barX - 34, barY + 7);
  ctx.fillText('FOREST', barX + barW + 42, barY + 7);
  ctx.fillStyle = '#ffd94a';
  ellipse(ctx, barX + barW * progress, barY + 6, 6, 6);
  ctx.textAlign = 'left';

  // Lives as feathers.
  for (let i = 0; i < 3; i += 1) drawFeatherIcon(ctx, 1080 + i * 26, 42, 1, i < state.lives);

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'MUTED (M)' : `BEST ${best}`, width - 36, 62);
  ctx.textAlign = 'left';

  // Stage name, bottom-left, so the run's place in the escape is always visible.
  ctx.fillStyle = 'rgba(20, 16, 32, 0.55)';
  roundRect(ctx, 16, FIELD.height - 44, 190, 30, 8);
  ctx.fill();
  ctx.fillStyle = STAGES[state.stageIndex].palette.accent;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`◆ ${STAGES[state.stageIndex].name}`, 28, FIELD.height - 28);
}

function drawBanner(ctx, state) {
  if (state.banner.ttl <= 0) return;
  const alpha = Math.min(1, state.banner.ttl);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 16, 32, 0.65)';
  const w = 760;
  roundRect(ctx, FIELD.width / 2 - w / 2, 96, w, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 30px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.banner.text, FIELD.width / 2, 129);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawPopups(ctx, state) {
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.min(1, p.ttl * 2);
    ctx.fillStyle = '#ffe27a';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawButton(ctx, rect, label) {
  ctx.fillStyle = '#e8a13c';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.stroke();
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 2);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(20, 14, 40, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('GOBBLE DASH', FIELD.width / 2, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', FIELD.width / 2, 195);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Giblet the turkey is on the menu tonight. Outrun the farmer', FIELD.width / 2, 248);
  ctx.fillText('from the farmyard, through the barn, to the kitchen — and reach the pine forest!', FIELD.width / 2, 276);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SPACE / CLICK — jump      DOWN — duck, slide & hide      P — pause      M — mute', FIELD.width / 2, 330);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('Corn +10  •  Golden feather +50  •  8 corn in a row = FEAST RUSH x2', FIELD.width / 2, 368);
  ctx.fillText('Duck beside a haystack to hide — the farmer runs right past!', FIELD.width / 2, 396);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('3 stumbles and you are dinner. The farmer searches, then lunges — hide or run!', FIELD.width / 2, 424);
  if (best > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 462);
  }
  ctx.textAlign = 'left';
  drawButton(ctx, START_BUTTON, 'START THE RUN');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '16px sans-serif';
  ctx.fillText('Tip: hold SPACE for a higher jump — and never trust a glowing oven.', FIELD.width / 2, 620);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, screen, best, isNewBest) {
  const escaped = screen === SCREEN_ESCAPED;
  ctx.fillStyle = escaped ? 'rgba(20, 60, 30, 0.55)' : 'rgba(40, 10, 10, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7ec850' : '#ff6b57';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px sans-serif';
  ctx.fillText(
    escaped
      ? 'Giblet vanishes into the pine forest. No turkey dinner tonight!'
      : 'The farmer grabs Giblet by the drumstick. Dinner is served… almost.',
    FIELD.width / 2, 228,
  );
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`SCORE ${Math.floor(state.score)}    DISTANCE ${Math.floor(state.distance)} m`, FIELD.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(`Corn eaten: ${state.corn}   •   Reached: ${STAGES[state.stageIndex].name}   •   Best ${best}`, FIELD.width / 2, 344);
  if (isNewBest) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('★ NEW BEST SCORE! ★', FIELD.width / 2, 392);
  }
  ctx.textAlign = 'left';
  drawButton(ctx, AGAIN_BUTTON, 'RUN AGAIN  (R)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press R or click the button to run again.', FIELD.width / 2, 640);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 14, 40, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 320);
  ctx.font = '24px sans-serif';
  ctx.fillText('Press P or Esc to keep running.', FIELD.width / 2, 372);
  ctx.textAlign = 'left';
}

function drawSpeedLines(ctx, state) {
  if (state.speed < 620 || state.phase !== 'run') return;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 6; i += 1) {
    const y = ((i * 137 + state.scrollX * 2.2) % 640) + 40;
    const len = 60 + (i % 3) * 40;
    ctx.fillRect(FIELD.width - 90 - (i % 2) * 60, y, len, 3);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen, best, options = {}) {
    const { muted = false, isNewBest = false } = options;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(ctx, state);
    for (const h of state.hides) drawHideSpot(ctx, h, state);
    for (const o of state.obstacles) drawObstacle(ctx, o, state.time);
    for (const p of state.pickups) drawPickup(ctx, p);
    for (const k of state.knives) drawKnife(ctx, k);
    if (screen !== SCREEN_TITLE) drawFarmer(ctx, state);
    drawTurkey(ctx, state);
    drawParticles(ctx, state);
    drawSpeedLines(ctx, state);
    ctx.restore();
    drawPopups(ctx, state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(ctx, state, best, muted);
      drawBanner(ctx, state);
    }
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
    if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) drawEnd(ctx, state, screen, best, isNewBest);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw };
}
