import { useState } from "react";
import { apiError, useAuthStatus, useSetPin, useUnlock } from "../../api/auth";
import { NumberPad } from "./NumberPad";

const Dots = ({ value, length, wrong }: { value: string; length: number; wrong?: boolean }) => (
  <div className={`mt-4 flex justify-center gap-3 ${wrong ? "animate-shake" : ""}`} aria-label={`${value.length} digits entered`}>
    {Array.from({ length }, (_, i) => (
      <span
        key={i}
        className={`h-5 w-5 rounded-full border-4 transition ${i < value.length ? "border-primary bg-primary scale-110" : "border-muted-foreground/30"} ${
          wrong ? "border-destructive bg-destructive" : ""
        }`}
      />
    ))}
  </div>
);

/**
 * Grown-ups only area, protected by a PIN stored (hashed) on the server.
 * First visit asks a grown-up to create the PIN. Unlock lasts 12 hours per device.
 */
export function ParentGate({ children }: { children: React.ReactNode }) {
  const { data, isLoading, isError, refetch } = useAuthStatus();

  if (isLoading) return <div className="py-24 text-center text-5xl animate-bounce">🔒</div>;
  if (isError)
    return (
      <div className="card-kid mx-auto mt-6 max-w-sm text-center">
        <div className="text-5xl">📡</div>
        <h1 className="text-xl font-bold">Can&apos;t reach MathHub</h1>
        <p className="text-muted-foreground">The grown-ups area needs a connection.</p>
        <button className="btn-primary mt-4 w-full py-3" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  if (data?.unlocked && data.pinSet) return <>{children}</>;
  return data?.pinSet ? <EnterPin /> : <CreatePin />;
}

function EnterPin() {
  const unlock = useUnlock();
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);

  const submit = async () => {
    if (value.length < 4) return;
    try {
      await unlock.mutateAsync(value);
    } catch (e) {
      setMsg(apiError(e, "Wrong PIN"));
      setWrong(true);
      setValue("");
      setTimeout(() => setWrong(false), 500);
    }
  };

  return (
    <div className="mx-auto max-w-sm space-y-4 pt-4">
      <div className="card-kid text-center">
        <div className="text-5xl mb-2">🔒</div>
        <h1 className="text-2xl font-bold">Grown-ups only</h1>
        <p className="text-muted-foreground">Enter your PIN</p>
        <Dots value={value} length={Math.max(4, value.length)} wrong={wrong} />
        {msg && <p className="mt-3 text-sm font-semibold text-destructive">{msg}</p>}
      </div>
      <NumberPad value={value} onChange={(v) => { setMsg(null); setValue(v); }} onSubmit={submit} maxLength={8} submitLabel="Open" disabled={unlock.isPending} />
    </div>
  );
}

/** Two-step PIN creation (enter → confirm). Also used to change the PIN. */
export function CreatePin({ onDone, title = "Set a grown-ups PIN" }: { onDone?: () => void; title?: string }) {
  const setPin = useSetPin();
  const [first, setFirst] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);

  const submit = async () => {
    if (value.length < 4) return setMsg("Use 4 to 8 digits");
    if (first === null) {
      setFirst(value);
      setValue("");
      setMsg(null);
      return;
    }
    if (value !== first) {
      setMsg("PINs didn't match — start again");
      setWrong(true);
      setFirst(null);
      setValue("");
      setTimeout(() => setWrong(false), 500);
      return;
    }
    try {
      await setPin.mutateAsync(value);
      onDone?.();
    } catch (e) {
      setMsg(apiError(e, "Could not save PIN"));
    }
  };

  return (
    <div className="mx-auto max-w-sm space-y-4 pt-4">
      <div className="card-kid text-center">
        <div className="text-5xl mb-2">🔐</div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">
          {first === null ? "Pick 4–8 digits kids won't guess. It protects tests, kids' profiles and progress." : "Type it once more to confirm"}
        </p>
        <Dots value={value} length={Math.max(4, value.length)} wrong={wrong} />
        {msg && <p className="mt-3 text-sm font-semibold text-destructive">{msg}</p>}
      </div>
      <NumberPad value={value} onChange={(v) => { setMsg(null); setValue(v); }} onSubmit={submit} maxLength={8} submitLabel={first === null ? "Next" : "Save"} disabled={setPin.isPending} />
    </div>
  );
}
