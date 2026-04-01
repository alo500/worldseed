#!/usr/bin/env node
import { writeFileSync, readFileSync, mkdirSync, readdirSync } from "fs";
import { join, dirname, basename } from "path";
import { fileURLToPath } from "url";
import { growWorld } from "./world.js";
import { renderWorld } from "./render.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORLDS_DIR = join(__dirname, "..", "worlds");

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

// ─── Arg parser ───────────────────────────────────────────
function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = { seed: null, conflict: null, crossSeed: null, load: null, list: false, help: false };
  const positional = [];

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") {
      opts.help = true;
    } else if (a === "--list") {
      opts.list = true;
    } else if ((a === "--conflict" || a === "-c") && args[i + 1]) {
      opts.conflict = args[++i];
    } else if ((a === "--cross" || a === "-x") && args[i + 1]) {
      opts.crossSeed = args[++i];
    } else if ((a === "--load" || a === "-l") && args[i + 1]) {
      opts.load = args[++i];
    } else if (!a.startsWith("--") && !a.startsWith("-")) {
      positional.push(a);
    }
  }

  opts.seed = positional.join(" ").trim() || null;
  return opts;
}

// ─── Help ─────────────────────────────────────────────────
function printHelp() {
  const G = "\x1b[38;5;220m\x1b[1m";
  const V = "\x1b[38;5;135m\x1b[1m";
  const S = "\x1b[38;5;245m";
  const R = "\x1b[0m";
  console.log(`
  ${G}worldseed${R}  ${S}— grow entire fictional universes from a single word${R}

  ${V}USAGE${R}
    worldseed [seed]                     generate a world from a seed
    worldseed seed1 --cross seed2        fuse two seeds into one world
    worldseed [seed] --conflict "..."    shape the world around a conflict
    worldseed --load <filename>          display a previously saved world
    worldseed --list                     list all saved worlds

  ${V}FLAGS${R}
    --conflict, -c  <description>   central conflict that shapes the world
                                    e.g. --conflict "war over the last freshwater source"
    --cross,    -x  <seed2>         fuse a second seed into the world
                                    e.g. --cross "deep ocean"
    --load,     -l  <filename>      load and display a saved world JSON
    --list                          list saved worlds with seeds and dates
    --help,     -h                  show this help

  ${V}EXAMPLES${R}
    worldseed coral
    worldseed "glass cathedral" --conflict "the saints are waking up angry"
    worldseed rust --cross "second sun"
    worldseed --list
    worldseed --load coral-1234567890.json
`);
}

// ─── List saved worlds ────────────────────────────────────
function listWorlds() {
  mkdirSync(WORLDS_DIR, { recursive: true });
  const files = readdirSync(WORLDS_DIR).filter((f) => f.endsWith(".json")).sort().reverse();

  if (files.length === 0) {
    console.log("\n  \x1b[38;5;245mNo saved worlds yet.\x1b[0m\n");
    return;
  }

  const V = "\x1b[38;5;135m\x1b[1m";
  const S = "\x1b[38;5;245m";
  const W = "\x1b[38;5;255m";
  const R = "\x1b[0m";

  console.log(`\n  ${V}SAVED WORLDS${R}  ${S}(${files.length})${R}\n`);

  for (const file of files) {
    try {
      const data = JSON.parse(readFileSync(join(WORLDS_DIR, file), "utf8"));
      const date = data.generatedAt ? new Date(data.generatedAt).toLocaleDateString() : "unknown";
      const seedDisplay = data.crossSeed
        ? `"${data.seed}" + "${data.crossSeed}"`
        : `"${data.seed}"`;
      const conflictNote = data.conflict ? `  ${S}· conflict: "${data.conflict}"${R}` : "";
      console.log(`  ${S}·${R}  ${W}${file}${R}`);
      console.log(`     ${S}seed: ${seedDisplay}  ·  ${date}${R}${conflictNote}`);
      console.log("");
    } catch {
      console.log(`  ${S}·  ${file}  (unreadable)${R}\n`);
    }
  }
}

// ─── Load a saved world ───────────────────────────────────
function loadWorld(filename) {
  mkdirSync(WORLDS_DIR, { recursive: true });

  // Accept bare filename or full path
  const filePath = filename.includes("/")
    ? filename
    : join(WORLDS_DIR, basename(filename));

  let data;
  try {
    data = JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    console.error(`\n  \x1b[31mError:\x1b[0m Could not load "${filename}"\n`);
    process.exit(1);
  }

  const { seed, conflict, crossSeed, ...world } = data;
  // Strip metadata keys that are not world fields
  delete world.generatedAt;

  console.log(renderWorld(world, seed, { conflict, crossSeed }));
  console.log(`  \x1b[2m\x1b[38;5;245mloaded from worlds/${basename(filePath)}\x1b[0m\n`);
}

// ─── Save a world ─────────────────────────────────────────
function saveWorld(world, seed, { conflict, crossSeed } = {}) {
  mkdirSync(WORLDS_DIR, { recursive: true });

  const slug = seed.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  const timestamp = Date.now();
  const filename = `${slug}-${timestamp}.json`;
  const outPath = join(WORLDS_DIR, filename);

  writeFileSync(
    outPath,
    JSON.stringify(
      {
        seed,
        ...(conflict ? { conflict } : {}),
        ...(crossSeed ? { crossSeed } : {}),
        generatedAt: new Date().toISOString(),
        ...world,
      },
      null,
      2
    )
  );

  return filename;
}

// ─── Main ─────────────────────────────────────────────────
async function main() {
  const opts = parseArgs(process.argv);

  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.list) {
    listWorlds();
    return;
  }

  if (opts.load) {
    loadWorld(opts.load);
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("\n  \x1b[31mError:\x1b[0m ANTHROPIC_API_KEY not set.\n");
    process.exit(1);
  }

  const seed = opts.seed || randomSeed();
  const { conflict, crossSeed } = opts;

  const spinnerLabel = crossSeed
    ? `growing world from seeds: "${seed}" + "${crossSeed}" ...`
    : `growing world from seed: "${seed}" ...`;

  const stop = spinner(spinnerLabel);

  let world;
  try {
    world = await growWorld(seed, { conflict, crossSeed });
  } catch (err) {
    stop();
    console.error(`\n  \x1b[31mFailed:\x1b[0m ${err.message}\n`);
    process.exit(1);
  }

  stop();

  // Render to terminal
  console.log(renderWorld(world, seed, { conflict, crossSeed }));

  // Save to worlds/
  const filename = saveWorld(world, seed, { conflict, crossSeed });
  console.log(`  \x1b[2m\x1b[38;5;245mSaved to worlds/${filename}\x1b[0m\n`);
}

main();
