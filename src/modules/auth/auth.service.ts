import { prisma } from "../../../lib/prisma.js";
import { UserRole } from "../../../generated/prisma/enums.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import type {
  AssignRoleInput,
  LoginInput,
  RegisterInput,
} from "./auth.types.js";
import { signToken } from "./token.js";

const userRoleFields = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
} as const;

const httpError = (message: string, statusCode: number): Error =>
  Object.assign(new Error(message), { statusCode });

const createUser = async (input: RegisterInput) => {
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: null,
    },
    select: userRoleFields,
  });

  return { user, token: await signToken(user) };
};

export const register = async (input: RegisterInput) => {
  try {
    return await createUser(input);
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const conflict = new Error("An account with this email already exists");
      Object.assign(conflict, { statusCode: 409 });
      throw conflict;
    }
    throw error;
  }
};

const updateUserRole = async (
  actorUserId: string,
  targetUserId: string,
  role: AssignRoleInput["role"],
) =>
  prisma.$transaction(async (tx) => {
    const chairpersons = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "User"
      WHERE "role" = 'CHAIRPERSON'
      ORDER BY "id"
      FOR UPDATE
    `;

    const actor = await tx.user.findUnique({
      where: { id: actorUserId },
      select: { role: true },
    });
    if (actor?.role !== UserRole.CHAIRPERSON) {
      throw httpError("Insufficient permissions", 403);
    }

    const target = await tx.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });
    if (!target) {
      throw httpError("Registered user not found", 404);
    }

    if (
      target.role === UserRole.CHAIRPERSON &&
      role !== UserRole.CHAIRPERSON &&
      chairpersons.length <= 1
    ) {
      throw httpError("Cannot remove the last chairperson", 409);
    }

    return tx.user.update({
      where: { id: targetUserId },
      data: { role },
      select: userRoleFields,
    });
  });

export const listPendingUsers = () =>
  prisma.user.findMany({
    where: { role: null },
    orderBy: { createdAt: "asc" },
    select: userRoleFields,
  });

export const changeUserRole = async (
  actorUserId: string,
  targetUserId: string,
  role: AssignRoleInput["role"],
) => ({ user: await updateUserRole(actorUserId, targetUserId, role) });

export const assignRole = async (
  actorUserId: string,
  { email, role }: AssignRoleInput,
) => {
  const target = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true },
  });
  if (!target) {
    throw httpError("Registered user not found", 404);
  }
  return changeUserRole(actorUserId, target.id, role);
};

export const login = async ({ email, password }: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (
    !user ||
    !user.isActive ||
    !(await verifyPassword(user.passwordHash, password))
  ) {
    const error = new Error("Invalid email or password");
    Object.assign(error, { statusCode: 401 });
    throw error;
  }
  const safeUser = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
  return { user: safeUser, token: await signToken({ id: safeUser.id }) };
};

export const getCurrentUser = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userRoleFields,
  });
  if (!user) {
    const error = new Error("User not found");
    Object.assign(error, { statusCode: 401 });
    throw error;
  }
  return user;
};
