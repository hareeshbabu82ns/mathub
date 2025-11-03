interface QuestionProgressProps {
  currentQuestion: number;
  totalQuestions: number;
  timeLeft?: number;
  timeLimit?: number;
}

export function QuestionProgress({
  currentQuestion,
  totalQuestions,
  timeLeft,
  timeLimit,
}: QuestionProgressProps) {
  const progressPercent = (currentQuestion / totalQuestions) * 100;
  const timePercent = timeLimit && timeLeft ? (timeLeft / timeLimit) * 100 : 0;

  return (
    <div className="bg-card border rounded-lg p-4 space-y-3">
      <div className="text-sm font-medium">
        Question {currentQuestion} of {totalQuestions}
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Progress</span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
      {timeLimit && timeLimit > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Time Remaining</span>
            <span>
              {Math.floor(timeLeft! / 60)}:
              {(timeLeft! % 60).toString().padStart(2, "0")}
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                timeLeft! < 30 ? "bg-destructive" : "bg-primary"
              }`}
              style={{ width: `${timePercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
