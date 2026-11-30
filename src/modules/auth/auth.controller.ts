import type { RequestHandler } from "express";
import * as authService from "./auth.service.js";
import { clearSessionCookie, setSessionCookie } from "./cookie.js";
import type { AssignRoleInput, LoginInput, RegisterInput } from "./auth.types.js";

export const register: RequestHandler = async (req, res) => {
  const { user, token } = await authService.register(
    req.body as RegisterInput,
  );
  setSessionCookie(res, token);
  res.status(201).json({ user });
};

export const login: RequestHandler = async (req, res) => {
  const { user, token } = await authService.login(req.body as LoginInput);
  setSessionCookie(res, token);
  res.json({ user });
};

export const me: RequestHandler = async (req, res) => {
  res.json({ user: await authService.getCurrentUser(req.auth!.userId) });
};

export const logout: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};

export const assignRole: RequestHandler = async (req, res) => {
  res.json(
    await authService.assignRole(
      req.auth!.userId,
      req.body as AssignRoleInput,
    ),
  );
};
