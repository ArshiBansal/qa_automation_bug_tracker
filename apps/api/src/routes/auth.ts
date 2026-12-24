import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../database/pool";
import { error } from "./shared";

export const authRoutes = express.Router();

authRoutes.post("/login", async (req, res) => {
  const parsed = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1).max(200)
  }).safeParse(req.body);

  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid login details.", parsed.error.flatten());
  }

  const result = await pool.query(
    "SELECT id, email, password_hash, role, active FROM users WHERE email = $1",
    [parsed.data.email.toLowerCase()]
  );
  const user = result.rows[0];
  if (!user || !user.active || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return error(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
  );
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});
