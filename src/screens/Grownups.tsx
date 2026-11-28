import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router";
import { Archive, ArchiveRestore, Pencil, Send, Trash2 } from "lucide-react";
import { CreatePin, ParentGate } from "../components/kid/ParentGate";
import { useLock } from "../api/auth";
import { ProgressTab } from "../components/progress/ProgressTab";
import { WritingTab } from "../components/writing/WritingTab";
import { PageHeader } from "../components/kid/PageHeader";
import { ProfileForm } from "../components/kid/ProfileForm";
import { TestHistoryList } from "../components/kid/TestHistoryList";
import { useDeleteProfile, useUpdateProfile } from "../api/profiles";
import { useCustomTests, useDeleteCustomTest } from "../api/custom-tests";
import { useTests } from "../api/tests";
import { scheduleLabel, useAssignments, useDeleteAssignment, useSaveAssignment, type AssignmentWithResults } from "../api/assignments";
import { localDate } from "../api/writing";
import { useKid } from "../lib/profile-context";
import { useTheme } from "../components/theme-provider";
import { gradeLabel, gradeShort } from "../lib/kid";
import { isMuted, setMuted } from "../lib/sfx";
import { kidQuizSettings, type ZeroRule } from "../lib/generator";
import type { Profile } from "../types";

const TABS = [
  { id: "progress", label: "Progress", emoji: "📊" },
  { id: "tests", label: "Tests", emoji: "📝" },
  { id: "writing", label: "Writing", emoji: "✏️" },
  { id: "kids", label: "Kids", emoji: "🧒" },
  { id: "history", label: "History", emoji: "📈" },
  { id: "settings", label: "Settings", emoji: "⚙️" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default function Grownups() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "progress";
  return (
    <ParentGate>
      <PageHeader title="Grown-ups" emoji="🔓" back="/" />
      <div className="mb-4 grid grid-cols-6 gap-1 rounded-2xl bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams({ tab: t.id })}
            className={`rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${tab === t.id ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            <span className="block text-lg">{t.emoji}</span>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "progress" && <ProgressTab />}
      {tab === "tests" && <TestsTab />}
      {tab === "writing" && <WritingTab />}
      {tab === "kids" && <KidsTab />}
      {tab === "history" && <HistoryTab />}
      {tab === "settings" && <SettingsTab />}
    </ParentGate>
  );
}

function TestsTab() {
  const { data, isLoading, isError } = useCustomTests();
  const del = useDeleteCustomTest();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2">
        <Link to="/grownups/assign/new" className="btn-primary flex flex-col items-center py-4 text-center text-sm sm:text-base">
          <span className="text-3xl">📬</span>
          Assign a test
        </Link>
        <Link to="/grownups/tests/new" className="btn-ghost flex flex-col items-center py-4 text-center text-sm sm:text-base">
          <span className="text-3xl">✍️</span>
          New manual test
        </Link>
        <Link to="/tests/generated" className="btn-ghost flex flex-col items-center py-4 text-center text-sm sm:text-base">
          <span className="text-3xl">⚙️</span>
          Custom generator
        </Link>
      </div>

      <AssignmentsList />

      <section className="space-y-2">
        <h3 className="font-bold">Manual tests</h3>
        <p className="text-sm text-muted-foreground">
          Manual tests show up for kids under <b>Tests → From your grown-up</b>. Assign one to put it on a kid&apos;s <b>To do</b> list.
        </p>
        {isLoading && <div className="card-kid animate-pulse">Loading…</div>}
        {isError && <div className="card-kid text-destructive">Couldn&apos;t reach the server.</div>}
        {data?.length === 0 && <div className="card-kid text-center text-muted-foreground">No manual tests yet.</div>}
        {data?.map((t) => (
          <div key={t.id} className="flex items-center gap-2 rounded-2xl border-2 bg-card p-3">
            <span className="text-3xl">{t.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{t.title}</div>
              <div className="text-xs text-muted-foreground">
                {t.questions.length} questions · {t.grade == null ? "All grades" : gradeLabel(t.grade)}
              </div>
            </div>
            <Link to={`/tests/custom/${t.id}`} className="btn-ghost px-3 py-2 text-sm">Try</Link>
            <Link to={`/grownups/assign/new?test=${t.id}`} className="btn-ghost p-2" aria-label="Assign to kids" title="Assign to kids">
              <Send className="h-4 w-4" />
            </Link>
            <Link to={`/grownups/tests/${t.id}`} className="btn-ghost p-2" aria-label="Edit">
              <Pencil className="h-4 w-4" />
            </Link>
            <button className="btn-ghost p-2 text-destructive" aria-label="Delete" onClick={() => confirm(`Delete "${t.title}"?`) && del.mutate(t.id)}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

function AssignmentsList() {
  const { data, isLoading } = useAssignments();
  const [showArchived, setShowArchived] = useState(false);
  const list = (data ?? []).filter((a) => a.archived === showArchived);
  const archivedCount = (data ?? []).filter((a) => a.archived).length;
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h3 className="font-bold">Assigned</h3>
        {(archivedCount > 0 || showArchived) && (
          <button onClick={() => setShowArchived((s) => !s)} className="text-sm font-semibold text-primary">
            {showArchived ? "Show current" : `Archived (${archivedCount})`}
          </button>
        )}
      </div>
      {isLoading && <div className="card-kid animate-pulse">Loading…</div>}
      {!isLoading && !list.length && (
        <div className="card-kid text-center text-sm text-muted-foreground">
          {showArchived ? "Nothing archived." : "Nothing assigned yet. Assign a test to put it on a kid's To do list."}
        </div>
      )}
      <div className="grid gap-2 lg:grid-cols-2 2xl:grid-cols-3">
        {list.map((a) => (
          <AssignmentCard key={a.id} a={a} />
        ))}
      </div>
    </section>
  );
}

function AssignmentCard({ a }: { a: AssignmentWithResults }) {
  const { profiles } = useKid();
  const save = useSaveAssignment();
  const del = useDeleteAssignment();
  const today = localDate();
  const repeating = a.repeatDays.length > 0;
  const input = {
    title: a.title,
    emoji: a.emoji,
    note: a.note,
    source: a.source,
    customTestId: a.customTestId,
    generator: a.generator,
    profileIds: a.profileIds,
    startDate: a.startDate,
    dueDate: a.dueDate,
    repeatDays: a.repeatDays,
    timeLimit: a.timeLimit,
  };
  return (
    <div className="rounded-2xl border-2 bg-card p-3">
      <div className="flex items-start gap-2">
        <span className="text-3xl">{a.emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{a.title}</div>
          <div className="text-xs text-muted-foreground">
            {a.source === "generated" ? `🎲 ${a.generator?.count ?? "?"} fresh questions` : "✍️ Manual test"} · {scheduleLabel(a)}
            {a.timeLimit ? ` · ${a.timeLimit} min` : ""}
          </div>
        </div>
        <Link to={`/grownups/assign/${a.id}`} className="btn-ghost p-2" aria-label="Edit">
          <Pencil className="h-4 w-4" />
        </Link>
        <button className="btn-ghost p-2" aria-label={a.archived ? "Restore" : "Archive"} title={a.archived ? "Restore" : "Archive"} onClick={() => save.mutate({ id: a.id, input: { ...input, archived: !a.archived } })}>
          {a.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
        </button>
        <button className="btn-ghost p-2 text-destructive" aria-label="Delete" onClick={() => confirm(`Delete "${a.title}"? Finished tests stay in History.`) && del.mutate(a.id)}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {a.profileIds.map((pid) => {
          const kid = profiles.find((p) => p.id === pid);
          if (!kid) return null;
          const mine = a.results.filter((r) => r.profileId === pid);
          const latest = mine[0];
          const doneToday = repeating ? mine.some((r) => r.date === today) : !!latest;
          const good = latest && latest.total ? latest.correct / latest.total >= 0.8 : false;
          return (
            <span key={pid} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${doneToday ? (good ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-100" : "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100") : "bg-muted"}`}>
              {kid.avatar} {kid.name}:{" "}
              {latest ? `${latest.correct}/${latest.total}${repeating ? (doneToday ? " today" : ` (${mine.length}×)`) : ""}` : "not yet"}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function KidsTab() {
  const { profiles } = useKid();
  const update = useUpdateProfile();
  const del = useDeleteProfile();
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      {profiles.map((p) =>
        editing === p.id ? (
          <div key={p.id} className="card-kid">
            <ProfileForm
              initial={p}
              submitLabel="Save"
              busy={update.isPending}
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => {
                await update.mutateAsync({ id: p.id, input });
                setEditing(null);
              }}
            />
          </div>
        ) : (
          <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 bg-card p-3">
            <span className="text-4xl">{p.avatar}</span>
            <div className="flex-1">
              <div className="font-bold">{p.name}</div>
              <div className="text-sm text-muted-foreground">{gradeLabel(p.grade)}</div>
            </div>
            <button className="btn-ghost p-2" aria-label="Edit" onClick={() => setEditing(p.id)}>
              <Pencil className="h-4 w-4" />
            </button>
            <button
              className="btn-ghost p-2 text-destructive"
              aria-label="Delete"
              onClick={() => confirm(`Remove ${p.name}? Their test history stays but is unlinked.`) && del.mutate(p.id)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <KidQuizSettings kid={p} />
          </div>
        )
      )}
      <Link to="/profiles" className="btn-ghost block py-3 text-center">➕ Add a kid</Link>
    </div>
  );
}

/** Quick-test length and how many 0 / ×1 questions this kid gets. */
function KidQuizSettings({ kid }: { kid: Profile }) {
  const update = useUpdateProfile();
  const q = kidQuizSettings(kid.settings);
  const set = (patch: Partial<typeof q>) => update.mutate({ id: kid.id, input: { settings: { ...kid.settings, quiz: { ...q, ...patch } } } });
  const sel = "rounded-xl border-2 bg-card px-2 py-1.5 text-sm font-semibold";
  return (
    <div className="flex w-full flex-wrap items-center gap-2 border-t pt-2 text-sm">
      <span className="font-semibold text-muted-foreground">Quick tests:</span>
      <select className={sel} value={q.count} onChange={(e) => set({ count: Number(e.target.value) })} aria-label="Questions per quick test">
        {[5, 10, 15, 20, 25, 30, 40, 50].map((n) => (
          <option key={n} value={n}>{n} questions</option>
        ))}
      </select>
      <select className={sel} value={q.zero} onChange={(e) => set({ zero: e.target.value as ZeroRule })} aria-label="Questions with zero">
        <option value="none">No 0 / ×1</option>
        <option value="few">A few 0s</option>
        <option value="any">Any 0s</option>
      </select>
    </div>
  );
}

function HistoryTab() {
  const { profiles } = useKid();
  const [who, setWho] = useState<string | undefined>();
  const { data, isLoading } = useTests(undefined, who);
  return (
    <div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        <button onClick={() => setWho(undefined)} className={`shrink-0 rounded-full border-2 px-3 py-1 font-semibold ${!who ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
          Everyone
        </button>
        {profiles.map((p) => (
          <button key={p.id} onClick={() => setWho(p.id)} className={`shrink-0 rounded-full border-2 px-3 py-1 font-semibold ${who === p.id ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
            {p.avatar} {p.name} <span className="text-xs opacity-70">{gradeShort(p.grade)}</span>
          </button>
        ))}
      </div>
      {isLoading ? <div className="card-kid animate-pulse">Loading…</div> : <TestHistoryList tests={data ?? []} profiles={profiles} />}
    </div>
  );
}

function SettingsTab() {
  const { theme, setTheme } = useTheme();
  const [muted, setMutedState] = useState(isMuted);
  const [changingPin, setChangingPin] = useState(false);
  const [pinChanged, setPinChanged] = useState(false);
  const lock = useLock();
  const navigate = useNavigate();
  if (changingPin)
    return (
      <div>
        <CreatePin title="Choose a new PIN" onDone={() => { setChangingPin(false); setPinChanged(true); }} />
        <button onClick={() => setChangingPin(false)} className="btn-ghost mx-auto mt-3 block w-full max-w-sm py-3">
          Cancel
        </button>
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="card-kid">
        <h3 className="mb-2 font-bold">Appearance</h3>
        <div className="grid grid-cols-3 gap-2">
          {(["light", "dark", "system"] as const).map((t) => (
            <button key={t} onClick={() => setTheme(t)} className={`rounded-xl border-2 py-2 font-semibold capitalize ${theme === t ? "border-primary bg-primary-soft" : ""}`}>
              {t === "light" ? "☀️" : t === "dark" ? "🌙" : "🖥️"} {t}
            </button>
          ))}
        </div>
      </div>
      <div className="card-kid flex items-center justify-between">
        <div>
          <h3 className="font-bold">Sounds</h3>
          <p className="text-sm text-muted-foreground">Little beeps for right and wrong answers</p>
        </div>
        <button
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
          className={`rounded-full px-4 py-2 font-bold ${muted ? "bg-muted" : "bg-primary text-primary-foreground"}`}
        >
          {muted ? "Off" : "On"}
        </button>
      </div>
      <div className="card-kid flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold">Grown-ups PIN</h3>
          <p className="text-sm text-muted-foreground">
            {pinChanged ? "✅ PIN updated. Other devices were signed out." : "Changing it signs out every other device."}
          </p>
        </div>
        <button onClick={() => setChangingPin(true)} className="btn-ghost shrink-0 px-4 py-2">
          Change
        </button>
      </div>
      <button
        onClick={async () => {
          await lock.mutateAsync().catch(() => {});
          navigate("/");
        }}
        className="btn-ghost w-full py-3"
      >
        🔒 Lock grown-ups area
      </button>
    </div>
  );
}
