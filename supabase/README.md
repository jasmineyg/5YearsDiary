# Supabase setup

This directory is the database module for Five Years Diary.

## Local or hosted setup

1. Create a Supabase project.
2. Apply `migrations/20260524000000_initial_schema.sql` with the Supabase CLI or paste `schema.sql` in the SQL editor for a quick hosted setup.
3. Copy `.env.local.example` to `.env.local`.
4. Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

`schema.sql` is kept as a single-file bootstrap script. The `migrations/` entry is the versioned path to use for repeatable setup.

## What the schema owns

- Auth-linked profiles.
- Private invitation-only diary groups.
- Active and exited group memberships.
- One diary entry per group, author, and local date.
- Up to three compressed images per diary entry.
- One-level comments.
- Row Level Security policies for group, entry, image, and comment visibility.
