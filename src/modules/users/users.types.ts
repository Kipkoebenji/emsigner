import type { UserRole } from "../../../generated/prisma/enums.js";

export type UserStatus = "pending" | "assigned" | "all";

export type ListUsersQuery = {
  status: UserStatus;
  search?: string;
  page: number;
  pageSize: number;
};

export type ChangeUserRoleInput = {
  role: UserRole | null;
};

export type AssignRoleByEmailInput = {
  email: string;
  role: UserRole;
};
