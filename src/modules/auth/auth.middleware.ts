import type { RequestHandler } from "express";
import { SESSION_COOKIE } from "./cookie.js";
import { verifyToken, type AuthTokenPayload } from "./token.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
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

  req.auth = { userId: payload.sub, role: payload.role };
  next();
};

export const requireRole =
  (...roles: NonNullable<Express.Request["auth"]>["role"][]): RequestHandler =>
  (req, res, next) => {
    if (!req.auth || !req.auth.role || !roles.includes(req.auth.role)) {
      res.status(403).json({ message: "Insufficient permissions" });
      return;
    }
    next();
  };
