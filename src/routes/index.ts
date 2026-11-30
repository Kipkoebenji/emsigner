import { Router } from "express";
import { authRoutes, usersRoutes } from "../modules/auth/index.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);

export default router;
