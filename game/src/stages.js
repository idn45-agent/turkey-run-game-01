// The three stages of the escape: which stretch of the run the turkey is in, what it
// looks like, and what the farmer does there. Pure lookups — no DOM, no canvas.
import { ESCAPE_DISTANCE, STAGES } from './config.js';

/** The stage for a distance in metres (0 farmyard, 1 barn, 2 kitchen). */
export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

/** 0..1 progress inside the current stage. */
export function stageProgress(distance) {
  const stage = stageFor(distance);
  return Math.min(1, Math.max(0, (distance - stage.from) / (stage.to - stage.from)));
}

/** Overall progress of the escape, 0..1. */
export function escapeProgress(distance) {
  return Math.min(1, distance / ESCAPE_DISTANCE);
}

/** The palette the renderer blends between two stages at a boundary. */
export function blendedPalette(distance) {
  const stage = stageFor(distance);
  const next = STAGES[Math.min(stage.index + 1, STAGES.length - 1)];
  const blend = stage.index === next.index ? 0 : Math.max(0, (distance - (stage.to - 40)) / 40);
  const out = {};
  for (const key of Object.keys(stage.palette)) {
    out[key] = blend <= 0 ? stage.palette[key] : mixHex(stage.palette[key], next.palette[key], blend);
  }
  return { stage, palette: out };
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}
