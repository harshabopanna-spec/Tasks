# CLAUDE.md — Tasks

Personal task manager for one user. **Read `SPEC.md` before doing anything** — it is the source of truth for scope, data model, and build order.

## Stack
- Next.js (App Router) + TypeScript + Tailwind, deployed on Vercel
- Supabase (hosted project, already linked via `supabase link`) for Postgres, Auth, cron, Edge Functions
- `@supabase/ssr` for auth in Next.js
- Vitest for unit tests

Check `package.json` for the installed Next.js version and follow that version's conventions. If unsure about an API, read the docs bundled in `node_modules/next` rather than relying on memory.

## How we work
- **One slice at a time**, in the order in `SPEC.md` §7. Don't start the next slice until the current one's "done when" check passes and Harsha confirms.
- Start each slice by writing a short plan (files to create/change, migrations, risks) and wait for approval.
- Small commits with clear messages after each working step. Don't push to `main` without saying so.
- If something in the spec is ambiguous or looks wrong, ask — don't guess. Harsha is not a professional developer; explain decisions in plain language.

## Architecture rules
- **All task logic goes through `lib/tasks/`.** Server actions and MCP tools call it; nothing else writes to the `tasks` or `projects` tables.
- Dates: `due_date` is an IST calendar date. "Today" is computed in `Asia/Kolkata`. All timestamps are stored in UTC. Put date helpers in one module (`lib/dates.ts`) and test them.
- Keep components simple. No state-management library unless a real need appears.

## Database
- Schema changes only via migrations: `supabase migration new <name>`, then `supabase db push`.
- Every table has Row Level Security enabled with `user_id = auth.uid()` policies. Never disable RLS.
- After schema changes, regenerate types: `supabase gen types typescript --linked > lib/database.types.ts`.
- Don't run `supabase start` (no Docker; we work against the hosted project).

## Secrets
- Keys go in `.env.local` (gitignored) and Vercel env vars only. Never commit keys, the ntfy topic, or the database password.
- The browser only ever gets the Supabase URL and publishable (anon) key. The secret / service-role key is server-only.

## Before saying a step is done
Run `npm run lint`, `npx tsc --noEmit`, and `npx vitest run`, and fix failures. For UI changes, describe exactly what Harsha should click to verify it.
