import { useState } from "react";
import { tracingSettings, type TracingSettings } from "./settings";
import { scriptInfo, type Ruling, type ScriptId } from "./types";
import type { Profile } from "../../types";

const CSS_FONT = { latin: "var(--font-andika)", telugu: "var(--font-telugu)", devanagari: "var(--font-devanagari)" } as const;
export const cssFontFor = (script: ScriptId | string) => CSS_FONT[scriptInfo(script).font];

export const settingsFor = (p?: Profile | null): TracingSettings => tracingSettings(p?.tracing);

/** Kid-chosen 2/4-line preference on this device (defaults to the grown-up setting). */
export function useRulingPref(profile?: Profile | null): [Ruling, (r: Ruling) => void] {
  const key = `mathub-ruling:${profile?.id ?? "guest"}`;
  const [r, setR] = useState<Ruling>(() => (localStorage.getItem(key) as Ruling) || settingsFor(profile).ruling);
  return [
    r,
    (v) => {
      localStorage.setItem(key, v);
      setR(v);
    },
  ];
}

export const safeDecode = (s?: string) => {
  try {
    return s ? decodeURIComponent(s) : "";
  } catch {
    return s ?? "";
  }
};
