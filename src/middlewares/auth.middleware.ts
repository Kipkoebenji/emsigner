import { requireAuth, requireRole } from "../modules/auth/auth.middleware.js";

export const authenticate = requireAuth;
export const authorize = requireRole;
export const canDownload = requireRole("CHAIRPERSON", "SECRETARY");
export const canSign = requireRole("CHAIRPERSON", "MEMBER");
