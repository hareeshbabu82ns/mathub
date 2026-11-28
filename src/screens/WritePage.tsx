import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "@/lib/router";
import { Printer, X } from "lucide-react";
import { useKid } from "../lib/profile-context";
import { localDate, useSubmitPage, useWritingPage } from "../api/writing";
import { usePageLayout } from "../lib/tracing/pageLayout";
import { safeDecode, settingsFor } from "../lib/tracing/ui";
import { sfx } from "../lib/sfx";
import { apiError } from "../api/auth";
import { WritingPad, type WritingPadHandle } from "../components/writing/WritingPad";
import { Confetti } from "../components/kid/Confetti";

export default function WritePage() {
  const params = useParams<{ id: string }>();
  const id = safeDecode(params.id);
  const navigate = useNavigate();
  const { profile, isGuest } = useKid();
  const { data: page, isLoading, isError } = useWritingPage(id);
  const layout = usePageLayout(page);
  const pad = useRef<WritingPadHandle>(null);
  const submit = useSubmitPage();
  const [started] = useState(() => Date.now());
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const done = async () => {
    if (!pad.current || !page) return;
    const st = pad.current.stats();
    if (st.rowsWritten < Math.ceil(page.rows.length / 2)) {
      setErr("Write a few more rows first!");
      return;
    }
    setErr(null);
    if (isGuest || !profile) {
      setSaved(true);
      sfx.win();
      return;
    }
    try {
      const image = await pad.current.toImage();
      await submit.mutateAsync({ profileId: profile.id, pageId: page.id, date: page.auto ? page.date : localDate(), script: page.script, duration: Math.round((Date.now() - started) / 1000), image });
      setSaved(true);
      sfx.win();
    } catch (e) {
      setErr(apiError(e, "Couldn't save your page."));
    }
  };

  if (isLoading || (page && !layout)) return <div className="card-kid animate-pulse py-20 text-center text-2xl">Getting your page ready…</div>;
  if (isError || !page) return <div className="card-kid text-center">Couldn&apos;t open this page. <Link to="/write" className="font-bold text-primary">Back</Link></div>;

  if (saved)
    return (
      <>
        <Confetti />
        <div className="card-kid mx-auto max-w-md animate-pop text-center">
          <div className="text-7xl">📄</div>
          <h2 className="mt-2 text-3xl font-bold">Page finished!</h2>
          <p className="text-muted-foreground">{isGuest ? "Great writing!" : "Your grown-up can see it in the Grown-ups area."}</p>
          <button className="btn-primary mt-5 w-full py-3 text-lg" onClick={() => navigate("/write")}>
            Back to writing
          </button>
        </div>
      </>
    );

  return (
    <div className="space-y-3 pb-6">
      <div className="flex items-center gap-2">
        <Link to="/write" className="btn-ghost flex h-10 w-10 items-center justify-center" aria-label="Back">
          <X className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-bold">{page.title}</div>
          {page.note && <div className="truncate text-sm text-muted-foreground">{page.note}</div>}
        </div>
        <Link to={`/write/print/${encodeURIComponent(page.id)}`} className="btn-ghost flex h-10 w-10 items-center justify-center" aria-label="Print this page">
          <Printer className="h-5 w-5" />
        </Link>
      </div>
      <WritingPad ref={pad} layout={layout!} ruling={page.ruling} lane={settingsFor(profile).lane} title={page.title} />
      {err && <p className="text-center font-semibold text-destructive">{err}</p>}
      <button className="btn-primary w-full py-4 text-xl" disabled={submit.isPending} onClick={done}>
        {submit.isPending ? "Saving…" : "I'm done! ✅"}
      </button>
    </div>
  );
}
