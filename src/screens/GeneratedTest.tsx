import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router";
import { generate, configForGrade, type GenConfig } from "../lib/generator";
import { GeneratorForm } from "../components/tests/GeneratorForm";
import { QuizFlow } from "../components/quiz/QuizFlow";
import { PageHeader } from "../components/kid/PageHeader";
import { useKid } from "../lib/profile-context";
import { GEN_DRAFT_KEY } from "./AssignmentEditor";

const LAST_KEY = "mathub:generator-last";

/** Grown-up generator: every rule and range, then try it now or assign it to kids. */
export default function GeneratedTest() {
  const { profile } = useKid();
  const navigate = useNavigate();
  const [config, setConfig] = useState<GenConfig>(() => configForGrade(profile?.grade ?? 1));
  const [timeLimit, setTimeLimit] = useState(0);
  const [perQuestion, setPerQuestion] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAST_KEY);
      if (raw) {
        const last = JSON.parse(raw) as { config: GenConfig; timeLimit: number; perQuestion: number };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore once after mount (localStorage is client-only)
        setConfig(last.config);
        setTimeLimit(last.timeLimit ?? 0);
        setPerQuestion(last.perQuestion ?? 0);
      }
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(LAST_KEY, JSON.stringify({ config, timeLimit, perQuestion }));
  }, [config, timeLimit, perQuestion]);

  if (running) {
    return (
      <QuizFlow
        type="ARITHMETIC"
        title="Practice test"
        emoji="⚙️"
        backTo="/tests/generated"
        instantFeedback={false}
        timeLimit={timeLimit * 60}
        timeLimitPerQuestion={perQuestion}
        makeQuestions={() => generate(config).questions}
      />
    );
  }

  const sel = "w-full rounded-xl border-2 bg-card px-3 py-2 font-semibold";
  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-28">
      <PageHeader title="Custom generator" emoji="⚙️" back="/grownups?tab=tests" />
      <div className="card-kid">
        <GeneratorForm value={config} onChange={setConfig} />
      </div>
      <div className="card-kid grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Whole-test time limit
          <select className={sel} value={timeLimit} onChange={(e) => setTimeLimit(Number(e.target.value))}>
            {[0, 2, 5, 10, 15, 20, 30].map((m) => (
              <option key={m} value={m}>{m ? `${m} minutes` : "No limit"}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Time per question
          <select className={sel} value={perQuestion} onChange={(e) => setPerQuestion(Number(e.target.value))}>
            {[0, 5, 10, 15, 20, 30, 60].map((s) => (
              <option key={s} value={s}>{s ? `${s} seconds` : "No limit"}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 p-3 backdrop-blur-sm safe-bottom">
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2">
          <button
            disabled={!config.ops.length}
            onClick={() => {
              sessionStorage.setItem(GEN_DRAFT_KEY, JSON.stringify({ config, timeLimit }));
              navigate("/grownups/assign/new?from=generator");
            }}
            className="btn-ghost py-3 text-lg"
          >
            📬 Assign to kids
          </button>
          <button disabled={!config.ops.length} onClick={() => setRunning(true)} className="btn-primary py-3 text-lg">
            ▶️ Try it now
          </button>
        </div>
      </div>
    </div>
  );
}
