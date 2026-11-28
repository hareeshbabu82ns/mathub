import { builtinFor } from "./letters";
import type { Ruling, ScriptId } from "./types";

export type RowMode = "trace" | "copy";
export interface PageRow {
  /** A letter, a word or a short sentence */
  text: string;
  /** trace = faint copies to write over; copy = one model, then blank space */
  mode: RowMode;
  /** how many times the text appears in a trace row */
  repeat: number;
}

export interface WritingPageData {
  id: string;
  date: string;
  profileId: string | null;
  title: string;
  script: ScriptId;
  ruling: Ruling;
  rows: PageRow[];
  note?: string | null;
  /** generated automatically (no parent page for that day) */
  auto?: boolean;
}

const WORDS: Record<ScriptId, string[]> = {
  "en-lower": ["cat", "sun", "dog", "hat", "map", "pen", "bus", "cup", "fish", "milk", "tree", "ball", "moon", "star", "frog", "duck"],
  "en-upper": ["CAT", "SUN", "DOG", "HAT", "MAP", "BUS", "CUP", "STAR", "MOON", "TREE"],
  te: ["అమ్మ", "నాన్న", "ఆవు", "పాలు", "ఇల్లు", "కలం", "చేప", "పువ్వు", "గడియారం", "బడి", "నీరు", "చెట్టు"],
  hi: ["माँ", "घर", "कमल", "जल", "फल", "नमक", "आम", "पानी", "किताब", "मछली", "सूरज", "बादल"],
  num: [],
};

const SET_TITLE: Record<ScriptId, string> = {
  "en-lower": "All the letters: a to z",
  "en-upper": "All the capitals: A to Z",
  te: "అ నుండి ఱ వరకు — all the letters",
  hi: "अ से ज्ञ तक — all the letters",
  num: "Numbers",
};
const REPEAT: Record<ScriptId, number> = { "en-lower": 5, "en-upper": 4, te: 4, hi: 4, num: 6 };

/** Small deterministic PRNG so a day's auto page is stable. */
function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const autoPageId = (date: string, profileId: string, script: string) => `auto~${date}~${profileId}~${script}`;
export function parseAutoPageId(id: string) {
  const [tag, date, profileId, script] = id.split("~");
  return tag === "auto" && date && profileId && script ? { date, profileId, script: script as ScriptId } : null;
}

/** Rows of 2-digit numbers to write after the digits, by grade. */
function numberRows(grade: number): string[] {
  const groups = (from: number, to: number, by = 1, per = 3) => {
    const out: string[] = [];
    let row: number[] = [];
    for (let n = from; n <= to; n += by) {
      row.push(n);
      if (row.length === per) {
        out.push(row.join("  "));
        row = [];
      }
    }
    if (row.length) out.push(row.join("  "));
    return out;
  };
  if (grade <= 0) return [];
  if (grade === 1) return groups(10, 20);
  return [...groups(10, 20), ...groups(30, 100, 10, 4)];
}

/**
 * The daily "whole set" page for one script: a trace row for every letter
 * (or every digit), then the kid's tricky ones again and a couple of words
 * (or 2-digit numbers).
 */
export function generatePage(opts: { date: string; profileId: string; script: ScriptId; ruling: Ruling; weak: string[]; grade?: number }): WritingPageData {
  const rand = seeded(`${opts.date}|${opts.profileId}|${opts.script}`);
  const pool = builtinFor(opts.script).map((l) => l.char);
  const pick = (arr: string[]) => arr[Math.floor(rand() * arr.length)];
  const repeat = REPEAT[opts.script];
  const rows: PageRow[] = pool.map((c) => ({ text: c, mode: "trace", repeat }));
  const weak = opts.weak.filter((c) => pool.includes(c)).slice(0, 2);
  for (const w of weak) rows.push({ text: w, mode: "copy", repeat: 1 });
  if (opts.script === "num") {
    for (const t of numberRows(opts.grade ?? 1)) rows.push({ text: t, mode: "trace", repeat: 2 });
  } else {
    const words = [...WORDS[opts.script]].sort(() => rand() - 0.5);
    rows.push({ text: words[0] ?? pick(pool), mode: "trace", repeat: 2 });
    rows.push({ text: words[1] ?? pick(pool), mode: "copy", repeat: 1 });
  }
  return {
    id: autoPageId(opts.date, opts.profileId, opts.script),
    date: opts.date,
    profileId: opts.profileId,
    title: SET_TITLE[opts.script] + (weak.length ? " (+ tricky ones)" : ""),
    script: opts.script,
    ruling: opts.ruling,
    rows,
    auto: true,
  };
}

/** Scripts a kid gets a whole-set page for every day (main script + numbers by default). */
export const dailySets = (main: ScriptId, sets?: ScriptId[] | null): ScriptId[] =>
  sets && sets.length ? [...new Set(sets)] : [...new Set<ScriptId>([main, "num"])];
