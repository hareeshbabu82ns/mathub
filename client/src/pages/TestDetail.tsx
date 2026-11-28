import { useParams } from "react-router-dom";
import { useTest } from "../api/tests";
import { formatTime } from "../lib/arithmetic";
import { PageHeader } from "../components/kid/PageHeader";
import { Stars } from "../components/kid/Stars";
import { starsFor } from "../lib/stars";
import { QuizReview } from "../components/quiz/QuizReview";

export default function TestDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: test, isLoading, error } = useTest(id!);

  if (isLoading) return <div className="py-20 text-center text-xl animate-pulse">Loading…</div>;
  if (error || !test)
    return (
      <div>
        <PageHeader title="Not found" back />
        <div className="card-kid text-center">
          <div className="text-5xl">🙈</div>
          This test doesn't exist anymore.
        </div>
      </div>
    );

  const s = test.summary;
  const ratio = s && s.totalQuestions ? s.correctAnswers / s.totalQuestions : 0;

  return (
    <div className="space-y-4">
      <PageHeader title={s?.title ?? (test.type === "CUSTOM" ? "Special test" : "Math test")} emoji={test.type === "CUSTOM" ? "💌" : "📝"} back />
      {s && (
        <div className="card-kid text-center">
          <Stars count={starsFor(ratio)} />
          <div className="mt-2 text-5xl font-bold tabular-nums text-primary">
            {s.correctAnswers}
            <span className="text-2xl text-muted-foreground">/{s.totalQuestions}</span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            ⏱️ {formatTime(s.totalTime)} ·{" "}
            {new Date(test.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          </div>
        </div>
      )}
      <QuizReview questions={test.questions} answers={test.answers.map((a) => a.value)} />
    </div>
  );
}
