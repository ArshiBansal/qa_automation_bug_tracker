import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication required." } });
  }

  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret) as Express.Request["user"];
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication required." } });
  }
}
