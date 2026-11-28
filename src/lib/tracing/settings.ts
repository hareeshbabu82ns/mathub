import type { LaneLevel, Ruling, ScriptId } from "./types";

export interface TracingSettings {
  lane: LaneLevel;
  script: ScriptId;
  ruling: Ruling;
  /** Scripts that get a whole-set page every day (empty/undefined = main script + numbers) */
  sets?: ScriptId[];
}

export const DEFAULT_TRACING: TracingSettings = { lane: "wide", script: "en-lower", ruling: "4" };

export const tracingSettings = (raw: unknown): TracingSettings => ({
  ...DEFAULT_TRACING,
  ...((raw && typeof raw === "object" ? raw : {}) as Partial<TracingSettings>),
});
