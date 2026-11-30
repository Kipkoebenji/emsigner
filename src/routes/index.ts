import { Router } from "express";
import { authRoutes } from "../modules/auth/index.js";
import { usersRoutes } from "../modules/users/index.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);

export default router;
