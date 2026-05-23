# Five Years Diary

Mobile-first five-year group diary MVP built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Local Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Copy `.env.local.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Install dependencies and start the app:

```bash
npm install
npm run dev
```

For fast MVP testing, disable email confirmation in Supabase Auth settings or confirm test users manually.
