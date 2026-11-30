import { Router } from "express";
import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import * as controller from "./users.controller.js";
import {
  validateChangeRole,
  validateListUsersQuery,
} from "./users.validation.js";

const router = Router();

/**
 * @openapi
 * /api/users:
 *   get:
 *     operationId: listUsers
 *     summary: List users
 *     description: Lists accounts for chairpersons, with pending users first and newest accounts first within each group.
 *     tags:
 *       - User Management
 *     x-required-roles:
 *       - CHAIRPERSON
 *     security:
 *       - SessionCookie: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, assigned, all]
 *           default: all
 *       - in: query
 *         name: search
 *         description: Case-insensitive match against full name or email.
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *     responses:
 *       "200":
 *         description: Users retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UsersResponse'
 *       "400":
 *         description: A query parameter is invalid.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       "401":
 *         description: The session is missing, invalid, expired, or inactive.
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
 *       "500":
 *         description: Internal server error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  "/",
  requireAuth,
  requireRole("CHAIRPERSON"),
  validateListUsersQuery,
  controller.list,
);

/**
 * @openapi
 * /api/users/{id}/role:
 *   patch:
 *     operationId: changeUserRole
 *     summary: Change a user's role
 *     description: Assigns or revokes a role. Cannot remove the final chairperson.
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
 *         schema:
 *           type: string
 *           minLength: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ChangeUserRoleRequest'
 *     responses:
 *       "200":
 *         description: User role changed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ManagedUserResponse'
 *       "400":
 *         description: Role or user ID failed validation.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       "401":
 *         description: The session is missing, invalid, expired, or inactive.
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
 *         description: Registered user not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "409":
 *         description: The change would leave the system without a chairperson.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Cannot remove the last chairperson
 *       "500":
 *         description: Internal server error.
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
