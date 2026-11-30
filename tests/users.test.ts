import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import {
  validateChangeRole,
  validateListUsersQuery,
} from "../src/modules/users/users.validation.js";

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

test("user list query accepts defaults and valid filters", () => {
  const defaults = responseStub();
  let defaultsNextCalled = false;
  const defaultRequest = { query: {} } as unknown as Request;
  validateListUsersQuery(defaultRequest, defaults.response, () => {
    defaultsNextCalled = true;
  });
  assert.equal(defaultsNextCalled, true);
  assert.deepEqual(defaultRequest.query, {
    status: "all",
    page: "1",
    pageSize: "20",
  });

  const filtered = responseStub();
  let filteredNextCalled = false;
  const filteredRequest = {
    query: { status: "pending", search: " Jane ", page: "2", pageSize: "50" },
  } as unknown as Request;
  validateListUsersQuery(filteredRequest, filtered.response, () => {
    filteredNextCalled = true;
  });
  assert.equal(filteredNextCalled, true);
  assert.deepEqual(filteredRequest.query, {
    status: "pending",
    search: "Jane",
    page: "2",
    pageSize: "50",
  });
});

test("user list query rejects invalid status, pagination, and extra fields", () => {
  const res = responseStub();
  let nextCalled = false;
  validateListUsersQuery(
    {
      query: { status: "waiting", page: "0", pageSize: "101", unexpected: "1" },
    } as unknown as Request,
    res.response,
    () => {
      nextCalled = true;
    },
  );
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    message: "Invalid user query",
    fieldErrors: {
      unexpected: "Unsupported query parameter",
      status: "Status must be pending, assigned, or all",
      page: "Page must be a positive integer",
      pageSize: "Page size must be an integer between 1 and 100",
    },
  });
});

test("role validation accepts null and rejects values outside the enum", () => {
  let nullRoleNextCalled = false;
  const nullRoleRequest = {
    params: { id: "user-1" },
    body: { role: null },
  } as unknown as Request;
  validateChangeRole(nullRoleRequest, responseStub().response, () => {
    nullRoleNextCalled = true;
  });
  assert.equal(nullRoleNextCalled, true);
  assert.deepEqual(nullRoleRequest.body, { role: null });

  const invalidResponse = responseStub();
  let invalidRoleNextCalled = false;
  validateChangeRole(
    { params: { id: "user-1" }, body: { role: "ADMIN" } } as unknown as Request,
    invalidResponse.response,
    () => {
      invalidRoleNextCalled = true;
    },
  );
  assert.equal(invalidRoleNextCalled, false);
  assert.equal(invalidResponse.statusCode, 400);
});
