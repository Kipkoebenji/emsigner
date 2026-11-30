import type { RequestHandler } from "express";
import type { UserRole } from "../../../generated/prisma/enums.js";
import type {
  ChangeUserRoleInput,
  ListUsersQuery,
  UserStatus,
} from "./users.types.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isUserRole = (value: unknown): value is UserRole =>
  value === "CHAIRPERSON" || value === "MEMBER" || value === "SECRETARY";

const parsePositiveInteger = (value: unknown): number | undefined => {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
};

export const validateListUsersQuery: RequestHandler = (req, res, next) => {
  const allowedParams = new Set(["status", "search", "page", "pageSize"]);
  const fieldErrors: Record<string, string> = {};

  for (const key of Object.keys(req.query)) {
    if (!allowedParams.has(key)) {
      fieldErrors[key] = "Unsupported query parameter";
    }
  }

  const statusValue = req.query.status;
  const status: UserStatus =
    statusValue === undefined
      ? "all"
      : statusValue === "pending" ||
          statusValue === "assigned" ||
          statusValue === "all"
        ? statusValue
        : "all";
  if (statusValue !== undefined && statusValue !== status) {
    fieldErrors.status = "Status must be pending, assigned, or all";
  }

  let search: string | undefined;
  if (req.query.search !== undefined) {
    if (typeof req.query.search !== "string") {
      fieldErrors.search = "Search must be a single string";
    } else {
      search = req.query.search.trim();
    }
  }

  const page =
    req.query.page === undefined ? 1 : parsePositiveInteger(req.query.page);
  if (page === undefined) {
    fieldErrors.page = "Page must be a positive integer";
  }

  const pageSize =
    req.query.pageSize === undefined
      ? 20
      : parsePositiveInteger(req.query.pageSize);
  if (pageSize === undefined || pageSize > 100) {
    fieldErrors.pageSize = "Page size must be an integer between 1 and 100";
  }
  if (
    page !== undefined &&
    pageSize !== undefined &&
    !Number.isSafeInteger((page - 1) * pageSize)
  ) {
    fieldErrors.page = "Page is too large";
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ message: "Invalid user query", fieldErrors });
    return;
  }

  req.query = {
    status,
    ...(search ? { search } : {}),
    page: String(page),
    pageSize: String(pageSize),
  };
  next();
};

export const validateChangeRole: RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  if (!isRecord(body) || !(body.role === null || isUserRole(body.role))) {
    res.status(400).json({
      message: "Invalid role assignment",
      fieldErrors: {
        role: "Role must be CHAIRPERSON, MEMBER, SECRETARY, or null",
      },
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
  req.body = { role: body.role } satisfies ChangeUserRoleInput;
  next();
};

export const getValidatedListUsersQuery = (query: unknown): ListUsersQuery => {
  const value = query as Record<string, unknown>;
  return {
    status: value.status as UserStatus,
    search: typeof value.search === "string" ? value.search : undefined,
    page: Number(value.page),
    pageSize: Number(value.pageSize),
  };
};
