import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "@/lib/router";
import { X } from "lucide-react";
import { useKid } from "../lib/profile-context";
import { useRecordTrace, useTracingLetters } from "../api/writing";
import { useResolvedLetter } from "../lib/tracing/resolve";
import { builtinFor } from "../lib/tracing/letters";
import { scriptInfo } from "../lib/tracing/types";
import { cssFontFor, safeDecode, settingsFor, useRulingPref } from "../lib/tracing/ui";
import { sfx } from "../lib/sfx";
import { TraceBoard, type TraceResult } from "../components/writing/TraceBoard";
import { RulingToggle } from "../components/writing/RulingToggle";
import { Confetti } from "../components/kid/Confetti";
import { Stars } from "../components/kid/Stars";

export default function TraceLetter() {
  const params = useParams<{ script: string; char: string }>();
  const script = params.script ?? "en-lower";
  const char = safeDecode(params.char);
  const info = scriptInfo(script);
  const { profile, isGuest } = useKid();
  const settings = settingsFor(profile);
  const [ruling, setRuling] = useRulingPref(profile);
  const { data } = useTracingLetters(script);
  const letters = useMemo(() => data ?? builtinFor(script), [data, script]);
  const idx = letters.findIndex((l) => l.char === char);
  const letter = letters[idx];
  const resolved = useResolvedLetter(letter);
  const record = useRecordTrace();
  const [result, setResult] = useState<TraceResult | null>(null);
  const [round, setRound] = useState(0);
  const next = letters[idx + 1];
  const prev = letters[idx - 1];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the letter changes
    setResult(null);
  }, [char]);

  const finish = (r: TraceResult) => {
    setResult(r);
    if (r.stars >= 2) sfx.win();
    if (profile && !isGuest && letter) {
      record.mutate({ profileId: profile.id, script, char: letter.char, accuracy: r.accuracy, stars: r.stars, duration: r.seconds });
    }
  };

  if (data && !letter)
    return (
      <div className="card-kid text-center">
        That letter isn&apos;t here. <Link to={`/write/trace/${script}`} className="font-bold text-primary">Back to letters</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl lg:max-w-3xl">
      <div className="mb-3 flex items-center gap-2">
        <Link to={`/write/trace/${script}`} className="btn-ghost flex h-10 w-10 items-center justify-center" aria-label="Back to letters">
          <X className="h-5 w-5" />
        </Link>
        <div className="flex-1 truncate text-lg font-bold">
          Trace <span style={{ fontFamily: cssFontFor(script) }}>{char}</span>
          <span className="ml-2 text-sm font-semibold text-muted-foreground">{info.short}</span>
        </div>
        <RulingToggle value={ruling} onChange={setRuling} />
      </div>

      {!resolved ? (
        <div className="card-kid animate-pulse py-20 text-center text-2xl">Getting the letter ready…</div>
      ) : result ? (
        <>
          {result.stars >= 2 && <Confetti />}
          <div className="card-kid animate-pop text-center">
            <div className="text-7xl" style={{ fontFamily: cssFontFor(script) }}>
              {char}
            </div>
            <h2 className="mt-2 text-3xl font-bold">{result.stars === 3 ? "Amazing!" : result.stars === 2 ? "Great job!" : "Nice try!"}</h2>
            <div className="my-3">
              <Stars count={result.stars} size="text-5xl" />
            </div>
            <p className="text-muted-foreground">
              You stayed inside the path <b className="text-foreground">{result.accuracy}%</b> of the time.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button className="btn-ghost py-3 text-lg" onClick={() => { setResult(null); setRound((r) => r + 1); }}>
                Again 🔁
              </button>
              {next ? (
                <Link to={`/write/trace/${script}/${encodeURIComponent(next.char)}`} className="btn-primary py-3 text-lg">
                  Next <span style={{ fontFamily: cssFontFor(script) }}>{next.char}</span> ▶
                </Link>
              ) : (
                <Link to={`/write/trace/${script}`} className="btn-primary py-3 text-lg">
                  All letters
                </Link>
              )}
            </div>
          </div>
        </>
      ) : (
        <TraceBoard key={`${letter?.key}-${round}`} r={resolved} ruling={ruling} lane={settings.lane} onDone={finish} autoDemo={round === 0} />
      )}

      <div className="mt-4 flex justify-between">
        {prev ? (
          <Link to={`/write/trace/${script}/${encodeURIComponent(prev.char)}`} className="btn-ghost px-4 py-2">
            ◀ <span style={{ fontFamily: cssFontFor(script) }}>{prev.char}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && !result && (
          <Link to={`/write/trace/${script}/${encodeURIComponent(next.char)}`} className="btn-ghost px-4 py-2">
            <span style={{ fontFamily: cssFontFor(script) }}>{next.char}</span> ▶
          </Link>
        )}
      </div>
    </div>
  );
}
