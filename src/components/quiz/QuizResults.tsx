import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router";
import type { Question, TestType } from "../../types";
import { calculateSummary, formatTime } from "../../lib/arithmetic";
import { useCreateTest } from "../../api/tests";
import { useKid } from "../../lib/profile-context";
import { sfx } from "../../lib/sfx";
import { Confetti } from "../kid/Confetti";
import { Stars } from "../kid/Stars";
import { starsFor } from "../../lib/stars";
import { QuizReview } from "./QuizReview";

interface Props {
  type: TestType;
  title?: string;
  questions: Question[];
  answers: string[];
  seconds: number;
  onAgain: () => void;
  backTo?: string;
  /** Links the saved attempt to an assignment */
  assignment?: { id: string; date: string };
}

/** Score screen + saves the attempt to the server for the active kid. */
export function QuizResults({ type, title, questions, answers, seconds, onAgain, backTo = "/tests", assignment }: Props) {
  const { profile, isGuest } = useKid();
  const createTest = useCreateTest();
  const savedRef = useRef(false);
  const [showReview, setShowReview] = useState(false);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "failed">("saving");
  const summary = calculateSummary(questions, answers, seconds);
  const ratio = summary.totalQuestions ? summary.correctAnswers / summary.totalQuestions : 0;
  const stars = starsFor(ratio);

  useEffect(() => {
    if (savedRef.current) return;
    savedRef.current = true;
    if (stars >= 2) sfx.win();
    // Track status locally: StrictMode's remount drops useMutation's state.
    createTest
      .mutateAsync({
        type,
        questions,
        answers: answers.map((value) => ({ value })),
        summary: { ...summary, title },
        profileId: !isGuest && profile ? profile.id : undefined,
        ...(assignment && { assignmentId: assignment.id, assignmentDate: assignment.date }),
      })
      .then(() => setSaveState("saved"))
      .catch(() => setSaveState("failed"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-md space-y-4 md:max-w-2xl lg:max-w-3xl">
      {stars >= 2 && <Confetti />}
      <div className="card-kid animate-pop text-center">
        <div className="text-6xl">{stars === 3 ? "🏆" : stars === 2 ? "🎉" : stars === 1 ? "👍" : "💪"}</div>
        <h1 className="mt-1 text-3xl font-bold">
          {stars === 3 ? "Superstar!" : stars === 2 ? "Great work!" : stars === 1 ? "Good try!" : "Let's practice more!"}
        </h1>
        <div className="my-3">
          <Stars count={stars} size="text-5xl" />
        </div>
        <div className="text-6xl font-bold text-primary tabular-nums">
          {summary.correctAnswers}
          <span className="text-3xl text-muted-foreground">/{summary.totalQuestions}</span>
        </div>
        <div className="mt-2 flex justify-center gap-4 text-sm text-muted-foreground">
          <span>⏱️ {formatTime(summary.totalTime)}</span>
          {summary.skippedAnswers > 0 && <span>⏭️ {summary.skippedAnswers} skipped</span>}
        </div>
        <div className="mt-2 h-5 text-xs text-muted-foreground">
          {saveState === "saving" && "Saving…"}
          {saveState === "saved" && "✓ Saved to your progress"}
          {saveState === "failed" && "Couldn't save (offline?) — that's okay!"}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link to={backTo} className="btn-ghost py-3 text-lg">
            Done
          </Link>
          <button onClick={onAgain} className="btn-primary py-3 text-lg">
            Again! 🔁
          </button>
        </div>
      </div>

      <button onClick={() => setShowReview((s) => !s)} className="btn-ghost w-full py-3">
        {showReview ? "Hide answers" : "See my answers 👀"}
      </button>
      {showReview && <QuizReview questions={questions} answers={answers} />}
    </div>
  );
}
