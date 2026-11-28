import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "@/lib/router";
import {
  ArrowDown,
  ArrowUp,
  Diamond,
  Eraser,
  Eye,
  EyeOff,
  Hand,
  Maximize,
  MousePointer2,
  PenTool,
  Redo2,
  Repeat,
  Spline,
  Trash2,
  Undo2,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { useResetLetter, useSaveLetter, useTracingLetters } from "../api/writing";
import { apiError } from "../api/auth";
import { describeStroke, simplify, strokeToPath, toStroke, type XY } from "../lib/tracing/geometry";
import { ensureFonts, glyphLayout, strokesFromGlyph, type GlyphLayout } from "../lib/tracing/glyph";
import { resolveLetter, useResolvedLetter, VIEW_PAD_X, VIEW_PAD_Y } from "../lib/tracing/resolve";
import { DEFAULT_FIT, letterKey, SCRIPTS, scriptInfo, type GlyphFit, type Pt, type ScriptId, type Stroke, type TracingLetter } from "../lib/tracing/types";
import { cssFontFor } from "../lib/tracing/ui";
import { findBuiltin } from "../lib/tracing/letters";
import { Ruling } from "../components/writing/Ruling";
import { TraceBoard } from "../components/writing/TraceBoard";
import { cn } from "../lib/utils";

type Tool = "select" | "add" | "remove" | "pan" | "zoom";

const TOOLS: { id: Tool; label: string; key: string; Icon: typeof MousePointer2; hint: string }[] = [
  { id: "select", label: "Select", key: "V", Icon: MousePointer2, hint: "Click a stroke to pick it, drag it to move it. Drag points to reshape. Shift-click or drag a box to pick several points. Double-click a point to make it a corner." },
  { id: "add", label: "Add points", key: "P", Icon: PenTool, hint: "Click to add a point to the end of the picked stroke (pick its first point to add at the start). Click a line to insert a point. Drag to draw freehand. Enter starts a new stroke." },
  { id: "remove", label: "Remove", key: "E", Icon: Eraser, hint: "Click a point to remove it. Click the picked stroke's line to remove the whole stroke. Click another stroke to pick it." },
  { id: "pan", label: "Pan", key: "H", Icon: Hand, hint: "Drag to move around. Hold Space with any tool to pan, or scroll." },
  { id: "zoom", label: "Zoom", key: "Z", Icon: ZoomIn, hint: "Click to zoom in, Alt-click to zoom out, drag a box to zoom to it. Ctrl + scroll or pinch zooms with any tool." },
];

/** Auto-trace detail: tolerance used to simplify the font skeleton. */
const DETAIL = [
  { id: "simple", label: "Fewer points", eps: 7 },
  { id: "normal", label: "Balanced", eps: 4 },
  { id: "fine", label: "More detail", eps: 2.2 },
] as const;

interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Gesture =
  | { kind: "pan"; x: number; y: number; view: View }
  /** Drag points (`idx`) of stroke `s`, or the whole stroke when `idx` is null. */
  | { kind: "move"; s: number; idx: number[] | null; start: XY; orig: Stroke; moved: boolean }
  | { kind: "box"; a: XY; zoom: boolean; out: boolean; additive: boolean }
  /** Pen pressed on empty space: a click places a point, a drag draws freehand. */
  | { kind: "pen"; start: XY; sx: number; sy: number }
  | { kind: "draw" };

/** Distance from p to segment ab, and where along it (0..1). */
function segDist(p: XY, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / len2));
  return { d: Math.hypot(p.x - (a[0] + t * dx), p.y - (a[1] + t * dy)), t };
}

const rectOf = (a: XY, b: XY) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
const movePt = (q: Pt, dx: number, dy: number): Pt => (q[2] ? [Math.round(q[0] + dx), Math.round(q[1] + dy), 1] : [Math.round(q[0] + dx), Math.round(q[1] + dy)]);
const padTo = (ins: string[], n: number) => (ins.length >= n ? ins : [...ins, ...Array<string>(n - ins.length).fill("")]);
const uniq = (ks: number[]) => [...new Set(ks)].sort((a, b) => a - b);

/** The element under the pointer: a stroke line (`p` null) or one of its points. */
function hitOf(t: EventTarget | null) {
  const el = (t as Element | null)?.closest?.("[data-s]");
  if (!el) return null;
  const p = el.getAttribute("data-p");
  return { s: Number(el.getAttribute("data-s")), p: p == null ? null : Number(p) };
}

