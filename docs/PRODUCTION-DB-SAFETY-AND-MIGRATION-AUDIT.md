# AURIX production database safety and migration audit

Audit date: 2026-11-12  
Supabase project: `twjxjczgdyqstlxhuwsr` (Postgres 17, Free plan)  
Branch: `fix/mobile-ux-responsive`

## Verified live schema

- `public.profiles` currently has only: `id`, `full_name`, `phone`, `avatar_url`, `created_at`, `updated_at`.
- `profiles.date_of_birth` does not exist. Neither do `gender`, `interests`, `personalization_consent`, or the optional location text fields.
- `public.customer_location_shares` does not exist.
- `public.product_reviews` does not exist.
- Existing customer address book is present; `customers` and `customer_addresses` tables exist. Admin customer directory can display customer-entered delivery addresses.
- Live migration history has 18 entries. Repository contains 30 migration SQL files. Only 8 filenames have exact version matches against the remote history. The other 22 are not automatically classified as missing: several may be historical migrations consolidated or renamed before being applied remotely. They require semantic comparison against the live schema, functions, triggers, constraints, policies and grants.
- New profile/location and product-review migrations are not present in live migration history.

## Compatibility changes in application code

The account API now probes for optional profile columns and only reads/writes them when they exist. Existing name, phone and address operations continue to use the current live schema. Admin overview no longer selects the missing DOB columns and tolerates the not-yet-created location table. Product review endpoints return a clear not-live response when the review table is absent.

## Review workflow

- Public endpoint returns approved reviews only.
- Review submission requires an authenticated account and is stored as pending.
- One review per account/product is enforced by a unique constraint.
- Admin GET/PATCH routes verify the Supabase user and `app_metadata.role === 'admin'` before using the server secret.
- Admin review page includes total, pending, approved, rejected and average-rating analytics.
- Review moderation and analytics remain inactive until the review migration is applied.

## Admin API security scan

All 10 `app/api/admin/**/route.ts` endpoints in the branch were checked. Each verifies the bearer token with Supabase Auth and checks `app_metadata.role === 'admin'` before creating/using the service-role client.

Supabase security advisor findings:
- 8 tables have RLS enabled and no policies. A separate grant audit showed no `anon` or `authenticated` table privileges on those 8 tables, so they are not directly exposed to those roles. Keep service-role access server-side.
- Leaked-password protection is disabled; enable it in Supabase Auth settings.
- No health advisor findings at audit time.

## Backup requirement (Free plan)

Supabase documentation says automatic daily backups are provided for Pro, Team and Enterprise plans; Free projects should create off-site logical exports with Supabase CLI. This repository includes `scripts/backup-supabase.ps1` for roles, schema and data exports. It requires Docker Desktop, Supabase CLI via npx, and a database connection string set locally in `SUPABASE_DB_URL`. Never commit the connection string or paste it into chat. Storage API objects must be exported separately.

## Migration gate

Do not run `supabase db push`, do not manually insert migration-history rows, and do not apply the two new migrations to production yet.

Next safe sequence:
1. Run `scripts/backup-supabase.ps1` and verify all three files exist and are non-empty; copy them off-device.
2. Compare each of the 22 non-exact local migrations with remote schema/history and document which are already represented.
3. Test profile/location and review migrations in an isolated Supabase development branch or local Supabase stack.
4. Verify RLS, grants, API behavior, invoice output, review moderation and admin analytics.
5. Only then apply the approved migrations to production and verify.

## Development branch cost

Supabase quoted a development branch at **US$0.01344/hour** for this organization/project at audit time. Creating that branch is paused pending explicit confirmation of this recurring hourly cost. A local Supabase CLI/Docker test stack is the no-cloud-branch alternative.
