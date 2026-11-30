import { prisma } from "../../../lib/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { UserRole } from "../../../generated/prisma/enums.js";
import type {
  AssignRoleByEmailInput,
  ChangeUserRoleInput,
  ListUsersQuery,
} from "./users.types.js";

const safeUserFields = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

const roleAssignmentFields = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
} as const;

type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserFields }>;

const httpError = (message: string, statusCode: number): Error =>
  Object.assign(new Error(message), { statusCode });

const userWhere = (query: ListUsersQuery) => ({
  ...(query.status === "pending"
    ? { role: null }
    : query.status === "assigned"
      ? { role: { not: null } }
      : {}),
  ...(query.search
    ? {
        OR: [
          { fullName: { contains: query.search, mode: "insensitive" as const } },
          { email: { contains: query.search, mode: "insensitive" as const } },
        ],
      }
    : {}),
});

export const listUsers = async (query: ListUsersQuery) =>
  prisma.$transaction(async (tx) => {
    const where = userWhere(query);
    const [total, chairpersonCount] = await Promise.all([
      tx.user.count({ where }),
      tx.user.count({ where: { role: UserRole.CHAIRPERSON } }),
    ]);
    const offset = (query.page - 1) * query.pageSize;

    let users: SafeUser[];
    if (query.status !== "all") {
      users = await tx.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: offset,
        take: query.pageSize,
        select: safeUserFields,
      });
    } else {
      const pendingWhere = { ...where, role: null };
      const pendingTotal = await tx.user.count({ where: pendingWhere });
      const pendingStart = Math.min(offset, pendingTotal);
      const pendingTake = Math.max(
        0,
        Math.min(offset + query.pageSize, pendingTotal) - pendingStart,
      );
      const assignedStart = Math.max(0, offset - pendingTotal);
      const assignedTake = Math.max(
        0,
        offset + query.pageSize - Math.max(offset, pendingTotal),
      );
      const [pendingUsers, assignedUsers] = await Promise.all([
        pendingTake > 0
          ? tx.user.findMany({
              where: pendingWhere,
              orderBy: [{ createdAt: "desc" }, { id: "asc" }],
              skip: pendingStart,
              take: pendingTake,
              select: safeUserFields,
            })
          : Promise.resolve([]),
        assignedTake > 0
          ? tx.user.findMany({
              where: { ...where, role: { not: null } },
              orderBy: [{ createdAt: "desc" }, { id: "asc" }],
              skip: assignedStart,
              take: assignedTake,
              select: safeUserFields,
            })
          : Promise.resolve([]),
      ]);
      users = [...pendingUsers, ...assignedUsers];
    }

    return {
      users,
      total,
      page: query.page,
      pageSize: query.pageSize,
      chairpersonCount,
    };
  });

const updateUserRole = async (
  actorUserId: string,
  targetUserId: string,
  role: ChangeUserRoleInput["role"],
  select: typeof safeUserFields | typeof roleAssignmentFields = safeUserFields,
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
      select,
    });
  });

export const changeUserRole = async (
  actorUserId: string,
  targetUserId: string,
  input: ChangeUserRoleInput,
) => ({ user: await updateUserRole(actorUserId, targetUserId, input.role) });

export const assignRoleByEmail = async (
  actorUserId: string,
  { email, role }: AssignRoleByEmailInput,
) => {
  const target = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true },
  });
  if (!target) {
    throw httpError("Registered user not found", 404);
  }
  return {
    user: await updateUserRole(
      actorUserId,
      target.id,
      role,
      roleAssignmentFields,
    ),
  };
};
