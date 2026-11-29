import "dotenv/config";

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
};

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

const frontendUrl = required("FRONTEND_URL");
let parsedFrontendUrl: URL;
try {
  parsedFrontendUrl = new URL(frontendUrl);
} catch {
  throw new Error("FRONTEND_URL must be an absolute origin URL");
}
if (parsedFrontendUrl.origin !== frontendUrl) {
  throw new Error("FRONTEND_URL must not contain a path, query, or fragment");
}

export const env = {
  DATABASE_URL: required("DATABASE_URL"),
  FRONTEND_URL: frontendUrl,
  JWT_SECRET: jwtSecret,
  PORT: Number(process.env.PORT ?? 3000),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "15m",
};
