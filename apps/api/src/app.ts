import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { authenticate } from "./middleware/auth";
import { authRoutes } from "./routes/auth";
import { issueRoutes } from "./routes/issues";
import { projectRoutes } from "./routes/projects";
import { triageRoutes } from "./routes/triage";
import { error } from "./routes/shared";

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api", authenticate, projectRoutes, issueRoutes, triageRoutes);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  error(res, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
});
