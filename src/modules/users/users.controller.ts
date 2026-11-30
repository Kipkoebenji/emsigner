import type { RequestHandler } from "express";
import * as usersService from "./users.service.js";
import { getValidatedListUsersQuery } from "./users.validation.js";
import type { ChangeUserRoleInput } from "./users.types.js";

export const list: RequestHandler = async (req, res) => {
  res.json(
    await usersService.listUsers(getValidatedListUsersQuery(req.query)),
  );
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
    await usersService.changeUserRole(
      req.auth!.userId,
      targetUserId,
      req.body as ChangeUserRoleInput,
    ),
  );
};
