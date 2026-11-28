import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateProfile } from "../api/profiles";
import { GUEST_ID, useKid } from "../lib/profile-context";
import { colorFor, gradeLabel } from "../lib/kid";
import { ProfileForm } from "../components/kid/ProfileForm";

export default function Profiles() {
  const { profiles, profile, selectProfile, offline, updateGuest } = useKid();
  const createProfile = useCreateProfile();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const choose = (id: string) => {
    selectProfile(id);
    navigate("/");
  };

  if (offline) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="card-kid">
          <h1 className="mb-1 text-2xl font-bold">Who's playing? 👋</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            Can't reach the MathHub server, so this player is saved on this device only.
          </p>
          <ProfileForm
            initial={profile ?? undefined}
            submitLabel="Play! 🚀"
            onSubmit={(p) => {
              updateGuest(p);
              choose(GUEST_ID);
            }}
          />
        </div>
      </div>
    );
  }

  if (adding || profiles.length === 0) {
    return (
      <div className="mx-auto max-w-md">
        <div className="card-kid animate-slide-up">
          <h1 className="mb-4 text-center text-2xl font-bold">
            {profiles.length === 0 ? "Welcome to MathHub! 🎉" : "New player"}
          </h1>
          <ProfileForm
            busy={createProfile.isPending}
            onCancel={profiles.length ? () => setAdding(false) : undefined}
            onSubmit={async (p) => {
              const created = await createProfile.mutateAsync(p);
              choose(created.id);
            }}
          />
          {createProfile.isError && <p className="mt-3 text-center text-destructive">Couldn't save. Try again?</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-5 text-center text-3xl font-bold">Who's playing? 👋</h1>
      <div className="grid grid-cols-2 gap-4">
        {profiles.map((p, i) => (
          <button
            key={p.id}
            onClick={() => choose(p.id)}
            className={`card-kid animate-pop flex flex-col items-center gap-1 py-5 transition active:scale-95 ${profile?.id === p.id ? "ring-4 ring-primary" : ""}`}
            style={{ animationDelay: `${i * 0.06}s`, borderColor: colorFor(p.color).swatch }}
          >
            <span className="text-6xl">{p.avatar}</span>
            <span className="text-xl font-bold truncate max-w-full">{p.name}</span>
            <span className="text-sm text-muted-foreground">{gradeLabel(p.grade)}</span>
          </button>
        ))}
        <button onClick={() => setAdding(true)} className="card-kid flex flex-col items-center justify-center gap-1 border-dashed py-5 text-muted-foreground active:scale-95">
          <span className="text-5xl">➕</span>
          <span className="font-semibold">Add player</span>
        </button>
      </div>
    </div>
  );
}
