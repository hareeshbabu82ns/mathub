import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "@/lib/router";
import { Volume2 } from "lucide-react";
import { getLesson, type PracticeQuestion } from "../learn/lessons";
import { useKid } from "../lib/profile-context";
import { NumberLine } from "../components/learn/NumberLine";
import { Confetti } from "../components/kid/Confetti";
import { Stars } from "../components/kid/Stars";
import { PageHeader } from "../components/kid/PageHeader";
import { WithScratchPad } from "../components/kid/ScratchPad";
import { speak } from "../lib/speech";
import { sfx } from "../lib/sfx";
import { starsFor } from "../lib/stars";
import { recordPlay } from "../lib/best-scores";
import { useRecordGamePlay } from "../api/game-plays";

type Phase = { kind: "learn"; step: number } | { kind: "practice"; index: number } | { kind: "done" };

export default function Lesson() {
  const { lessonId } = useParams();
  const lesson = getLesson(lessonId);
  const { profile, isGuest } = useKid();
  const grade = profile?.grade ?? 1;
  const [phase, setPhase] = useState<Phase>({ kind: "learn", step: 0 });
  const [steps] = useState(() => lesson?.steps(grade) ?? []);
  const [questions, setQuestions] = useState<PracticeQuestion[]>(() => lesson?.practice(grade) ?? []);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const startRef = useRef(0);
  useEffect(() => {
    startRef.current = Date.now();
  }, []);
  const record = useRecordGamePlay();

  if (!lesson) return <Navigate to="/learn" replace />;

  if (phase.kind === "learn") {
    const s = steps[phase.step];
    const last = phase.step === steps.length - 1;
    return (
      <div className="mx-auto max-w-md space-y-4 md:max-w-2xl lg:max-w-3xl">
        <PageHeader title={lesson.title} emoji={lesson.emoji} back="/learn" />
        <div className="flex gap-1">
          {steps.map((_, i) => (
            <div key={i} className={`h-2 flex-1 rounded-full ${i <= phase.step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
        <div key={phase.step} className="card-kid animate-pop space-y-4">
          <div className="min-h-32 py-2">{s.visual}</div>
          <p className="text-center text-xl font-semibold leading-snug md:text-2xl">{s.say}</p>
          <button onClick={() => speak(s.say)} className="mx-auto flex items-center gap-1 text-sm font-semibold text-primary">
            <Volume2 className="h-4 w-4" /> Speak
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button disabled={phase.step === 0} onClick={() => setPhase({ kind: "learn", step: phase.step - 1 })} className="btn-ghost py-4 text-xl">
            ⬅️ Back
          </button>
          <button
            onClick={() => {
              sfx.tap();
              setPhase(last ? { kind: "practice", index: 0 } : { kind: "learn", step: phase.step + 1 });
            }}
            className="btn-primary py-4 text-xl"
          >
            {last ? "Practice! 🎯" : "Next ➡️"}
          </button>
        </div>
      </div>
    );
  }

  if (phase.kind === "done") {
    const stars = starsFor(right / Math.max(1, questions.length));
    return (
      <div className="mx-auto max-w-md space-y-4 md:max-w-xl lg:max-w-2xl">
        {stars >= 2 && <Confetti />}
        <div className="card-kid animate-pop text-center">
          <div className="text-6xl">{lesson.emoji}</div>
          <h1 className="mt-1 text-3xl font-bold">{stars === 3 ? "You've got it!" : stars === 2 ? "Nice learning!" : "Good try!"}</h1>
          <p className="my-2 text-lg text-muted-foreground">
            {right} of {questions.length} right
          </p>
          <Stars count={stars} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setQuestions(lesson.practice(grade));
              setRight(0);
              setPicked(null);
              startRef.current = Date.now();
              setPhase({ kind: "practice", index: 0 });
            }}
            className="btn-ghost py-4 text-lg"
          >
            🔁 Practice again
          </button>
          <Link to="/learn" className="btn-primary py-4 text-center text-lg">
            More lessons
          </Link>
        </div>
        <button onClick={() => setPhase({ kind: "learn", step: 0 })} className="w-full py-2 text-muted-foreground underline-offset-4 hover:underline">
          Watch the lesson again
        </button>
      </div>
    );
  }

  const q = questions[phase.index];
  const answer = (v: string) => {
    if (picked !== null) return;
    setPicked(v);
    const ok = v === q.answer.toString();
    if (ok) sfx.correct();
    else sfx.wrong();
    const nextRight = right + (ok ? 1 : 0);
    setRight(nextRight);
    setTimeout(
      () => {
        setPicked(null);
        if (phase.index + 1 < questions.length) {
          setPhase({ kind: "practice", index: phase.index + 1 });
          return;
        }
        const stars = starsFor(nextRight / questions.length);
        setPhase({ kind: "done" });
        if (stars >= 2) sfx.win();
        if (profile && !isGuest) {
          const gameId = `learn-${lesson.id}`;
          recordPlay(profile.id, gameId, nextRight, stars);
          record.mutate({
            profileId: profile.id,
            gameId,
            grade,
            score: nextRight,
            stars,
            duration: Math.round((Date.now() - startRef.current) / 1000),
          });
        }
      },
      ok ? 700 : 1500,
    );
  };
  const correct = picked !== null && picked === q.answer.toString();

  return (
    <WithScratchPad resetKey={phase.index} caption={q.prompt}>
      <div className="mx-auto max-w-md space-y-4 md:max-w-xl lg:max-w-2xl">
        <PageHeader title={lesson.title} emoji={lesson.emoji} back="/learn" />
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <div key={i} className={`h-2 flex-1 rounded-full ${i < phase.index ? "bg-emerald-500" : i === phase.index ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
        <div
          key={phase.index}
          className={`card-kid animate-pop space-y-3 text-center ${picked !== null ? (correct ? "border-emerald-500" : "border-red-400 animate-shake") : ""}`}
        >
          <div className="text-sm font-semibold text-muted-foreground">
            Practice {phase.index + 1} of {questions.length}
          </div>
          {q.kind === "choice" && q.visual && <div className="py-1">{q.visual}</div>}
          <div className="text-3xl font-bold tabular-nums">{q.prompt}</div>
          {q.kind === "line" && (
            <NumberLine
              {...q.line}
              picked={picked !== null ? Number(picked) : null}
              marks={picked !== null && !correct ? [q.answer] : []}
              onPick={(n) => answer(String(n))}
            />
          )}
          {picked !== null && <div className={`text-lg font-bold ${correct ? "text-emerald-600" : "text-red-500"}`}>{correct ? "✓ Yes!" : `It's ${q.answer}`}</div>}
        </div>
        {q.kind === "choice" && (
          <div className={`grid gap-3 ${q.choices.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {q.choices.map((c) => (
              <button
                key={c}
                disabled={picked !== null}
                onClick={() => answer(c)}
                className={`btn-ghost py-5 text-3xl font-bold ${picked === c ? (correct ? "ring-4 ring-emerald-500" : "ring-4 ring-red-400") : picked !== null && c === q.answer ? "ring-4 ring-emerald-500" : ""}`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </WithScratchPad>
  );
}
