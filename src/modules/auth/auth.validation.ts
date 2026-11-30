import type { RequestHandler } from "express";
import type { UserRole } from "../../../generated/prisma/enums.js";
import type {
  AssignRoleInput,
  LoginInput,
  RegisterInput,
} from "./auth.types.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isEmail = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isPassword = (value: unknown): value is string =>
  typeof value === "string" && value.length >= 8 && value.length <= 128;

const isPhone = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const phone = value.trim();
  const digitCount = phone.replace(/\D/g, "").length;
  return /^[+()\d.\-\s]{7,20}$/.test(phone) && digitCount >= 7 && digitCount <= 15;
};

const isUserRole = (value: unknown): value is UserRole =>
  value === "CHAIRPERSON" || value === "MEMBER" || value === "SECRETARY";

export const validateRegistration: RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  const fieldErrors: Record<string, string> = {};

  if (!isRecord(body) || typeof body.fullName !== "string" || body.fullName.trim().length < 2) {
    fieldErrors.fullName = "Enter your full name";
  }
  if (!isRecord(body) || !isEmail(body.email)) {
    fieldErrors.email = "Enter a valid email address";
  }
  if (!isRecord(body) || !isPhone(body.phone)) {
    fieldErrors.phone = "Enter a valid phone number";
  }
  if (!isRecord(body) || !isPassword(body.password)) {
    fieldErrors.password = "Password must be 8-128 characters";
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ message: "Invalid registration details", fieldErrors });
    return;
  }

  req.body = {
    fullName: (body as Record<string, string>).fullName.trim(),
    email: (body as Record<string, string>).email.trim().toLowerCase(),
    phone: (body as Record<string, string>).phone.trim(),
    password: (body as Record<string, string>).password,
  } satisfies RegisterInput;
  next();
};

export const validateLogin: RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  const fieldErrors: Record<string, string> = {};

  if (!isRecord(body) || !isEmail(body.email)) {
    fieldErrors.email = "Enter a valid email address";
  }
  if (!isRecord(body) || !isPassword(body.password)) {
    fieldErrors.password = "Password must be 8-128 characters";
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ message: "Invalid login details", fieldErrors });
    return;
  }

  req.body = {
    email: (body as Record<string, string>).email.trim().toLowerCase(),
    password: (body as Record<string, string>).password,
  } satisfies LoginInput;
  next();
};

export const validateAssignRole: RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  const fieldErrors: Record<string, string> = {};

  if (!isRecord(body) || !isEmail(body.email)) {
    fieldErrors.email = "Enter a valid email address";
  }
  if (!isRecord(body) || !isUserRole(body.role)) {
    fieldErrors.role = "Select a valid role";
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ message: "Invalid role assignment", fieldErrors });
    return;
  }

  req.body = {
    email: (body as Record<string, string>).email.trim().toLowerCase(),
    role: (body as Record<string, UserRole>).role,
  } satisfies AssignRoleInput;
  next();
};

export const validatePendingUsersQuery: RequestHandler = (req, res, next) => {
  const allowedParams = new Set(["status"]);
  const hasUnexpectedParam = Object.keys(req.query).some(
    (key) => !allowedParams.has(key),
  );
  if (hasUnexpectedParam || req.query.status !== "pending") {
    res.status(400).json({
      message: "Invalid user query",
      fieldErrors: { status: "Status must be pending" },
    });
    return;
  }
  next();
};

export const validateChangeRole: RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  if (!isRecord(body) || !isUserRole(body.role)) {
    res.status(400).json({
      message: "Invalid role assignment",
      fieldErrors: { role: "Select a valid role" },
    });
    return;
  }
  if (typeof req.params.id !== "string" || req.params.id.trim().length === 0) {
    res.status(400).json({
      message: "Invalid user id",
      fieldErrors: { id: "Provide a valid user id" },
    });
    return;
  }
  req.body = { role: body.role };
  next();
};
