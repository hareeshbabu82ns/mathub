import { DIGITS, LOWER, UPPER } from "./english";
import { DEFAULT_FIT, letterKey, type ScriptId, type TracingLetter } from "./types";

// [char, spoken name] — names are used when the device has no voice for the script.
const TE_VOWELS: [string, string][] = [
  ["అ", "a"], ["ఆ", "aa"], ["ఇ", "i"], ["ఈ", "ee"], ["ఉ", "u"], ["ఊ", "oo"], ["ఋ", "ru"], ["ౠ", "roo"],
  ["ఎ", "e"], ["ఏ", "ae"], ["ఐ", "ai"], ["ఒ", "o"], ["ఓ", "oh"], ["ఔ", "au"], ["అం", "am"], ["అః", "aha"],
];
const TE_CONSONANTS: [string, string][] = [
  ["క", "ka"], ["ఖ", "kha"], ["గ", "ga"], ["ఘ", "gha"], ["ఙ", "nga"],
  ["చ", "cha"], ["ఛ", "chha"], ["జ", "ja"], ["ఝ", "jha"], ["ఞ", "nya"],
  ["ట", "ta"], ["ఠ", "tha"], ["డ", "da"], ["ఢ", "dha"], ["ణ", "na"],
  ["త", "tha"], ["థ", "thha"], ["ద", "dha"], ["ధ", "dhha"], ["న", "na"],
  ["ప", "pa"], ["ఫ", "pha"], ["బ", "ba"], ["భ", "bha"], ["మ", "ma"],
  ["య", "ya"], ["ర", "ra"], ["ల", "la"], ["వ", "va"], ["శ", "sha"], ["ష", "shha"], ["స", "sa"], ["హ", "ha"],
  ["ళ", "lla"], ["క్ష", "ksha"], ["ఱ", "rra"],
];
const HI_VOWELS: [string, string][] = [
  ["अ", "a"], ["आ", "aa"], ["इ", "i"], ["ई", "ee"], ["उ", "u"], ["ऊ", "oo"], ["ऋ", "ri"],
  ["ए", "e"], ["ऐ", "ai"], ["ओ", "o"], ["औ", "au"], ["अं", "am"], ["अः", "aha"],
];
const HI_CONSONANTS: [string, string][] = [
  ["क", "ka"], ["ख", "kha"], ["ग", "ga"], ["घ", "gha"], ["ङ", "nga"],
  ["च", "cha"], ["छ", "chha"], ["ज", "ja"], ["झ", "jha"], ["ञ", "nya"],
  ["ट", "ta"], ["ठ", "tha"], ["ड", "da"], ["ढ", "dha"], ["ण", "na"],
  ["त", "ta"], ["थ", "tha"], ["द", "da"], ["ध", "dha"], ["न", "na"],
  ["प", "pa"], ["फ", "pha"], ["ब", "ba"], ["भ", "bha"], ["म", "ma"],
  ["य", "ya"], ["र", "ra"], ["ल", "la"], ["व", "va"], ["श", "sha"], ["ष", "shha"], ["स", "sa"], ["ह", "ha"],
  ["क्ष", "ksha"], ["त्र", "tra"], ["ज्ञ", "gya"],
];

const indic = (script: ScriptId, rows: [string, string][], group: string, offset: number): TracingLetter[] =>
  rows.map(([char, name], i) => ({
    key: letterKey(script, char),
    script,
    char,
    name,
    strokes: null,
    width: 200, // refined from the font glyph at runtime
    useGlyph: true,
    glyph: { ...DEFAULT_FIT },
    order: offset + i,
    group,
  }));

const NUMBER_NAMES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

const english = (script: ScriptId, defs: typeof LOWER): TracingLetter[] =>
  Object.entries(defs)
    // Object key order puts integer-like keys first, ascending — fine for 0–9.
    .map(([char, d], i) => ({
    key: letterKey(script, char),
    script,
    char,
    name: /^\d$/.test(char) ? NUMBER_NAMES[Number(char)] : char.toLowerCase(),
    strokes: d.strokes,
    width: d.width,
    useGlyph: false,
    glyph: { ...DEFAULT_FIT },
    order: i,
  }));

export const BUILTIN_LETTERS: TracingLetter[] = [
  ...english("en-upper", UPPER),
  ...english("en-lower", LOWER),
  ...english("num", DIGITS),
  ...indic("te", TE_VOWELS, "Achulu (vowels)", 0),
  ...indic("te", TE_CONSONANTS, "Hallulu (consonants)", 100),
  ...indic("hi", HI_VOWELS, "Swar (vowels)", 0),
  ...indic("hi", HI_CONSONANTS, "Vyanjan (consonants)", 100),
];

export const builtinFor = (script: string) => BUILTIN_LETTERS.filter((l) => l.script === script);
export const findBuiltin = (key: string) => BUILTIN_LETTERS.find((l) => l.key === key);
