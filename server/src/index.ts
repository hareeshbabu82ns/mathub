import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import testRoutes from "./routes/test.routes.js";
import testSettingRoutes from "./routes/test-setting.routes.js";
import pushNotificationRoutes from "./routes/push-notification.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import customTestRoutes from "./routes/custom-test.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

// Routes
app.use("/api/tests", testRoutes);
app.use("/api/test-settings", testSettingRoutes);
app.use("/api/push-notifications", pushNotificationRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/custom-tests", customTestRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Error handling
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error(err.stack);
    res
      .status(500)
      .json({ error: "Something went wrong!", message: err.message });
  }
);

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

export default app;
