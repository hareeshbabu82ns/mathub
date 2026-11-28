import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "@/lib/router";
import { Check, ImagePlus, Plus, Trash2, X } from "lucide-react";
import type { CustomQuestion } from "../types";
import { useCustomTest, useSaveCustomTest } from "../api/custom-tests";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { GRADES, gradeLabel, gradeShort } from "../lib/kid";
import { parseQuestions } from "../lib/manual-import";
import { questionText } from "../lib/arithmetic";
import { configForGrade, generate, type GenConfig } from "../lib/generator";
import { imageValue, isImageValue } from "../lib/answers";
import { GeneratorForm } from "../components/tests/GeneratorForm";
import { AnswerView } from "../components/kid/AnswerView";
import { imageFromTransfer, uploadImage } from "../lib/images";
import { apiError } from "../api/auth";
import { QuestionImage } from "../components/kid/QuestionImage";

const EMOJIS = ["📝", "🧮", "🚀", "🦄", "🍕", "⚽", "🐶", "🌈", "🎯", "🏰", "🍩", "🐉"];

interface Row extends CustomQuestion {
  /** Text or picture (img:<id>) choices */
  choiceList: string[];
  /** Text being typed for new choices */
  choiceDraft: string;
  /** Stable key so uploads land on the right row even if rows are reordered/removed */
  key: number;
  uploading?: boolean;
}

let nextKey = 1;

const toRow = (q: CustomQuestion): Row => ({ ...q, choiceList: q.choices ?? [], choiceDraft: "", key: nextKey++ });

