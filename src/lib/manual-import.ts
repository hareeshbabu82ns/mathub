import type { CustomQuestion } from "../types";
import { shuffle } from "./kid";

/**
 * Safe arithmetic evaluator for + − × ÷ and parentheses (no eval).
 * Returns null if the text isn't a pure arithmetic expression.
 */
export function evaluateExpression(src: string): number | null {
  const s = src
    .replace(/[×xX*]/g, "*")
    .replace(/[÷/:]/g, "/")
    .replace(/[−–]/g, "-")
    .replace(/\s+/g, "");
  if (!s || !/^[\d.+\-*/()]+$/.test(s) || !/[+\-*/]/.test(s.slice(1))) return null;
  let i = 0;
  const peek = () => s[i];
  const num = (): number => {
    if (peek() === "(") {
      i++;
      const v = expr();
      if (s[i++] !== ")") throw new Error("paren");
      return v;
    }
    if (peek() === "-") {
      i++;
      return -num();
    }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error("num");
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const term = (): number => {
    let v = num();
    while (peek() === "*" || peek() === "/") {
      const op = s[i++];
      const r = num();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = s[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    if (i !== s.length || !isFinite(v)) return null;
    return Math.round(v * 1e6) / 1e6;
  } catch {
    return null;
  }
}

export interface ImportResult {
  questions: CustomQuestion[];
  errors: { line: number; text: string; reason: string }[];
}

/**
 * One question per line. Supported formats:
 *   12 + 7 = 19                  → prompt "12 + 7", answer "19"
 *   6 × 7                        → answer worked out automatically (42)
 *   What is half of 10? | 5      → prompt | answer
 *   Which is even? | 4 | 3, 4, 5 → prompt | answer | choices
 * Blank lines and lines starting with # are ignored.
 */
export function parseQuestions(text: string): ImportResult {
  const questions: CustomQuestion[] = [];
  const errors: ImportResult["errors"] = [];

  text.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const fail = (reason: string) => errors.push({ line: idx + 1, text: line, reason });

    if (line.includes("|")) {
      const [prompt, answer, choicesRaw] = line.split("|").map((p) => p.trim());
      if (!prompt || !answer) return fail("Needs a question and an answer: question | answer");
      const q: CustomQuestion = { prompt, answer };
      if (choicesRaw) {
        const choices = choicesRaw.split(",").map((c) => c.trim()).filter(Boolean);
        if (!choices.includes(answer)) choices.push(answer);
        if (choices.length < 2) return fail("Multiple choice needs at least 2 options");
        q.choices = choices.slice(0, 6);
      }
      questions.push(q);
      return;
    }

    const eq = line.lastIndexOf("=");
    if (eq > 0) {
      const prompt = line.slice(0, eq).trim();
      const answer = line.slice(eq + 1).trim();
      if (!answer || answer === "?") {
        const v = evaluateExpression(prompt);
        if (v === null) return fail("Missing answer after =");
        questions.push({ prompt, answer: String(v) });
        return;
      }
      const v = evaluateExpression(prompt);
      if (v !== null && !isNaN(Number(answer)) && Math.abs(v - Number(answer)) > 1e-6) {
        return fail(`Answer looks wrong — ${prompt} is ${v}`);
      }
      questions.push({ prompt, answer });
      return;
    }

    const v = evaluateExpression(line);
    if (v !== null) {
      questions.push({ prompt: line, answer: String(v) });
      return;
    }
    fail("Couldn't read this line. Try: 3 + 4 = 7  or  question | answer");
  });

  return { questions, errors };
}

/** Converts manual questions to the shared Question shape used by the quiz runner. */
export const toQuizQuestions = (qs: CustomQuestion[]) =>
  qs.map((q) => ({
    operand1: 0,
    operand2: 0,
    operation: "custom",
    prompt: q.prompt,
    result: q.answer,
    choices: q.choices ? shuffle(q.choices) : undefined,
    imageId: q.imageId ?? undefined,
  }));
