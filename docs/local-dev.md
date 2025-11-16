# Local Development Checklist

Use this list whenever you refresh the repo or prepare a demo. Each step keeps Supabase, Drizzle, and
the Bun API aligned so Fleet Manager data is ready instantly.

## Daily startup

- [ ] Copy the shared env template if you have not already: `cp .env.example .env`
- [ ] Start the Supabase stack: `bun run supabase:start`
- [ ] Confirm every service is healthy: `bun run supabase:status`
- [ ] Regenerate + apply Drizzle migrations with the Supabase connection:
  - `bun run db:sync full`
- [ ] Mirror the latest `drizzle/*.sql` file into `supabase/migrations/` if you created schema changes
- [ ] Reset + seed the database so Fleet Manager fixtures load: `supabase db reset`
- [ ] Boot the API: `bun run start:api`
- [ ] Hit the health endpoint to verify everything is wired: `curl http://localhost:4000/api/health`
- [ ] Start a WorkOS session: visit `http://localhost:4000/auth/workos/login?returnTo=/fleet` and then call `/api/session` from the SPA to confirm the cookie landed
- [ ] Launch the Fleet Manager UI: `bun run dev:fleet` and open `http://localhost:5173` (update `FLEET_APP_BASE_URL` if you prefer a different origin). Ensure `VITE_API_BASE_URL` points at the Bun API host (default `http://localhost:4000`) so session cookies remain first-party; update it to your HTTPS API origin when deploying the SPA.

## When schema changes

1. Update `src/db/schema.ts`.
2. Run `bun run db:sync full` to regenerate SQL + apply migrations.
3. Copy the new file from `drizzle/` into `supabase/migrations/NNNN_description.sql`.
4. Commit both the Drizzle SQL + Supabase migration so teammates stay in sync.
5. Document any seed tweaks inside [`supabase/seed.sql`](../supabase/seed.sql) so demos inherit the data.

## Troubleshooting

- **Supabase already running** – use `bun run supabase:stop` before restarting stacks.
- **Migrations fail** – check `.env` for a valid `DATABASE_URL` or rerun `bun run supabase:status` to
  ensure Postgres is healthy.
- **Seed data missing** – rerun `supabase db reset` (it reapplies `supabase/migrations` and then runs
  `supabase/seed.sql`).
