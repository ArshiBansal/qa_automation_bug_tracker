import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";

const userClaimsSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().email(),
  role: z.enum(["admin", "member", "viewer"])
});

export function verifyUserClaims(
  token: string,
  secret = env.jwtSecret
): NonNullable<Express.Request["user"]> | undefined {
  try {
    const parsed = userClaimsSchema.safeParse(jwt.verify(token, secret, { algorithms: ["HS256"] }));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication required." } });
  }

  const user = verifyUserClaims(header.slice(7));
  if (!user) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication required." } });
  }
  req.user = user;
  next();
}
