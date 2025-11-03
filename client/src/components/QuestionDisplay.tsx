import type { Question } from "../types";

interface QuestionDisplayProps {
  question: Question;
  questionNumber: number;
}

export function QuestionDisplay({
  question,
  questionNumber,
}: QuestionDisplayProps) {
  return (
    <div className="bg-card border rounded-lg p-8">
      <div className="flex items-start gap-4">
        <div className="text-2xl font-semibold text-muted-foreground">
          Q{questionNumber}:
        </div>
        <div className="flex flex-col items-end space-y-2">
          <div className="text-right">
            <div className="text-5xl font-bold">{question.operand1}</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-4xl font-semibold text-muted-foreground">
              {question.operation}
            </div>
            <div className="text-5xl font-bold">{question.operand2}</div>
          </div>
          <div className="w-full border-t-2 border-foreground mt-2" />
        </div>
      </div>
    </div>
  );
}
