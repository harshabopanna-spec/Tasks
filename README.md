# Tasks

Personal task manager. See `SPEC.md` for scope and `CLAUDE.md` for how we work.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`:
     Supabase dashboard → Project Settings → API Keys (use the **publishable** key, never the secret one).
   - `ALLOWED_EMAIL`: the one address allowed to sign in.
2. `npm install`
3. `npm run dev`, then open http://localhost:3000

## Supabase dashboard settings (one-time)

**Authentication → URL Configuration**
- Site URL: the production URL (e.g. `https://your-app.vercel.app`)
- Redirect URLs: add `http://localhost:3000/**` and `https://your-app.vercel.app/**`.
  These must match, or Supabase ignores the app's callback and sends you to the Site URL instead.

**Magic Link email:** leave the default template (`{{ .ConfirmationURL }}`); editing templates needs custom SMTP.
The link goes to Supabase, which redirects to the app's callback at `/auth/confirm?code=…`,
and the app swaps that code for a session (`app/auth/confirm/route.ts`).
**Open the link in the same browser you requested it from:** the swap needs a cookie that was set
when you clicked "Email me a sign-in link". Opening it elsewhere (e.g. the phone's mail app) shows
an error on the login page; just request a new link from the browser you want to use.

**Authentication → Sign In / Providers** — after your account exists, turn off "Allow new users to sign up".

## Commands

| | |
|---|---|
| `npm run dev` | local dev server |
| `npm run lint` / `npx tsc --noEmit` / `npm test` | checks to run before calling a step done |
| `supabase migration new <name>` | new migration file |
| `supabase db push --remote` | apply migrations to the hosted project (asks for confirmation) |
| `supabase gen types --lang=typescript --remote > lib/database.types.ts` | regenerate DB types |

Note: Supabase CLI v3 targets a local database by default; pass `--remote` for the hosted project.
