import type { NextFunction, Request, Response } from "express";
import { unauthorized, forbidden } from "../../lib/errors.js";
import { verifyAccessToken } from "../../infrastructure/auth/jwt.js";

export type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    email: string;
    role: string;
  };
};

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(unauthorized());
  const claims = verifyAccessToken(header.slice("Bearer ".length));
  req.user = { id: claims.sub, email: claims.email, role: claims.role };
  return next();
}

export function requireRole(roles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}
