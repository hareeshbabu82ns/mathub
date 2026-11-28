import { Navigate, useParams } from "react-router-dom";
import { getPreset } from "../lib/presets";
import { useKid } from "../lib/profile-context";
import { QuizFlow } from "../components/quiz/QuizFlow";

export default function QuickTest() {
  const { presetId } = useParams();
  const { profile } = useKid();
  const preset = getPreset(presetId);
  if (!preset) return <Navigate to="/tests" replace />;
  const grade = Math.max(preset.minGrade, profile?.grade ?? 2);
  return (
    <QuizFlow
      key={preset.id}
      type="ARITHMETIC"
      title={preset.title}
      emoji={preset.emoji}
      makeQuestions={() => preset.generate(grade)}
    />
  );
}
