# eMSigner backend

## Initial chairperson provisioning

New registrations are created without an assigned role. Provision the initial
chairperson explicitly by setting these environment variables and running
`pnpm create-chairperson`:

- `INITIAL_CHAIRPERSON_NAME`
- `INITIAL_CHAIRPERSON_EMAIL`
- `INITIAL_CHAIRPERSON_PHONE`
- `INITIAL_CHAIRPERSON_PASSWORD` (8-128 characters)

The script hashes the password with the application's Argon2 mechanism and is
safe to rerun: if the configured account is already a chairperson, it makes no
changes. It refuses to overwrite an existing non-chairperson account or an
already-provisioned different chairperson. Do not commit credentials to the
repository.

The application also requires `DATABASE_URL`, `JWT_SECRET` (at least 32
characters), and `FRONTEND_URL` to be configured.

Apply database migrations with `pnpm exec prisma migrate deploy` before
starting the application.

## Chairperson user management

After signing in, use the cookie jar for both user-management endpoints:

```sh
# Sign in and save the session cookie.
curl -i -c cookies.txt -b cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"email":"chairperson@example.com","password":"your-password"}' \
  http://localhost:3000/api/auth/login

# List users (status can be pending, assigned, or all).
curl -b cookies.txt \
  'http://localhost:3000/api/users?status=all&search=jane&page=1&pageSize=20'

# Assign or revoke a role (set role to null to revoke access).
curl -i -b cookies.txt -X PATCH \
  -H 'Content-Type: application/json' \
  -d '{"role":"MEMBER"}' \
  http://localhost:3000/api/users/USER_ID/role
```
