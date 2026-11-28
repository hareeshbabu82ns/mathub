import type { Question } from "../../types";
import { checkAnswer, questionText } from "../../lib/arithmetic";
import { QuestionImage } from "../kid/QuestionImage";
import { AnswerView } from "../kid/AnswerView";

export function QuizReview({ questions, answers }: { questions: Question[]; answers: string[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            {q.imageId && <QuestionImage id={q.imageId} size="sm" className="mx-0 max-h-14 max-w-20 shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="truncate text-lg font-semibold tabular-nums">{questionText(q) || "Picture question"}</div>
              <div className="text-sm text-muted-foreground">
                {skipped ? "skipped" : <>You said <b className={ok ? "text-emerald-600" : "text-red-500"}><AnswerView value={a} size="sm" /></b></>}
                {!ok && <> · answer <b className="text-emerald-600"><AnswerView value={q.result} size="sm" /></b></>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
