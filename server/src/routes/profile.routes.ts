import express from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";

const router = express.Router();

const profileSchema = z.object({
  name: z.string().trim().min(1).max(30),
  avatar: z.string().min(1).max(16),
  color: z.string().min(1).max(20),
  grade: z.number().int().min(0).max(8),
});

router.get("/", async (_req, res) => {
  try {
    const profiles = await prisma.profile.findMany({
      orderBy: { createdAt: "asc" },
    });
    res.json(profiles);
  } catch (error) {
    console.error("Error fetching profiles:", error);
    res.status(500).json({ error: "Failed to fetch profiles" });
  }
});

router.post("/", async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const profile = await prisma.profile.create({ data: parsed.data });
    res.status(201).json(profile);
  } catch (error) {
    console.error("Error creating profile:", error);
    res.status(500).json({ error: "Failed to create profile" });
  }
});

router.put("/:id", async (req, res) => {
  const parsed = profileSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const profile = await prisma.profile.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(profile);
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await prisma.profile.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting profile:", error);
    res.status(500).json({ error: "Failed to delete profile" });
  }
});

export default router;
