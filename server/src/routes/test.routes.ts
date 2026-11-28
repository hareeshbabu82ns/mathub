import express from "express";
import prisma from "../lib/prisma.js";
import type { Test, Question, Answer, TestSummary } from "../types/index.js";

const router = express.Router();

// GET all tests
router.get("/", async (req, res) => {
  try {
    const { type, profileId } = req.query;
    const where: { type?: string; profileId?: string } = {};
    if (typeof type === "string" && type) where.type = type;
    if (typeof profileId === "string" && profileId) where.profileId = profileId;

    const tests = await prisma.test.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const parsedTests: Test[] = tests.map((test) => ({
      id: test.id,
      type: test.type as Test["type"],
      profileId: test.profileId,
      createdAt: test.createdAt,
      updatedAt: test.updatedAt,
      questions: JSON.parse(test.questions) as Question[],
      answers: JSON.parse(test.answers) as Answer[],
      summary: test.summary
        ? (JSON.parse(test.summary) as TestSummary)
        : undefined,
    }));

    res.json(parsedTests);
  } catch (error) {
    console.error("Error fetching tests:", error);
    res.status(500).json({ error: "Failed to fetch tests" });
  }
});

// GET test by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const test = await prisma.test.findUnique({
      where: { id },
    });

    if (!test) {
      return res.status(404).json({ error: "Test not found" });
    }

    const parsedTest: Test = {
      id: test.id,
      type: test.type as Test["type"],
      profileId: test.profileId,
      createdAt: test.createdAt,
      updatedAt: test.updatedAt,
      questions: JSON.parse(test.questions) as Question[],
      answers: JSON.parse(test.answers) as Answer[],
      summary: test.summary
        ? (JSON.parse(test.summary) as TestSummary)
        : undefined,
    };

    res.json(parsedTest);
  } catch (error) {
    console.error("Error fetching test:", error);
    res.status(500).json({ error: "Failed to fetch test" });
  }
});

// POST create new test
router.post("/", async (req, res) => {
  try {
    const { type, questions, answers, summary, profileId } = req.body;
    console.log("📝 Saving test result:", {
      type,
      questionCount: questions?.length,
      answerCount: answers?.length,
      hasSummary: !!summary,
    });

    const test = await prisma.test.create({
      data: {
        type,
        questions: JSON.stringify(questions),
        answers: JSON.stringify(answers || []),
        summary: summary ? JSON.stringify(summary) : null,
        profileId: typeof profileId === "string" && profileId ? profileId : null,
      },
    });

    console.log("✅ Test result saved successfully:", test.id);

    const parsedTest: Test = {
      id: test.id,
      type: test.type as Test["type"],
      profileId: test.profileId,
      createdAt: test.createdAt,
      updatedAt: test.updatedAt,
      questions: JSON.parse(test.questions) as Question[],
      answers: JSON.parse(test.answers) as Answer[],
      summary: test.summary
        ? (JSON.parse(test.summary) as TestSummary)
        : undefined,
    };

    res.status(201).json(parsedTest);
  } catch (error) {
    console.error("❌ Error creating test:", error);
    res.status(500).json({ error: "Failed to create test" });
  }
});

// PUT update test
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { type, questions, answers, summary } = req.body;

    const test = await prisma.test.update({
      where: { id },
      data: {
        ...(type && { type }),
        ...(questions && { questions: JSON.stringify(questions) }),
        ...(answers && { answers: JSON.stringify(answers) }),
        ...(summary !== undefined && {
          summary: summary ? JSON.stringify(summary) : null,
        }),
      },
    });

    const parsedTest: Test = {
      id: test.id,
      type: test.type as Test["type"],
      profileId: test.profileId,
      createdAt: test.createdAt,
      updatedAt: test.updatedAt,
      questions: JSON.parse(test.questions) as Question[],
      answers: JSON.parse(test.answers) as Answer[],
      summary: test.summary
        ? (JSON.parse(test.summary) as TestSummary)
        : undefined,
    };

    res.json(parsedTest);
  } catch (error) {
    console.error("Error updating test:", error);
    res.status(500).json({ error: "Failed to update test" });
  }
});

// DELETE test
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.test.delete({
      where: { id },
    });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting test:", error);
    res.status(500).json({ error: "Failed to delete test" });
  }
});

export default router;
