import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useNavigate } from "@/lib/router";
import type { Question } from "../../types";
import { checkAnswer, questionText } from "../../lib/arithmetic";
import { sfx } from "../../lib/sfx";
import { NumberPad } from "../kid/NumberPad";
import { QuestionImage } from "../kid/QuestionImage";
import { AnswerView } from "../kid/AnswerView";
import { NumberLine } from "../learn/NumberLine";
import { WithScratchPad } from "../kid/ScratchPad";
import { isImageValue } from "../../lib/answers";

export interface QuizRunnerProps {
  title: string;
  emoji?: string;
  questions: Question[];
  onDone: (answers: string[], seconds: number) => void;
  /** Show ✓ / ✗ after each answer (default true) */
  instantFeedback?: boolean;
  /** Whole-test limit in seconds (0 = none) */
  timeLimit?: number;
  /** Per-question limit in seconds (0 = none) */
  timeLimitPerQuestion?: number;
  exitTo?: string;
}

const isNumeric = (q: Question) => typeof q.result === "number" || /^-?\d+(\.\d+)?$/.test(String(q.result).trim());

export function QuizRunner({
  title,
  emoji = "📝",
  questions,
  onDone,
  instantFeedback = true,
  timeLimit = 0,
  timeLimitPerQuestion = 0,
  exitTo = "/tests",
}: QuizRunnerProps) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const [feedback, setFeedback] = useState<null | { ok: boolean }>(null);
  const [elapsed, setElapsed] = useState(0);
  const [qElapsed, setQElapsed] = useState(0);
  const startRef = useRef(Date.now());
  const doneRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const q = questions[index];
  const numeric = isNumeric(q);

  const finish = (final: string[]) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone(final, Math.round((Date.now() - startRef.current) / 1000));
  };

  const commit = (answer: string) => {
    if (feedback || doneRef.current) return;
    const final = [...answersRef.current];
    final[index] = answer;
    setAnswers(final);
    const go = () => {
      setFeedback(null);
      setValue("");
      setQElapsed(0);
      if (index + 1 >= questions.length) finish(final);
      else setIndex(index + 1);
    };
    if (instantFeedback && answer.trim() !== "") {
      const ok = checkAnswer(q, answer);
      if (ok) sfx.correct();
      else sfx.wrong();
      setFeedback({ ok });
      setTimeout(go, ok ? 600 : 1400);
    } else {
      sfx.tap();
      go();
    }
  };

  // Clock
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.round((Date.now() - startRef.current) / 1000));
      setQElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Time limits
  useEffect(() => {
    if (timeLimit > 0 && elapsed >= timeLimit) finish(answersRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, timeLimit]);
  useEffect(() => {
    if (timeLimitPerQuestion > 0 && qElapsed >= timeLimitPerQuestion && !feedback) commit(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qElapsed, timeLimitPerQuestion]);

  const remaining = timeLimit > 0 ? Math.max(0, timeLimit - elapsed) : null;
  const qRemaining = timeLimitPerQuestion > 0 ? Math.max(0, timeLimitPerQuestion - qElapsed) : null;
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <WithScratchPad resetKey={index} caption={questionText(q) || undefined}>
      <div className="mx-auto max-w-md md:max-w-xl lg:max-w-2xl">
        <div className="mb-3 flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm("Stop this test?")) navigate(exitTo);
            }}
            className="btn-ghost h-10 w-10 flex items-center justify-center"
            aria-label="Quit test"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex-1 truncate font-bold">
            {emoji} {title}
          </div>
          <div className={`rounded-full px-3 py-1 font-bold tabular-nums ${remaining !== null && remaining < 15 ? "bg-red-500 text-white" : "bg-muted"}`}>
            ⏱️ {clock(remaining ?? elapsed)}
          </div>
        </div>

        {/* progress dots */}
        <div className="mb-4 flex flex-wrap gap-1">
          {questions.map((qq, i) => {
            const a = answers[i];
            const state = i === index ? "now" : i > index ? "todo" : !a ? "skip" : instantFeedback ? (checkAnswer(qq, a) ? "ok" : "bad") : "done";
            return (
              <div
                key={i}
                className={`h-2.5 flex-1 min-w-3 rounded-full ${
                  state === "now" ? "bg-primary" : state === "ok" ? "bg-emerald-500" : state === "bad" ? "bg-red-400" : state === "done" ? "bg-primary/50" : "bg-muted"
                }`}
              />
            );
          })}
        </div>

        <div key={index} className={`card-kid relative animate-pop text-center ${feedback ? (feedback.ok ? "border-emerald-500" : "border-red-400 animate-shake") : ""}`}>
          <div className="text-sm font-semibold text-muted-foreground">
            Question {index + 1} of {questions.length}
            {qRemaining !== null && <span className="ml-2">· {qRemaining}s</span>}
          </div>
          <QuestionImage id={q.imageId} className="mt-3" />
          {q.visual?.kind === "numberline" && <NumberLine {...q.visual} className="mt-2" />}
          {questionText(q) && (
            <div
              className={`my-3 font-bold tabular-nums wrap-break-word ${q.imageId || q.visual || (q.prompt && q.prompt.length > 18) ? "text-3xl" : "text-5xl sm:text-6xl"}`}
            >
              {questionText(q)}
              {/\d$/.test(questionText(q)) && !questionText(q).includes("=") && " ="}
            </div>
          )}
          {!questionText(q) && <div className="h-3" />}
          {!q.choices?.length && (
            <div className="mx-auto min-h-16 max-w-56 rounded-2xl border-4 border-dashed border-primary/50 bg-primary-soft/50 px-3 py-2 text-5xl font-bold tabular-nums">
              {numeric ? value || <span className="opacity-30">?</span> : null}
              {!numeric && (
                <input
                  autoFocus
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && value.trim() && commit(value)}
                  className="w-full bg-transparent text-center text-3xl outline-hidden"
                  placeholder="type here"
                  aria-label="Your answer"
                />
              )}
            </div>
          )}
          {feedback && (
            <div className="absolute inset-x-0 -bottom-5 flex justify-center">
              <span className={`animate-pop rounded-full px-4 py-1 text-lg font-bold text-white ${feedback.ok ? "bg-emerald-500" : "bg-red-500"}`}>
                {feedback.ok ? (
                  "✓ Correct!"
                ) : (
                  <>
                    It&apos;s <AnswerView value={q.result} size="sm" />
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        <div className="mt-8">
          {q.choices?.length ? (
            <div className={`grid gap-3 ${q.choices.length === 3 && !q.choices.some(isImageValue) ? "grid-cols-3" : "grid-cols-2"}`}>
              {q.choices.map((c) => (
                <button
                  key={c}
                  onClick={() => commit(c)}
                  disabled={!!feedback}
                  className={`btn-ghost flex items-center justify-center wrap-break-word ${isImageValue(c) ? "min-h-32 p-2" : "py-5 text-2xl"}`}
                >
                  <AnswerView value={c} size="lg" />
                </button>
              ))}
            </div>
          ) : numeric ? (
            <NumberPad value={value} onChange={setValue} onSubmit={() => commit(value)} allowDecimal={String(q.result).includes(".")} disabled={!!feedback} />
          ) : (
            <button onClick={() => commit(value)} disabled={!value.trim() || !!feedback} className="btn-primary w-full py-4 text-2xl">
              Go!
            </button>
          )}
          <button onClick={() => commit("")} disabled={!!feedback} className="mt-3 w-full py-2 text-muted-foreground underline-offset-4 hover:underline">
            Skip this one
          </button>
        </div>
      </div>
    </WithScratchPad>
  );
}
