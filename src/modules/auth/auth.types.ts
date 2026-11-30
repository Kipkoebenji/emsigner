import type { UserRole } from "../../../generated/prisma/enums.js";

export type RegisterInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type AssignRoleInput = {
  email: string;
  role: UserRole;
};

export type ChangeUserRoleInput = {
  role: UserRole;
};

export type LoginInput = {
  email: string;
  password: string;
};
