import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../infrastructure/db/prisma.js";
import { hashPassword, verifyPassword } from "../../infrastructure/auth/password.js";
import { signAccessToken } from "../../infrastructure/auth/jwt.js";
import { AppError } from "../../lib/errors.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export async function register(req: Request, res: Response) {
  const body = authSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) throw new AppError("Email already registered", 409, "EMAIL_EXISTS");

  const user = await prisma.user.create({
    data: { email: body.email, passwordHash: await hashPassword(body.password), role: "USER" }
  });
  const token = signAccessToken({ sub: user.id, email: user.email, role: user.role.toLowerCase() });
  res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role.toLowerCase() } });
}

export async function login(req: Request, res: Response) {
  const body = authSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
    throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
  }
  const token = signAccessToken({ sub: user.id, email: user.email, role: user.role.toLowerCase() });
  res.json({ token, user: { id: user.id, email: user.email, role: user.role.toLowerCase() } });
}

export async function me(req: AuthenticatedRequest, res: Response) {
  res.json({ user: req.user });
}
