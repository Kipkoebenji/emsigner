import type { RequestHandler } from "express";
import * as authService from "./auth.service.js";
import type { ChangeUserRoleInput } from "./auth.types.js";

export const listPending: RequestHandler = async (_req, res) => {
  res.json({ users: await authService.listPendingUsers() });
};

export const changeRole: RequestHandler = async (req, res) => {
  const targetUserId = req.params.id;
  if (typeof targetUserId !== "string") {
    res.status(400).json({
      message: "Invalid user id",
      fieldErrors: { id: "Provide a valid user id" },
    });
    return;
  }

  res.json(
    await authService.changeUserRole(
      req.auth!.userId,
      targetUserId,
      (req.body as ChangeUserRoleInput).role,
    ),
  );
};
