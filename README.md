# Five Years Diary

Mobile-first five-year group diary built with Next.js, TypeScript, Tailwind CSS, and Supabase.

The app is designed for small private groups. Each member can write one diary entry per group per local calendar day, then revisit entries by today, calendar date, or member across the latest five-year window.

## Features

- Email/password authentication with Supabase Auth.
- Private invitation-only diary groups.
- Up to 5 active members per group.
- One editable entry per user, group, and local date.
- Mood score, text, visibility, and up to 3 compressed images per entry.
- Group-visible and private entries.
- One-level comments on group-visible entries.
- Calendar and member-based five-year browsing.
- Owner group rename and invitation reset.
- Member voluntary leave flow.

## Tech stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase Postgres, Auth, Row Level Security, and Storage
- Vitest
- GitHub Actions

## Local setup

1. Create a Supabase project.
2. Apply the database schema:
   - preferred: run `supabase/migrations/20260524000000_initial_schema.sql`
   - quick hosted setup: paste `supabase/schema.sql` into the Supabase SQL editor
3. Copy `.env.local.example` to `.env.local`.
4. Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Install dependencies and start the app:

```bash
npm install
npm run dev
```

For fast MVP testing, disable email confirmation in Supabase Auth settings or confirm test users manually.

## Verification

Run the full local verification path before pushing:

```bash
npm run verify
```

Individual checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same checks in `.github/workflows/ci.yml`.

## Supabase notes

The database module lives in `supabase/`.

- `schema.sql` is the single-file bootstrap script.
- `migrations/20260524000000_initial_schema.sql` is the versioned migration entry.
- `supabase/README.md` describes the schema responsibilities.

The schema includes constraints and Row Level Security policies for profiles, groups, memberships, diary entries, entry images, comments, and private storage objects.

## Project structure

```text
app/          Next.js routes
components/   shared UI and app shell modules
lib/          domain helpers and Supabase data access
supabase/     schema, migrations, and database setup notes
tests/        Vitest unit tests
docs/         product and implementation notes
```

## Deployment

The intended deployment target is Vercel + Supabase.

1. Create the Supabase project and apply the migration.
2. Create the private `diary-images` storage bucket through the schema.
3. Add the two `NEXT_PUBLIC_SUPABASE_*` variables in Vercel.
4. Deploy the Next.js app.

## Product scope

The MVP scope is documented in `docs/mvp-spec.md`.
