import { isMuted } from "./sfx";

/** Text-to-speech helpers. Voices load asynchronously in most browsers. */
let voices: SpeechSynthesisVoice[] = [];
const load = () => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  voices = window.speechSynthesis.getVoices();
};
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  load();
  window.speechSynthesis.addEventListener?.("voiceschanged", load);
}

export function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (!voices.length) load();
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const want = norm(lang);
  return voices.find((v) => norm(v.lang) === want) ?? voices.find((v) => norm(v.lang).startsWith(want.slice(0, 2))) ?? null;
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Speaks text; returns false when speech is unavailable or muted. */
export function speak(text: string, lang = "en-US", { interrupt = true, rate = 0.9 } = {}): boolean {
  if (!canSpeak() || isMuted() || !text) return false;
  const synth = window.speechSynthesis;
  if (interrupt) synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = voiceFor(lang);
  if (v) u.voice = v;
  u.lang = v?.lang ?? lang;
  u.rate = rate;
  u.pitch = 1.1;
  synth.speak(u);
  return true;
}

/** Says a letter in its own language when the device has that voice, else its English name. */
export function speakLetter(char: string, name: string, lang: string) {
  if (lang.startsWith("en")) return speak(char.length === 1 ? char : name, "en-US");
  if (voiceFor(lang)) return speak(char, lang);
  return speak(name, "en-US");
}

export const stopSpeaking = () => canSpeak() && window.speechSynthesis.cancel();
