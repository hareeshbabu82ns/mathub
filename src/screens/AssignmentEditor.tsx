import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "@/lib/router";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { GeneratorForm } from "../components/tests/GeneratorForm";
import { useKid } from "../lib/profile-context";
import { useCustomTests } from "../api/custom-tests";
import { WEEKDAYS, scheduleLabel, useAssignment, useSaveAssignment } from "../api/assignments";
import { localDate } from "../api/writing";
import { apiError } from "../api/auth";
import { configForGrade, type GenConfig } from "../lib/generator";
import { gradeShort } from "../lib/kid";
import type { AssignmentInput } from "../types";

const EMOJIS = ["📝", "🧮", "🚀", "🦄", "🍕", "⚽", "🐶", "🌈", "🎯", "🏰", "🍩", "🐉"];
/** Generator settings handed over from the Custom generator page. */
export const GEN_DRAFT_KEY = "mathub:generator-draft";

type Schedule = "once" | "daily" | "weekdays" | "custom";

export default function AssignmentEditor() {
  return (
    <ParentGate>
      <Editor />
    </ParentGate>
  );
}

function Editor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const [params] = useSearchParams();
  // Plain values: the params object is new on every render, so it can't be an effect dependency.
  const fromGenerator = params.get("from") === "generator";
  const presetTest = params.get("test");
  const navigate = useNavigate();
  const { profiles } = useKid();
  const { data: existing } = useAssignment(isNew ? undefined : id);
  const { data: customTests } = useCustomTests();
  const save = useSaveAssignment();

  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [note, setNote] = useState("");
  const [kids, setKids] = useState<string[]>([]);
  const [source, setSource] = useState<"generated" | "custom">(presetTest ? "custom" : "generated");
  const [customTestId, setCustomTestId] = useState<string>(presetTest ?? "");
  const [gen, setGen] = useState<GenConfig>(() => configForGrade(1));
  const [startDate, setStartDate] = useState(localDate());
  const [dueDate, setDueDate] = useState("");
  const [schedule, setSchedule] = useState<Schedule>("once");
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [timeLimit, setTimeLimit] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Prefill: editing, or settings handed over from the generator page.
  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setEmoji(existing.emoji);
      setNote(existing.note ?? "");
      setKids(existing.profileIds);
      setSource(existing.source);
      setCustomTestId(existing.customTestId ?? "");
      if (existing.generator) setGen(existing.generator);
      setStartDate(existing.startDate);
      setDueDate(existing.dueDate ?? "");
      const r = existing.repeatDays;
      setSchedule(!r.length ? "once" : r.length === 7 ? "daily" : r.length === 5 && [1, 2, 3, 4, 5].every((d) => r.includes(d)) ? "weekdays" : "custom");
      if (r.length) setDays(r);
      setTimeLimit(existing.timeLimit);
    }
  }, [existing]);
  useEffect(() => {
    if (!isNew || !fromGenerator) return;
    try {
      const raw = sessionStorage.getItem(GEN_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { config: GenConfig; timeLimit?: number };
        setGen(draft.config);
        setTimeLimit(draft.timeLimit ?? 0);
        setSource("generated");
      }
    } catch {
      /* ignore a bad draft */
    }
  }, [isNew, fromGenerator]);
  // Generated questions start at the youngest picked kid's level until edited.
  const [genTouched, setGenTouched] = useState(false);
  useEffect(() => {
    if (!isNew || genTouched || fromGenerator) return;
    const grades = profiles.filter((p) => kids.includes(p.id)).map((p) => p.grade);
    if (grades.length) setGen((g) => ({ ...configForGrade(Math.min(...grades)), count: g.count, choices: g.choices, format: g.format }));
  }, [kids, profiles, isNew, genTouched, fromGenerator]);

  const picked = customTests?.find((t) => t.id === customTestId);
  const repeatDays = schedule === "once" ? [] : schedule === "daily" ? [0, 1, 2, 3, 4, 5, 6] : schedule === "weekdays" ? [1, 2, 3, 4, 5] : days;

  const submit = async () => {
    setError(null);
    const name = title.trim() || (source === "custom" ? picked?.title : "") || "";
    if (!name) return setError("Give it a name.");
    if (!kids.length) return setError("Pick at least one kid.");
    if (source === "custom" && !customTestId) return setError("Choose a manual test.");
    if (source === "generated" && !gen.ops.length) return setError("Pick at least one operation.");
    if (schedule === "custom" && !days.length) return setError("Pick at least one day.");
    const input: AssignmentInput = {
      title: name,
      emoji: source === "custom" && !title.trim() && picked ? picked.emoji : emoji,
      note: note.trim() || null,
      source,
      customTestId: source === "custom" ? customTestId : null,
      generator: source === "generated" ? gen : null,
      profileIds: kids,
      startDate,
      dueDate: dueDate || null,
      repeatDays,
      timeLimit,
    };
    try {
      await save.mutateAsync({ id: isNew ? undefined : id, input });
      sessionStorage.removeItem(GEN_DRAFT_KEY);
      navigate("/grownups?tab=tests");
    } catch (e) {
      setError(apiError(e, "Couldn't save — is the server running?"));
    }
  };

  const input = "w-full rounded-xl border-2 bg-card px-3 py-2 outline-hidden focus:border-primary";
  const chip = (on: boolean) => `rounded-xl border-2 px-3 py-1.5 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`;

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-28">
      <PageHeader title={isNew ? "Assign a test" : "Edit assignment"} emoji="📬" back="/grownups?tab=tests" />

      <section className="card-kid space-y-3">
        <h2 className="font-bold">1. Who is it for?</h2>
        {!profiles.length && <p className="text-sm text-muted-foreground">Add a kid first in the Kids tab.</p>}
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => {
            const on = kids.includes(p.id);
            return (
              <button key={p.id} type="button" onClick={() => setKids((k) => (on ? k.filter((x) => x !== p.id) : [...k, p.id]))} className={`rounded-full border-2 px-3 py-1.5 font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
                {p.avatar} {p.name} <span className="text-xs opacity-70">{gradeShort(p.grade)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card-kid space-y-3">
        <h2 className="font-bold">2. Which questions?</h2>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSource("generated")} className={`btn-ghost py-2 ${source === "generated" ? "ring-2 ring-primary" : ""}`}>
            🎲 Fresh each time
          </button>
          <button type="button" onClick={() => setSource("custom")} className={`btn-ghost py-2 ${source === "custom" ? "ring-2 ring-primary" : ""}`}>
            ✍️ A manual test
          </button>
        </div>
        {source === "generated" ? (
          <GeneratorForm
            value={gen}
            onChange={(g) => {
              setGenTouched(true);
              setGen(g);
            }}
          />
        ) : (
          <div className="space-y-2">
            <select className={input} value={customTestId} onChange={(e) => setCustomTestId(e.target.value)}>
              <option value="">Choose a manual test…</option>
              {customTests?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.emoji} {t.title} ({t.questions.length})
                </option>
              ))}
            </select>
            {customTests?.length === 0 && <p className="text-sm text-muted-foreground">No manual tests yet — make one from the Tests tab.</p>}
            <p className="text-xs text-muted-foreground">Questions and picture choices are shuffled every time it&apos;s taken.</p>
          </div>
        )}
      </section>

      <section className="card-kid space-y-3">
        <h2 className="font-bold">3. When?</h2>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["once", "Once"],
              ["daily", "Every day"],
              ["weekdays", "Weekdays"],
              ["custom", "Pick days"],
            ] as [Schedule, string][]
          ).map(([s, label]) => (
            <button key={s} type="button" onClick={() => setSchedule(s)} className={chip(schedule === s)}>
              {label}
            </button>
          ))}
        </div>
        {schedule === "custom" && (
          <div className="flex flex-wrap gap-1">
            {WEEKDAYS.map((d, i) => (
              <button key={d} type="button" onClick={() => setDays((ds) => (ds.includes(i) ? ds.filter((x) => x !== i) : [...ds, i]))} className={chip(days.includes(i))}>
                {d}
              </button>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Starts
            <input type="date" className={input} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            {schedule === "once" ? "Due by (optional)" : "Last day (optional)"}
            <input type="date" className={input} value={dueDate} min={startDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Time limit
          <select className={input} value={timeLimit} onChange={(e) => setTimeLimit(Number(e.target.value))}>
            {[0, 2, 5, 10, 15, 20, 30].map((m) => (
              <option key={m} value={m}>
                {m ? `${m} minutes` : "No limit"}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-muted-foreground">
          {scheduleLabel({ repeatDays, dueDate: dueDate || null })} — shows under <b>To do</b> on the kid&apos;s home screen until they finish it
          {repeatDays.length ? " that day" : ""}.
        </p>
      </section>

      <section className="card-kid space-y-3">
        <h2 className="font-bold">4. Name it</h2>
        <input className={`${input} text-lg font-bold`} placeholder={picked ? picked.title : "e.g. Monday maths"} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
        <div className="flex flex-wrap gap-1">
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => setEmoji(e)} className={`h-10 w-10 rounded-xl text-2xl ${emoji === e ? "bg-primary-soft ring-2 ring-primary" : "bg-muted"}`}>
              {e}
            </button>
          ))}
        </div>
        <input className={input} placeholder="Note for the kid (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 p-3 backdrop-blur-sm safe-bottom">
        <div className="mx-auto max-w-3xl">
          {error && <p className="mb-2 text-center text-sm text-destructive">{error}</p>}
          <button onClick={submit} disabled={save.isPending} className="btn-primary w-full py-3 text-xl">
            {save.isPending ? "Saving…" : isNew ? "Assign 📬" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
