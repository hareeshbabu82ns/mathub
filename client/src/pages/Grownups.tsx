import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { ProfileForm } from "../components/kid/ProfileForm";
import { TestHistoryList } from "../components/kid/TestHistoryList";
import { useDeleteProfile, useUpdateProfile } from "../api/profiles";
import { useCustomTests, useDeleteCustomTest } from "../api/custom-tests";
import { useTests } from "../api/tests";
import { useKid } from "../lib/profile-context";
import { useTheme } from "../components/theme-provider";
import { gradeLabel, gradeShort } from "../lib/kid";
import { isMuted, setMuted } from "../lib/sfx";

const TABS = [
  { id: "tests", label: "Tests", emoji: "📝" },
  { id: "kids", label: "Kids", emoji: "🧒" },
  { id: "history", label: "History", emoji: "📈" },
  { id: "settings", label: "Settings", emoji: "⚙️" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default function Grownups() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "tests";
  return (
    <ParentGate>
      <PageHeader title="Grown-ups" emoji="🔓" back="/" />
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams({ tab: t.id })}
            className={`rounded-xl py-2 text-sm font-semibold transition ${tab === t.id ? "bg-card shadow" : "text-muted-foreground"}`}
          >
            <span className="block text-lg">{t.emoji}</span>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "tests" && <TestsTab />}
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
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Link to="/grownups/tests/new" className="btn-primary flex flex-col items-center py-4 text-center">
          <span className="text-3xl">✍️</span>
          New manual test
        </Link>
        <Link to="/tests/generated" className="btn-ghost flex flex-col items-center py-4 text-center">
          <span className="text-3xl">⚙️</span>
          Custom generator
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">
        Manual tests show up for kids under <b>Tests → From your grown-up</b> (and on Home when they match the kid's grade).
      </p>
      {isLoading && <div className="card-kid animate-pulse">Loading…</div>}
      {isError && <div className="card-kid text-destructive">Couldn't reach the server.</div>}
      {data?.length === 0 && <div className="card-kid text-center text-muted-foreground">No manual tests yet.</div>}
      <div className="space-y-2">
        {data?.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-2xl border-2 bg-card p-3">
            <span className="text-3xl">{t.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{t.title}</div>
              <div className="text-xs text-muted-foreground">
                {t.questions.length} questions · {t.grade == null ? "All grades" : gradeLabel(t.grade)}
              </div>
            </div>
            <Link to={`/tests/custom/${t.id}`} className="btn-ghost px-3 py-2 text-sm">Try</Link>
            <Link to={`/grownups/tests/${t.id}`} className="btn-ghost p-2" aria-label="Edit">
              <Pencil className="h-4 w-4" />
            </Link>
            <button
              className="btn-ghost p-2 text-destructive"
              aria-label="Delete"
              onClick={() => confirm(`Delete "${t.title}"?`) && del.mutate(t.id)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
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
          <div key={p.id} className="flex items-center gap-3 rounded-2xl border-2 bg-card p-3">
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
          </div>
        )
      )}
      <Link to="/profiles" className="btn-ghost block py-3 text-center">➕ Add a kid</Link>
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
      <button
        onClick={() => {
          sessionStorage.removeItem("mathub-grownup-ok");
          location.href = "/";
        }}
        className="btn-ghost w-full py-3"
      >
        🔒 Lock grown-ups area
      </button>
    </div>
  );
}
