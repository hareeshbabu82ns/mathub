import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useProfiles } from "../api/profiles";
import type { Profile } from "../types";
import { applyKidColor } from "./kid";

const CURRENT_KEY = "mathub-current-profile";
const GUEST_KEY = "mathub-guest-profile";

export const GUEST_ID = "guest";

function loadGuest(): Profile {
  try {
    const g = JSON.parse(localStorage.getItem(GUEST_KEY) || "null");
    if (g) return { ...g, id: GUEST_ID };
  } catch {
    /* ignore */
  }
  return { id: GUEST_ID, name: "Player", avatar: "🦊", color: "grape", grade: 2 };
}

interface ProfileState {
  /** The active kid. Falls back to a device-local guest when offline. */
  profile: Profile | null;
  profiles: Profile[];
  isLoading: boolean;
  /** True when the server can't be reached (games still work as guest). */
  offline: boolean;
  isGuest: boolean;
  selectProfile: (id: string | null) => void;
  updateGuest: (p: Partial<Profile>) => void;
}

const Ctx = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { data, isLoading, isError } = useProfiles();
  const [currentId, setCurrentId] = useState<string | null>(() =>
    localStorage.getItem(CURRENT_KEY)
  );
  const [guest, setGuest] = useState<Profile>(loadGuest);

  const profiles = useMemo(() => data ?? [], [data]);
  const offline = isError;

  const profile = useMemo<Profile | null>(() => {
    if (currentId === GUEST_ID || offline) return guest;
    return profiles.find((p) => p.id === currentId) ?? null;
  }, [currentId, offline, guest, profiles]);

  useEffect(() => {
    applyKidColor(profile?.color);
  }, [profile?.color]);

  const value: ProfileState = {
    profile,
    profiles,
    isLoading,
    offline,
    isGuest: profile?.id === GUEST_ID,
    selectProfile: (id) => {
      if (id) localStorage.setItem(CURRENT_KEY, id);
      else localStorage.removeItem(CURRENT_KEY);
      setCurrentId(id);
    },
    updateGuest: (p) => {
      const next = { ...guest, ...p, id: GUEST_ID };
      localStorage.setItem(GUEST_KEY, JSON.stringify(next));
      setGuest(next);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useKid() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useKid must be used inside ProfileProvider");
  return v;
}