function IconBtn({ label, onClick, disabled, active, danger, children, wide }: { label: string; onClick: () => void; disabled?: boolean; active?: boolean; danger?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-35",
        wide ? "px-2.5" : "w-9",
        active ? "bg-primary text-primary-foreground" : danger ? "text-destructive hover:bg-destructive/10" : "hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-6 w-px shrink-0 bg-border" />;

interface Draft {
  script: ScriptId;
  char: string;
  name: string;
  strokes: Stroke[];
  width: number;
  useGlyph: boolean;
  glyph: GlyphFit;
  instructions: string[];
}

export default function LetterEditor() {
  return (
    <ParentGate>
      <Editor />
    </ParentGate>
  );
}

const fromLetter = (l: TracingLetter, strokes: Stroke[]): Draft => ({
  script: l.script,
  char: l.char,
  name: l.name,
  strokes,
  width: l.width,
  useGlyph: l.useGlyph,
  glyph: { ...DEFAULT_FIT, ...l.glyph },
  instructions: strokes.map((_, i) => l.instructions?.[i] ?? ""),
});

function Editor() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const key = params.get("key");
  const newScript = (params.get("script") as ScriptId) || "en-lower";
  const script = (key?.split(":")[0] as ScriptId) || newScript;
  const { data: letters } = useTracingLetters(script);
  const source = key ? letters?.find((l) => l.key === key) : undefined;
  const save = useSaveLetter();
  const reset = useResetLetter();

  const [draft, setDraft] = useState<Draft | null>(null);
  /** Picked stroke (-1 = none) and its picked points. */
  const [sel, setSel] = useState(0);
  const [selPts, setSelPts] = useState<number[]>([]);
  const [tool, setTool] = useState<Tool>("select");
  /** Space held → temporary pan, like most vector editors. */
  const [space, setSpace] = useState(false);
  const [trying, setTrying] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState<XY | null>(null);
  const [hot, setHot] = useState<{ s: number; p: number | null } | null>(null);
  const [box, setBox] = useState<{ a: XY; b: XY; zoom: boolean } | null>(null);
  const [view, setView] = useState<View | null>(null);
  /** Screen pixels per letter unit — keeps handles the same size at any zoom */
  const [scale, setScale] = useState(1);
  const [detail, setDetail] = useState<(typeof DETAIL)[number]["id"]>("simple");
  const [guide, setGuide] = useState<GlyphLayout | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const history = useRef<{ past: Pick<Draft, "strokes" | "instructions">[]; future: Pick<Draft, "strokes" | "instructions">[] }>({ past: [], future: [] });
  const [hist, setHist] = useState({ past: 0, future: 0 });
  const syncHist = () => setHist({ past: history.current.past.length, future: history.current.future.length });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; mid: { x: number; y: number }; view: View } | null>(null);
  const [drawing, setDrawingState] = useState<XY[] | null>(null);
  const drawingRef = useRef<XY[] | null>(null);
  const setDrawing = (v: XY[] | null) => {
    drawingRef.current = v;
    setDrawingState(v ? [...v] : null);
  };

  // Load the letter (or a blank one) into the draft once.
  useEffect(() => {
    if (draft) return;
    if (key && !source) return;
    if (source) {
      resolveLetter(source).then((r) => setDraft({ ...fromLetter(source, r.strokes), width: r.width }));
    } else {
      const indic = scriptInfo(newScript).font !== "latin";
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initialise a blank letter
      setDraft({ script: newScript, char: "", name: "", strokes: [], width: 160, useGlyph: indic, glyph: { ...DEFAULT_FIT }, instructions: [] });
    }
  }, [key, source, draft, newScript]);

  // A TracingLetter view of the draft (for glyph layout + live preview).
  const asLetter = useMemo<TracingLetter | undefined>(
    () =>
      draft && draft.char
        ? {
            key: letterKey(draft.script, draft.char),
            script: draft.script,
            char: draft.char,
            name: draft.name || draft.char,
            strokes: draft.strokes.length ? draft.strokes : null,
            width: draft.width,
            useGlyph: draft.useGlyph,
            glyph: draft.glyph,
            instructions: draft.instructions,
            order: 0,
          }
        : undefined,
    [draft]
  );
  const resolved = useResolvedLetter(asLetter);
  const layout = resolved?.layout ?? null;
  const width = layout ? layout.width : draft?.width ?? 160;
  const loaded = draft != null;
  const base = useMemo<View>(() => ({ x: -VIEW_PAD_X, y: -VIEW_PAD_Y, w: width + VIEW_PAD_X * 2, h: 360 }), [width]);
  const v = view ?? base;
  const zoom = base.w / v.w;
  const minW = base.w / 10, maxW = base.w * 2;

  // Font outline as a faint guide for every script (not just Indic ones).
  const guideChar = draft?.char ?? "";
  const guideScript = draft?.script;
  const guideFit = draft?.glyph;
  useEffect(() => {
    let live = true;
    if (!guideChar || !guideScript || !guideFit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no letter yet → no guide
      setGuide(null);
      return;
    }
    ensureFonts([guideScript]).then(() => live && setGuide(glyphLayout({ script: guideScript, char: guideChar }, guideFit)));
    return () => {
      live = false;
    };
  }, [guideChar, guideScript, guideFit]);

  // Track how big a letter unit is on screen.
  const measure = useCallback(() => {
    const m = svgRef.current?.getScreenCTM();
    if (m && m.a > 0) setScale(m.a);
  }, []);
  useLayoutEffect(() => {
    measure();
  }, [measure, v.w, v.h, loaded, trying]);
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, loaded, trying]);

  /** Zoom by `f` keeping the letter point `at` under the same spot. */
  const zoomBy = useCallback(
    (f: number, at?: { x: number; y: number }) => {
      setView((cur) => {
        const c = cur ?? base;
        const nw = Math.max(minW, Math.min(maxW, c.w / f));
        const k = nw / c.w;
        const cx = at?.x ?? c.x + c.w / 2, cy = at?.y ?? c.y + c.h / 2;
        return { x: cx - (cx - c.x) * k, y: cy - (cy - c.y) * k, w: nw, h: c.h * k };
      });
    },
    [base, minW, maxW]
  );
  /** Fit the view to a rectangle (keeps the canvas' aspect ratio). */
  const zoomTo = (r: { x: number; y: number; w: number; h: number }) => {
    const aspect = base.w / base.h;
    const w = Math.max(minW, Math.min(maxW, Math.max(r.w, r.h * aspect)));
    const h = w / aspect;
    setView({ x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h });
  };

  // Ctrl/⌘ + wheel (and trackpad pinch) zooms; plain wheel pans. Needs a non-passive listener.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const m = el.getScreenCTM();
      if (!m) return;
      const unit = e.deltaMode === 1 ? 16 : 1;
      if (e.ctrlKey || e.metaKey) {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        zoomBy(Math.exp(-e.deltaY * unit * 0.01), { x: p.x, y: p.y });
      } else {
        const dx = (e.shiftKey ? e.deltaY : e.deltaX) * unit, dy = (e.shiftKey ? 0 : e.deltaY) * unit;
        setView((cur) => {
          const c = cur ?? base;
          return { ...c, x: c.x + dx / m.a, y: c.y + dy / m.d };
        });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy, base, loaded, trying]);

  // Keyboard shortcuts (handlers live below the early return, so go through a ref).
  const keys = useRef<Record<string, (...args: number[]) => void>>({});
  useEffect(() => {
    const typing = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      const k = keys.current;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const run = (name: string) => {
        e.preventDefault();
        k[name]?.();
      };
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) setSpace(true);
      } else if (mod && key === "z") run(e.shiftKey ? "redo" : "undo");
      else if (mod && key === "y") run("redo");
      else if (mod && key === "a") run("selectAll");
      else if (e.key === "+" || e.key === "=") run("zoomIn");
      else if (e.key === "-" || e.key === "_") run("zoomOut");
      else if (e.key === "0" || (e.shiftKey && e.key === "!")) run("fit");
      else if (mod) return;
      else if (e.key === "Delete" || e.key === "Backspace") run("delete");
      else if (e.key === "Escape") run("escape");
      else if (e.key === "Enter") run("finish");
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const n = e.shiftKey ? 10 : 1;
        const d = ({ ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] } as Record<string, [number, number]>)[e.key];
        if (d) k.nudge?.(d[0], d[1]);
      } else if (key === "v") setTool("select");
      else if (key === "p" || key === "a") setTool("add");
      else if (key === "e") setTool("remove");
      else if (key === "h") setTool("pan");
      else if (key === "z") setTool("zoom");
      else if (key === "s") run("smooth");
      else if (key === "c") run("corner");
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " ") setSpace(false);
    };
    const onBlur = () => setSpace(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  if (!draft) return <div className="card-kid animate-pulse py-16 text-center">Loading letter…</div>;

  const active: Tool = space ? "pan" : tool;
  const stroke: Stroke | undefined = draft.strokes[sel];
  /** Pen adds at the start when the stroke's first point is the one picked. */
  const front = !!stroke && stroke.length > 1 && selPts.length === 1 && selPts[0] === 0;

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  /** Save the current strokes so Undo can come back to them. */
  const remember = () => {
    history.current.past.push({ strokes: draft.strokes, instructions: draft.instructions });
    if (history.current.past.length > 100) history.current.past.shift();
    history.current.future = [];
    syncHist();
  };
  /** Change strokes; `silent` skips the undo snapshot (used while dragging). */
  const setStrokes = (fn: (s: Stroke[]) => Stroke[], instr?: (i: string[]) => string[], silent = false) => {
    if (!silent) remember();
    setDraft((d) => (d ? { ...d, strokes: fn(d.strokes), instructions: instr ? instr(d.instructions) : d.instructions } : d));
  };
  const setStroke = (s: number, fn: (st: Stroke) => Stroke, silent = false) => setStrokes((all) => all.map((st, i) => (i === s ? fn(st) : st)), undefined, silent);
  const restore = (snap: Pick<Draft, "strokes" | "instructions">) => {
    set(snap);
    setSelPts([]);
    setSel((i) => Math.min(i, snap.strokes.length - 1));
    syncHist();
  };
  const undo = () => {
    const prev = history.current.past.pop();
    if (!prev) return;
    history.current.future.push({ strokes: draft.strokes, instructions: draft.instructions });
    restore(prev);
  };
  const redo = () => {
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push({ strokes: draft.strokes, instructions: draft.instructions });
    restore(next);
  };
  const autoTrace = async (eps: number) => {
    if (!draft.char) return;
    if (draft.strokes.length && !confirm("Replace the strokes with paths traced from the font? (You can Undo.)")) return;
    await ensureFonts([draft.script]);
    const st = strokesFromGlyph({ script: draft.script, char: draft.char }, draft.glyph, eps);
    if (!st.length) return setMsg({ ok: false, text: "Couldn't trace this letter from the font — try drawing it." });
    remember();
    const patch: Partial<Draft> = { strokes: st, instructions: st.map(() => "") };
    // Latin letters keep their own box width — match it to the font letter.
    if (!draft.useGlyph) patch.width = Math.max(30, Math.min(300, Math.round(glyphLayout({ script: draft.script, char: draft.char }, draft.glyph).width)));
    set(patch);
    setSel(0);
    setSelPts([]);
    setMsg({ ok: true, text: `Traced ${st.length} stroke${st.length === 1 ? "" : "s"}. Check the order and direction, then tidy the points.` });
  };
  /** Size of handles etc. in letter units for a given on-screen pixel size. */
  const px = (n: number) => n / scale;

  const toLocal = (e: { clientX: number; clientY: number }): XY | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  // ---- editing actions -----------------------------------------------------

  const pick = (s: number, pts: number[] = []) => {
    setSel(s);
    setSelPts(pts);
  };
  const deleteStroke = (s: number) => {
    if (!draft.strokes[s]) return;
    setStrokes((all) => all.filter((_, k) => k !== s), (ins) => padTo(ins, draft.strokes.length).filter((_, k) => k !== s));
    setSel((cur) => (cur === s ? -1 : cur > s ? cur - 1 : cur));
    setSelPts([]);
  };
  const deletePoints = (s: number, ks: number[]) => {
    const st = draft.strokes[s];
    if (!st || !ks.length) return;
    const drop = new Set(ks);
    const left = st.filter((_, k) => !drop.has(k));
    if (!left.length) return deleteStroke(s);
    setStroke(s, () => left);
    setSelPts([]);
  };
  /** Delete key: picked points, else the picked stroke. */
  const deleteSelection = () => (selPts.length ? deletePoints(sel, selPts) : deleteStroke(sel));
  const clearAll = () => {
    if (!draft.strokes.length) return;
    setStrokes(() => [], () => []);
    pick(-1);
    setMsg({ ok: true, text: "Cleared all strokes. Undo (Ctrl+Z) brings them back." });
  };
  /** Turn the picked points (or the whole stroke) smooth and ease out any wobble. Repeat to smooth more. */
  const smooth = () => {
    if (!stroke || stroke.length < 2) return;
    const targets = new Set(selPts.length ? selPts : stroke.map((_, k) => k));
    setStroke(sel, (st) =>
      st.map((q, k) => {
        if (!targets.has(k)) return q;
        if (k === 0 || k === st.length - 1) return [q[0], q[1]];
        const a = st[k - 1], b = st[k + 1];
        return [Math.round(q[0] * 0.5 + (a[0] + b[0]) * 0.25), Math.round(q[1] * 0.5 + (a[1] + b[1]) * 0.25)];
      })
    );
  };
  /** Toggle sharp corner ↔ smooth on the given points (all become the same). */
  const toggleCorner = (ks: number[] = selPts) => {
    if (!stroke || !ks.length) return;
    const sharp = ks.some((k) => !stroke[k]?.[2]);
    const on = new Set(ks);
    setStroke(sel, (st) => st.map((q, k) => (on.has(k) ? ((sharp ? [q[0], q[1], 1] : [q[0], q[1]]) as Pt) : q)));
  };
  const nudge = (dx: number, dy: number) => {
    if (!stroke) return;
    const on = selPts.length ? new Set(selPts) : null;
    setStroke(sel, (st) => st.map((q, k) => (!on || on.has(k) ? movePt(q, dx, dy) : q)));
  };
  /** Fewer points along a stroke (keeps sharp corners). */
  const simplifyStroke = (s: number) => {
    const st = draft.strokes[s];
    if (!st || st.length < 3) return;
    const corners = new Set(st.map((q, k) => (q[2] ? k : -1)).filter((k) => k >= 0));
    // Simplify each run between corners so corners stay put.
    const out: Pt[] = [];
    let start = 0;
    const cut = [...corners, st.length - 1].sort((a, b) => a - b);
    for (const end of cut) {
      if (end <= start) continue;
      const run = simplify(st.slice(start, end + 1).map((q) => ({ x: q[0], y: q[1] })), Math.max(3, px(6)));
      const pts = toStroke(run);
      if (corners.has(end)) pts[pts.length - 1] = [pts[pts.length - 1][0], pts[pts.length - 1][1], 1];
      out.push(...(out.length ? pts.slice(1) : pts));
      start = end;
    }
    if (out.length >= 2 && out.length < st.length) setStroke(s, () => out);
    if (s === sel) setSelPts([]);
  };
  const moveStroke = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= draft.strokes.length) return;
    const swap = <T,>(arr: T[]) => {
      const n = [...arr];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    };
    setStrokes(swap, (ins) => swap(padTo(ins, draft.strokes.length)));
    pick(j);
  };
  /** Pen click: add a point at the end (or start) of the picked stroke, or begin a new one. */
  const placePoint = (p: XY) => {
    const q: Pt = [Math.round(p.x), Math.round(p.y)];
    if (stroke) {
      setStroke(sel, (st) => (front ? [q, ...st] : [...st, q]));
      setSelPts([front ? 0 : stroke.length]);
    } else {
      setStrokes((all) => [...all, [q]], (ins) => [...padTo(ins, draft.strokes.length), ""]);
      pick(draft.strokes.length, [0]);
    }
  };

  // ---- pointer handling ----------------------------------------------------

  const startPinchIfTwo = () => {
    const pts = [...pointers.current.values()];
    if (pts.length !== 2) return false;
    // Second finger: stop whatever the first one was doing and zoom/pan instead.
    gesture.current = null;
    if (drawingRef.current) setDrawing(null);
    setBox(null);
    const [a, b] = pts;
    pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: v };
    return true;
  };

  const begin = (g: Gesture) => {
    gesture.current = g;
    setBusy(true);
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const hit = hitOf(e.target);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgRef.current?.setPointerCapture(e.pointerId);
    if (startPinchIfTwo()) return;
    if (e.button === 2) return;
    const p = toLocal(e);
    if (!p) return;
    if (active === "pan" || e.button === 1) return begin({ kind: "pan", x: e.clientX, y: e.clientY, view: v });
    if (active === "zoom") {
      setBox({ a: p, b: p, zoom: true });
      return begin({ kind: "box", a: p, zoom: true, out: e.altKey, additive: false });
    }
    if (active === "remove") {
      if (hit?.p != null) deletePoints(hit.s, [hit.p]);
      else if (hit) {
        if (hit.s === sel) deleteStroke(hit.s);
        else pick(hit.s);
      }
      setHot(null);
      return;
    }
    // select / add: points on the picked stroke can always be dragged.
    if (hit?.p != null && hit.s === sel && stroke) {
      let next = selPts;
      if (e.shiftKey) next = selPts.includes(hit.p) ? selPts.filter((k) => k !== hit.p) : uniq([...selPts, hit.p]);
      else if (!selPts.includes(hit.p)) next = [hit.p];
      setSelPts(next);
      if (!next.length) return;
      return begin({ kind: "move", s: sel, idx: next, start: p, orig: stroke, moved: false });
    }
    if (active === "add") {
      if (hit) {
        // Insert a point on the line, then let it be dragged straight away.
        const st = draft.strokes[hit.s];
        let best = { k: 0, d: Infinity };
        for (let k = 0; k < st.length - 1; k++) {
          const { d } = segDist(p, st[k], st[k + 1]);
          if (d < best.d) best = { k, d };
        }
        const ins: Stroke = [...st.slice(0, best.k + 1), [Math.round(p.x), Math.round(p.y)], ...st.slice(best.k + 1)];
        setStroke(hit.s, () => ins);
        pick(hit.s, [best.k + 1]);
        return begin({ kind: "move", s: hit.s, idx: [best.k + 1], start: p, orig: ins, moved: true });
      }
      return begin({ kind: "pen", start: p, sx: e.clientX, sy: e.clientY });
    }
    // select
    if (hit) {
      if (hit.s !== sel || selPts.length) pick(hit.s);
      return begin({ kind: "move", s: hit.s, idx: null, start: p, orig: draft.strokes[hit.s], moved: false });
    }
    if (!e.shiftKey) setSelPts([]);
    setBox({ a: p, b: p, zoom: false });
    begin({ kind: "box", a: p, zoom: false, out: false, additive: e.shiftKey });
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = svgRef.current?.getScreenCTM();
    if (pinch.current && pointers.current.size === 2 && m) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const st = pinch.current;
      const f = dist / (st.dist || 1);
      const nw = Math.max(minW, Math.min(maxW, st.view.w / f));
      const k = nw / st.view.w;
      // Keep the letter point under the starting midpoint under the fingers' midpoint.
      const r = svgRef.current!.getBoundingClientRect();
      const ux = st.view.x + ((st.mid.x - r.left) / r.width) * st.view.w;
      const uy = st.view.y + ((st.mid.y - r.top) / r.height) * st.view.h;
      const nx = ux - ((mid.x - r.left) / r.width) * nw;
      const ny = uy - ((mid.y - r.top) / r.height) * st.view.h * k;
      setView({ x: nx, y: ny, w: nw, h: st.view.h * k });
      return;
    }
    const g = gesture.current;
    if (g?.kind === "pan" && m) {
      setView({ ...g.view, x: g.view.x - (e.clientX - g.x) / m.a, y: g.view.y - (e.clientY - g.y) / m.d });
      return;
    }
    const p = toLocal(e);
    if (!p) return;
    setHover(p);
    if (!g) {
      if (active === "remove") {
        const h = hitOf(e.target);
        setHot(h && (h.p != null || h.s === sel) ? h : null);
      }
      return;
    }
    if (g.kind === "move") {
      const dx = p.x - g.start.x, dy = p.y - g.start.y;
      if (!g.moved) {
        if (Math.hypot(dx, dy) < px(3)) return;
        remember();
        g.moved = true;
      }
      const on = g.idx ? new Set(g.idx) : null;
      setStroke(g.s, () => g.orig.map((q, k) => (!on || on.has(k) ? movePt(q, dx, dy) : q)), true);
    } else if (g.kind === "box") {
      setBox({ a: g.a, b: p, zoom: g.zoom });
    } else if (g.kind === "pen") {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 6) {
        gesture.current = { kind: "draw" };
        setDrawing([g.start, p]);
      }
    } else if (g.kind === "draw") {
      const d = drawingRef.current;
      if (!d) return;
      const last = d[d.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) >= px(3)) {
        d.push(p);
        setDrawing(d);
      }
    }
  };

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null;
      return;
    }
    const g = gesture.current;
    gesture.current = null;
    setBusy(false);
    if (!g) return;
    const p = toLocal(e) ?? hover;
    if (g.kind === "pen" && p) placePoint(g.start);
    else if (g.kind === "draw") {
      const d = drawingRef.current;
      if (d && d.length > 2) {
        // Fewer points when zoomed out, more when zoomed in.
        const st = toStroke(simplify(d, Math.max(1.5, px(4))));
        setStrokes((all) => [...all, st], (ins) => [...padTo(ins, draft.strokes.length), ""]);
        pick(draft.strokes.length);
      }
      setDrawing(null);
    } else if (g.kind === "box" && p) {
      setBox(null);
      const r = rectOf(g.a, p);
      const tiny = r.w < px(4) && r.h < px(4);
      if (g.zoom) return tiny ? zoomBy(g.out || e.altKey ? 1 / 1.6 : 1.6, p) : zoomTo(r);
      if (tiny) {
        // Click on empty canvas: deselect.
        if (!g.additive) pick(-1);
        return;
      }
      const inside = (st: Stroke) => st.map((q, k) => (q[0] >= r.x && q[0] <= r.x + r.w && q[1] >= r.y && q[1] <= r.y + r.h ? k : -1)).filter((k) => k >= 0);
      const mine = stroke ? inside(stroke) : [];
      if (mine.length) return setSelPts(g.additive ? uniq([...selPts, ...mine]) : mine);
      const j = draft.strokes.findIndex((st) => inside(st).length);
      if (j >= 0) pick(j, inside(draft.strokes[j]));
    }
  };

  const onDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const hit = hitOf(e.target);
    if (active !== "select" || hit?.p == null || hit.s !== sel) return;
    setSelPts([hit.p]);
    toggleCorner([hit.p]);
  };

  // eslint-disable-next-line react-hooks/refs -- latest handlers for the keydown listener above (it can't sit below the early return)
  keys.current = {
    undo,
    redo,
    delete: deleteSelection,
    corner: () => toggleCorner(),
    smooth,
    selectAll: () => {
      if (stroke) setSelPts(stroke.map((_, k) => k));
    },
    escape: () => {
      if (gesture.current?.kind === "draw" || gesture.current?.kind === "box") {
        gesture.current = null;
        setDrawing(null);
        setBox(null);
        setBusy(false);
      } else if (selPts.length) setSelPts([]);
      else pick(-1);
    },
    finish: () => pick(-1),
    zoomIn: () => zoomBy(1.4),
    zoomOut: () => zoomBy(1 / 1.4),
    fit: () => setView(null),
    nudge,
  };

  const doSave = async () => {
    setMsg(null);
    if (!draft.char.trim()) return setMsg({ ok: false, text: "Type the letter first." });
    const strokes = draft.strokes.filter((s) => s.length >= 2);
    if (!strokes.length && !draft.useGlyph) return setMsg({ ok: false, text: "Draw at least one stroke." });
    try {
      await save.mutateAsync({
        script: draft.script,
        char: draft.char.trim(),
        name: draft.name.trim(),
        strokes: strokes.length ? strokes : null,
        width: Math.round(width),
        useGlyph: draft.useGlyph,
        glyph: draft.glyph,
        instructions: strokes.map((_, i) => draft.instructions[i]?.trim() ?? ""),
      });
      setMsg({ ok: true, text: "Saved! Kids will see the new path next time they open this letter." });
      if (!key) navigate(`/grownups/letters/edit?key=${encodeURIComponent(letterKey(draft.script, draft.char.trim()))}`, { replace: true });
    } catch (e) {
      setMsg({ ok: false, text: apiError(e, "Couldn't save the letter.") });
    }
  };

  const builtin = key ? findBuiltin(key) : undefined;
  const sliders: { k: keyof GlyphFit; label: string; min: number; max: number; step: number }[] = [
    { k: "dx", label: "Left / right", min: -80, max: 80, step: 1 },
    { k: "dy", label: "Up / down", min: -80, max: 80, step: 1 },
    { k: "scale", label: "Size", min: 0.5, max: 1.8, step: 0.02 },
  ];

  const allSharp = !!stroke && selPts.length > 0 && selPts.every((k) => stroke[k]?.[2]);
  const anchor = stroke && stroke.length ? (front ? stroke[0] : stroke[stroke.length - 1]) : null;
  const cursor =
    active === "pan" ? (busy ? "cursor-grabbing" : "cursor-grab") : active === "zoom" ? "cursor-zoom-in" : active === "add" ? "cursor-crosshair" : active === "remove" ? "cursor-pointer" : "cursor-default";
  const g = guide && (layout ?? guide);

  return (
    <div className="space-y-4 pb-10">
      <PageHeader title={key ? `Edit ${draft.char}` : "New letter"} emoji="🖍️" back={`/grownups/letters?script=${draft.script}`} />

      {!key && (
        <div className="card-kid grid grid-cols-3 gap-2">
          <select className="col-span-3 rounded-xl border-2 bg-card px-3 py-2 sm:col-span-1" value={draft.script} onChange={(e) => set({ script: e.target.value as ScriptId })}>
            {SCRIPTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <input className="rounded-xl border-2 bg-card px-3 py-2 text-2xl" style={{ fontFamily: cssFontFor(draft.script) }} placeholder="Letter" maxLength={8} value={draft.char} onChange={(e) => set({ char: e.target.value })} />
          <input className="rounded-xl border-2 bg-card px-3 py-2" placeholder="Spoken name (e.g. kha)" maxLength={30} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
          <label className="col-span-3 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={draft.useGlyph} onChange={(e) => set({ useGlyph: e.target.checked })} />
            Show the font&apos;s letter shape as the tracing guide
          </label>
        </div>
      )}

      {trying && resolved ? (
        <div>
          <TraceBoard key={JSON.stringify(draft.strokes)} r={resolved} ruling="4" lane="wide" onDone={() => setTrying(false)} />
          <button className="btn-ghost mt-3 w-full py-3" onClick={() => setTrying(false)}>
            ✖ Back to editing
          </button>
        </div>
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
            {/* ---- Editor window: action bar / tool rail + canvas / status bar ---- */}
            <div className="overflow-hidden rounded-3xl border-2 border-b-[5px] bg-card lg:sticky lg:top-2">
              <div className="flex flex-wrap items-center gap-0.5 border-b-2 bg-muted/50 px-1.5 py-1">
                <IconBtn label="Undo (Ctrl+Z)" onClick={undo} disabled={!hist.past}>
                  <Undo2 className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!hist.future}>
                  <Redo2 className="h-4 w-4" />
                </IconBtn>
                <Sep />
                <IconBtn wide label={selPts.length ? "Smooth picked points (S)" : "Smooth the whole stroke (S)"} onClick={smooth} disabled={!stroke || stroke.length < 2}>
                  <Spline className="h-4 w-4" /> Smooth
                </IconBtn>
                <IconBtn wide label={allSharp ? "Make points smooth (C)" : "Make points sharp corners (C)"} onClick={() => toggleCorner()} disabled={!selPts.length} active={allSharp}>
                  <Diamond className="h-4 w-4" /> Corner
                </IconBtn>
                <IconBtn label={selPts.length ? "Delete picked points (Delete)" : "Delete picked stroke (Delete)"} onClick={deleteSelection} disabled={!stroke}>
                  <X className="h-4 w-4" />
                </IconBtn>
                <IconBtn wide danger label="Clear all strokes" onClick={clearAll} disabled={!draft.strokes.length}>
                  <Trash2 className="h-4 w-4" /> Clear
                </IconBtn>
                <span className="flex-1" />
                <IconBtn label={showGuide ? "Hide font guide" : "Show font guide"} onClick={() => setShowGuide((s) => !s)} active={showGuide}>
                  {showGuide ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </IconBtn>
                <Sep />
                <IconBtn label="Zoom out (−)" onClick={() => zoomBy(1 / 1.4)} disabled={v.w >= maxW - 0.01}>
                  <ZoomOut className="h-4 w-4" />
                </IconBtn>
                <button type="button" title="Fit (0)" onClick={() => setView(null)} className="w-12 rounded-lg py-1.5 text-center text-xs font-semibold tabular-nums hover:bg-muted">
                  {Math.round(zoom * 100)}%
                </button>
                <IconBtn label="Zoom in (+)" onClick={() => zoomBy(1.4)} disabled={v.w <= minW + 0.01}>
                  <ZoomIn className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Fit letter (0)" onClick={() => setView(null)}>
                  <Maximize className="h-4 w-4" />
                </IconBtn>
              </div>

              <div className="flex">
                <div className="flex shrink-0 flex-col gap-1 border-r-2 bg-muted/50 p-1" role="toolbar" aria-label="Tools" aria-orientation="vertical">
                  {TOOLS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={`${t.label} (${t.key})`}
                      aria-label={t.label}
                      aria-pressed={active === t.id}
                      onClick={() => setTool(t.id)}
                      className={cn("relative grid h-10 w-10 place-items-center rounded-lg transition-colors", active === t.id ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/80 hover:bg-muted")}
                    >
                      <t.Icon className="h-5 w-5" />
                      <span className="absolute bottom-0.5 right-1 text-[9px] font-bold leading-none opacity-60">{t.key}</span>
                    </button>
                  ))}
                </div>

                <div className="relative min-w-0 flex-1 bg-background">
                  <svg
                    ref={svgRef}
                    viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}
                    className={cn("mx-auto block max-h-[70dvh] w-full touch-none select-none", cursor)}
                    style={{ aspectRatio: `${base.w} / ${base.h}` }}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    onPointerLeave={() => {
                      if (!gesture.current) {
                        setHover(null);
                        setHot(null);
                      }
                    }}
                    onDoubleClick={onDoubleClick}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <Ruling kind="4" x1={v.x - 50} x2={v.x + v.w + 50} />
                    {/* letter box edges */}
                    <line x1={0} x2={0} y1={-VIEW_PAD_Y} y2={330} stroke="hsl(var(--muted-foreground) / 0.25)" strokeWidth={px(1)} strokeDasharray={`${px(4)} ${px(4)}`} />
                    <line x1={width} x2={width} y1={-VIEW_PAD_Y} y2={330} stroke="hsl(var(--muted-foreground) / 0.25)" strokeWidth={px(1)} strokeDasharray={`${px(4)} ${px(4)}`} />
                    {showGuide && g && (
                      <text x={g.x} y={g.y} fontFamily={g.family} fontSize={g.size} fill="hsl(var(--muted-foreground) / 0.22)" style={{ pointerEvents: "none" }}>
                        {draft.char}
                      </text>
                    )}
                    {draft.strokes.map((st, i) => {
                      const on = i === sel;
                      const doomed = active === "remove" && hot?.s === i && hot.p == null;
                      return (
                        <g key={i}>
                          {/* wide invisible line = easy to hit */}
                          <path data-s={i} d={strokeToPath(st)} fill="none" stroke="transparent" strokeWidth={px(18)} strokeLinecap="round" strokeLinejoin="round" />
                          <path
                            d={strokeToPath(st)}
                            fill="none"
                            stroke={doomed ? "hsl(var(--destructive))" : on ? "hsl(var(--primary))" : "hsl(var(--muted-foreground) / 0.6)"}
                            strokeWidth={on || doomed ? px(3.5) : px(2.5)}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ pointerEvents: "none" }}
                          />
                          <g style={{ pointerEvents: "none" }} opacity={on || sel < 0 ? 1 : 0.7}>
                            <circle cx={st[0][0]} cy={st[0][1]} r={px(9)} fill="#22c55e" stroke="white" strokeWidth={px(2)} />
                            <text x={st[0][0]} y={st[0][1] + px(4)} textAnchor="middle" fontSize={px(11)} fontWeight={700} fill="white">
                              {i + 1}
                            </text>
                            {st.length > 1 && (
                              // end marker shows the writing direction
                              <circle cx={st[st.length - 1][0]} cy={st[st.length - 1][1]} r={px(4)} fill={on ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))"} />
                            )}
                          </g>
                        </g>
                      );
                    })}
                    {/* Pen preview: rubber-band line from the end being extended */}
                    {active === "add" && !busy && hover && anchor && !hot && (
                      <line x1={anchor[0]} y1={anchor[1]} x2={hover.x} y2={hover.y} stroke="hsl(var(--primary))" strokeWidth={px(1.5)} strokeDasharray={`${px(5)} ${px(4)}`} style={{ pointerEvents: "none" }} />
                    )}
                    {stroke?.map((q, k) => {
                      const on = selPts.includes(k);
                      const doomed = active === "remove" && hot?.s === sel && hot.p === k;
                      const r = px(on ? 5.5 : 4.5);
                      const fill = doomed ? "hsl(var(--destructive))" : on ? "hsl(var(--primary))" : "white";
                      const line = doomed ? "hsl(var(--destructive))" : "hsl(var(--primary-deep))";
                      return (
                        <g key={k} data-s={sel} data-p={k} style={{ cursor: active === "remove" ? "pointer" : active === "select" || active === "add" ? "move" : undefined }}>
                          <circle cx={q[0]} cy={q[1]} r={px(12)} fill="transparent" />
                          {q[2] ? (
                            <rect x={q[0] - r} y={q[1] - r} width={r * 2} height={r * 2} fill={fill} stroke={line} strokeWidth={px(1.5)} transform={`rotate(45 ${q[0]} ${q[1]})`} />
                          ) : (
                            <circle cx={q[0]} cy={q[1]} r={r} fill={fill} stroke={line} strokeWidth={px(1.5)} />
                          )}
                        </g>
                      );
                    })}
                    {drawing && <polyline points={drawing.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="hsl(var(--secondary))" strokeWidth={px(4)} strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: "none" }} />}
                    {box && (() => {
                      const r = rectOf(box.a, box.b);
                      return <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="hsl(var(--primary) / 0.08)" stroke="hsl(var(--primary))" strokeWidth={px(1)} strokeDasharray={`${px(4)} ${px(3)}`} style={{ pointerEvents: "none" }} />;
                    })()}
                  </svg>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t-2 bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
                <p className="flex-1">{TOOLS.find((t) => t.id === active)!.hint}</p>
                <div className="shrink-0 text-right tabular-nums">
                  <div>{stroke ? `Stroke ${sel + 1} · ${selPts.length ? `${selPts.length}/` : ""}${stroke.length} pts` : "No stroke picked"}</div>
                  <div>{hover ? `${Math.round(hover.x)}, ${Math.round(hover.y)}` : " "}</div>
                </div>
              </div>
            </div>

            {/* ---- Side panel: strokes (layers), auto-trace, letter box ---- */}
            <aside className="space-y-4">
              <section className="card-kid space-y-2 p-3">
                <div className="flex items-center">
                  <h3 className="flex-1 font-bold">Strokes</h3>
                  <span className="text-xs text-muted-foreground">in writing order</span>
                </div>
                {!draft.strokes.length && <p className="text-sm text-muted-foreground">No strokes yet. Pick the pen (P) and click or drag on the canvas.</p>}
                <ul className="space-y-1">
                  {draft.strokes.map((s, i) => {
                    const on = i === sel;
                    return (
                      <li key={i} className={cn("rounded-xl border-2 p-1.5", on ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/60")} onClick={() => pick(i)}>
                        <div className="flex items-center gap-1">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">{i + 1}</span>
                          <span className="flex-1 truncate pl-1 text-sm">{s.length} pts</span>
                          <button className="rounded p-1 hover:bg-muted disabled:opacity-30" title="Move earlier" aria-label="Move earlier" disabled={i === 0} onClick={(e) => { e.stopPropagation(); moveStroke(i, -1); }}>
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button className="rounded p-1 hover:bg-muted disabled:opacity-30" title="Move later" aria-label="Move later" disabled={i === draft.strokes.length - 1} onClick={(e) => { e.stopPropagation(); moveStroke(i, 1); }}>
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button className="rounded p-1 hover:bg-muted" title="Reverse direction" aria-label="Reverse direction" onClick={(e) => { e.stopPropagation(); setStroke(i, (st) => [...st].reverse()); }}>
                            <Repeat className="h-3.5 w-3.5" />
                          </button>
                          <button className="rounded p-1 hover:bg-muted disabled:opacity-30" title="Fewer points" aria-label="Fewer points" disabled={s.length < 3} onClick={(e) => { e.stopPropagation(); simplifyStroke(i); }}>
                            <Waypoints className="h-3.5 w-3.5" />
                          </button>
                          <button className="rounded p-1 text-destructive hover:bg-destructive/10" title="Delete stroke" aria-label="Delete stroke" onClick={(e) => { e.stopPropagation(); deleteStroke(i); }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {on && (
                          <input
                            className="mt-1.5 w-full rounded-lg border-2 bg-card px-2 py-1 text-sm"
                            value={draft.instructions[i] ?? ""}
                            placeholder={describeStroke(s, i, draft.strokes.length)}
                            maxLength={200}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraft((d) => {
                                if (!d) return d;
                                const ins = padTo([...d.instructions], d.strokes.length);
                                ins[i] = val;
                                return { ...d, instructions: ins };
                              });
                            }}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Auto-trace: start from the font, then tidy */}
              <section className="card-kid space-y-2 p-3">
                <h3 className="font-bold">🤖 Auto-trace from the font</h3>
                <div className="flex gap-1 rounded-xl bg-muted p-1 text-xs font-semibold">
                  {DETAIL.map((d) => (
                    <button key={d.id} onClick={() => setDetail(d.id)} className={cn("flex-1 rounded-lg px-2 py-1", detail === d.id ? "bg-card shadow-sm" : "text-muted-foreground")}>
                      {d.label}
                    </button>
                  ))}
                </div>
                <button className="btn-primary w-full px-4 py-2 text-sm" disabled={!draft.char} onClick={() => autoTrace(DETAIL.find((d) => d.id === detail)!.eps)}>
                  Trace it
                </button>
                <p className="text-xs text-muted-foreground">{draft.char ? "Makes starter strokes from the letter's shape. Fewer points are easier to adjust." : "Type the letter first."}</p>
              </section>

              <section className="card-kid space-y-3 p-3">
                <h3 className="font-bold">Letter box</h3>
                {draft.useGlyph ? (
                  sliders.map((s) => (
                    <label key={s.k} className="block text-sm font-semibold">
                      {s.label}: <span className="tabular-nums text-muted-foreground">{draft.glyph[s.k]}</span>
                      <input type="range" className="w-full" min={s.min} max={s.max} step={s.step} value={draft.glyph[s.k]} onChange={(e) => set({ glyph: { ...draft.glyph, [s.k]: Number(e.target.value) } })} />
                    </label>
                  ))
                ) : (
                  <label className="block text-sm font-semibold">
                    Width: <span className="tabular-nums text-muted-foreground">{draft.width}</span>
                    <input type="range" className="w-full" min={30} max={300} value={draft.width} onChange={(e) => set({ width: Number(e.target.value) })} />
                  </label>
                )}
              </section>
            </aside>
          </div>

          {msg && <p className={cn("text-center font-semibold", msg.ok ? "text-emerald-600" : "text-destructive")}>{msg.text}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost py-3" disabled={!resolved || !draft.strokes.length} onClick={() => setTrying(true)}>
              ▶ Try it
            </button>
            <button className="btn-primary py-3" disabled={save.isPending} onClick={doSave}>
              {save.isPending ? "Saving…" : "Save 💾"}
            </button>
          </div>
          {key && (source?.overridden || source?.custom) && (
            <button
              className="btn-ghost w-full py-2 text-sm text-destructive"
              onClick={async () => {
                if (!confirm(builtin ? "Reset this letter to the built-in path?" : "Delete this custom letter?")) return;
                await reset.mutateAsync(key);
                if (builtin) {
                  setDraft(null);
                  pick(0);
                } else navigate(`/grownups/letters?script=${draft.script}`);
              }}
            >
              {builtin ? "↺ Reset to built-in path" : "🗑️ Delete letter"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
