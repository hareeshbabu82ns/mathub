import express from "express";
import prisma from "../lib/prisma.js";
import type { PushSubscriptionData } from "../types/index.js";

const router = express.Router();

// POST subscribe to push notifications
router.post("/subscribe", async (req, res) => {
  try {
    const { endpoint, keys, topic } = req.body;

    const subscriptionData: PushSubscriptionData = {
      endpoint,
      keys,
    };

    const subscription = await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: {
        data: JSON.stringify(subscriptionData),
        topic: topic || "default",
      },
      create: {
        endpoint,
        data: JSON.stringify(subscriptionData),
        topic: topic || "default",
      },
    });

    res.json({ success: true, id: subscription.id });
  } catch (error) {
    console.error("Error subscribing to push notifications:", error);
    res
      .status(500)
      .json({ error: "Failed to subscribe to push notifications" });
  }
});

// DELETE unsubscribe from push notifications
router.delete("/unsubscribe", async (req, res) => {
  try {
    const { endpoint } = req.body;

    await prisma.pushSubscription.delete({
      where: { endpoint },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error unsubscribing from push notifications:", error);
    res
      .status(500)
      .json({ error: "Failed to unsubscribe from push notifications" });
  }
});

// GET all subscriptions (for admin/debugging)
router.get("/", async (req, res) => {
  try {
    const subscriptions = await prisma.pushSubscription.findMany();
    res.json(subscriptions);
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    res.status(500).json({ error: "Failed to fetch subscriptions" });
  }
});

export default router;
