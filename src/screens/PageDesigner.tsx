import { useEffect, useState } from "react";
import { useNavigate, useParams } from "@/lib/router";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { useKid } from "../lib/profile-context";
import { localDate, useSaveWritingPage, useTracingLetters, useWritingPage } from "../api/writing";
import { apiError } from "../api/auth";
import { generatePage, type PageRow } from "../lib/tracing/pages";
import { SCRIPTS, type Ruling, type ScriptId } from "../lib/tracing/types";
import { builtinFor } from "../lib/tracing/letters";
import { cssFontFor } from "../lib/tracing/ui";
import { usePageLayout } from "../lib/tracing/pageLayout";
import { PageRowArt, ROW_VIEWBOX } from "../components/writing/PageRowArt";
import { RulingToggle } from "../components/writing/RulingToggle";

export default function PageDesigner() {
  return (
    <ParentGate>
      <Designer />
    </ParentGate>
  );
}

function Designer() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { profiles } = useKid();
  const { data: existing } = useWritingPage(isNew ? undefined : id);
  const save = useSaveWritingPage();

  const [date, setDate] = useState(localDate());
  const [profileId, setProfileId] = useState<string | null>(null);
  const [title, setTitle] = useState("Writing practice");
  const [script, setScript] = useState<ScriptId>("en-lower");
  const [ruling, setRuling] = useState<Ruling>("4");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<PageRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { data: letters } = useTracingLetters(script);
  const chars = (letters ?? builtinFor(script)).map((l) => l.char);

  useEffect(() => {
    if (!existing) return;
    /* eslint-disable react-hooks/set-state-in-effect -- load the saved page into the form */
    setDate(existing.date);
    setProfileId(existing.profileId);
    setTitle(existing.title);
    setScript(existing.script);
    setRuling(existing.ruling);
    setNote(existing.note ?? "");
    setRows(existing.rows);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [existing]);

  const preview = usePageLayout(rows.length ? { rows, script } : undefined);
  const setRow = (i: number, patch: Partial<PageRow>) => setRows((r) => r.map((row, k) => (k === i ? { ...row, ...patch } : row)));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const n = [...r];
      const j = i + d;
      if (j < 0 || j >= n.length) return r;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const submit = async () => {
    setError(null);
    const clean = rows.map((r) => ({ ...r, text: r.text.trim() })).filter((r) => r.text);
    if (!title.trim()) return setError("Give the page a title.");
    if (!clean.length) return setError("Add at least one row.");
    try {
      await save.mutateAsync({ id: isNew ? undefined : id, input: { date, profileId, title: title.trim(), script, ruling, rows: clean, note: note.trim() || null } });
      navigate("/grownups?tab=writing");
    } catch (e) {
      setError(apiError(e, "Couldn't save the page."));
    }
  };

  const input = "w-full rounded-xl border-2 bg-card px-3 py-2 outline-hidden focus:border-primary";

  return (
    <div className="space-y-4 pb-28">
      <PageHeader title={isNew ? "New daily page" : "Edit page"} emoji="📄" back="/grownups?tab=writing" />

      <div className="card-kid space-y-3">
        <input className={`${input} text-xl font-bold`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Page title" />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold">
            Day
            <input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="text-sm font-semibold">
            For
            <select className={input} value={profileId ?? ""} onChange={(e) => setProfileId(e.target.value || null)}>
              <option value="">Everyone</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.avatar} {p.name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className={`${input} w-auto`} value={script} onChange={(e) => setScript(e.target.value as ScriptId)} aria-label="Script">
            {SCRIPTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <RulingToggle value={ruling} onChange={setRuling} />
        </div>
        <input className={input} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Note for the kid (optional)" />
      </div>

      <section className="card-kid space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Rows ({rows.length})</h2>
          <button
            className="btn-ghost px-3 py-1 text-sm"
            onClick={() => setRows(generatePage({ date, profileId: profileId ?? "all", script, ruling, weak: [] }).rows)}
          >
            ✨ Auto-fill
          </button>
        </div>
        {rows.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-2xl border-2 p-2">
            <input
              className={`${input} min-w-0 flex-1 text-2xl`}
              style={{ fontFamily: cssFontFor(script) }}
              value={r.text}
              maxLength={40}
              onChange={(e) => setRow(i, { text: e.target.value })}
              placeholder="Letter or word"
            />
            <div className="flex gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
              {(["trace", "copy"] as const).map((m) => (
                <button key={m} onClick={() => setRow(i, { mode: m })} className={`rounded-full px-3 py-1 capitalize ${r.mode === m ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
                  {m}
                </button>
              ))}
            </div>
            {r.mode === "trace" && (
              <label className="flex items-center gap-1 text-sm font-semibold">
                ×
                <input type="number" min={1} max={12} className="w-14 rounded-lg border-2 bg-card px-2 py-1" value={r.repeat} onChange={(e) => setRow(i, { repeat: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} />
              </label>
            )}
            <div className="flex">
              <button className="p-1.5" aria-label="Move up" onClick={() => move(i, -1)}>
                <ArrowUp className="h-4 w-4" />
              </button>
              <button className="p-1.5" aria-label="Move down" onClick={() => move(i, 1)}>
                <ArrowDown className="h-4 w-4" />
              </button>
              <button className="p-1.5 text-destructive" aria-label="Remove row" onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        <button className="btn-ghost flex w-full items-center justify-center gap-2 py-2" onClick={() => setRows((r) => [...r, { text: "", mode: "copy", repeat: 1 }])}>
          <Plus className="h-4 w-4" /> Add a word / sentence row
        </button>
        <div>
          <div className="mb-1 text-sm font-semibold text-muted-foreground">Tap a letter to add a tracing row</div>
          <div className="flex flex-wrap gap-1">
            {chars.map((c) => (
              <button
                key={c}
                className="h-10 min-w-10 rounded-xl bg-muted px-2 text-xl"
                style={{ fontFamily: cssFontFor(script) }}
                onClick={() => setRows((r) => [...r, { text: c, mode: "trace", repeat: script === "en-upper" ? 4 : 5 }])}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {preview && rows.length > 0 && (
        <section className="card-kid">
          <h2 className="mb-2 font-bold">Preview</h2>
          <div className="space-y-1 rounded-xl bg-white p-2">
            {preview.rows.map((row, i) => (
              <svg key={i} viewBox={ROW_VIEWBOX} className="block w-full">
                <PageRowArt layout={preview} row={row} ruling={ruling} />
              </svg>
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 p-3 backdrop-blur-sm safe-bottom">
        <div className="mx-auto max-w-3xl">
          {error && <p className="mb-2 text-center text-sm text-destructive">{error}</p>}
          <button onClick={submit} disabled={save.isPending} className="btn-primary w-full py-3 text-xl">
            {save.isPending ? "Saving…" : "Save page 💾"}
          </button>
        </div>
      </div>
    </div>
  );
}
