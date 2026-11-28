import { useState } from "react";
import type { ProfileInput } from "../../types";
import { AVATARS, GRADES, KID_COLORS, gradeLabel, gradeShort } from "../../lib/kid";

interface Props {
  initial?: Partial<ProfileInput>;
  submitLabel?: string;
  busy?: boolean;
  onSubmit: (p: ProfileInput) => void;
  onCancel?: () => void;
}

export function ProfileForm({ initial, submitLabel = "Let's go! 🚀", busy, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [avatar, setAvatar] = useState(initial?.avatar ?? AVATARS[0]);
  const [color, setColor] = useState(initial?.color ?? KID_COLORS[0].key);
  const [grade, setGrade] = useState(initial?.grade ?? 1);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit({ name: name.trim(), avatar, color, grade });
      }}
    >
      <div className="flex justify-center">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full text-6xl shadow-inner animate-pop"
          style={{ background: KID_COLORS.find((c) => c.key === color)?.swatch + "33" }}
        >
          {avatar}
        </div>
      </div>

      <label className="block">
        <span className="mb-1 block font-semibold">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="Your name"
          className="w-full rounded-2xl border-2 bg-card px-4 py-3 text-xl outline-none focus:border-primary"
          required
        />
      </label>

      <div>
        <span className="mb-1 block font-semibold">Pick a buddy</span>
        <div className="grid grid-cols-8 gap-1.5">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              onClick={() => setAvatar(a)}
              className={`aspect-square rounded-xl text-2xl transition ${avatar === a ? "bg-primary-soft ring-4 ring-primary scale-110" : "bg-muted"}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-semibold">Favourite color</span>
        <div className="flex flex-wrap gap-2">
          {KID_COLORS.map((c) => (
            <button
              type="button"
              key={c.key}
              onClick={() => setColor(c.key)}
              aria-label={c.label}
              className={`h-11 w-11 rounded-full border-4 transition ${color === c.key ? "border-foreground scale-110" : "border-transparent"}`}
              style={{ background: c.swatch }}
            />
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block font-semibold">
          School year: <span className="text-primary">{gradeLabel(grade)}</span>
        </span>
        <div className="grid grid-cols-9 gap-1">
          {GRADES.map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => setGrade(g)}
              className={`rounded-xl py-2 font-bold transition ${grade === g ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {gradeShort(g).replace("G", "")}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-ghost flex-1 py-3 text-lg">
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy || !name.trim()} className="btn-primary flex-[2] py-3 text-xl">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
