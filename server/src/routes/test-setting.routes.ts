import express from "express";
import prisma from "../lib/prisma.js";
import type { TestSetting, TestSettings } from "../types/index.js";

const router = express.Router();

// GET all test settings
router.get("/", async (req, res) => {
  try {
    const settings = await prisma.testSetting.findMany();

    const parsedSettings: TestSetting[] = settings.map((setting) => ({
      id: setting.id,
      type: setting.type as "ARITHMETIC" | "ABACUS",
      settings: JSON.parse(setting.settings) as TestSettings,
    }));

    res.json(parsedSettings);
  } catch (error) {
    console.error("Error fetching test settings:", error);
    res.status(500).json({ error: "Failed to fetch test settings" });
  }
});

// GET test setting by type
router.get("/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const setting = await prisma.testSetting.findUnique({
      where: { type: type as "ARITHMETIC" | "ABACUS" },
    });

    if (!setting) {
      return res.status(404).json({ error: "Test setting not found" });
    }

    const parsedSetting: TestSetting = {
      id: setting.id,
      type: setting.type as "ARITHMETIC" | "ABACUS",
      settings: JSON.parse(setting.settings) as TestSettings,
    };

    res.json(parsedSetting);
  } catch (error) {
    console.error("Error fetching test setting:", error);
    res.status(500).json({ error: "Failed to fetch test setting" });
  }
});

// POST create or update test setting
router.post("/", async (req, res) => {
  try {
    const { type, settings } = req.body;
    console.log("📝 Saving test settings:", { type, settings });

    const setting = await prisma.testSetting.upsert({
      where: { type },
      update: {
        settings: JSON.stringify(settings),
      },
      create: {
        type,
        settings: JSON.stringify(settings),
      },
    });

    console.log("✅ Test settings saved successfully:", setting.id);

    const parsedSetting: TestSetting = {
      id: setting.id,
      type: setting.type as "ARITHMETIC" | "ABACUS",
      settings: JSON.parse(setting.settings) as TestSettings,
    };

    res.json(parsedSetting);
  } catch (error) {
    console.error("❌ Error creating/updating test setting:", error);
    res.status(500).json({ error: "Failed to create/update test setting" });
  }
});

// PUT update test setting
router.put("/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const { settings } = req.body;

    const setting = await prisma.testSetting.update({
      where: { type: type as "ARITHMETIC" | "ABACUS" },
      data: {
        settings: JSON.stringify(settings),
      },
    });

    const parsedSetting: TestSetting = {
      id: setting.id,
      type: setting.type as "ARITHMETIC" | "ABACUS",
      settings: JSON.parse(setting.settings) as TestSettings,
    };

    res.json(parsedSetting);
  } catch (error) {
    console.error("Error updating test setting:", error);
    res.status(500).json({ error: "Failed to update test setting" });
  }
});

// DELETE test setting
router.delete("/:type", async (req, res) => {
  try {
    const { type } = req.params;
    await prisma.testSetting.delete({
      where: { type: type as "ARITHMETIC" | "ABACUS" },
    });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting test setting:", error);
    res.status(500).json({ error: "Failed to delete test setting" });
  }
});

export default router;
