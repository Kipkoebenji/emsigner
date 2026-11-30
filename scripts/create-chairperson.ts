import "dotenv/config";
import { UserRole } from "../generated/prisma/enums.js";
import { prisma } from "../lib/prisma.js";
import { hashPassword } from "../src/utils/password.js";

const required = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
};

const provision = async () => {
  const fullName = required("INITIAL_CHAIRPERSON_NAME");
  const email = required("INITIAL_CHAIRPERSON_EMAIL").toLowerCase();
  const phone = required("INITIAL_CHAIRPERSON_PHONE");
  const password = process.env.INITIAL_CHAIRPERSON_PASSWORD;

  if (fullName.length < 2 || fullName.length > 120) {
    throw new Error("INITIAL_CHAIRPERSON_NAME must be 2-120 characters");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("INITIAL_CHAIRPERSON_EMAIL must be a valid email address");
  }
  const digitCount = phone.replace(/\D/g, "").length;
  if (
    !/^[+()\d.\-\s]{7,20}$/.test(phone) ||
    digitCount < 7 ||
    digitCount > 15
  ) {
    throw new Error("INITIAL_CHAIRPERSON_PHONE must be a valid phone number");
  }
  if (!password || password.length < 8 || password.length > 128) {
    throw new Error(
      "INITIAL_CHAIRPERSON_PASSWORD must be 8-128 characters",
    );
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw<{ acquired: boolean }[]>`
      SELECT pg_advisory_xact_lock(17011986, 1) IS NULL AS acquired
    `;

    const [existingUser, existingChairperson] = await Promise.all([
      tx.user.findUnique({
        where: { email },
        select: { id: true, role: true, fullName: true },
      }),
      tx.user.findFirst({
        where: { role: UserRole.CHAIRPERSON },
        select: { id: true },
      }),
    ]);

    if (existingUser?.role === UserRole.CHAIRPERSON) {
      return { user: existingUser, created: false };
    }
    if (existingChairperson) {
      throw new Error(
        "A chairperson already exists; initial provisioning was not applied",
      );
    }
    if (existingUser) {
      throw new Error(
        "The configured email already belongs to a non-chairperson account",
      );
    }

    const createdUser = await tx.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash,
        role: UserRole.CHAIRPERSON,
      },
      select: { id: true, fullName: true, role: true },
    });
    return { user: createdUser, created: true };
  });

  console.log(
    user.created
      ? `Created initial chairperson ${user.user.fullName} (${user.user.id})`
      : `Initial chairperson already provisioned (${user.user.id})`,
  );
};

try {
  await provision();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : "Provisioning failed");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
