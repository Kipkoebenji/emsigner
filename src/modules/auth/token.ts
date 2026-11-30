import { SignJWT, jwtVerify } from "jose";
import { env } from "../../config/env.js";

export type AuthTokenPayload = {
  sub: string;
};

const secret = new TextEncoder().encode(env.JWT_SECRET);

export const signToken = (user: { id: string }): Promise<string> =>
  new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secret);

export const verifyToken = async (
  token: string,
): Promise<AuthTokenPayload> => {
  const { payload } = await jwtVerify(token, secret);
  if (typeof payload.sub !== "string") {
    throw new Error("Invalid session token payload");
  }

  return { sub: payload.sub };
};
