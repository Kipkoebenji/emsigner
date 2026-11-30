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
 *     operationId: listPendingUsers
 *     summary: List registered users awaiting a role
 *     description: Returns accounts whose database role is null, ordered oldest registration first. Requires an authenticated CHAIRPERSON. The `status` query parameter is required and must be `pending`; no pagination is implemented.
 *     tags:
 *       - User Management
 *     x-required-roles:
 *       - CHAIRPERSON
 *     security:
 *       - SessionCookie: []
 *     parameters:
 *       - in: query
 *         name: status
 *         required: true
 *         description: Filters for accounts with no role assigned. This endpoint currently accepts only `pending`.
 *         schema:
 *           type: string
 *           enum: [pending]
 *           example: pending
 *     responses:
 *       "200":
 *         description: Pending users retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PendingUsersResponse'
 *             example:
 *               users:
 *                 - id: 2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0
 *                   fullName: Jane Doe
 *                   email: jane.doe@example.com
 *                   phone: '+254712345678'
 *                   role: null
 *       "401":
 *         description: The session cookie is missing, invalid, expired, or belongs to an inactive/nonexistent user.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "400":
 *         description: The status parameter is missing, is not pending, or an unsupported query parameter was supplied.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *             example:
 *               message: Invalid user query
 *               fieldErrors:
 *                 status: Status must be pending
 *       "403":
 *         description: Authenticated user does not have the CHAIRPERSON role.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "500":
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *     operationId: changeUserRole
 *     summary: Change a registered user's role
 *     description: Assigns or replaces the target account's role. Requires an authenticated CHAIRPERSON; authorization uses the role currently stored in the database. A chairperson cannot remove the final CHAIRPERSON role.
 *     tags:
 *       - User Management
 *     x-required-roles:
 *       - CHAIRPERSON
 *     security:
 *       - SessionCookie: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the registered account to update.
 *         schema:
 *           type: string
 *           minLength: 1
 *           example: 2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ChangeUserRoleRequest'
 *             example:
 *               role: MEMBER
 *     responses:
 *       "200":
 *         description: User role changed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserResponse'
 *             example:
 *               user:
 *                 id: 2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0
 *                 fullName: Jane Doe
 *                 email: jane.doe@example.com
 *                 phone: '+254712345678'
 *                 role: MEMBER
 *       "400":
 *         description: Role is not one of CHAIRPERSON, MEMBER, or SECRETARY, or the path ID is invalid.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *             example:
 *               message: Invalid role assignment
 *               fieldErrors:
 *                 role: Select a valid role
 *       "401":
 *         description: The session cookie is missing, invalid, expired, or belongs to an inactive/nonexistent user.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "403":
 *         description: Authenticated user does not have the CHAIRPERSON role.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "404":
 *         description: No registered user exists with the supplied ID.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "409":
 *         description: The change would remove the final CHAIRPERSON role.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "500":
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch(
  "/:id/role",
  requireAuth,
  requireRole("CHAIRPERSON"),
  validateChangeRole,
  controller.changeRole,
);

export default router;
