import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { decodeJwt } from "jose";
import {
  createRequireAuth,
  requireRole,
} from "../src/modules/auth/auth.middleware.js";
import { SESSION_COOKIE } from "../src/modules/auth/cookie.js";
import { signToken } from "../src/modules/auth/token.js";
import {
  validateChangeRole,
  validatePendingUsersQuery,
} from "../src/modules/auth/auth.validation.js";

const responseStub = () => {
  let statusCode = 200;
  let responseBody: unknown;
  const response = {
    status(code: number) {
      statusCode = code;
      return response;
    },
    json(body: unknown) {
      responseBody = body;
      return response;
    },
  };
  return {
    response: response as unknown as Response,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return responseBody;
    },
  };
};

const requestWithToken = (token: string): Request =>
  ({ cookies: { [SESSION_COOKIE]: token } }) as unknown as Request;

test("JWT has identity and standard timestamps but no role claim", async () => {
  const token = await signToken({ id: "user-1" });
  const payload = decodeJwt(token);

  assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "sub"]);
  assert.equal(payload.sub, "user-1");
});

test("authentication uses the current database role for each request", async () => {
  let currentRole: "CHAIRPERSON" | "MEMBER" | null = null;
  const token = await signToken({ id: "user-1" });
  const middleware = createRequireAuth(async (id) => ({
    id,
    role: currentRole,
    isActive: true,
  }));
  const firstRequest = requestWithToken(token);
  let firstNextCalled = false;

  await middleware(firstRequest, responseStub().response, () => {
    firstNextCalled = true;
  });
  assert.equal(firstNextCalled, true);
  assert.deepEqual(firstRequest.auth, { userId: "user-1", role: null });

  currentRole = "CHAIRPERSON";
  const secondRequest = requestWithToken(token);
  await middleware(secondRequest, responseStub().response, () => {});
  assert.deepEqual(secondRequest.auth, {
    userId: "user-1",
    role: "CHAIRPERSON",
  });
});

test("null roles cannot pass role authorization", () => {
  const req = { auth: { userId: "user-1", role: null } } as Request;
  const res = responseStub();
  let nextCalled = false;

  requireRole("MEMBER")(req, res.response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test("deleted and inactive users cannot authenticate", async () => {
  const token = await signToken({ id: "user-1" });
  const cases: Array<NonNullable<Parameters<typeof createRequireAuth>[0]>> = [
    async () => null,
    async (id: string) => ({ id, role: null, isActive: false }),
  ];

  for (const findUser of cases) {
    const res = responseStub();
    let nextCalled = false;
    await createRequireAuth(findUser)(
      requestWithToken(token),
      res.response,
      () => {
        nextCalled = true;
      },
    );
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  }
});

test("malformed tokens are rejected as unauthenticated", async () => {
  const res = responseStub();
  let nextCalled = false;

  await createRequireAuth(async () => null)(
    requestWithToken("not-a-jwt"),
    res.response,
    () => {
      nextCalled = true;
    },
  );

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test("user management query and role values are validated", () => {
  const invalidQueryResponse = responseStub();
  let queryNextCalled = false;
  validatePendingUsersQuery(
    { query: { status: "all" } } as unknown as Request,
    invalidQueryResponse.response,
    () => {
      queryNextCalled = true;
    },
  );
  assert.equal(queryNextCalled, false);
  assert.equal(invalidQueryResponse.statusCode, 400);

  const invalidRoleResponse = responseStub();
  let roleNextCalled = false;
  validateChangeRole(
    { params: { id: "user-1" }, body: { role: "ADMIN" } } as unknown as Request,
    invalidRoleResponse.response,
    () => {
      roleNextCalled = true;
    },
  );
  assert.equal(roleNextCalled, false);
  assert.equal(invalidRoleResponse.statusCode, 400);
});
