import { prisma } from "../../../lib/prisma.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import type {
  AssignRoleInput,
  LoginInput,
  RegisterInput,
} from "./auth.types.js";
import { signToken } from "./token.js";

const publicUser = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
} as const;

const createUser = async (input: RegisterInput) => {
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: null,
    },
    select: publicUser,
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

export const assignRole = async ({ email, role }: AssignRoleInput) => {
  try {
    const user = await prisma.user.update({
      where: { email: email.toLowerCase() },
      data: { role },
      select: publicUser,
    });
    return { user };
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2025"
    ) {
      const notFound = new Error("Registered user not found");
      Object.assign(notFound, { statusCode: 404 });
      throw notFound;
    }
    throw error;
  }
};

export const login = async ({ email, password }: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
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
  return { user: safeUser, token: await signToken(safeUser) };
};

export const getCurrentUser = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUser,
  });
  if (!user) {
    const error = new Error("User not found");
    Object.assign(error, { statusCode: 401 });
    throw error;
  }
  return user;
};
