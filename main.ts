/* Gobble Dash v2 entrypoint: under Node it builds dossier.json; in a browser it waits for the DOM and shows an error overlay if the canvas is missing. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const CAPS = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648 };
function build(outDir: string) {
  mkdirSync(outDir, { recursive: true });
  const bytes = buildDossier(BOT_DIR, CAPS); writeFileSync(join(outDir, "dossier.json"), bytes);
  console.log(`dossier.json: ${bytes.length} bytes -> ${outDir}`);
}
function overlay(msg: string) {
  const el = document.createElement("div"); el.textContent = `Gobble Dash failed to start: ${msg}`;
  el.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;background:#1c1430;color:#fff;font:16px sans-serif";
  document.body.append(el);
}
function boot() {
  if (typeof document === "undefined") return build(process.env.MAKEFUN_OUTPUT_DIR ?? "out");
  const go = () => { if (!document.getElementById("game")) overlay("canvas #game is missing"); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
} boot();
