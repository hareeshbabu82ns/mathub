import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { strokeToPath, type XY } from "../../lib/tracing/geometry";
import { buildMask, VIEW_PAD_X, type ResolvedLetter } from "../../lib/tracing/resolve";
import { LANE_WIDTH, scriptInfo, type LaneLevel, type Ruling as RulingKind } from "../../lib/tracing/types";
import { sfx } from "../../lib/sfx";
import { speak, speakLetter } from "../../lib/speech";
import { starsFor } from "../../lib/stars";
import { Ruling } from "./Ruling";
import { Lane, viewBoxFor } from "./LetterArt";

export interface TraceResult {
  accuracy: number;
  stars: number;
  seconds: number;
}

interface InkPt extends XY {
  ok: boolean;
}

const INK = "hsl(var(--primary-deep))";
const RED = "#ef4444";

/** Splits ink into runs of the same colour so each run is one polyline. */
function runs(pts: InkPt[]) {
  const out: { ok: boolean; pts: InkPt[] }[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (last && last.ok === p.ok) last.pts.push(p);
    else out.push({ ok: p.ok, pts: last ? [last.pts[last.pts.length - 1], p] : [p] });
  }
  return out;
}

function Ink({ pts }: { pts: InkPt[] }) {
  if (pts.length === 1) return <circle cx={pts[0].x} cy={pts[0].y} r={8} fill={pts[0].ok ? INK : RED} />;
  return (
    <>
      {runs(pts).map((r, i) => (
        <polyline key={i} points={r.pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={r.ok ? INK : RED} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

/** Arrow head pointing along the stroke at ~30% of its length. */
function Arrow({ samples }: { samples: XY[] }) {
  if (samples.length < 6) return null;
  const i = Math.min(samples.length - 2, Math.max(2, Math.round(samples.length * 0.3)));
  const a = samples[i - 2], b = samples[i + 1];
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const p = samples[i];
  return <path d="M -12 -11 L 6 0 L -12 11 Z" transform={`translate(${p.x} ${p.y}) rotate(${ang})`} fill="hsl(var(--primary))" opacity={0.9} />;
}

export function TraceBoard({
  r,
  ruling,
  lane: laneLevel,
  onDone,
  autoDemo = true,
}: {
  r: ResolvedLetter;
  ruling: RulingKind;
  lane: LaneLevel;
  onDone: (res: TraceResult) => void;
  autoDemo?: boolean;
}) {
  const lane = LANE_WIDTH[laneLevel];
  const info = scriptInfo(r.letter.script);
  const mask = useMemo(() => buildMask(r, lane), [r, lane]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [stroke, setStroke] = useState(0);
  const [done, setDone] = useState<InkPt[][]>([]);
  const [cur, setCurState] = useState<InkPt[] | null>(null);
  // Live ink lives in a ref: pointer events can outpace React renders.
  const curRef = useRef<InkPt[] | null>(null);
  const setCur = (v: InkPt[] | null) => {
    curRef.current = v;
    setCurState(v ? [...v] : null);
  };
  const [message, setMessage] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [demo, setDemo] = useState<{ s: number; i: number } | null>(null);
  const progress = useRef(0);
  const counts = useRef({ ok: 0, all: 0 });
  const startedAt = useRef<number | null>(null);
  const lastBuzz = useRef(0);
  const finished = stroke >= r.strokes.length;

  const say = useCallback((text: string) => speak(text, "en-US"), []);
  const sayStroke = useCallback((i: number) => r.instructions[i] && say(r.instructions[i]), [r, say]);

  // ---- demo animation: a dot walks each stroke in order ----
  const runDemo = useCallback(() => {
    setDemo({ s: 0, i: 0 });
  }, []);
  useEffect(() => {
    if (!demo) return;
    const samples = r.samples[demo.s];
    if (!samples) return;
    const step = Math.max(1, Math.round(samples.length / 70));
    const t = setTimeout(() => {
      if (demo.i + step < samples.length) setDemo({ s: demo.s, i: demo.i + step });
      else if (demo.s + 1 < r.samples.length) setDemo({ s: demo.s + 1, i: 0 });
      else setTimeout(() => setDemo(null), 400);
    }, demo.i === 0 ? 900 : 22);
    return () => clearTimeout(t);
  }, [demo, r]);

  // Intro: show how (unless the kid starts first). Speech only plays when the kid taps 🔊 Speak.
  const introTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!autoDemo) return;
    introTimer.current = setTimeout(runDemo, 900);
    return () => {
      if (introTimer.current) clearTimeout(introTimer.current);
    };
  }, [autoDemo, runDemo]);

  const toLocal = (e: React.PointerEvent): XY | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const samples = r.samples[stroke] ?? [];
  const isDot = samples.length > 0 && samples.length <= 5;
  const tol = lane * 1.5;

  const onDown = (e: React.PointerEvent) => {
    if (introTimer.current) {
      clearTimeout(introTimer.current);
      introTimer.current = null;
    }
    if (finished) return;
    if (demo) {
      // Touching the board stops the demo so the kid can have a go.
      setDemo(null);
      window.speechSynthesis?.cancel();
    }
    const p = toLocal(e);
    if (!p || !samples.length) return;
    const s = samples[0];
    if (Math.hypot(p.x - s.x, p.y - s.y) > tol + 12) {
      setHint(true);
      setTimeout(() => setHint(false), 600);
      setMessage("Start at the green dot");
      if (Date.now() - lastBuzz.current > 1500) {
        lastBuzz.current = Date.now();
        sfx.wrong();
      }
      return;
    }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    startedAt.current ??= Date.now();
    progress.current = 0;
    setMessage(null);
    const ok = mask.inside(p.x, p.y);
    counts.current.all++;
    if (ok) counts.current.ok++;
    setCur([{ ...p, ok }]);
  };

  const onMove = (e: React.PointerEvent) => {
    const cur = curRef.current;
    if (!cur) return;
    const p = toLocal(e);
    if (!p) return;
    const last = cur[cur.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 2.5) return;
    const ok = mask.inside(p.x, p.y);
    counts.current.all++;
    if (ok) counts.current.ok++;
    if (!ok && last.ok && Date.now() - lastBuzz.current > 700) {
      lastBuzz.current = Date.now();
      sfx.wrong();
      setMessage("Oops — stay inside the path!");
    }
    // Advance along the stroke when the finger is near the next part of it.
    for (let j = progress.current; j < Math.min(samples.length, progress.current + 30); j++) {
      if (Math.hypot(p.x - samples[j].x, p.y - samples[j].y) <= tol) progress.current = j;
    }
    cur.push({ ...p, ok });
    setCur(cur);
  };

  const onUp = () => {
    const cur = curRef.current;
    if (!cur) return;
    const complete = isDot || progress.current >= samples.length * 0.85 || progress.current >= samples.length - 3;
    if (complete) {
      sfx.correct();
      const nextDone = [...done, [...cur]];
      setDone(nextDone);
      setCur(null);
      const next = stroke + 1;
      setStroke(next);
      if (next >= r.strokes.length) {
        const accuracy = Math.round((counts.current.ok / Math.max(1, counts.current.all)) * 100);
        const res = { accuracy, stars: starsFor(accuracy >= 90 ? 1 : accuracy >= 75 ? 0.7 : 0.4), seconds: Math.round((Date.now() - (startedAt.current ?? Date.now())) / 1000) };
        setMessage(null);
        setTimeout(() => onDone(res), 500);
      } else {
        setMessage(null);
        setTimeout(() => sayStroke(next), 250);
      }
    } else {
      setCur(null);
      setMessage("Keep going all the way to the end!");

    }
  };

  const restart = () => {
    setStroke(0);
    setDone([]);
    setCur(null);
    setMessage(null);
    counts.current = { ok: 0, all: 0 };
    startedAt.current = null;
  };

  const demoDot = demo ? r.samples[demo.s]?.[demo.i] : null;

  return (
    <div className="space-y-3">
      <div className="card-kid p-2">
        <svg
          ref={svgRef}
          viewBox={viewBoxFor(r.width)}
          className="mx-auto block max-h-[52dvh] w-full touch-none select-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label={`Trace the letter ${r.letter.char}`}
        >
          <Ruling kind={ruling} x1={-VIEW_PAD_X} x2={r.width + VIEW_PAD_X} twoLine={info.twoLine} />
          <Lane r={r} lane={lane} />
          {/* dashed centre lines; the current stroke is highlighted */}
          {r.strokes.map((s, i) => (
            <path
              key={i}
              d={strokeToPath(s)}
              fill="none"
              stroke={i === stroke && !demo ? "hsl(var(--primary))" : "hsl(var(--muted-foreground) / 0.45)"}
              strokeWidth={i === stroke && !demo ? 4 : 3}
              strokeDasharray="2 12"
              strokeLinecap="round"
            />
          ))}
          {!finished && !demo && samples.length > 0 && (
            <>
              {!isDot && <Arrow samples={samples} />}
              <circle cx={samples[0].x} cy={samples[0].y} r={hint ? 20 : 16} fill="#22c55e" stroke="white" strokeWidth={4} className={hint ? "animate-pulse" : ""} />
              <text x={samples[0].x} y={samples[0].y + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill="white" style={{ pointerEvents: "none" }}>
                {stroke + 1}
              </text>
            </>
          )}
          {done.map((pts, i) => (
            <Ink key={i} pts={pts} />
          ))}
          {cur && <Ink pts={cur} />}
          {demo && demoDot && (
            <>
              <polyline
                points={r.samples[demo.s].slice(0, demo.i + 1).map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke="hsl(var(--primary) / 0.55)"
                strokeWidth={12}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={demoDot.x} cy={demoDot.y} r={14} fill="hsl(var(--secondary))" stroke="white" strokeWidth={4} />
              <text x={r.samples[demo.s][0].x} y={r.samples[demo.s][0].y - 22} textAnchor="middle" fontSize={22} fontWeight={700} fill="hsl(var(--primary-deep))">
                {demo.s + 1}
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="min-h-[3rem] text-center">
        {message ? (
          <p className="animate-pop text-lg font-semibold text-destructive">{message}</p>
        ) : demo ? (
          <p className="text-lg font-semibold text-muted-foreground">👀 Watch: stroke {demo.s + 1} of {r.strokes.length}</p>
        ) : !finished ? (
          <p className="text-lg font-semibold leading-snug">
            <span className="mr-1 rounded-full bg-primary px-2 text-primary-foreground">{stroke + 1}</span>
            {r.instructions[stroke]}
          </p>
        ) : (
          <p className="text-lg font-semibold text-emerald-600">Great tracing! 🎉</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button className="btn-ghost py-3 text-lg" onClick={runDemo} disabled={!!demo}>
          👀 Show me
        </button>
        <button
          className="btn-ghost py-3 text-lg"
          onClick={() => {
            speakLetter(r.letter.char, r.letter.name, info.lang);
            if (!finished) setTimeout(() => sayStroke(stroke), 900);
          }}
        >
          🔊 Speak
        </button>
        <button className="btn-ghost py-3 text-lg" onClick={restart}>
          ↺ Again
        </button>
      </div>
    </div>
  );
}
