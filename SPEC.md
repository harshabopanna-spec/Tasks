# Tasks — Product & Technical Spec

Personal task manager for one user (Harsha). Mac web app for planning and management; Claude Duet (via a custom MCP connector) for mobile capture and automation. One shared database, two front doors.

Owner timezone: **Asia/Kolkata (IST)**. Personal use only — never multi-tenant, never productised.

---

## 1. Architecture

```
            ┌──────────────────────┐        ┌──────────────────────┐
            │  Web app (Mac)       │        │  Claude Duet (phone) │
            │  Next.js on Vercel   │        │  via custom connector│
            └──────────┬───────────┘        └──────────┬───────────┘
                       │ server actions                │ MCP tools (/api/mcp)
                       └──────────────┬────────────────┘
                                      ▼
                         lib/tasks  (shared domain logic)
                                      ▼
                          Supabase Postgres (+ Auth)
                                      ▲
                     pg_cron (every minute) → Edge Function → ntfy push → iPhone
```

- **Web app:** Next.js (App Router, TypeScript, Tailwind), hosted on Vercel. Desktop-first; must remain usable in mobile Safari but no PWA / install work.
- **Connector:** an MCP endpoint at `/api/mcp` inside the same Next.js app. Added to Claude as a custom connector so Duet can read and write tasks.
- **Database & auth:** Supabase (hosted project, Mumbai region). No local Docker stack.
- **Reminders:** deterministic, no AI involved. A Supabase scheduled job checks every minute and pushes due reminders to the ntfy app on iPhone. Duet may *set* reminders; it never *delivers* them.

### The one rule that matters most
All task logic (creating, updating, completing, date handling, recurrence) lives in **`lib/tasks/`**. The web app and the MCP tools both call these functions. Neither front door writes to the database directly. If the web app and Duet ever disagree about what a task is, this rule was broken.

---

## 2. Data model

### `projects`
| column | type | notes |
|---|---|---|
| id | uuid pk | default `gen_random_uuid()` |
| user_id | uuid | references `auth.users`, default `auth.uid()` |
| name | text | required |
| context | text | one of the contexts below, nullable |
| archived | boolean | default false |
| created_at | timestamptz | default now() |

### `tasks`
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| user_id | uuid | references `auth.users`, default `auth.uid()` |
| title | text | required, trimmed, non-empty |
| notes | text | nullable |
| status | text | `open` \| `done`, default `open` |
| context | text | `work` \| `personal` \| `home` \| `health` \| `travel`, nullable |
| project_id | uuid | nullable, references `projects` on delete set null |
| priority | smallint | 1 (highest) – 4 (default) |
| due_date | date | nullable; a calendar date in IST |
| due_time | time | nullable; only meaningful with due_date |
| remind_at | timestamptz | nullable; stored in UTC |
| reminded_at | timestamptz | nullable; set when the push is sent (slice 4) |
| recurrence | text | nullable; RFC 5545 RRULE string (slice 5) |
| completed_at | timestamptz | nullable |
| source | text | `web` \| `duet`, default `web` |
| created_at / updated_at | timestamptz | updated_at maintained by trigger |

Indexes: `(user_id, status, due_date)`, `(remind_at) where reminded_at is null and status = 'open'`.

**Contexts are a fixed list** (check constraint), not a table. Labels are deliberately out of scope — contexts + projects + priority are enough ways to sort for one person.

### Security
- Row Level Security on every table: a row is visible and writable only when `user_id = auth.uid()`.
- Supabase Auth with email magic link. After Harsha's account exists, disable new sign-ups in the Supabase dashboard.
- The secret / service-role key is used only server-side (cron function, and the connector if needed) and never shipped to the browser.

---

## 3. Views (web app)

