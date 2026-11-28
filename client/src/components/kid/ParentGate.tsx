import { useState } from "react";
import { rand } from "../../lib/kid";
import { NumberPad } from "./NumberPad";

const KEY = "mathub-grownup-ok";

// eslint-disable-next-line react-refresh/only-export-components
export const isGrownUpUnlocked = () => sessionStorage.getItem(KEY) === "1";

/**
 * Simple "grown-ups only" gate: a multiplication a young child is unlikely
 * to solve. Unlock lasts for the browser session.
 */
export function ParentGate({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(isGrownUpUnlocked);
  const [[a, b], setQ] = useState(() => [rand(6, 9), rand(6, 9)]);
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);

  if (ok) return <>{children}</>;

  const submit = () => {
    if (Number(value) === a * b) {
      sessionStorage.setItem(KEY, "1");
      setOk(true);
    } else {
      setWrong(true);
      setValue("");
      setQ([rand(6, 9), rand(6, 9)]);
      setTimeout(() => setWrong(false), 500);
    }
  };

  return (
    <div className="mx-auto max-w-sm space-y-4 pt-4">
      <div className="card-kid text-center">
        <div className="text-5xl mb-2">🔒</div>
        <h1 className="text-2xl font-bold">Grown-ups only</h1>
        <p className="text-muted-foreground">Solve this to continue</p>
        <div className={`mt-4 text-4xl font-bold ${wrong ? "animate-shake text-destructive" : ""}`}>
          {a} × {b} = <span className="inline-block min-w-[3ch] border-b-4 border-primary">{value || " "}</span>
        </div>
      </div>
      <NumberPad value={value} onChange={setValue} onSubmit={submit} maxLength={3} submitLabel="Open" />
    </div>
  );
}
