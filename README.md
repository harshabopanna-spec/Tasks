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
- Redirect URLs: add `http://localhost:3000/**` and `https://your-app.vercel.app/**`

**Authentication → Emails → Magic Link** — so the link works even if opened in a different browser, change the link in the template to:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">Log in</a>
```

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
