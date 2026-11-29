import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "../../../generated/prisma/enums.js";
import { env } from "../../config/env.js";

export type AuthTokenPayload = {
  sub: string;
  role: UserRole | null;
};

const secret = new TextEncoder().encode(env.JWT_SECRET);
const validRoles: readonly UserRole[] = [
  "CHAIRPERSON",
  "MEMBER",
  "SECRETARY",
];

const isUserRole = (value: unknown): value is UserRole =>
  typeof value === "string" && validRoles.some((role) => role === value);

export const signToken = (user: {
  id: string;
  role: UserRole | null;
}): Promise<string> =>
  new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secret);

export const verifyToken = async (
  token: string,
): Promise<AuthTokenPayload> => {
  const { payload } = await jwtVerify(token, secret);
  const role = payload.role;
  if (typeof payload.sub !== "string" || !(role === null || isUserRole(role))) {
    throw new Error("Invalid session token payload");
  }

  return { sub: payload.sub, role };
};
