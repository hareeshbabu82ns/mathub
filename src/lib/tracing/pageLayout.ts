import { useEffect, useState } from "react";
import { ensureFonts, scriptFit } from "./glyph";
import type { PageRow, WritingPageData } from "./pages";
import { scriptInfo, type ScriptId } from "./types";

/** Worksheet geometry, in the same units as letters (one row = 4-line band 0..300). */
export const PAGE_W = 900;
export const ROW_VIEW_TOP = -30;
export const ROW_VIEW_H = 360;
const MARGIN = 26;
const GAP = 56;

export interface RowCopy {
  x: number;
  solid: boolean;
}
export interface RowLayout {
  row: PageRow;
  copies: RowCopy[];
  textWidth: number;
}
export interface PageLayout {
  family: string;
  size: number;
  baseline: number;
  twoLine: [number, number];
  rows: RowLayout[];
}

let measure: CanvasRenderingContext2D | null = null;

export function layoutRow(row: PageRow, script: ScriptId): RowLayout {
  const fit = scriptFit(script);
  measure ??= document.createElement("canvas").getContext("2d")!;
  measure.font = `${fit.size}px ${fit.family}`;
  const w = measure.measureText(row.text).width;
  const step = w + GAP;
  const fitCount = Math.max(1, Math.floor((PAGE_W - MARGIN * 2 + GAP) / step));
  const n = row.mode === "copy" ? 1 : Math.min(row.repeat, fitCount);
  return { row, textWidth: w, copies: Array.from({ length: n }, (_, i) => ({ x: MARGIN + i * step, solid: i === 0 })) };
}

export function layoutPage(page: Pick<WritingPageData, "rows" | "script">): PageLayout {
  const fit = scriptFit(page.script);
  return {
    family: fit.family,
    size: fit.size,
    baseline: fit.baseline,
    twoLine: scriptInfo(page.script).twoLine,
    rows: page.rows.map((r) => layoutRow(r, page.script)),
  };
}

/** Lays out a page once its script font has loaded. */
export function usePageLayout(page: Pick<WritingPageData, "rows" | "script"> | undefined) {
  const [layout, setLayout] = useState<PageLayout | null>(null);
  const sig = page ? JSON.stringify([page.script, page.rows]) : "";
  useEffect(() => {
    let live = true;
    if (!page) return;
    ensureFonts([page.script]).then(() => live && setLayout(layoutPage(page)));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content signature
  }, [sig]);
  return layout;
}
