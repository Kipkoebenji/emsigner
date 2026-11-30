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
