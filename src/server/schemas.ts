import { z } from "zod";

const scriptIds = ["en-upper", "en-lower", "te", "hi", "num"] as const;

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(30),
  avatar: z.string().min(1).max(16),
  color: z.string().min(1).max(20),
  grade: z.number().int().min(0).max(8),
  tracing: z
    .object({
      lane: z.enum(["wide", "normal", "narrow"]),
      script: z.enum(scriptIds),
      ruling: z.enum(["2", "4"]),
      /** Scripts that get a full-set page every day */
      sets: z.array(z.enum(scriptIds)).max(5),
    })
    .partial()
    .optional(),
  settings: z
    .object({
      quiz: z.object({ count: z.number().int().min(5).max(50), zero: z.enum(["none", "few", "any"]) }).partial(),
    })
    .partial()
    .optional(),
});

const pt = z.union([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number(), z.literal(1)])]);
export const scriptEnum = z.enum(scriptIds);

export const tracingLetterSchema = z.object({
  script: scriptEnum,
  char: z.string().trim().min(1).max(8),
  name: z.string().trim().max(30).default(""),
  strokes: z.array(z.array(pt).min(2).max(400)).max(20).nullable(),
  width: z.number().int().min(20).max(600),
  useGlyph: z.boolean(),
  glyph: z.object({ dx: z.number().min(-200).max(200), dy: z.number().min(-200).max(200), scale: z.number().min(0.3).max(3) }).optional(),
  instructions: z.array(z.string().max(200)).max(20).nullable().optional(),
  order: z.number().int().optional(),
  group: z.string().max(40).nullable().optional(),
});

export const pageRowSchema = z.object({
  text: z.string().trim().min(1).max(40),
  mode: z.enum(["trace", "copy"]),
  repeat: z.number().int().min(1).max(12),
});

export const writingPageSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  profileId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(60),
  script: scriptEnum,
  ruling: z.enum(["2", "4"]),
  rows: z.array(pageRowSchema).min(1).max(60),
  note: z.string().max(200).nullable().optional(),
});

export const customQuestionSchema = z
  .object({
    prompt: z.string().trim().max(200).default(""),
    answer: z.string().trim().min(1).max(50),
    /** Optional multiple-choice options (must include the answer) */
    choices: z.array(z.string().trim().min(1).max(50)).max(6).optional(),
    /** Pasted picture shown with the question (see /api/images) */
    imageId: z.string().uuid().optional().nullable(),
  })
  .refine((q) => q.prompt.length > 0 || !!q.imageId, { message: "Question needs text or a picture", path: ["prompt"] })
  // A picture answer (img:<id>) can only be picked, so it needs to be one of the choices.
  .refine((q) => !q.answer.startsWith("img:") || (q.choices?.includes(q.answer) && q.choices.length >= 2), {
    message: "A picture answer needs to be one of at least 2 choices",
    path: ["choices"],
  });

export const customTestSchema = z.object({
  title: z.string().trim().min(1).max(60),
  emoji: z.string().min(1).max(16).default("📝"),
  description: z.string().max(300).optional().nullable(),
  grade: z.number().int().min(0).max(8).optional().nullable(),
  questions: z.array(customQuestionSchema).min(1).max(100),
});

const range = z.object({ min: z.number().int().min(0).max(100000), max: z.number().int().min(0).max(100000) });

export const genConfigSchema = z.object({
  ops: z.array(z.enum(["+", "-", "×", "÷"])).min(1).max(4),
  count: z.number().int().min(1).max(100),
  a: range,
  b: range,
  ma: range,
  mb: range,
  result: z.object({ min: z.number().int().min(0).optional(), max: z.number().int().min(0).optional() }).optional(),
  noCarry: z.boolean().optional(),
  noBorrow: z.boolean().optional(),
  zero: z.enum(["none", "few", "any"]),
  noRepeat: z.boolean(),
  noSame: z.boolean(),
  spread: z.boolean(),
  format: z.enum(["result", "missing", "mixed"]),
  choices: z.union([z.literal(0), z.literal(3), z.literal(4)]),
});

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const assignmentSchema = z
  .object({
    title: z.string().trim().min(1).max(60),
    emoji: z.string().min(1).max(16).default("📝"),
    note: z.string().max(300).optional().nullable(),
    source: z.enum(["custom", "generated"]),
    customTestId: z.string().optional().nullable(),
    generator: genConfigSchema.optional().nullable(),
    profileIds: z.array(z.string()).min(1, "Pick at least one kid").max(20),
    startDate: ymd,
    dueDate: ymd.optional().nullable(),
    repeatDays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    timeLimit: z.number().int().min(0).max(120).default(0),
    archived: z.boolean().optional(),
  })
  .refine((a) => (a.source === "custom" ? !!a.customTestId : !!a.generator), { message: "Choose a test or question settings", path: ["source"] })
  .refine((a) => !a.dueDate || a.dueDate >= a.startDate, { message: "Due date is before the start date", path: ["dueDate"] });

export const pinSchema = z.string().regex(/^\d{4,8}$/, "PIN must be 4–8 digits");
