import { useEffect } from "react";
import { Delete } from "lucide-react";
import { sfx } from "../../lib/sfx";

interface NumberPadProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  maxLength?: number;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  submitLabel?: string;
  disabled?: boolean;
}

/**
 * Big, thumb-friendly keypad. Also listens to the physical keyboard so it
 * works on tablets/desktops with keyboards.
 */
export function NumberPad({
  value,
  onChange,
  onSubmit,
  maxLength = 6,
  allowDecimal = false,
  allowNegative = false,
  submitLabel = "Go!",
  disabled,
}: NumberPadProps) {
  const press = (k: string) => {
    if (disabled) return;
    sfx.tap();
    if (k === "back") return onChange(value.slice(0, -1));
    if (k === "ok") return onSubmit();
    if (k === "-") return onChange(value.startsWith("-") ? value.slice(1) : "-" + value);
    if (k === "." && value.includes(".")) return;
    if (value.replace("-", "").length >= maxLength) return;
    onChange(value + k);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("back");
      else if (e.key === "Enter") press("ok");
      else if (e.key === "." && allowDecimal) press(".");
      else if (e.key === "-" && allowNegative) press("-");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const extra = allowDecimal ? "." : allowNegative ? "-" : null;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 select-none">
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => press(k)} className="btn-ghost h-14 sm:h-16 text-3xl">
          {k}
        </button>
      ))}
      {extra ? (
        <button type="button" onClick={() => press(extra)} className="btn-ghost h-14 sm:h-16 text-3xl">
          {extra === "-" ? "±" : "."}
        </button>
      ) : (
        <button type="button" onClick={() => press("back")} aria-label="Delete" className="btn-ghost h-14 sm:h-16 flex items-center justify-center">
          <Delete className="h-7 w-7" />
        </button>
      )}
      <button type="button" onClick={() => press("0")} className="btn-ghost h-14 sm:h-16 text-3xl">
        0
      </button>
      {extra ? (
        <button type="button" onClick={() => press("back")} aria-label="Delete" className="btn-ghost h-14 sm:h-16 flex items-center justify-center">
          <Delete className="h-7 w-7" />
        </button>
      ) : (
        <button type="button" onClick={() => press("ok")} disabled={disabled || value === ""} className="btn-primary h-14 sm:h-16 text-2xl">
          {submitLabel}
        </button>
      )}
      {extra && (
        <button type="button" onClick={() => press("ok")} disabled={disabled || value === ""} className="btn-primary col-span-3 h-14 text-2xl">
          {submitLabel}
        </button>
      )}
    </div>
  );
}
