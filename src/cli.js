#!/usr/bin/env node
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { growWorld } from "./world.js";
import { renderWorld } from "./render.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Spinner ──────────────────────────────────────────────
function spinner(text) {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let i = 0;
  const id = setInterval(() => {
    process.stdout.write(`\r\x1b[38;5;135m${frames[i++ % frames.length]}\x1b[0m  ${text}`);
  }, 80);
  return () => {
    clearInterval(id);
    process.stdout.write("\r\x1b[2K");
  };
}

// ─── Random seeds for when the user gives nothing ─────────
const RANDOM_SEEDS = [
  "rust", "deep ocean", "forgotten empire", "glass cathedral",
  "slow collapse", "salt flat", "second sun", "hollow mountain",
  "paper city", "tide that never returns", "amber", "signal loss",
  "the last translation", "bone white", "overgrown arcade",
];

function randomSeed() {
  return RANDOM_SEEDS[Math.floor(Math.random() * RANDOM_SEEDS.length)];
}

// ─── Main ─────────────────────────────────────────────────
async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("\n  \x1b[31mError:\x1b[0m ANTHROPIC_API_KEY not set.\n");
    process.exit(1);
  }

  const seed = process.argv.slice(2).join(" ").trim() || randomSeed();

  const stop = spinner(`growing world from seed: "${seed}" ...`);

  let world;
  try {
    world = await growWorld(seed);
  } catch (err) {
    stop();
    console.error(`\n  \x1b[31mFailed:\x1b[0m ${err.message}\n`);
    process.exit(1);
  }

  stop();

  // Render to terminal
  console.log(renderWorld(world, seed));

  // Save to worlds/
  const worldsDir = join(__dirname, "..", "worlds");
  mkdirSync(worldsDir, { recursive: true });

  const slug = seed.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  const timestamp = Date.now();
  const outPath = join(worldsDir, `${slug}-${timestamp}.json`);

  writeFileSync(
    outPath,
    JSON.stringify({ seed, generatedAt: new Date().toISOString(), ...world }, null, 2)
  );

  console.log(`  \x1b[2m\x1b[38;5;245mworld saved → ${outPath}\x1b[0m\n`);
}

main();
