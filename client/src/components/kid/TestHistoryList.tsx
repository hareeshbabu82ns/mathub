import { Link } from "react-router-dom";
import type { Profile, Test } from "../../types";
import { questionText } from "../../lib/arithmetic";
import { starsFor } from "../../lib/stars";

const label = (t: Test) =>
  t.summary?.title ??
  (t.type === "CUSTOM" ? questionText(t.questions[0] ?? { operand1: 0, operand2: 0, operation: "", result: "" }) : t.type === "ARITHMETIC" ? "Math test" : t.type);

export function TestHistoryList({ tests, profiles }: { tests: Test[]; profiles?: Profile[] }) {
  if (!tests.length)
    return (
      <div className="card-kid text-center text-muted-foreground">
        <div className="text-4xl">🌱</div>
        No tests yet — try one!
      </div>
    );
  return (
    <div className="space-y-2">
      {tests.map((t) => {
        const s = t.summary;
        const pct = s && s.totalQuestions ? s.correctAnswers / s.totalQuestions : 0;
        const who = profiles?.find((p) => p.id === t.profileId);
        return (
          <Link key={t.id} to={`/history/${t.id}`} className="flex items-center gap-3 rounded-2xl border-2 bg-card px-3 py-2 transition active:scale-[0.99]">
            <span className="text-2xl">{who?.avatar ?? (t.type === "CUSTOM" ? "💌" : "📝")}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{label(t)}</div>
              <div className="text-xs text-muted-foreground">
                {who && `${who.name} · `}
                {new Date(t.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </div>
            </div>
            {s && (
              <div className="text-right">
                <div className="font-bold tabular-nums">
                  {s.correctAnswers}/{s.totalQuestions}
                </div>
                <div className="text-xs">{"⭐".repeat(starsFor(pct)) || "·"}</div>
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
