import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/router";
import { ArrowDown, ArrowUp, Maximize, Redo2, Repeat, Trash2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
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

type Tool = "move" | "add" | "erase" | "draw" | "pan";

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: "move", label: "✋ Move", hint: "Drag a point to move it. Tap a line to pick that stroke. Delete / C keys work too." },
  { id: "add", label: "➕ Add", hint: "Tap a line to add a point there, or tap empty space to extend the picked stroke." },
  { id: "erase", label: "✖ Remove", hint: "Tap a point to remove it. Tap a line to remove the whole stroke." },
  { id: "draw", label: "✍️ Draw", hint: "Draw a new stroke with your finger or pencil, in the direction kids should write it." },
  { id: "pan", label: "🖐 Pan", hint: "Drag to move around. Pinch or use the mouse wheel to zoom." },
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

/** Distance from p to segment ab, and where along it (0..1). */
function segDist(p: XY, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / len2));
  return { d: Math.hypot(p.x - (a[0] + t * dx), p.y - (a[1] + t * dy)), t };
}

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
  const [sel, setSel] = useState(0);
  const [selPt, setSelPt] = useState<number | null>(null);
  const [tool, setTool] = useState<Tool>("move");
  const [trying, setTrying] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ s: number; p: number } | null>(null);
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
  const panRef = useRef<{ x: number; y: number; view: View } | null>(null);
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
        const nw = Math.max(base.w / 8, Math.min(base.w * 1.5, c.w / f));
        const k = nw / c.w;
        const cx = at?.x ?? c.x + c.w / 2, cy = at?.y ?? c.y + c.h / 2;
        return { x: cx - (cx - c.x) * k, y: cy - (cy - c.y) * k, w: nw, h: c.h * k };
      });
    },
    [base]
  );

  // Mouse-wheel / trackpad zoom (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const m = el.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      zoomBy(Math.exp(-e.deltaY * 0.0015), { x: p.x, y: p.y });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy, loaded, trying]);

  // Keyboard shortcuts (handlers live below the early return, so go through a ref).
  const keys = useRef<Record<string, () => void>>({});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const k = keys.current;
      const mod = e.ctrlKey || e.metaKey;
      const run = (name: string) => {
        e.preventDefault();
        k[name]?.();
      };
      if (mod && e.key.toLowerCase() === "z") run(e.shiftKey ? "redo" : "undo");
      else if (mod && e.key.toLowerCase() === "y") run("redo");
      else if (e.key === "Delete" || e.key === "Backspace") run("deletePoint");
      else if (e.key.toLowerCase() === "c" && !mod) run("corner");
      else if (e.key === "+" || e.key === "=") run("zoomIn");
      else if (e.key === "-") run("zoomOut");
      else if (e.key === "0") run("fit");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!draft) return <div className="card-kid animate-pulse py-16 text-center">Loading letter…</div>;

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
  const undo = () => {
    const prev = history.current.past.pop();
    if (!prev) return;
    history.current.future.push({ strokes: draft.strokes, instructions: draft.instructions });
    set(prev);
    setSelPt(null);
    setSel((i) => Math.min(i, Math.max(0, prev.strokes.length - 1)));
    syncHist();
  };
  const redo = () => {
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push({ strokes: draft.strokes, instructions: draft.instructions });
    set(next);
    setSelPt(null);
    syncHist();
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
    setSelPt(null);
    setMsg({ ok: true, text: `Traced ${st.length} stroke${st.length === 1 ? "" : "s"}. Check the order and direction, then tidy the points.` });
  };
  /** Size of handles etc. in letter units for a given on-screen pixel size. */
  const px = (n: number) => n / scale;

  const toLocal = (e: React.PointerEvent): XY | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: Math.round(p.x), y: Math.round(p.y) };
  };

  const startPinchIfTwo = () => {
    const pts = [...pointers.current.values()];
    if (pts.length !== 2) return false;
    // Second finger: stop whatever the first one was doing and zoom/pan instead.
    drag.current = null;
    if (drawingRef.current) setDrawing(null);
    panRef.current = null;
    const [a, b] = pts;
    pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: v };
    return true;
  };

  const onBgDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgRef.current?.setPointerCapture(e.pointerId);
    if (startPinchIfTwo()) return;
    const p = toLocal(e);
    if (!p) return;
    if (tool === "pan" || e.button === 1) {
      panRef.current = { x: e.clientX, y: e.clientY, view: v };
    } else if (tool === "draw") {
      setDrawing([p]);
    } else if (tool === "add") {
      if (!draft.strokes.length || !draft.strokes[sel]) {
        setStrokes((s) => [...s, [[p.x, p.y]] as unknown as Stroke], (i) => [...i, ""]);
        setSel(draft.strokes.length);
        setSelPt(0);
      } else {
        setStrokes((s) => s.map((st, i) => (i === sel ? [...st, [p.x, p.y] as Pt] : st)));
        setSelPt(draft.strokes[sel].length);
      }
    } else {
      setSelPt(null);
    }
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = svgRef.current?.getScreenCTM();
    if (pinch.current && pointers.current.size === 2 && m) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const st = pinch.current;
      const f = dist / (st.dist || 1);
      const nw = Math.max(base.w / 8, Math.min(base.w * 1.5, st.view.w / f));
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
    if (panRef.current && m) {
      const pr = panRef.current;
      setView({ ...pr.view, x: pr.view.x - (e.clientX - pr.x) / m.a, y: pr.view.y - (e.clientY - pr.y) / m.d });
      return;
    }
    const p = toLocal(e);
    if (!p) return;
    const drawing = drawingRef.current;
    if (drawing) {
      const last = drawing[drawing.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) >= px(3)) {
        drawing.push(p);
        setDrawing(drawing);
      }
    } else if (drag.current) {
      const { s, p: pi } = drag.current;
      setStrokes((all) => all.map((st, i) => (i === s ? st.map((q, k) => (k === pi ? ((q[2] ? [p.x, p.y, 1] : [p.x, p.y]) as Pt) : q)) : st)), undefined, true);
    }
  };
  const onUp = (e?: React.PointerEvent) => {
    if (e) pointers.current.delete(e.pointerId);
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null;
      return;
    }
    panRef.current = null;
    const drawing = drawingRef.current;
    if (drawing) {
      if (drawing.length > 2) {
        // Fewer points when zoomed out, more when zoomed in.
        const st = toStroke(simplify(drawing, Math.max(1.5, px(4))));
        setStrokes((s) => [...s, st], (i) => [...i, ""]);
        setSel(draft.strokes.length);
      }
      setDrawing(null);
    }
    drag.current = null;
  };

  /** Tap on a stroke's line: pick it, add a point there, or remove it. */
  const onLineDown = (e: React.PointerEvent, i: number) => {
    if (tool === "draw" || tool === "pan") return;
    e.stopPropagation();
    const p = toLocal(e);
    if (tool === "erase") {
      setStrokes((all) => all.filter((_, k) => k !== i), (ins) => ins.filter((_, k) => k !== i));
      setSel((cur) => Math.max(0, cur > i ? cur - 1 : Math.min(cur, draft.strokes.length - 2)));
      setSelPt(null);
      return;
    }
    setSel(i);
    if (tool === "add" && p) {
      const st = draft.strokes[i];
      let best = { k: 0, d: Infinity };
      for (let k = 0; k < st.length - 1; k++) {
        const { d } = segDist(p, st[k], st[k + 1]);
        if (d < best.d) best = { k, d };
      }
      setStrokes((all) => all.map((s2, n) => (n === i ? [...s2.slice(0, best.k + 1), [p.x, p.y] as Pt, ...s2.slice(best.k + 1)] : s2)));
      // Let the new point be dragged straight away (the insert above is the undo step).
      drag.current = { s: i, p: best.k + 1 };
      svgRef.current?.setPointerCapture(e.pointerId);
      setSelPt(best.k + 1);
    } else setSelPt(null);
  };

  /** Tap on a point handle: drag it, or remove it with the eraser. */
  const onPointDown = (e: React.PointerEvent, k: number) => {
    if (tool === "draw" || tool === "pan") return;
    e.stopPropagation();
    if (tool === "erase") {
      setStrokes((all) => all.map((st, i) => (i === sel ? st.filter((_, n) => n !== k) : st)).filter((st) => st.length > 0));
      setSelPt(null);
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgRef.current?.setPointerCapture(e.pointerId);
    remember();
    drag.current = { s: sel, p: k };
    setSelPt(k);
  };

  const stroke = draft.strokes[sel];
  const togglCorner = () => {
    if (selPt == null) return;
    setStrokes((all) => all.map((st, i) => (i === sel ? st.map((q, k) => (k === selPt ? ((q[2] ? [q[0], q[1]] : [q[0], q[1], 1]) as Pt) : q)) : st)));
  };
  const deletePoint = () => {
    if (selPt == null) return;
    setStrokes((all) => all.map((st, i) => (i === sel ? st.filter((_, k) => k !== selPt) : st)).filter((st) => st.length > 0));
    setSelPt(null);
  };
  const insertAfter = () => {
    if (selPt == null || !stroke) return;
    const a = stroke[selPt];
    const b = stroke[selPt + 1] ?? [a[0] + 20, a[1]];
    const mid: Pt = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
    setStrokes((all) => all.map((st, i) => (i === sel ? [...st.slice(0, selPt + 1), mid, ...st.slice(selPt + 1)] : st)));
    setSelPt(selPt + 1);
  };
  /** Fewer points along the picked stroke (keeps sharp corners). */
  const simplifyStroke = () => {
    if (!stroke || stroke.length < 3) return;
    const corners = new Set(stroke.map((q, k) => (q[2] ? k : -1)).filter((k) => k >= 0));
    // Simplify each run between corners so corners stay put.
    const out: Pt[] = [];
    let start = 0;
    const cut = [...corners, stroke.length - 1].sort((a, b) => a - b);
    for (const end of cut) {
      if (end <= start) continue;
      const run = simplify(stroke.slice(start, end + 1).map((q) => ({ x: q[0], y: q[1] })), Math.max(3, px(6)));
      const pts = toStroke(run);
      if (corners.has(end)) pts[pts.length - 1] = [pts[pts.length - 1][0], pts[pts.length - 1][1], 1];
      out.push(...(out.length ? pts.slice(1) : pts));
      start = end;
    }
    if (out.length >= 2 && out.length < stroke.length) setStrokes((all) => all.map((st, i) => (i === sel ? out : st)));
    setSelPt(null);
  };
  /** Make every point in the picked stroke smooth, or every point sharp. */
  const setAllCorners = (sharp: boolean) => {
    if (!stroke) return;
    setStrokes((all) => all.map((st, i) => (i === sel ? st.map((q, k) => ((sharp && k > 0 && k < st.length - 1 ? [q[0], q[1], 1] : [q[0], q[1]]) as Pt)) : st)));
  };

  const moveStroke = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= draft.strokes.length) return;
    const swap = <T,>(arr: T[]) => {
      const n = [...arr];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    };
    setStrokes(swap, (ins) => swap(ins.length < draft.strokes.length ? [...ins, ...Array(draft.strokes.length - ins.length).fill("")] : ins));
    setSel(j);
  };

  // eslint-disable-next-line react-hooks/refs -- latest handlers for the keydown listener above (it can't sit below the early return)
  keys.current = { undo, redo, deletePoint, corner: togglCorner, zoomIn: () => zoomBy(1.4), zoomOut: () => zoomBy(1 / 1.4), fit: () => setView(null) };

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
          {/* Auto-trace: start from the font, then tidy */}
          <section className="card-kid space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto font-bold">🤖 Auto-trace from the font</h3>
              <div className="flex gap-1 rounded-xl bg-muted p-1 text-xs font-semibold">
                {DETAIL.map((d) => (
                  <button key={d.id} onClick={() => setDetail(d.id)} className={`rounded-lg px-2 py-1 ${detail === d.id ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
                    {d.label}
                  </button>
                ))}
              </div>
              <button className="btn-primary px-4 py-2 text-sm" disabled={!draft.char} onClick={() => autoTrace(DETAIL.find((d) => d.id === detail)!.eps)}>
                Trace it
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {draft.char ? "Makes starter strokes from the letter's shape. Fewer points are easier to adjust." : "Type the letter first."}
            </p>
          </section>

          <div className="sticky top-0 z-20 space-y-2 bg-background/90 py-1 backdrop-blur-sm">
            <div className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1 text-sm font-semibold">
              {TOOLS.map((t) => (
                <button key={t.id} onClick={() => setTool(t.id)} className={`flex-1 whitespace-nowrap rounded-xl px-2 py-2 ${tool === t.id ? "bg-card shadow-sm" : "text-muted-foreground"}`} aria-pressed={tool === t.id}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button className="btn-ghost p-2" onClick={undo} disabled={!hist.past} aria-label="Undo" title="Undo (Ctrl+Z)">
                <Undo2 className="h-4 w-4" />
              </button>
              <button className="btn-ghost p-2" onClick={redo} disabled={!hist.future} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                <Redo2 className="h-4 w-4" />
              </button>
              <span className="mx-1 h-6 w-px bg-border" />
              <button className="btn-ghost p-2" onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom out" title="Zoom out (−)">
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
              <button className="btn-ghost p-2" onClick={() => zoomBy(1.4)} aria-label="Zoom in" title="Zoom in (+)">
                <ZoomIn className="h-4 w-4" />
              </button>
              <button className="btn-ghost p-2" onClick={() => setView(null)} aria-label="Fit letter" title="Fit (0)">
                <Maximize className="h-4 w-4" />
              </button>
              <span className="mx-1 h-6 w-px bg-border" />
              <label className="flex items-center gap-1 text-xs font-semibold">
                <input type="checkbox" checked={showGuide} onChange={(e) => setShowGuide(e.target.checked)} /> Font guide
              </label>
            </div>
          </div>

          <div className="card-kid p-2">
            <svg
              ref={svgRef}
              viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}
              className={`mx-auto block max-h-[65dvh] w-full touch-none select-none ${tool === "pan" ? "cursor-grab" : tool === "draw" ? "cursor-crosshair" : ""}`}
              style={{ aspectRatio: `${base.w} / ${base.h}` }}
              onPointerDown={onBgDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <Ruling kind="4" x1={-VIEW_PAD_X - 400} x2={width + VIEW_PAD_X + 400} />
              {/* letter box edges */}
              <line x1={0} x2={0} y1={-VIEW_PAD_Y} y2={330} stroke="hsl(var(--muted-foreground) / 0.25)" strokeWidth={px(1)} strokeDasharray={`${px(4)} ${px(4)}`} />
              <line x1={width} x2={width} y1={-VIEW_PAD_Y} y2={330} stroke="hsl(var(--muted-foreground) / 0.25)" strokeWidth={px(1)} strokeDasharray={`${px(4)} ${px(4)}`} />
              {showGuide && (layout ?? guide) && (
                <text x={(layout ?? guide)!.x} y={(layout ?? guide)!.y} fontFamily={(layout ?? guide)!.family} fontSize={(layout ?? guide)!.size} fill="hsl(var(--muted-foreground) / 0.22)" style={{ pointerEvents: "none" }}>
                  {draft.char}
                </text>
              )}
              {draft.strokes.map((st, i) => (
                <g key={i}>
                  {/* wide invisible line = easy to tap */}
                  <path d={strokeToPath(st)} fill="none" stroke="transparent" strokeWidth={px(22)} strokeLinecap="round" onPointerDown={(e) => onLineDown(e, i)} style={{ cursor: tool === "erase" ? "not-allowed" : tool === "add" ? "copy" : "pointer" }} />
                  <path
                    d={strokeToPath(st)}
                    fill="none"
                    stroke={tool === "erase" ? "hsl(var(--destructive) / 0.7)" : i === sel ? "hsl(var(--primary))" : "hsl(var(--muted-foreground) / 0.6)"}
                    strokeWidth={i === sel ? px(4) : px(3)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ pointerEvents: "none" }}
                  />
                  <circle cx={st[0][0]} cy={st[0][1]} r={px(9)} fill="#22c55e" stroke="white" strokeWidth={px(2)} style={{ pointerEvents: "none" }} />
                  <text x={st[0][0]} y={st[0][1] + px(4)} textAnchor="middle" fontSize={px(11)} fontWeight={700} fill="white" style={{ pointerEvents: "none" }}>
                    {i + 1}
                  </text>
                  {st.length > 1 && (
                    // direction arrow at the end of each stroke
                    <circle cx={st[st.length - 1][0]} cy={st[st.length - 1][1]} r={px(4)} fill={i === sel ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))"} style={{ pointerEvents: "none" }} />
                  )}
                </g>
              ))}
              {stroke?.map((q, k) => {
                const on = k === selPt;
                const r = px(on ? 6 : 4.5);
                return (
                  <g key={k} onPointerDown={(e) => onPointDown(e, k)} style={{ cursor: tool === "erase" ? "not-allowed" : "grab" }}>
                    <circle cx={q[0]} cy={q[1]} r={px(14)} fill="transparent" />
                    {q[2] ? (
                      <rect x={q[0] - r} y={q[1] - r} width={r * 2} height={r * 2} fill={on ? "hsl(var(--secondary))" : "white"} stroke="hsl(var(--primary-deep))" strokeWidth={px(1.5)} transform={`rotate(45 ${q[0]} ${q[1]})`} />
                    ) : (
                      <circle cx={q[0]} cy={q[1]} r={r} fill={on ? "hsl(var(--secondary))" : "white"} stroke="hsl(var(--primary-deep))" strokeWidth={px(1.5)} />
                    )}
                  </g>
                );
              })}
              {drawing && <polyline points={drawing.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="hsl(var(--secondary))" strokeWidth={px(4)} strokeLinecap="round" />}
            </svg>
            <p className="mt-1 text-center text-xs text-muted-foreground">{TOOLS.find((t) => t.id === tool)!.hint}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost flex-1 px-3 py-2 text-sm" disabled={selPt == null} onClick={togglCorner} title="C">
              {selPt != null && stroke?.[selPt]?.[2] ? "● Make smooth" : "◆ Make sharp corner"}
            </button>
            <button className="btn-ghost flex-1 px-3 py-2 text-sm" disabled={selPt == null} onClick={insertAfter}>
              ➕ Point after
            </button>
            <button className="btn-ghost flex-1 px-3 py-2 text-sm text-destructive" disabled={selPt == null} onClick={deletePoint} title="Delete">
              ✖ Remove point
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost flex-1 px-3 py-2 text-sm" disabled={!stroke || stroke.length < 3} onClick={simplifyStroke}>
              🧹 Fewer points
            </button>
            <button className="btn-ghost flex-1 px-3 py-2 text-sm" disabled={!stroke} onClick={() => setAllCorners(false)}>
              〰️ All smooth
            </button>
            <button className="btn-ghost flex-1 px-3 py-2 text-sm" disabled={!stroke} onClick={() => setAllCorners(true)}>
              📐 All sharp
            </button>
          </div>

          <section className="card-kid space-y-2">
            <h3 className="font-bold">Strokes, in writing order</h3>
            {!draft.strokes.length && <p className="text-sm text-muted-foreground">No strokes yet. Use ✍️ Draw a stroke.</p>}
            {draft.strokes.map((s, i) => (
              <div key={i} className={`rounded-2xl border-2 p-2 ${i === sel ? "border-primary" : ""}`} onClick={() => setSel(i)}>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">{i + 1}</span>
                  <span className="flex-1 text-sm text-muted-foreground">{s.length} points</span>
                  <button className="p-1.5" aria-label="Move earlier" onClick={(e) => { e.stopPropagation(); moveStroke(i, -1); }}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button className="p-1.5" aria-label="Move later" onClick={(e) => { e.stopPropagation(); moveStroke(i, 1); }}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button className="p-1.5" aria-label="Reverse direction" title="Reverse direction" onClick={(e) => { e.stopPropagation(); setStrokes((all) => all.map((st, k) => (k === i ? [...st].reverse() : st))); }}>
                    <Repeat className="h-4 w-4" />
                  </button>
                  <button
                    className="p-1.5 text-destructive"
                    aria-label="Delete stroke"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStrokes((all) => all.filter((_, k) => k !== i), (ins) => ins.filter((_, k) => k !== i));
                      setSel(Math.max(0, i - 1));
                      setSelPt(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  className="mt-2 w-full rounded-xl border-2 bg-card px-3 py-1.5 text-sm"
                  value={draft.instructions[i] ?? ""}
                  placeholder={describeStroke(s, i, draft.strokes.length)}
                  maxLength={200}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDraft((d) => {
                      if (!d) return d;
                      const ins = [...d.instructions];
                      while (ins.length < d.strokes.length) ins.push("");
                      ins[i] = v;
                      return { ...d, instructions: ins };
                    });
                  }}
                />
              </div>
            ))}
          </section>

          <section className="card-kid space-y-3">
            <h3 className="font-bold">Letter box</h3>
            {draft.useGlyph ? (
              <>
                {sliders.map((s) => (
                  <label key={s.k} className="block text-sm font-semibold">
                    {s.label}: <span className="tabular-nums text-muted-foreground">{draft.glyph[s.k]}</span>
                    <input type="range" className="w-full" min={s.min} max={s.max} step={s.step} value={draft.glyph[s.k]} onChange={(e) => set({ glyph: { ...draft.glyph, [s.k]: Number(e.target.value) } })} />
                  </label>
                ))}
              </>
            ) : (
              <label className="block text-sm font-semibold">
                Width: <span className="tabular-nums text-muted-foreground">{draft.width}</span>
                <input type="range" className="w-full" min={30} max={300} value={draft.width} onChange={(e) => set({ width: Number(e.target.value) })} />
              </label>
            )}
          </section>

          {msg && <p className={`text-center font-semibold ${msg.ok ? "text-emerald-600" : "text-destructive"}`}>{msg.text}</p>}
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
                  setSel(0);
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
