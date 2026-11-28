import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { XY } from "../../lib/tracing/geometry";
import { PAGE_W, ROW_VIEW_H, ROW_VIEW_TOP, type PageLayout, type RowLayout } from "../../lib/tracing/pageLayout";
import { LANE_WIDTH, type LaneLevel, type Ruling as RulingKind } from "../../lib/tracing/types";
import { sfx } from "../../lib/sfx";
import { LINE_COLORS } from "./Ruling";
import { PageRowArt, ROW_VIEWBOX } from "./PageRowArt";

interface InkPt extends XY {
  ok: boolean;
}
type Line = InkPt[];

const INK = "#1e3a8a";
const RED = "#ef4444";
const SCALE = 0.5; // mask resolution

/** Bitmap of the dotted letters (expanded by the lane) for one trace row. */
function rowMask(layout: PageLayout, row: RowLayout, lane: number) {
  const W = Math.ceil(PAGE_W * SCALE);
  const H = Math.ceil(ROW_VIEW_H * SCALE);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(SCALE, SCALE);
  ctx.translate(0, -ROW_VIEW_TOP);
  ctx.font = `${layout.size}px ${layout.family}`;
  ctx.lineWidth = lane * 1.3;
  ctx.lineJoin = "round";
  for (const cp of row.copies) {
    ctx.fillText(row.row.text, cp.x, layout.baseline);
    ctx.strokeText(row.row.text, cp.x, layout.baseline);
  }
  const data = ctx.getImageData(0, 0, W, H).data;
  return (x: number, y: number) => {
    const px = Math.round(x * SCALE);
    const py = Math.round((y - ROW_VIEW_TOP) * SCALE);
    if (px < 0 || py < 0 || px >= W || py >= H) return false;
    return data[(py * W + px) * 4 + 3] > 0;
  };
}

const polyPoints = (pts: XY[]) => pts.map((p) => `${p.x},${p.y}`).join(" ");

