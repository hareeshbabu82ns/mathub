import { Link, useParams, useSearchParams } from "@/lib/router";
import { useAssignment } from "../api/assignments";
import { useCustomTest } from "../api/custom-tests";
import { localDate } from "../api/writing";
import { toQuizQuestions } from "../lib/manual-import";
import { generate } from "../lib/generator";
import { shuffle } from "../lib/kid";
import { QuizFlow } from "../components/quiz/QuizFlow";

/** Plays an assignment: fresh generated questions, or the linked manual test shuffled. */
export default function AssignedTestPlay() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const date = params.get("date") || localDate();
  const { data: a, isLoading, isError } = useAssignment(id);
  const { data: custom, isLoading: loadingCustom } = useCustomTest(a?.source === "custom" ? (a.customTestId ?? undefined) : undefined);

  if (isLoading || (a?.source === "custom" && loadingCustom)) return <div className="py-20 text-center text-2xl animate-pulse">Loading…</div>;
  if (isError || !a || (a.source === "custom" && !custom) || (a.source === "generated" && !a.generator))
    return (
      <div className="card-kid mx-auto max-w-md text-center">
        <div className="text-5xl">🙈</div>
        <p className="my-2 text-lg">We couldn&apos;t find that test.</p>
        <Link to="/" className="btn-primary inline-block px-6 py-3">Back home</Link>
      </div>
    );

  return (
    <QuizFlow
      key={a.id}
      type={a.source === "custom" ? "CUSTOM" : "ARITHMETIC"}
      title={a.title}
      emoji={a.emoji}
      backTo="/"
      timeLimit={a.timeLimit * 60}
      assignment={{ id: a.id, date }}
      makeQuestions={() => (a.source === "custom" ? shuffle(toQuizQuestions(custom!.questions)) : generate(a.generator!).questions)}
    />
  );
}
