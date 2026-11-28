import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Eraser, Maximize2, Minimize2, Pencil, Trash2, Undo2, X } from "lucide-react";

type Tool = "pen" | "eraser";
interface Stroke {
  tool: Tool;
  color: string;
  width: number;
  pts: [number, number][];
}

const COLORS = [
  { hex: "#1e293b", name: "black" },
  { hex: "#2563eb", name: "blue" },
  { hex: "#dc2626", name: "red" },
  { hex: "#16a34a", name: "green" },
  { hex: "#f97316", name: "orange" },
  { hex: "#9333ea", name: "purple" },
  { hex: "#ec4899", name: "pink" },
  { hex: "#92400e", name: "brown" },
];
const PEN_SIZES = [
  { w: 2, label: "Thin pen" },
  { w: 4, label: "Medium pen" },
  { w: 8, label: "Thick pen" },
];
const ERASER_SIZES = [
  { w: 14, label: "Small eraser" },
  { w: 30, label: "Medium eraser" },
  { w: 60, label: "Big eraser" },
];

/**
 * Finger / Apple Pencil scratch paper for working things out.
 * Strokes are kept as points so the drawing survives resizes and rotation.
 * Changing `resetKey` (e.g. the question number) wipes it clean.
 */
export function ScratchPad({
  resetKey,
  className = "",
  onClose,
  caption,
}: {
  resetKey?: string | number;
  className?: string;
  onClose?: () => void;
  /** Shown at the top in full screen (e.g. the question), so the kid can still read it */
  caption?: ReactNode;
}) {
  const [full, setFull] = useState(false);
  // Full screen: lock page scroll, Esc leaves.
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const liveRef = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0].hex);
  const [penSize, setPenSize] = useState(PEN_SIZES[1].w);
  const [eraserSize, setEraserSize] = useState(ERASER_SIZES[1].w);
  const [count, setCount] = useState(0);
  /** Circle that follows the eraser so kids can see what will be rubbed out */
  const ringRef = useRef<HTMLDivElement>(null);
  const showRing = (x: number, y: number, on: boolean) => {
    const el = ringRef.current;
    if (!el) return;
    el.style.display = on ? "block" : "none";
    el.style.transform = `translate(${x - eraserSize / 2}px, ${y - eraserSize / 2}px)`;
  };

  useEffect(() => {
    if (tool !== "eraser" && ringRef.current) ringRef.current.style.display = "none";
  }, [tool]);

  const redraw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of [...strokesRef.current, ...(liveRef.current ? [liveRef.current] : [])]) {
      ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }, []);

  // Match the canvas to its box (sharp on retina, keeps strokes on resize).
  useEffect(() => {
    const wrap = wrapRef.current, c = canvasRef.current;
    if (!wrap || !c) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.max(1, Math.round(wrap.clientWidth * dpr));
      c.height = Math.max(1, Math.round(wrap.clientHeight * dpr));
      redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
    // `full` moves the pad into a portal (new canvas element), so re-attach then.
  }, [redraw, full]);

  const clear = useCallback(() => {
    strokesRef.current = [];
    liveRef.current = null;
    setCount(0);
    redraw();
  }, [redraw]);

  useEffect(() => {
    clear();
  }, [resetKey, clear]);

  const pos = (e: React.PointerEvent): [number, number] => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    canvasRef.current!.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    liveRef.current = { tool, color, width: tool === "eraser" ? eraserSize : penSize, pts: [[x, y]] };
    if (tool === "eraser") showRing(x, y, true);
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    if (tool === "eraser") {
      const [x, y] = pos(e);
      // Mouse/pencil hover shows the ring too; fingers only while touching.
      showRing(x, y, e.pointerType !== "touch" || !!liveRef.current);
    }
    const s = liveRef.current;
    if (!s) return;
    // Coalesced events give smooth lines from a fast Apple Pencil.
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const r = canvasRef.current!.getBoundingClientRect();
    for (const ev of evs) s.pts.push([ev.clientX - r.left, ev.clientY - r.top]);
    redraw();
  };
  const up = (e?: React.PointerEvent) => {
    if (e?.pointerType === "touch" || e?.type === "pointerleave") showRing(0, 0, false);
    if (!liveRef.current) return;
    strokesRef.current.push(liveRef.current);
    liveRef.current = null;
    setCount(strokesRef.current.length);
    redraw();
  };

  const btn = (on: boolean) => `flex h-10 w-10 items-center justify-center rounded-xl transition ${on ? "bg-primary text-primary-foreground" : "bg-muted"}`;

  const swatch = "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px] transition";
  const sizeBtn = (on: boolean) => `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${on ? "bg-primary-soft ring-2 ring-primary" : "bg-muted"}`;

  const pad = (
    <div
      className={`flex min-h-0 flex-col overflow-hidden bg-card ${full ? "fixed inset-0 z-[60] safe-bottom" : `rounded-3xl border-2 ${className}`}`}
      role={full ? "dialog" : undefined}
      aria-modal={full || undefined}
      aria-label={full ? "Scratch pad, full screen" : undefined}
    >
      <div className="flex items-center gap-1.5 p-1.5 pb-1">
        <span className="px-1 text-sm font-bold">✏️ Scratch pad</span>
        <div className="flex-1" />
        <button
          type="button"
          className={btn(false)}
          disabled={!count}
          onClick={() => {
            strokesRef.current.pop();
            setCount(strokesRef.current.length);
            redraw();
          }}
          aria-label="Undo"
          title="Undo"
        >
          <Undo2 className="h-5 w-5" />
        </button>
        <button type="button" className="flex h-10 items-center gap-1 rounded-xl bg-muted px-3 text-sm font-bold text-destructive disabled:opacity-40" disabled={!count} onClick={clear} aria-label="Clear the whole scratch pad">
          <Trash2 className="h-4 w-4" /> Clear all
        </button>
        <button
          type="button"
          className={btn(full)}
          onClick={() => setFull((f) => !f)}
          aria-label={full ? "Exit full screen" : "Full screen"}
          aria-pressed={full}
          title={full ? "Exit full screen" : "Full screen"}
        >
          {full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
        </button>
        {onClose && !full && (
          <button type="button" className={btn(false)} onClick={onClose} aria-label="Close scratch pad">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      {/* Tools: pen + colours + thickness, or eraser + size */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b-2 px-1.5 pb-1.5">
        <button type="button" className={btn(tool === "pen")} onClick={() => setTool("pen")} aria-label="Pen" aria-pressed={tool === "pen"} title="Pen">
          <Pencil className="h-5 w-5" />
        </button>
        <button type="button" className={btn(tool === "eraser")} onClick={() => setTool("eraser")} aria-label="Eraser — rub out just a part" aria-pressed={tool === "eraser"} title="Eraser">
          <Eraser className="h-5 w-5" />
        </button>
        <span className="mx-0.5 h-7 w-px shrink-0 bg-border" />
        {tool === "pen" ? (
          <>
            {COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColor(c.hex)}
                aria-label={`${c.name} pen`}
                aria-pressed={color === c.hex}
                className={`${swatch} ${color === c.hex ? "scale-110 border-foreground" : "border-transparent"}`}
                style={{ background: c.hex }}
              />
            ))}
            <span className="mx-0.5 h-7 w-px shrink-0 bg-border" />
            {PEN_SIZES.map((p) => (
              <button key={p.w} type="button" onClick={() => setPenSize(p.w)} className={sizeBtn(penSize === p.w)} aria-label={p.label} aria-pressed={penSize === p.w} title={p.label}>
                <span className="rounded-full" style={{ width: p.w + 4, height: p.w + 4, background: color }} />
              </button>
            ))}
          </>
        ) : (
          <>
            <span className="shrink-0 px-1 text-xs font-semibold text-muted-foreground">Size</span>
            {ERASER_SIZES.map((e) => (
              <button key={e.w} type="button" onClick={() => setEraserSize(e.w)} className={sizeBtn(eraserSize === e.w)} aria-label={e.label} aria-pressed={eraserSize === e.w} title={e.label}>
                <span className="rounded-full border-2 border-slate-500 bg-white" style={{ width: 6 + e.w / 3, height: 6 + e.w / 3 }} />
              </button>
            ))}
            <span className="shrink-0 px-1 text-xs text-muted-foreground">Rub over just the part to remove</span>
          </>
        )}
      </div>
      {full && caption && <div className="border-b-2 bg-primary-soft/60 px-3 py-2 text-center text-2xl font-bold tabular-nums">{caption}</div>}
      <div
        ref={wrapRef}
        className="relative min-h-0 flex-1 bg-white"
        style={{ backgroundImage: "radial-gradient(circle, #cbd5e1 1px, transparent 1.2px)", backgroundSize: "24px 24px" }}
      >
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full touch-none ${tool === "eraser" ? "cursor-none" : "cursor-crosshair"}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
        />
        <div
          ref={ringRef}
          className="pointer-events-none absolute left-0 top-0 hidden rounded-full border-2 border-slate-500 bg-white/40"
          style={{ width: eraserSize, height: eraserSize }}
          aria-hidden
        />
        {!count && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-lg font-semibold text-slate-300">Work it out here</div>}
      </div>
    </div>
  );
  // Portal to <body> so no transformed/blurred parent can trap the full-screen layer.
  return full ? createPortal(pad, document.body) : pad;
}

/** A "✏️ Scratch" button that slides the pad up from the bottom. */
export function ScratchSheetButton({ resetKey, className = "", label = "✏️ Scratch" }: { resetKey?: string | number; className?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} className={className} aria-label={open ? "Close scratch pad" : "Open scratch pad"} aria-expanded={open}>
        {label}
      </button>
      {open && (
        <div className="fixed inset-x-0 bottom-0 z-50 h-[58dvh] p-2 animate-slide-up safe-bottom md:inset-x-auto md:right-2 md:w-[min(36rem,calc(100vw-1rem))]">
          <ScratchPad resetKey={resetKey} className="h-full shadow-2xl" onClose={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}

/**
 * Puts work next to an optional scratch pad. It starts closed; the
 * "✏️ Scratch pad" button under the work opens it and its ✕ closes it.
 * Open, it sits beside the work on iPad-sized screens (md+) and below the
 * work on phones, so it never covers the answer buttons.
 */
export function WithScratchPad({ children, resetKey, caption }: { children: ReactNode; resetKey?: string | number; caption?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={open ? "md:grid md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:items-start md:gap-6 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]" : ""}>
      <div className="min-w-0">
        {children}
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="btn-ghost mx-auto mt-4 flex w-full max-w-md items-center justify-center gap-2 py-3 text-lg font-bold" aria-label="Open scratch pad">
            ✏️ Scratch pad
          </button>
        )}
      </div>
      {open && (
        <div className="mx-auto mt-4 flex h-[55dvh] max-w-md md:sticky md:top-3 md:mt-0 md:h-[calc(100dvh-1.5rem)] md:max-w-none">
          <ScratchPad resetKey={resetKey} caption={caption} className="flex-1" onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
