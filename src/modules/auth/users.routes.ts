import { Router } from "express";
import { requireAuth, requireRole } from "./auth.middleware.js";
import * as controller from "./users.controller.js";
import {
  validateChangeRole,
  validatePendingUsersQuery,
} from "./auth.validation.js";

const router = Router();

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List users awaiting role assignment
 *     tags:
 *       - User Management
 *     security:
 *       - SessionCookie: []
 *     parameters:
 *       - in: query
 *         name: status
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pending]
 *     responses:
 *       "200":
 *         description: Pending users retrieved
 *       "401":
 *         description: Authentication required or session invalid
 *       "400":
 *         description: Invalid query parameters
 *       "403":
 *         description: Insufficient permissions
 *       "500":
 *         description: Internal server error
 */
router.get(
  "/",
  requireAuth,
  requireRole("CHAIRPERSON"),
  validatePendingUsersQuery,
  controller.listPending,
);

/**
 * @openapi
 * /api/users/{id}/role:
 *   patch:
 *     summary: Assign or change a user's role
 *     tags:
 *       - User Management
 *     security:
 *       - SessionCookie: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ChangeUserRoleRequest'
 *     responses:
 *       "200":
 *         description: User role changed
 *       "400":
 *         description: Invalid role assignment
 *       "403":
 *         description: Insufficient permissions
 *       "404":
 *         description: Registered user not found
 *       "409":
 *         description: Cannot remove the last chairperson
 *       "500":
 *         description: Internal server error
 */
router.patch(
  "/:id/role",
  requireAuth,
  requireRole("CHAIRPERSON"),
  validateChangeRole,
  controller.changeRole,
);

export default router;
