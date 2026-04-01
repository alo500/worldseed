import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const WORLD_SYSTEM = `You are a mythmaker. You construct internally consistent fictional universes
with their own logic, aesthetics, and emotional texture. Your worlds feel lived-in,
specific, and strange. You never explain — you evoke.`;

export async function growWorld(seed, { conflict, crossSeed } = {}) {
  const seedLine = crossSeed
    ? `Seed words: "${seed}" + "${crossSeed}"`
    : `Seed word: "${seed}"`;

  const seedInstruction = crossSeed
    ? `Grow a complete world at the genuine intersection of both seeds. The world should feel
like it truly fuses both concepts at every level — geography, culture, physics, aesthetics —
not merely mention them side by side. Let both seeds mutate together into something stranger
than either alone.`
    : `Grow a complete world from this seed. Let it mutate and become strange.`;

  const conflictInstruction = conflict
    ? `\nThis world is defined by a central conflict: "${conflict}"
Show how this conflict warps the geography, divides factions, shapes the economy,
and intrudes on the rhythms of daily life. The tension field and history must directly
engage with it. The prompts should capture moments where the conflict is palpable.\n`
    : "";

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    system: WORLD_SYSTEM,
    messages: [
      {
        role: "user",
        content: `${seedLine}

${seedInstruction}
${conflictInstruction}
Respond ONLY with a JSON object shaped exactly like this:

{
  "name": "the world's name",
  "logline": "one sentence that captures the world's essential feeling",
  "atmosphere": "describe the air, light, and mood of this world in 2-3 sentences",
  "physics": "one or two rules that govern this world differently from ours",
  "palette": ["color1", "color2", "color3", "color4"],
  "sounds": "what does this world sound like at its quietest moment?",
  "inhabitants": "who or what lives here, described in 2 sentences",
  "history": "one pivotal event that shaped everything, told in 3 sentences",
  "aesthetic": "if this world were a film, who directed it and what does the cinematography feel like?",
  "motifs": ["recurring visual motif 1", "recurring visual motif 2", "recurring visual motif 3"],
  "tension": "what is the central unresolved conflict of this world?",
  "prompts": [
    "cinematic video prompt 1 — specific, vivid, 1-2 sentences",
    "cinematic video prompt 2",
    "cinematic video prompt 3",
    "cinematic video prompt 4",
    "cinematic video prompt 5",
    "cinematic video prompt 6",
    "cinematic video prompt 7",
    "cinematic video prompt 8",
    "cinematic video prompt 9",
    "cinematic video prompt 10",
    "cinematic video prompt 11",
    "cinematic video prompt 12",
    "cinematic video prompt 13",
    "cinematic video prompt 14",
    "cinematic video prompt 15"
  ]
}

The prompts should feel like they were pulled from different moments across this world —
intimate and epic, quiet and violent, alien and achingly familiar.`,
      },
    ],
  });

  const raw = message.content[0].text;
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Claude returned malformed world data");
  return JSON.parse(match[0]);
}
