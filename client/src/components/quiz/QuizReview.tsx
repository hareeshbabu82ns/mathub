import type { Question } from "../../types";
import { checkAnswer, questionText } from "../../lib/arithmetic";

export function QuizReview({ questions, answers }: { questions: Question[]; answers: string[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {questions.map((q, i) => {
        const a = answers[i] ?? "";
        const ok = checkAnswer(q, a);
        const skipped = a.trim() === "";
        return (
          <div
            key={i}
            className={`flex items-center gap-3 rounded-2xl border-2 bg-card px-3 py-2 ${
              skipped ? "border-muted" : ok ? "border-emerald-400" : "border-red-300"
            }`}
          >
            <span className="text-2xl">{skipped ? "⏭️" : ok ? "✅" : "❌"}</span>
            <div className="flex-1 min-w-0">
              <div className="truncate text-lg font-semibold tabular-nums">{questionText(q)}</div>
              <div className="text-sm text-muted-foreground">
                {skipped ? "skipped" : <>You said <b className={ok ? "text-emerald-600" : "text-red-500"}>{a}</b></>}
                {!ok && <> · answer <b className="text-emerald-600">{String(q.result)}</b></>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
