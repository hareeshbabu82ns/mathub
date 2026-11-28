import { Link } from "@/lib/router";
import { useTodayAssignments } from "../../api/assignments";
import { useKid } from "../../lib/profile-context";

/** "To do" — tests a grown-up assigned to the active kid for today. */
export function TodoList({ heading = "📬 To do" }: { heading?: string }) {
  const { profile, isGuest } = useKid();
  const { data } = useTodayAssignments(isGuest ? undefined : profile?.id);
  if (!data?.length) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{heading}</h2>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {data.map(({ assignment: a, date, overdue, questionCount }) => (
          <Link
            key={a.id}
            to={`/tests/assigned/${a.id}?date=${date}`}
            className={`card-kid flex items-center gap-3 py-3 transition active:translate-y-1 ${overdue ? "border-amber-400" : "border-primary/60"}`}
          >
            <span className="text-4xl">{a.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-lg font-bold">{a.title}</div>
              <div className="truncate text-sm text-muted-foreground">
                {questionCount ? `${questionCount} questions` : "Test"}
                {a.timeLimit ? ` · ${a.timeLimit} min` : ""}
                {overdue ? " · ⏰ late — try it now!" : ""}
                {a.note ? ` · ${a.note}` : ""}
              </div>
            </div>
            <span className="text-2xl">▶️</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
