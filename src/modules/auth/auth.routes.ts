import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, requireRole } from "./auth.middleware.js";
import * as controller from "./auth.controller.js";
import {
  validateAssignRole,
  validateLogin,
  validateRegistration,
} from "./auth.validation.js";

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many authentication attempts; try again later" },
});

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     operationId: registerUser
 *     summary: Register a new user
 *     description: Creates an account with no assigned role and starts a seven-day session. The session is returned in the HttpOnly `session` cookie; the response never includes credentials or password hashes. Limited to 10 authentication attempts per 15 minutes.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       "201":
 *         description: User registered successfully; session cookie set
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
 *                 role: null
 *       "400":
 *         description: Registration fields failed validation.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       "409":
 *         description: An account already exists for this email address.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: An account with this email already exists
 *       "429":
 *         description: More than 10 authentication attempts were made within 15 minutes.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Too many authentication attempts; try again later
 *       "500":
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  "/register",
  authRateLimit,
  validateRegistration,
  controller.register,
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     operationId: loginUser
 *     summary: Log in a user
 *     description: Authenticates an active account and sets a seven-day HttpOnly `session` cookie. The cookie is Secure in production and uses SameSite=Lax. Roles are not carried in the token; protected requests load the current role from the database. Limited to 10 authentication attempts per 15 minutes.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       "200":
 *         description: Login successful; session cookie set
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
 *         description: Login fields failed validation.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       "401":
 *         description: Credentials are invalid or the account is inactive.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Invalid email or password
 *       "429":
 *         description: More than 10 authentication attempts were made within 15 minutes.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               message: Too many authentication attempts; try again later
 *       "500":
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/login", authRateLimit, validateLogin, controller.login);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     operationId: getCurrentUser
 *     summary: Get the current user's profile
 *     description: Returns the profile associated with the authenticated session. The response omits password hashes and authentication secrets; no specific application role is required.
 *     tags:
 *       - Authentication
 *     security:
 *       - SessionCookie: []
 *     responses:
 *       "200":
 *         description: Current user retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserResponse'
 *       "401":
 *         description: The session cookie is missing, invalid, expired, or belongs to an inactive/nonexistent user.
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
router.get("/me", requireAuth, controller.me);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     operationId: logoutUser
 *     summary: Clear the current session cookie
 *     description: Public and idempotent. Clears the `session` cookie if present; a valid session is not required.
 *     tags:
 *       - Authentication
 *     responses:
 *       "204":
 *         description: Session cookie cleared; no response body.
 */
router.post("/logout", controller.logout);

/**
 * @openapi
 * /api/auth/users:
 *   post:
 *     operationId: assignUserRoleByEmail
 *     summary: Assign a role to a registered user by email
 *     description: Assigns or replaces the role of the matching account. Requires authentication and the CHAIRPERSON role, checked against the database. Cannot remove the final CHAIRPERSON role.
 *     tags:
 *       - User Management
 *     x-required-roles:
 *       - CHAIRPERSON
 *     security:
 *       - SessionCookie: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AssignRoleRequest'
 *     responses:
 *       "200":
 *         description: Role assigned successfully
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
 *                 role: SECRETARY
 *       "400":
 *         description: Email or role failed validation.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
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
 *         description: Registered user not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       "409":
 *         description: Cannot remove the final CHAIRPERSON role.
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
router.post(
  "/users",
  requireAuth,
  requireRole("CHAIRPERSON"),
  validateAssignRole,
  controller.assignRole,
);

export default router;