/** Adds comma-separated text choices, skipping blanks and duplicates. */
const addDraft = (r: Row): Partial<Row> => {
  const add = r.choiceDraft.split(",").map((c) => c.trim()).filter(Boolean);
  return { choiceList: [...r.choiceList, ...add.filter((c) => !r.choiceList.includes(c))].slice(0, 6), choiceDraft: "" };
};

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
  const [gen, setGen] = useState<GenConfig>(() => ({ ...configForGrade(2), count: 10 }));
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
  const updateKey = (key: number, patch: Partial<Row>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  /** Uploads a picture for a row (creating a new row when key is omitted). */
  const attachImage = async (file: File, key?: number) => {
    setError(null);
    let target = key;
    if (target == null) {
      const row = toRow({ prompt: "", answer: "" });
      target = row.key;
      setRows((r) => [...r, row]);
    }
    updateKey(target, { uploading: true });
    try {
      const img = await uploadImage(file);
      updateKey(target, { imageId: img.id, uploading: false });
    } catch (e) {
      updateKey(target, { uploading: false });
      setError(apiError(e, "Couldn't upload that picture."));
    }
  };

  // Paste a screenshot anywhere on the page (outside a question row) → new picture question.
  const attachRef = useRef(attachImage);
  useEffect(() => {
    attachRef.current = attachImage;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("[data-question-row]")) return;
      const file = imageFromTransfer(e.clipboardData);
      if (!file) return;
      e.preventDefault();
      void attachRef.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  /** Uploads a picture as a choice for a row. */
  const addPictureChoice = async (file: File, key: number) => {
    setError(null);
    updateKey(key, { uploading: true });
    try {
      const img = await uploadImage(file);
      setRows((rs) =>
        rs.map((row) => {
          if (row.key !== key) return row;
          const v = imageValue(img.id);
          // The first choice on an empty question becomes the answer.
          return { ...row, uploading: false, choiceList: [...row.choiceList, v].slice(0, 6), answer: row.answer || v };
        })
      );
    } catch (e) {
      updateKey(key, { uploading: false });
      setError(apiError(e, "Couldn't upload that picture."));
    }
  };

  const addGenerated = () => {
    const { questions: qs } = generate(gen);
    // Skip questions already in the test (same text).
    const have = new Set(rows.map((r) => r.prompt.replace(/\s+/g, "")));
    const fresh = qs.filter((q) => !have.has(questionText(q).replace(/\s+/g, "")));
    setRows((r) => [...r, ...fresh.map((q) => toRow({ prompt: questionText(q), answer: String(q.result), ...(q.choices && { choices: q.choices }) }))]);
  };

  const submit = async () => {
    setError(null);
    const questions: CustomQuestion[] = rows
      .filter((r) => (r.prompt.trim() || r.imageId) && r.answer.trim())
      .map((r) => {
        const choices = [...r.choiceList, ...addDraft(r).choiceList!.slice(r.choiceList.length)];
        if (choices.length && !choices.includes(r.answer.trim())) choices.push(r.answer.trim());
        return {
          prompt: r.prompt.trim(),
          answer: r.answer.trim(),
          ...(choices.length >= 2 ? { choices: choices.slice(0, 6) } : {}),
          ...(r.imageId ? { imageId: r.imageId } : {}),
        };
      });
    if (!title.trim()) return setError("Give the test a name.");
    if (rows.some((r) => r.uploading)) return setError("Wait for pictures to finish uploading.");
    if (!questions.length) return setError("Add at least one question with an answer.");
    const badPic = questions.findIndex((q) => isImageValue(q.answer) && (q.choices?.length ?? 0) < 2);
    if (badPic >= 0) return setError(`Question ${badPic + 1}: a picture answer needs at least one other choice to pick from.`);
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

  const input = "w-full rounded-xl border-2 bg-card px-3 py-2 outline-hidden focus:border-primary";

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-24">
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
            className={`${input} min-h-36 font-mono text-sm`}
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
        <div className="card-kid space-y-3">
          <GeneratorForm value={gen} onChange={setGen} maxCount={50} />
          <p className="text-xs text-muted-foreground">Questions already in the test are skipped. You can edit them after adding.</p>
          <button onClick={addGenerated} disabled={!gen.ops.length} className="btn-primary w-full py-2">
            Add {gen.count} generated questions
          </button>
        </div>
      )}

      <div className="space-y-2">
        <h2 className="font-bold">Questions ({rows.length})</h2>
        <p className="text-xs text-muted-foreground">
          🖼️ Tip: paste a screenshot or photo (Ctrl/⌘+V) anywhere on this page to make a picture question, or into a question to attach it.
        </p>
        {rows.map((r, i) => (
          <div
            key={r.key}
            data-question-row
            className="rounded-2xl border-2 bg-card p-2"
            onPaste={(e) => {
              const file = imageFromTransfer(e.clipboardData);
              if (!file) return;
              e.preventDefault();
              void attachImage(file, r.key);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const file = imageFromTransfer(e.dataTransfer);
              if (!file) return;
              e.preventDefault();
              void attachImage(file, r.key);
            }}
          >
            <div className="flex gap-2">
              <span className="mt-2 w-6 text-right text-sm font-bold text-muted-foreground">{i + 1}</span>
              <div className="grid flex-1 gap-2 sm:grid-cols-[2fr_1fr]">
                {(r.imageId || r.uploading) && (
                  <div className="relative sm:col-span-2">
                    {r.uploading ? (
                      <div className="flex h-24 items-center justify-center rounded-2xl border-2 border-dashed text-sm text-muted-foreground animate-pulse">Uploading picture…</div>
                    ) : (
                      <QuestionImage id={r.imageId} size="sm" className="mx-0 max-h-40 max-w-full" />
                    )}
                    {r.imageId && (
                      <button
                        type="button"
                        onClick={() => update(i, { imageId: null })}
                        className="absolute left-1 top-1 rounded-full bg-black/60 p-1 text-white"
                        aria-label="Remove picture"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
                <input className={input} placeholder={r.imageId ? "Question (optional with a picture)" : "Question — or paste a picture"} value={r.prompt} onChange={(e) => update(i, { prompt: e.target.value })} />
                {isImageValue(r.answer) ? (
                  <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-400 bg-card px-2 py-1">
                    <AnswerView value={r.answer} size="sm" />
                    <span className="flex-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Picture answer</span>
                    <button type="button" className="p-1 text-muted-foreground" aria-label="Clear answer" onClick={() => update(i, { answer: "" })}>
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <input className={input} placeholder="Answer" value={r.answer} onChange={(e) => update(i, { answer: e.target.value })} />
                )}
                <div className="space-y-1.5 sm:col-span-2">
                  {r.choiceList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.choiceList.map((c) => {
                        const correct = c === r.answer.trim();
                        return (
                          <span key={c} className={`flex items-center gap-1 rounded-xl border-2 bg-card py-0.5 pl-2 pr-0.5 text-sm font-semibold ${correct ? "border-emerald-500" : ""}`}>
                            <AnswerView value={c} size="sm" />
                            <button
                              type="button"
                              onClick={() => update(i, { answer: c })}
                              className={`rounded-lg p-1 ${correct ? "bg-emerald-500 text-white" : "text-muted-foreground hover:text-emerald-600"}`}
                              aria-label={correct ? "Correct answer" : "Mark as the correct answer"}
                              title={correct ? "Correct answer" : "Mark as correct"}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => update(i, { choiceList: r.choiceList.filter((x) => x !== c), ...(correct ? { answer: "" } : {}) })}
                              className="rounded-lg p-1 text-muted-foreground hover:text-destructive"
                              aria-label="Remove choice"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      className={`${input} text-sm`}
                      placeholder={r.choiceList.length ? "Add more choices…" : "Choices (optional, comma separated)"}
                      value={r.choiceDraft}
                      onChange={(e) => update(i, { choiceDraft: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          update(i, addDraft(r));
                        }
                      }}
                      onBlur={() => r.choiceDraft.trim() && update(i, addDraft(r))}
                    />
                    <label className="btn-ghost flex shrink-0 cursor-pointer items-center gap-1 px-2 text-xs" title="Add a picture choice">
                      <ImagePlus className="h-4 w-4" /> Picture choice
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void addPictureChoice(f, r.key);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                <label className="cursor-pointer p-2 text-muted-foreground hover:text-primary" aria-label="Add a picture" title="Add a picture">
                  <ImagePlus className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void attachImage(f, r.key);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button className="p-2 text-destructive" aria-label="Remove question" onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
        <button onClick={() => setRows((r) => [...r, toRow({ prompt: "", answer: "" })])} className="btn-ghost flex w-full items-center justify-center gap-2 py-3">
          <Plus className="h-5 w-5" /> Add a question
        </button>
        <label className="btn-ghost flex w-full cursor-pointer items-center justify-center gap-2 py-3">
          <ImagePlus className="h-5 w-5" /> Add a picture question
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void attachImage(f);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 p-3 backdrop-blur-sm safe-bottom">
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
