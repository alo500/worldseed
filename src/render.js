// Terminal rendering — pure ANSI, no dependencies

const R = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const ITALIC = "\x1b[3m";

const VIOLET = "\x1b[38;5;135m";
const GOLD = "\x1b[38;5;220m";
const TEAL = "\x1b[38;5;80m";
const ROSE = "\x1b[38;5;211m";
const SMOKE = "\x1b[38;5;245m";
const WHITE = "\x1b[38;5;255m";

function line(char = "─", width = 60, color = SMOKE) {
  return `${color}${char.repeat(width)}${R}`;
}

function label(text) {
  return `${VIOLET}${BOLD}${text.toUpperCase()}${R}`;
}

function body(text) {
  return `${WHITE}${text}${R}`;
}

function tag(text) {
  return `${DIM}${SMOKE}${text}${R}`;
}

export function renderWorld(world, seed, { conflict, crossSeed } = {}) {
  const lines = [];

  lines.push("");
  lines.push(line("═"));
  lines.push("");

  if (crossSeed) {
    lines.push(`  ${GOLD}${BOLD}worldseed${R}  ${SMOKE}·  seed: "${seed}" + "${crossSeed}"${R}`);
  } else {
    lines.push(`  ${GOLD}${BOLD}worldseed${R}  ${SMOKE}·  seed: "${seed}"${R}`);
  }

  if (conflict) {
    lines.push(`  ${SMOKE}·  conflict: ${ITALIC}"${conflict}"${R}`);
  }

  lines.push("");
  lines.push(`  ${WHITE}${BOLD}${world.name.toUpperCase()}${R}`);
  lines.push(`  ${ITALIC}${SMOKE}${world.logline}${R}`);
  lines.push("");
  lines.push(line("─"));
  lines.push("");

  lines.push(`  ${label("atmosphere")}`);
  lines.push(`  ${body(wrap(world.atmosphere, 56, "  "))}`);
  lines.push("");

  lines.push(`  ${label("physics")}`);
  lines.push(`  ${body(wrap(world.physics, 56, "  "))}`);
  lines.push("");

  lines.push(`  ${label("palette")}`);
  lines.push(`  ${world.palette.map((c) => `${ROSE}${c}${R}`).join(`  ${SMOKE}·${R}  `)}`);
  lines.push("");

  lines.push(`  ${label("sound")}`);
  lines.push(`  ${ITALIC}${SMOKE}"${world.sounds}"${R}`);
  lines.push("");

  lines.push(`  ${label("inhabitants")}`);
  lines.push(`  ${body(wrap(world.inhabitants, 56, "  "))}`);
  lines.push("");

  lines.push(`  ${label("history")}`);
  lines.push(`  ${body(wrap(world.history, 56, "  "))}`);
  lines.push("");

  lines.push(`  ${label("aesthetic")}`);
  lines.push(`  ${body(wrap(world.aesthetic, 56, "  "))}`);
  lines.push("");

  lines.push(`  ${label("motifs")}`);
  for (const m of world.motifs) {
    lines.push(`  ${SMOKE}·${R}  ${body(m)}`);
  }
  lines.push("");

  lines.push(`  ${label("tension")}`);
  lines.push(`  ${body(wrap(world.tension, 56, "  "))}`);
  lines.push("");

  lines.push(line("─"));
  lines.push("");
  lines.push(`  ${TEAL}${BOLD}CINEMATIC PROMPTS  ${DIM}(${world.prompts.length} scenes)${R}`);
  lines.push("");

  world.prompts.forEach((p, i) => {
    const num = String(i + 1).padStart(2, "0");
    lines.push(`  ${SMOKE}${num}${R}  ${WHITE}${wrap(p, 54, "      ")}${R}`);
    lines.push("");
  });

  lines.push(line("═"));
  lines.push("");

  return lines.join("\n");
}

// Word wrap with indent for subsequent lines
function wrap(text, width, indent = "") {
  const words = text.split(" ");
  const result = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length > width) {
      result.push(current.trim());
      current = indent + word;
    } else {
      current = (current + " " + word).trim();
    }
  }
  if (current.trim()) result.push(current.trim());
  return result.join("\n" + indent);
}