function InkLine({ line }: { line: Line }) {
  if (line.length === 1) return <circle cx={line[0].x} cy={line[0].y} r={6} fill={line[0].ok ? INK : RED} />;
  const segs: { ok: boolean; pts: InkPt[] }[] = [];
  for (const p of line) {
    const last = segs[segs.length - 1];
    if (last && last.ok === p.ok) last.pts.push(p);
    else segs.push({ ok: p.ok, pts: last ? [last.pts[last.pts.length - 1], p] : [p] });
  }
  return (
    <>
      {segs.map((s, i) => (
        <polyline key={i} points={polyPoints(s.pts)} fill="none" stroke={s.ok ? INK : RED} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

function PadRow({ layout, row, ruling, lane, lines, onLines }: { layout: PageLayout; row: RowLayout; ruling: RulingKind; lane: number; lines: Line[]; onLines: (l: Line[]) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const mask = useMemo(() => (row.row.mode === "trace" ? rowMask(layout, row, lane) : null), [layout, row, lane]);
  const [cur, setCurState] = useState<Line | null>(null);
  const curRef = useRef<Line | null>(null);
  const setCur = (v: Line | null) => {
    curRef.current = v;
    setCurState(v ? [...v] : null);
  };
  const lastBuzz = useRef(0);
  const toLocal = (e: React.PointerEvent): XY | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const check = (p: XY) => (mask ? mask(p.x, p.y) : true);
  return (
    <svg
      ref={svgRef}
      viewBox={ROW_VIEWBOX}
      className="block w-full touch-none select-none rounded-2xl bg-white"
      onPointerDown={(e) => {
        const p = toLocal(e);
        if (!p) return;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        setCur([{ ...p, ok: check(p) }]);
      }}
      onPointerMove={(e) => {
        const cur = curRef.current;
        if (!cur) return;
        const p = toLocal(e);
        if (!p) return;
        const last = cur[cur.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return;
        const ok = check(p);
        if (!ok && last.ok && Date.now() - lastBuzz.current > 800) {
          lastBuzz.current = Date.now();
          sfx.wrong();
        }
        cur.push({ ...p, ok });
        setCur(cur);
      }}
      onPointerUp={() => {
        const cur = curRef.current;
        if (cur) onLines([...lines, [...cur]]);
        setCur(null);
      }}
      onPointerCancel={() => setCur(null)}
    >
      <PageRowArt layout={layout} row={row} ruling={ruling} />
      {lines.map((l, i) => (
        <InkLine key={i} line={l} />
      ))}
      {cur && <InkLine line={cur} />}
    </svg>
  );
}

export interface WritingPadHandle {
  toImage: () => Promise<Blob>;
  stats: () => { inkPoints: number; okPoints: number; rowsWritten: number };
}

/** A worksheet the kid writes on with a finger or stylus, row by row. */
export const WritingPad = forwardRef<WritingPadHandle, { layout: PageLayout; ruling: RulingKind; lane: LaneLevel; title: string }>(function WritingPad(
  { layout, ruling, lane: laneLevel, title },
  ref
) {
  const lane = LANE_WIDTH[laneLevel];
  const [ink, setInk] = useState<Line[][]>(() => layout.rows.map(() => []));
  const [history, setHistory] = useState<number[]>([]);

  useImperativeHandle(ref, () => ({
    stats: () => {
      const all = ink.flat(2);
      return { inkPoints: all.length, okPoints: all.filter((p) => p.ok).length, rowsWritten: ink.filter((r) => r.length).length };
    },
    toImage: async () => {
      const rowH = ROW_VIEW_H;
      const head = 70;
      const c = document.createElement("canvas");
      c.width = PAGE_W;
      c.height = head + layout.rows.length * (rowH + 10);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#334155";
      ctx.font = `bold 34px system-ui, sans-serif`;
      ctx.fillText(title, 24, 46);
      layout.rows.forEach((row, i) => {
        ctx.save();
        ctx.translate(0, head + i * (rowH + 10) - ROW_VIEW_TOP);
        const ys = ruling === "4" ? [0, 100, 200, 300] : layout.twoLine;
        ys.forEach((y) => {
          ctx.beginPath();
          ctx.setLineDash(ruling === "4" && y === 100 ? [10, 8] : []);
          ctx.strokeStyle = y === 200 ? LINE_COLORS.base : y === 100 && ruling === "4" ? LINE_COLORS.mid : LINE_COLORS.outer;
          ctx.lineWidth = 2.5;
          ctx.moveTo(0, y);
          ctx.lineTo(PAGE_W, y);
          ctx.stroke();
        });
        ctx.font = `${layout.size}px ${layout.family}`;
        for (const cp of row.copies) {
          if (cp.solid) {
            ctx.setLineDash([]);
            ctx.fillStyle = "#475569";
            ctx.fillText(row.row.text, cp.x, layout.baseline);
          } else {
            ctx.setLineDash([3, 7]);
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 2.5;
            ctx.strokeText(row.row.text, cp.x, layout.baseline);
          }
        }
        ctx.setLineDash([]);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 11;
        for (const line of ink[i]) {
          for (let k = 1; k < line.length; k++) {
            ctx.strokeStyle = line[k].ok ? INK : RED;
            ctx.beginPath();
            ctx.moveTo(line[k - 1].x, line[k - 1].y);
            ctx.lineTo(line[k].x, line[k].y);
            ctx.stroke();
          }
        }
        ctx.restore();
      });
      return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("export failed"))), "image/png"));
    },
  }));

  const setRow = (i: number, lines: Line[]) => {
    setInk((all) => all.map((r, k) => (k === i ? lines : r)));
    setHistory((h) => [...h, i]);
  };

  return (
    <div className="space-y-3">
      {layout.rows.map((row, i) => (
        <div key={i} className="rounded-2xl border-2 p-1">
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-muted-foreground">
            <span>{row.row.mode === "trace" ? "✏️ Trace over the dots" : "📝 Copy it in the space"}</span>
            <span>Row {i + 1}</span>
          </div>
          <PadRow layout={layout} row={row} ruling={ruling} lane={lane} lines={ink[i]} onLines={(l) => setRow(i, l)} />
        </div>
      ))}
      <div className="sticky bottom-2 z-10 grid grid-cols-2 gap-2">
        <button
          className="btn-ghost py-3"
          disabled={!history.length}
          onClick={() => {
            const i = history[history.length - 1];
            setHistory((h) => h.slice(0, -1));
            setInk((all) => all.map((r, k) => (k === i ? r.slice(0, -1) : r)));
          }}
        >
          ↶ Undo
        </button>
        <button
          className="btn-ghost py-3"
          disabled={!history.length}
          onClick={() => {
            if (!confirm("Clear the whole page?")) return;
            setInk(layout.rows.map(() => []));
            setHistory([]);
          }}
        >
          🧽 Clear
        </button>
      </div>
    </div>
  );
});
