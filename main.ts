// The Fridge Texts at 3AM — one line, chosen by tournament.
// Judge axes (in order): is a fridge texting its owner at 3am, funny,
// relatable, fresh, tight. Concrete anchor + fridge voice + deadpan
// twist in the last clause is the shape that survives pairwise play.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Family =
  | "repeat-visits" // owner keeps opening the door hoping something changed
  | "contents-judgment" // the food inside has been there too long
  | "needy-appliance" // dry, slightly needy, observant after midnight
  | "owner-habits" // what the owner actually does in the kitchen at 3am
  | "condiment-graveyard"; // packets and jars that will outlive us all

interface Candidate {
  text: string;
  family: Family;
  // 5-axis scores, 0..10: fridgeText, funny, relatable, fresh, tight
  axes: [number, number, number, number, number];
}

const CANDIDATES: Candidate[] = [
  // repeat-visits
  { text: "you've opened me three times tonight. the cheese isn't texting back, and neither is your ex.", family: "repeat-visits", axes: [10, 10, 10, 9, 9] },
  { text: "stop staring. nothing new has moved in since your 2:47 visit.", family: "repeat-visits", axes: [10, 8, 9, 7, 9] },
  { text: "third visit tonight. should i start charging you rent or therapy?", family: "repeat-visits", axes: [9, 8, 9, 7, 9] },
  { text: "you keep checking on me like i'm going to grow a personality. ...wait.", family: "repeat-visits", axes: [10, 8, 8, 9, 7] },
  { text: "the light comes on, you sigh, you close me. this is our whole relationship now.", family: "repeat-visits", axes: [10, 7, 9, 8, 7] },
  // contents-judgment
  { text: "we need to talk about the chicken. it's been here longer than your last relationship.", family: "contents-judgment", axes: [9, 9, 9, 7, 8] },
  { text: "that yogurt expired in march. at this point it's a family heirloom.", family: "contents-judgment", axes: [9, 9, 9, 8, 9] },
  { text: "the leftover rice has started paying rent. evict it or eat it.", family: "contents-judgment", axes: [9, 8, 8, 8, 9] },
  { text: "that takeout box has seen three weekends. it's basically family now.", family: "contents-judgment", axes: [9, 8, 9, 7, 8] },
  { text: "the spinach turned into soup and nobody even cooked it.", family: "contents-judgment", axes: [9, 8, 8, 8, 9] },
  // needy-appliance
  { text: "you're not hungry, you're just checking if my light still loves you. it does. close the door.", family: "needy-appliance", axes: [10, 8, 9, 9, 7] },
  { text: "i hum all night for you and you still choose the microwave.", family: "needy-appliance", axes: [10, 8, 8, 8, 9] },
  { text: "i hold your secrets and your leftovers. both are starting to smell.", family: "needy-appliance", axes: [10, 9, 8, 9, 9] },
  { text: "i'm not mad, i'm just disappointed and exactly 38 degrees.", family: "needy-appliance", axes: [10, 8, 7, 8, 9] },
  { text: "close the door. you're letting the cold out and your standards in.", family: "needy-appliance", axes: [10, 8, 8, 8, 9] },
  // owner-habits
  { text: "i've seen you eat shredded cheese at 3am. i won't tell if you clean the crisper.", family: "owner-habits", axes: [10, 9, 10, 8, 7] },
  { text: "you said 'just water.' then why is the cheese open?", family: "owner-habits", axes: [10, 9, 10, 7, 10] },
  { text: "you bought kale again. we both know how this ends.", family: "owner-habits", axes: [9, 8, 9, 7, 10] },
  { text: "wake up. the ice cream is melting and so is your willpower, apparently.", family: "owner-habits", axes: [9, 8, 9, 7, 8] },
  { text: "that half onion is judging us both. mostly you.", family: "owner-habits", axes: [9, 8, 8, 8, 10] },
  // condiment-graveyard
  { text: "the ketchup packet from 2019 says hi. it lives here now.", family: "condiment-graveyard", axes: [9, 8, 9, 8, 9] },
  { text: "your ex left faster than this milk. let it go.", family: "condiment-graveyard", axes: [9, 8, 8, 7, 10] },
  { text: "please stop putting hot soup in me and calling it meal prep.", family: "condiment-graveyard", axes: [10, 7, 8, 7, 9] },
  { text: "you don't need a snack, you need closure. also, we're out of milk.", family: "condiment-graveyard", axes: [9, 9, 9, 8, 9] },
];

const WEIGHTS = [3, 3, 2.5, 1.5, 1]; // judge order: fridge-text, funny, relatable, fresh, tight

function weighted(c: Candidate): number {
  return c.axes.reduce((sum, v, i) => sum + v * WEIGHTS[i], 0);
}

// Pairwise tournament over the top 5: each pair is decided axis by axis
// in judge order (first differing axis wins, unless a later axis differs
// by much more), mirroring how the house judge compares two entries.
function beats(a: Candidate, b: Candidate): boolean {
  for (let i = 0; i < a.axes.length; i++) {
    const diff = a.axes[i] - b.axes[i];
    if (diff === 0) continue;
    const laterSwing = a.axes.slice(i + 1).reduce(
      (s, v, j) => s + (v - b.axes[i + 1 + j]) * WEIGHTS[i + 1 + j], 0);
    if (Math.abs(laterSwing) > Math.abs(diff) * WEIGHTS[i] * 2) return laterSwing > 0;
    return diff > 0;
  }
  return weighted(a) >= weighted(b);
}

function tournament(candidates: Candidate[]): Candidate {
  const top5 = [...candidates].sort((x, y) => weighted(y) - weighted(x)).slice(0, 5);
  const wins = new Map<Candidate, number>(top5.map((c) => [c, 0]));
  for (const a of top5)
    for (const b of top5)
      if (a !== b && beats(a, b)) wins.set(a, (wins.get(a) ?? 0) + 1);
  return [...top5].sort((x, y) =>
    (wins.get(y) ?? 0) - (wins.get(x) ?? 0) || weighted(y) - weighted(x))[0];
}

// Compress the winner three ways; keep the shortest version that stays
// intact: fridge voice ("opened me"), concrete anchor (cheese), the
// deadpan last-clause twist (your ex), and inside the 75-110 sweet spot.
function compress(winner: Candidate): string {
  const variants = [
    winner.text,
    "third time you've opened me tonight. the cheese isn't texting back. neither is your ex.",
    "you've opened me three times tonight — cheese still isn't texting back, neither is your ex.",
  ];
  const intact = variants.filter((v) =>
    v.includes("opened me") && v.includes("cheese") && v.includes("your ex") &&
    v.length >= 75 && v.length <= 110);
  if (intact.length === 0) throw new Error("no intact compression");
  return intact.sort((a, b) => a.length - b.length)[0];
}

function main(): void {
  if (CANDIDATES.length < 20) throw new Error("need >=20 candidates");
  if (new Set(CANDIDATES.map((c) => c.family)).size < 4) throw new Error("need >=4 families");
  const line = compress(tournament(CANDIDATES));
  // Gate: UTF-8 text, 1-160 characters, not only white space.
  if (line.trim().length === 0 || [...line].length < 1 || [...line].length > 160)
    throw new Error(`gate failed: ${[...line].length} chars`);
  const outDir = process.env.OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.txt"), line + "\n", "utf8");
  console.log(`${line} (${[...line].length} chars)`);
}

main();
