import express from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";

const router = express.Router();

const questionSchema = z.object({
  prompt: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(1).max(50),
  /** Optional multiple-choice options (must include the answer) */
  choices: z.array(z.string().trim().min(1).max(50)).max(6).optional(),
});

const customTestSchema = z.object({
  title: z.string().trim().min(1).max(60),
  emoji: z.string().min(1).max(16).default("📝"),
  description: z.string().max(300).optional().nullable(),
  grade: z.number().int().min(0).max(8).optional().nullable(),
  questions: z.array(questionSchema).min(1).max(100),
});

type CustomTestRow = Awaited<ReturnType<typeof prisma.customTest.findFirst>>;

const serialize = (row: NonNullable<CustomTestRow>) => ({
  ...row,
  questions: JSON.parse(row.questions),
});

router.get("/", async (_req, res) => {
  try {
    const rows = await prisma.customTest.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(rows.map(serialize));
  } catch (error) {
    console.error("Error fetching custom tests:", error);
    res.status(500).json({ error: "Failed to fetch custom tests" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const row = await prisma.customTest.findUnique({
      where: { id: req.params.id },
    });
    if (!row) return res.status(404).json({ error: "Custom test not found" });
    res.json(serialize(row));
  } catch (error) {
    console.error("Error fetching custom test:", error);
    res.status(500).json({ error: "Failed to fetch custom test" });
  }
});

router.post("/", async (req, res) => {
  const parsed = customTestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const { questions, ...rest } = parsed.data;
    const row = await prisma.customTest.create({
      data: { ...rest, questions: JSON.stringify(questions) },
    });
    res.status(201).json(serialize(row));
  } catch (error) {
    console.error("Error creating custom test:", error);
    res.status(500).json({ error: "Failed to create custom test" });
  }
});

router.put("/:id", async (req, res) => {
  const parsed = customTestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const { questions, ...rest } = parsed.data;
    const row = await prisma.customTest.update({
      where: { id: req.params.id },
      data: { ...rest, questions: JSON.stringify(questions) },
    });
    res.json(serialize(row));
  } catch (error) {
    console.error("Error updating custom test:", error);
    res.status(500).json({ error: "Failed to update custom test" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await prisma.customTest.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting custom test:", error);
    res.status(500).json({ error: "Failed to delete custom test" });
  }
});

export default router;
