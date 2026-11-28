/**
 * Tiny WebAudio sound effects — no audio files needed.
 * Muted state is stored in localStorage ("mathub-muted").
 */
let ctx: AudioContext | null = null;
const MUTE_KEY = "mathub-muted";

export const isMuted = () => localStorage.getItem(MUTE_KEY) === "1";
export const setMuted = (m: boolean) =>
  localStorage.setItem(MUTE_KEY, m ? "1" : "0");

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.15) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur);
}

function play(fn: () => void) {
  if (isMuted()) return;
  try {
    ctx ??= new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    fn();
  } catch {
    /* audio unsupported — ignore */
  }
}

export const sfx = {
  tap: () => play(() => tone(660, 0, 0.06, "triangle", 0.08)),
  correct: () => play(() => { tone(660, 0, 0.1, "triangle"); tone(990, 0.08, 0.15, "triangle"); }),
  wrong: () => play(() => tone(180, 0, 0.22, "sawtooth", 0.08)),
  win: () => play(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25, "triangle"))),
  note: (i: number) => play(() => tone([392, 523, 659, 784, 880, 1047][i % 6], 0, 0.35, "sine", 0.2)),
};
