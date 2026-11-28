import { Link, useParams } from "react-router-dom";
import { useCustomTest } from "../api/custom-tests";
import { toQuizQuestions } from "../lib/manual-import";
import { QuizFlow } from "../components/quiz/QuizFlow";
import { shuffle } from "../lib/kid";

export default function CustomTestPlay() {
  const { id } = useParams();
  const { data: test, isLoading, isError } = useCustomTest(id);

  if (isLoading) return <div className="py-20 text-center text-2xl animate-pulse">Loading…</div>;
  if (isError || !test)
    return (
      <div className="card-kid mx-auto max-w-md text-center">
        <div className="text-5xl">🙈</div>
        <p className="my-2 text-lg">We couldn't find that test.</p>
        <Link to="/tests" className="btn-primary inline-block px-6 py-3">Back to tests</Link>
      </div>
    );

  return (
    <QuizFlow
      key={test.id}
      type="CUSTOM"
      title={test.title}
      emoji={test.emoji}
      makeQuestions={() => shuffle(toQuizQuestions(test.questions))}
    />
  );
}
