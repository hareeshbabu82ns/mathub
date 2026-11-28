import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import type { CustomQuestion } from "../types";
import { useCustomTest, useSaveCustomTest } from "../api/custom-tests";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { GRADES, gradeLabel, gradeShort } from "../lib/kid";
import { parseQuestions } from "../lib/manual-import";
import { TEST_PRESETS } from "../lib/presets";
import { questionText } from "../lib/arithmetic";

const EMOJIS = ["📝", "🧮", "🚀", "🦄", "🍕", "⚽", "🐶", "🌈", "🎯", "🏰", "🍩", "🐉"];

interface Row extends CustomQuestion {
  choicesText: string;
}

const toRow = (q: CustomQuestion): Row => ({ ...q, choicesText: q.choices?.join(", ") ?? "" });

const SAMPLE = `# One question per line
3 + 4 = 7
6 × 7
What is half of 10? | 5
Which number is even? | 8 | 3, 5, 8, 9`;

export default function CustomTestEditor() {
  return (
    <ParentGate>
      <Editor />
    </ParentGate>
  );
}

function Editor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { data: existing } = useCustomTest(isNew ? undefined : id);
  const save = useSaveCustomTest();

  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [description, setDescription] = useState("");
  const [grade, setGrade] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [paste, setPaste] = useState("");
  const [mode, setMode] = useState<"paste" | "generate" | null>("paste");
  const [genPreset, setGenPreset] = useState(TEST_PRESETS[0].id);
  const [genCount, setGenCount] = useState(5);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setEmoji(existing.emoji);
      setDescription(existing.description ?? "");
      setGrade(existing.grade ?? null);
      setRows(existing.questions.map(toRow));
      setMode(null);
    }
  }, [existing]);

  const parsed = useMemo(() => parseQuestions(paste), [paste]);

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((row, k) => (k === i ? { ...row, ...patch } : row)));

  const addGenerated = () => {
    const preset = TEST_PRESETS.find((p) => p.id === genPreset)!;
    const qs = preset.generate(Math.max(preset.minGrade, grade ?? 2), genCount);
    setRows((r) => [...r, ...qs.map((q) => toRow({ prompt: questionText(q), answer: String(q.result) }))]);
  };

  const submit = async () => {
    setError(null);
    const questions: CustomQuestion[] = rows
      .filter((r) => r.prompt.trim() && r.answer.trim())
      .map((r) => {
        const choices = r.choicesText.split(",").map((c) => c.trim()).filter(Boolean);
        if (choices.length && !choices.includes(r.answer.trim())) choices.push(r.answer.trim());
        return { prompt: r.prompt.trim(), answer: r.answer.trim(), ...(choices.length >= 2 ? { choices: choices.slice(0, 6) } : {}) };
      });
    if (!title.trim()) return setError("Give the test a name.");
    if (!questions.length) return setError("Add at least one question with an answer.");
    try {
      await save.mutateAsync({
        id: isNew ? undefined : id,
        input: { title: title.trim(), emoji, description: description.trim() || null, grade, questions },
      });
      navigate("/grownups?tab=tests");
    } catch {
      setError("Couldn't save — is the server running?");
    }
  };

  const input = "w-full rounded-xl border-2 bg-card px-3 py-2 outline-none focus:border-primary";

  return (
    <div className="space-y-4 pb-24">
      <PageHeader title={isNew ? "New manual test" : "Edit test"} emoji="✍️" back="/grownups?tab=tests" />

      <div className="card-kid space-y-3">
        <input className={`${input} text-xl font-bold`} placeholder="Test name, e.g. Friday times tables" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
        <div className="flex flex-wrap gap-1">
          {EMOJIS.map((e) => (
            <button key={e} onClick={() => setEmoji(e)} className={`h-10 w-10 rounded-xl text-2xl ${emoji === e ? "bg-primary-soft ring-2 ring-primary" : "bg-muted"}`}>
              {e}
            </button>
          ))}
        </div>
        <input className={input} placeholder="Note for the kid (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} />
        <div>
          <div className="mb-1 text-sm font-semibold">Show to: {grade == null ? "All grades" : gradeLabel(grade)}</div>
          <div className="flex flex-wrap gap-1">
            <button onClick={() => setGrade(null)} className={`rounded-lg px-2 py-1 text-sm font-semibold ${grade == null ? "bg-primary text-primary-foreground" : "bg-muted"}`}>All</button>
            {GRADES.map((g) => (
              <button key={g} onClick={() => setGrade(g)} className={`rounded-lg px-2 py-1 text-sm font-semibold ${grade === g ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                {gradeShort(g)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setMode(mode === "paste" ? null : "paste")} className={`btn-ghost py-2 ${mode === "paste" ? "ring-2 ring-primary" : ""}`}>📋 Paste many</button>
        <button onClick={() => setMode(mode === "generate" ? null : "generate")} className={`btn-ghost py-2 ${mode === "generate" ? "ring-2 ring-primary" : ""}`}>🎲 Auto-generate</button>
      </div>

      {mode === "paste" && (
        <div className="card-kid space-y-2">
          <textarea
            className={`${input} min-h-[9rem] font-mono text-sm`}
            placeholder={SAMPLE}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Formats: <code>3 + 4 = 7</code> · <code>6 × 7</code> (answer worked out) · <code>question | answer</code> · <code>question | answer | choice, choice</code>
          </p>
          {parsed.errors.map((e) => (
            <div key={e.line} className="rounded-lg bg-red-50 px-2 py-1 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
              Line {e.line}: “{e.text}” — {e.reason}
            </div>
          ))}
          <button
            disabled={!parsed.questions.length}
            onClick={() => {
              setRows((r) => [...r, ...parsed.questions.map(toRow)]);
              setPaste("");
            }}
            className="btn-primary w-full py-2"
          >
            Add {parsed.questions.length} question{parsed.questions.length === 1 ? "" : "s"}
          </button>
        </div>
      )}

      {mode === "generate" && (
        <div className="card-kid space-y-2">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <select className={input} value={genPreset} onChange={(e) => setGenPreset(e.target.value)}>
              {TEST_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.emoji} {p.title}</option>
              ))}
            </select>
            <select className={input} value={genCount} onChange={(e) => setGenCount(Number(e.target.value))}>
              {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">Uses the selected grade ({grade == null ? "Grade 2 by default" : gradeLabel(grade)}). You can edit the questions after adding.</p>
          <button onClick={addGenerated} className="btn-primary w-full py-2">Add generated questions</button>
        </div>
      )}

      <div className="space-y-2">
        <h2 className="font-bold">Questions ({rows.length})</h2>
        {rows.map((r, i) => (
          <div key={i} className="rounded-2xl border-2 bg-card p-2">
            <div className="flex gap-2">
              <span className="mt-2 w-6 text-right text-sm font-bold text-muted-foreground">{i + 1}</span>
              <div className="grid flex-1 gap-2 sm:grid-cols-[2fr_1fr]">
                <input className={input} placeholder="Question" value={r.prompt} onChange={(e) => update(i, { prompt: e.target.value })} />
                <input className={input} placeholder="Answer" value={r.answer} onChange={(e) => update(i, { answer: e.target.value })} />
                <input className={`${input} text-sm sm:col-span-2`} placeholder="Choices (optional, comma separated)" value={r.choicesText} onChange={(e) => update(i, { choicesText: e.target.value })} />
              </div>
              <button className="self-start p-2 text-destructive" aria-label="Remove question" onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        <button onClick={() => setRows((r) => [...r, toRow({ prompt: "", answer: "" })])} className="btn-ghost flex w-full items-center justify-center gap-2 py-3">
          <Plus className="h-5 w-5" /> Add a question
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 p-3 backdrop-blur safe-bottom">
        <div className="mx-auto max-w-3xl">
          {error && <p className="mb-2 text-center text-sm text-destructive">{error}</p>}
          <button onClick={submit} disabled={save.isPending} className="btn-primary w-full py-3 text-xl">
            {save.isPending ? "Saving…" : "Save test 💾"}
          </button>
        </div>
      </div>
    </div>
  );
}