| View | Shows |
|---|---|
| **Inbox** | Open tasks with no project and no due date |
| **Today** | Open tasks due today, plus overdue tasks (overdue shown first, visually flagged) |
| **Upcoming** | Open tasks due in the next 14 days, grouped by date |
| **Project** | Open tasks in one project; completed tasks collapsible |
| **Context filter** | Any view can be filtered by context |

"Today" is computed in IST, not UTC.

### Task entry (speed is the point)
- A quick-add field at the top of every view. Typing a title and pressing Enter creates the task in the current view's context (e.g. adding from Today sets due_date = today).
- Optional inline fields: due date (with shortcuts: today, tomorrow, next week), time, priority, project, context.
- Natural-language parsing is **not** built in the web app. Duet handles natural language on mobile; the web app uses a fast structured form.
- Keyboard: `n` focuses quick add, `Enter` saves, `Esc` cancels, clicking the checkbox completes.

### Design
Minimal and calm: warm neutral palette, good typography, dark mode (follows system), subtle transitions only. No gamification, no dashboard clutter.

---

## 4. Connector tools (slice 3)

Exposed at `/api/mcp`. Each tool calls `lib/tasks/` and sets `source = 'duet'` on writes.

| Tool | Purpose |
|---|---|
| `add_task` | title, optional notes, due_date, due_time, remind_at, priority, project (by name), context |
| `list_tasks` | by view (inbox / today / upcoming / project) and optional context |
| `update_task` | change any editable field |
| `complete_task` | mark done (handles recurrence once slice 5 lands) |
| `reopen_task` | undo a completion |
| `list_projects` | names, contexts, open-task counts |

Tool descriptions should state that dates are IST and that `remind_at` must be an absolute time.

**Open decision before slice 3:** how the connector authenticates. It must not be readable by anyone who has the URL. Evaluate the options (OAuth via Supabase Auth, or another approach Claude custom connectors support) at the start of slice 3 and confirm with Harsha before building.

---

## 5. Reminders (slice 4)

- Supabase `pg_cron` runs every minute and calls an Edge Function.
- The function selects open tasks where `remind_at <= now()` and `reminded_at is null`, sends each to ntfy, then sets `reminded_at`.
- ntfy topic name is long and random, stored as a secret — never in the repo.
- Push text: task title, plus due time if set. Tapping it opens the web app's task URL.
- Snoozing or editing `remind_at` clears `reminded_at` so the reminder fires again.

---

## 6. Recurrence (slice 5)

- Stored as an RRULE (e.g. `FREQ=WEEKLY;BYDAY=MO`).
- Completing a recurring task marks it done and creates the next occurrence with the same fields and the next due date (and a correspondingly shifted `remind_at`).
- This lives in `lib/tasks/` so web and Duet behave identically.
- Unit-tested heavily: month ends, leap years, completing early, completing late.

---

## 7. Build slices

Each slice ends deployed and used for real before the next starts.

1. **Foundation** — schema + RLS migrations, magic-link login, `lib/tasks/`, Inbox / Today / Upcoming / Project views, quick add, complete, edit, delete. Deploy to Vercel.
   *Done when:* Harsha can log in on his Mac, add a task due tomorrow, and see it in Upcoming; it survives a page reload and a fresh login.
2. **Polish pass** — keyboard shortcuts, context filter, dark mode, empty states, overdue styling.
3. **Duet connector** — `/api/mcp` with the tools above, secured; added as a custom connector.
   *Done when:* telling Duet on the phone "remind me to pay the electricity bill tomorrow at 10" creates the task, and it appears in the web app.
4. **Reminders** — cron + Edge Function + ntfy.
   *Done when:* a reminder set two minutes out arrives on the iPhone within a minute of its time, exactly once.
5. **Recurring tasks + Duet morning brief** — recurrence, then a Duet scheduled task that reads Today via the connector.

## 8. Out of scope (for now)
Labels, AI features inside the app, PWA/install, collaboration or sharing, attachments, calendar sync, natural-language parsing in the web app, offline mode.
