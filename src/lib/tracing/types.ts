/**
 * Letter-tracing data model.
 *
 * All letters live in one coordinate system based on 4-line handwriting paper:
 *   y=0   line 1 (ascender / capital top)
 *   y=100 line 2 (x-height / Hindi headline / Telugu body top)
 *   y=200 line 3 (baseline)
 *   y=300 line 4 (descender)
 * x starts at 0 and runs to the letter's `width`.
 *
 * A stroke is a list of points drawn as a smooth Catmull-Rom curve. A point
 * with a third element `1` is a sharp corner (the curve breaks there).
 */
export type Pt = [number, number] | [number, number, 1];
export type Stroke = Pt[];

export type ScriptId = "en-upper" | "en-lower" | "te" | "hi" | "num";
export type Ruling = "2" | "4";

export interface GlyphFit {
  /** Extra offset/scale applied on top of the script's automatic fit. */
  dx: number;
  dy: number;
  scale: number;
}

export interface TracingLetter {
  /** `${script}:${char}` */
  key: string;
  script: ScriptId;
  char: string;
  /** Name for speech when the device has no voice for the script, e.g. "ka" */
  name: string;
  /** null → strokes are generated from the font glyph at runtime */
  strokes: Stroke[] | null;
  width: number;
  /** Indic letters show the font glyph as the tracing lane */
  useGlyph: boolean;
  glyph: GlyphFit;
  /** Optional per-stroke spoken/written instructions (parent overrides) */
  instructions?: string[] | null;
  /** Letter added by a grown-up (not built in) */
  custom?: boolean;
  /** Built-in letter whose paths were edited */
  overridden?: boolean;
  /** Sort order within its script */
  order: number;
  group?: string;
}

export interface ScriptInfo {
  id: ScriptId;
  label: string;
  short: string;
  /** BCP-47 language for speech synthesis */
  lang: string;
  /** Lines used for 2-line ruling (top, bottom) in letter coordinates */
  twoLine: [number, number];
  font: "latin" | "telugu" | "devanagari";
}

export const SCRIPTS: ScriptInfo[] = [
  { id: "en-upper", label: "ABC (capitals)", short: "ABC", lang: "en-US", twoLine: [0, 200], font: "latin" },
  { id: "en-lower", label: "abc (small)", short: "abc", lang: "en-US", twoLine: [100, 200], font: "latin" },
  { id: "te", label: "తెలుగు (Telugu)", short: "అఆ", lang: "te-IN", twoLine: [100, 200], font: "telugu" },
  { id: "hi", label: "हिंदी (Hindi)", short: "अआ", lang: "hi-IN", twoLine: [100, 200], font: "devanagari" },
  { id: "num", label: "123 (numbers)", short: "123", lang: "en-US", twoLine: [0, 200], font: "latin" },
];

export const scriptInfo = (id: string) => SCRIPTS.find((s) => s.id === id) ?? SCRIPTS[0];
export const letterKey = (script: string, char: string) => `${script}:${char}`;

export const DEFAULT_FIT: GlyphFit = { dx: 0, dy: 0, scale: 1 };

/** Lane half-width in letter units for each strictness level. */
export const LANE_WIDTH = { wide: 18, normal: 13, narrow: 9 } as const;
export type LaneLevel = keyof typeof LANE_WIDTH;
