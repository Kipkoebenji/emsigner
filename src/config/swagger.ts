import swaggerJSDoc from "swagger-jsdoc";
import { env } from "./env.js";

const swaggerOptions: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "eMSigner API",
      version: "1.0.0",
      description: "API documentation for the eMSigner backend.",
    },

    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: "Local development server",
      },
    ],

    tags: [
      {
        name: "Authentication",
        description:
          "Public account registration and login, plus authenticated session operations.",
      },
      {
        name: "User Management",
        description:
          "Chairperson-only operations for listing users and managing roles.",
      },
    ],

    components: {
      securitySchemes: {
        SessionCookie: {
          type: "apiKey",
          in: "cookie",
          name: "session",
          description:
            "HttpOnly session cookie set by registration and login. It is valid for seven days, uses SameSite=Lax, and is Secure in production. The token identifies the user only; authorization roles are loaded from the database on each request.",
        },
      },

      schemas: {
        UserRole: {
          type: "string",
          enum: ["CHAIRPERSON", "MEMBER", "SECRETARY"],
          example: "SECRETARY",
        },

        NullableUserRole: {
          type: "string",
          nullable: true,
          enum: ["CHAIRPERSON", "MEMBER", "SECRETARY"],
          example: null,
        },

        ErrorResponse: {
          type: "object",
          required: ["message"],
          properties: {
            message: {
              type: "string",
              example: "Invalid registration details",
            },
            fieldErrors: {
              type: "object",
              additionalProperties: { type: "string" },
            },
          },
        },

        ValidationError: {
          type: "object",
          required: ["message", "fieldErrors"],
          properties: {
            message: {
              type: "string",
              example: "Invalid registration details",
            },
            fieldErrors: {
              type: "object",
              additionalProperties: { type: "string" },
              example: {
                email: "Enter a valid email address",
                password: "Password must be 8-128 characters",
              },
            },
          },
        },

        User: {
          type: "object",
          required: ["id", "fullName", "email", "phone", "role"],
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0",
            },
            fullName: {
              type: "string",
              example: "Benjamin Kipkoech",
            },
            email: {
              type: "string",
              format: "email",
              example: "benjikorir@gmail.com",
            },
            phone: {
              type: "string",
              example: "+254712345678",
            },
            role: {
              $ref: "#/components/schemas/NullableUserRole",
              example: null,
            },
          },
        },

        ManagedUser: {
          type: "object",
          required: [
            "id",
            "fullName",
            "email",
            "phone",
            "role",
            "createdAt",
          ],
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0",
            },
            fullName: { type: "string", example: "Benjamin Kipkoech" },
            email: {
              type: "string",
              format: "email",
              example: "benjamin@example.com",
            },
            phone: { type: "string", example: "+254712345678" },
            role: { $ref: "#/components/schemas/NullableUserRole" },
            createdAt: {
              type: "string",
              format: "date-time",
              example: "2026-11-30T06:45:21.600Z",
            },
          },
        },

        UserResponse: {
          type: "object",
          required: ["user"],
          properties: {
            user: {
              $ref: "#/components/schemas/User",
            },
          },
          example: {
            user: {
              id: "2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0",
              fullName: "Benjamin Kipkoech",
              email: "benjamin@example.com",
              phone: "+254712345678",
              role: "MEMBER",
            },
          },
        },

        ManagedUserResponse: {
          type: "object",
          required: ["user"],
          properties: {
            user: { $ref: "#/components/schemas/ManagedUser" },
          },
        },

        UsersResponse: {
          type: "object",
          required: ["users", "total", "page", "pageSize", "chairpersonCount"],
          properties: {
            users: {
              type: "array",
              items: { $ref: "#/components/schemas/ManagedUser" },
            },
            total: {
              type: "integer",
              example: 42,
            },
            page: {
              type: "integer",
              example: 1,
            },
            pageSize: {
              type: "integer",
              example: 20,
            },
            chairpersonCount: {
              type: "integer",
              description: "Number of users currently assigned the CHAIRPERSON role.",
              example: 1,
            },
          },
          example: {
            users: [
              {
                id: "2b4d5050-4d89-4eb6-b0d8-e63f4077e3f0",
                fullName: "Jane Doe",
                email: "jane.doe@example.com",
                phone: "+254712345678",
                role: null,
                createdAt: "2026-11-30T06:45:21.600Z",
              },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
            chairpersonCount: 1,
          },
        },

        RegisterRequest: {
          type: "object",
          required: ["fullName", "email", "phone", "password"],
          properties: {
            fullName: {
              type: "string",
              minLength: 2,
              description: "Leading and trailing whitespace is trimmed.",
              example: "Benwil Kiprotich",
            },
            email: {
              type: "string",
              format: "email",
              description: "Leading/trailing whitespace is trimmed; stored lowercase.",
              example: "benwil@gmail.com",
            },
            phone: {
              type: "string",
              minLength: 7,
              maxLength: 20,
              pattern: "^[+()0-9.\\-\\s]{7,20}$",
              description:
                "Must contain 7-15 digits; spaces, +, parentheses, periods, and hyphens are accepted.",
              example: "+254712345678",
            },
            password: {
              type: "string",
              minLength: 8,
              maxLength: 128,
              format: "password",
              example: "12345678",
            },
          },
        },

        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              description: "Leading/trailing whitespace is trimmed; matched case-insensitively.",
              example: "benjamin@example.com",
            },
            password: {
              type: "string",
              minLength: 8,
              maxLength: 128,
              format: "password",
              example: "correct-horse-battery",
            },
          },
        },

        AssignRoleRequest: {
          type: "object",
          required: ["email", "role"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "jane.doe@example.com",
            },
            role: {
              $ref: "#/components/schemas/UserRole",
            },
          },
        },

        ChangeUserRoleRequest: {
          type: "object",
          required: ["role"],
          properties: {
            role: {
              $ref: "#/components/schemas/NullableUserRole",
            },
          },
        },
      },
    },
  },

  apis: ["./src/**/*.ts"],
  failOnErrors: true,
};

export const swaggerSpec = swaggerJSDoc(swaggerOptions);
