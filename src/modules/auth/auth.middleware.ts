import type { RequestHandler } from "express";
import type { UserRole } from "../../../generated/prisma/enums.js";
import { prisma } from "../../../lib/prisma.js";
import { SESSION_COOKIE } from "./cookie.js";
import { verifyToken, type AuthTokenPayload } from "./token.js";

type AuthenticatedUser = {
  id: string;
  role: UserRole | null;
  isActive: boolean;
};

type UserLookup = (id: string) => Promise<AuthenticatedUser | null>;

export const createRequireAuth = (
  findUser: UserLookup = (id) =>
    prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    }),
): RequestHandler =>
  async (req, res, next) => {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== "string" || token.length === 0) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    let payload: AuthTokenPayload;
    try {
      payload = await verifyToken(token);
    } catch {
      res.status(401).json({ message: "Invalid or expired session" });
      return;
    }

    const user = await findUser(payload.sub);
    if (!user || !user.isActive) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    req.auth = { userId: user.id, role: user.role };
    next();
  };

export const requireAuth = createRequireAuth();

export const requireRole =
  (...roles: NonNullable<Express.Request["auth"]>["role"][]): RequestHandler =>
  (req, res, next) => {
    if (!req.auth || !req.auth.role || !roles.includes(req.auth.role)) {
      res.status(403).json({ message: "Insufficient permissions" });
      return;
    }
    next();
  };
