import { useState } from "react";
import type { Question, TestType } from "../../types";
import { QuizRunner, type QuizRunnerProps } from "./QuizRunner";
import { QuizResults } from "./QuizResults";

interface Props extends Omit<QuizRunnerProps, "questions" | "onDone"> {
  type: TestType;
  /** Called for every attempt, so "Again" gets fresh questions */
  makeQuestions: () => Question[];
  backTo?: string;
  assignment?: { id: string; date: string };
}

/** Run → results → again, for any list of questions. */
export function QuizFlow({ type, makeQuestions, backTo = "/tests", assignment, ...runner }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [questions, setQuestions] = useState(makeQuestions);
  const [result, setResult] = useState<{ answers: string[]; seconds: number } | null>(null);

  if (result) {
    return (
      <QuizResults
        key={attempt}
        type={type}
        title={runner.title}
        questions={questions}
        answers={result.answers}
        seconds={result.seconds}
        backTo={backTo}
        assignment={assignment}
        onAgain={() => {
          setQuestions(makeQuestions());
          setResult(null);
          setAttempt((a) => a + 1);
        }}
      />
    );
  }

  return (
    <QuizRunner
      key={attempt}
      {...runner}
      exitTo={backTo}
      questions={questions}
      onDone={(answers, seconds) => setResult({ answers, seconds })}
    />
  );
}
