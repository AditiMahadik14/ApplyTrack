import cors from "cors";
import express from "express";
import helmet from "helmet";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();
const allowedOrigin = process.env.CLIENT_ORIGIN ?? "http://127.0.0.1:5173";

app.use(helmet());
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/applications", applicationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
