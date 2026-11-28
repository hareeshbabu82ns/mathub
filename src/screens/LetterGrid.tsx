import { Link, useParams } from "@/lib/router";
import { useMemo } from "react";
import { useKid } from "../lib/profile-context";
import { useLetterStars, useTracingLetters } from "../api/writing";
import { scriptInfo, type TracingLetter } from "../lib/tracing/types";
import { builtinFor } from "../lib/tracing/letters";
import { cssFontFor } from "../lib/tracing/ui";
import { PageHeader } from "../components/kid/PageHeader";

export default function LetterGrid() {
  const { script = "en-lower" } = useParams<{ script: string }>();
  const info = scriptInfo(script);
  const { profile, isGuest } = useKid();
  const { data } = useTracingLetters(script);
  const letters = data ?? builtinFor(script); // offline → built-ins
  const { data: stars } = useLetterStars(isGuest ? undefined : profile?.id, script);
  const groups = useMemo(() => {
    const m = new Map<string, TracingLetter[]>();
    for (const l of letters) m.set(l.group ?? "", [...(m.get(l.group ?? "") ?? []), l]);
    return [...m.entries()];
  }, [letters]);

  return (
    <div>
      <PageHeader title={info.label} emoji="🖍️" back="/write" />
      {groups.map(([group, ls]) => (
        <section key={group} className="mb-5">
          {group && <h2 className="mb-2 font-bold text-muted-foreground">{group}</h2>}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 2xl:grid-cols-14">
            {ls.map((l) => (
              <Link
                key={l.key}
                to={`/write/trace/${script}/${encodeURIComponent(l.char)}`}
                className="btn-ghost relative flex aspect-square flex-col items-center justify-center pb-1"
              >
                <span className="text-4xl leading-none" style={{ fontFamily: cssFontFor(script) }}>
                  {l.char}
                </span>
                <span className="mt-1 h-4 text-xs leading-none">{stars?.[l.char] ? "⭐".repeat(stars[l.char]) : ""}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
