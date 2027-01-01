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
app.disable("etag");
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api", authenticate, projectRoutes, issueRoutes, triageRoutes);

function isBodyParserError(err: unknown): err is { type: string } {
  return typeof err === "object" && err !== null && "type" in err && typeof err.type === "string";
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (isBodyParserError(err)) {
    if (err.type === "entity.parse.failed") {
      return error(res, 400, "VALIDATION_ERROR", "Request body must contain valid JSON.");
    }
    if (err.type === "entity.too.large") {
      return error(res, 413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
    }
  }
  console.error(err);
  error(res, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
});
