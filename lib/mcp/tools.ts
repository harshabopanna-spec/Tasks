import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { todayIST } from "@/lib/dates";
import { createTokenClient } from "@/lib/supabase/token";
import {
  CONTEXTS,
  completeTask,
  createTask,
  findProjectByName,
  listProjects,
  listProjectsWithCounts,
  isExactTitle,
  listRecentlyCompleted,
  listTasks,
  rankByTitle,
  RECENTLY_DONE_DAYS,
  recentlyDoneSince,
  reopenTask,
  searchOpenTasks,
  updateTask,
  ValidationError,
  type Db,
  type TaskRow,
} from "@/lib/tasks";
import { summarizeTask, toTaskFields, type ToolTaskFields } from "./fields";

/**
 * The six connector tools from SPEC §4. Each one calls lib/tasks — the same
 * code the web app uses — through a database client acting as the signed-in
 * user. Tasks created here are marked source = 'duet'.
 *
 * RULE: there is no delete tool, on purpose. Deleting is web-app only.
 */

// ---- Shared descriptions -------------------------------------------------

const DATES_NOTE =
  "All dates are calendar dates in India time (IST, Asia/Kolkata).";

const fieldSchemas = {
  notes: z
    .string()
    .nullable()
    .optional()
    .describe("Longer notes. null clears."),
  due_date: z
    .string()
    .nullable()
    .optional()
    .describe(
      `Due date as YYYY-MM-DD in IST, or one of: "today", "tomorrow", "next_week" (the coming Monday). null clears the date (and the time).`,
    ),
  due_time: z
    .string()
    .nullable()
    .optional()
    .describe(
      "Due time as HH:MM, 24-hour, IST. Needs a due_date. null clears.",
    ),
  remind_at: z
    .string()
    .nullable()
    .optional()
    .describe(
      "When to send a phone reminder. Must be an absolute time with an offset, e.g. 2026-12-15T10:00:00+05:30 for 10 am IST — never a bare time or a word like 'tomorrow'. null removes the reminder.",
    ),
  priority: z
    .number()
    .int()
    .min(1)
    .max(4)
    .nullable()
    .optional()
    .describe("1 = highest, 4 = normal (default)."),
  project: z
    .string()
    .nullable()
    .optional()
    .describe(
      "Project name (case doesn't matter; must match an existing project — call list_projects if unsure). null removes the task from its project.",
    ),
  context: z
    .enum(CONTEXTS)
    .nullable()
    .optional()
    .describe("Where it belongs. null clears."),
};

const taskId = z
  .string()
  .describe(
    "The task's id, from list_tasks (use query to find a task by name) or add_task.",
  );

// ---- Helpers ---------------------------------------------------------------

type ToolResult = {
  content: { type: "text"; text: string }[];
  isError?: boolean;
};

/** Reply with JSON, always including today's IST date for reference. */
function reply(data: Record<string, unknown>, now: Date): ToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ today_ist: todayIST(now), ...data }, null, 2),
      },
    ],
  };
}

/**
 * Runs a tool. Input problems (bad date, unknown project, no such task) go
 * back to Claude as a readable error it can fix and retry; anything else is
 * logged and reported generically.
 */
async function run(
  token: string | undefined,
  fn: (db: Db, now: Date) => Promise<ToolResult>,
): Promise<ToolResult> {
  if (!token)
    return {
      isError: true,
      content: [{ type: "text", text: "Not signed in." }],
    };
  try {
    return await fn(createTokenClient(token), new Date());
  } catch (e) {
    if (e instanceof ValidationError) {
      return { isError: true, content: [{ type: "text", text: e.message }] };
    }
    console.error("Connector tool failed:", e);
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: "Something went wrong on the Tasks server. Try again.",
        },
      ],
    };
  }
}

/** Mark search results whose title is exactly the query. */
function withExact<T extends { title: string }>(tasks: T[], query: string) {
  return tasks.map((t) => ({ ...t, exact: isExactTitle(t.title, query) }));
}

async function projectNames(db: Db): Promise<Map<string, string>> {
  return new Map((await listProjects(db)).map((p) => [p.id, p.name]));
}

async function describe(db: Db, task: TaskRow, now: Date) {
  return summarizeTask(task, await projectNames(db), now);
}

function fieldsFor(db: Db, args: ToolTaskFields, now: Date) {
  return toTaskFields(args, {
    now,
    findProjectId: async (name) => (await findProjectByName(db, name)).id,
  });
}

// ---- Tools -----------------------------------------------------------------

export function registerTaskTools(server: McpServer) {
  server.registerTool(
    "add_task",
    {
      title: "Add task",
      description: `Create a task in Harsha's task manager. ${DATES_NOTE} For "remind me to X tomorrow at 10", set due_date "tomorrow", due_time "10:00" and remind_at to that moment with the +05:30 offset. If due_time is set without remind_at, a reminder at the due time is added automatically (when that time is still ahead). Returns the new task.`,
      inputSchema: z.object({
        title: z.string().describe("What needs doing, short."),
        ...fieldSchemas,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) => {
        const fields = await fieldsFor(db, args, now);
        const task = await createTask(
          db,
          { title: args.title, ...fields },
          "duet",
        );
        return reply({ added: await describe(db, task, now) }, now);
      }),
  );

  server.registerTool(
    "list_tasks",
    {
      title: "List tasks",
      description: `List tasks for a view, or search them by title. ${DATES_NOTE} Views (open tasks): "today" = due today plus overdue (overdue: true); "upcoming" = due tomorrow through the next 14 days; "inbox" = no project and no date; "project" = open tasks in one project (give project). View "recently_done" = tasks completed since a date (give since as YYYY-MM-DD, IST; default ${RECENTLY_DONE_DAYS} days ago), newest first — use it to find a task to reopen. Give query to search by title (case-insensitive, every word must appear): it searches ALL open tasks, or the recently completed ones when view is "recently_done"; other views are ignored with query. Search results list exact title matches first, marked exact: true. Use search to find the id of a task the user refers to by name. Optionally filter by context. Give view or query.`,
      inputSchema: z.object({
        view: z
          .enum(["today", "upcoming", "inbox", "project", "recently_done"])
          .optional()
          .describe(
            'Which view to list. Not needed with query, except "recently_done" to search completed tasks.',
          ),
        query: z.string().optional().describe("Words to find in task titles."),
        since: z
          .string()
          .optional()
          .describe(
            `For view "recently_done": include tasks completed on or after this IST date (YYYY-MM-DD). Default: ${RECENTLY_DONE_DAYS} days ago.`,
          ),
        project: z
          .string()
          .optional()
          .describe('Project name; required when view is "project".'),
        context: z
          .enum(CONTEXTS)
          .optional()
          .describe("Only tasks with this context."),
      }),
      annotations: { readOnlyHint: true },
    },
    async (args, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) => {
        const names = await projectNames(db);
        const list = (tasks: TaskRow[]) =>
          tasks.map((t) => summarizeTask(t, names, now));
        const query = args.query?.trim();

        if (args.view === "recently_done") {
          const since = recentlyDoneSince(args.since, now);
          const done = await listRecentlyCompleted(db, {
            context: args.context,
            since,
            now,
          });
          const tasks = query ? rankByTitle(done, query) : done;
          return reply(
            {
              view: "recently_done",
              since,
              ...(query && { query }),
              count: tasks.length,
              tasks: query ? withExact(list(tasks), query) : list(tasks),
            },
            now,
          );
        }

        if (query) {
          const tasks = await searchOpenTasks(db, query, {
            context: args.context,
          });
          return reply(
            {
              query,
              count: tasks.length,
              tasks: withExact(list(tasks), query),
            },
            now,
          );
        }

        if (!args.view) {
          throw new ValidationError(
            "Give a view, or a query to search by title.",
          );
        }
        let view: Parameters<typeof listTasks>[1];
        if (args.view === "project") {
          if (!args.project?.trim()) {
            throw new ValidationError(
              'Give a project name for view "project".',
            );
          }
          view = {
            kind: "project",
            projectId: (await findProjectByName(db, args.project)).id,
          };
        } else {
          view = { kind: args.view };
        }
        const tasks = await listTasks(db, view, { context: args.context, now });
        return reply(
          { view: args.view, count: tasks.length, tasks: list(tasks) },
          now,
        );
      }),
  );

  server.registerTool(
    "update_task",
    {
      title: "Update task",
      description: `Change fields of a task. If the user names a task instead of giving an id, first call list_tasks with query to find it; if several tasks match, ask which one — never guess. Only the fields you give change; null clears a field. Changing remind_at re-arms the reminder; moving the due time moves a reminder that was at the old due time. ${DATES_NOTE} To mark done or not done, use complete_task / reopen_task instead.`,
      inputSchema: z.object({
        id: taskId,
        title: z.string().optional().describe("New title."),
        ...fieldSchemas,
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ id, ...args }, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) => {
        const fields = await fieldsFor(db, args, now);
        if (Object.keys(fields).length === 0) {
          throw new ValidationError(
            "Nothing to change: give at least one field.",
          );
        }
        const task = await updateTask(db, id, fields);
        return reply({ updated: await describe(db, task, now) }, now);
      }),
  );

  server.registerTool(
    "complete_task",
    {
      title: "Complete task",
      description:
        "Mark a task as done. If the user names a task instead of giving an id, first call list_tasks with query to find it; if several tasks match, ask which one — never guess. Undo with reopen_task.",
      inputSchema: z.object({ id: taskId }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ id }, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) =>
        reply(
          { completed: await describe(db, await completeTask(db, id), now) },
          now,
        ),
      ),
  );

  server.registerTool(
    "reopen_task",
    {
      title: "Reopen task",
      description:
        'Mark a done task as not done again (undo a completion). Use the id returned by complete_task; for a task completed in an earlier chat, find it with list_tasks view "recently_done" (with query to search by name), and ask if several match.',
      inputSchema: z.object({ id: taskId }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ id }, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) =>
        reply(
          { reopened: await describe(db, await reopenTask(db, id), now) },
          now,
        ),
      ),
  );

  server.registerTool(
    "list_projects",
    {
      title: "List projects",
      description:
        "List active projects with their context and number of open tasks. Use these exact names for the project field of other tools.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async (_args, ctx) =>
      run(ctx.http?.authInfo?.token, async (db, now) => {
        const projects = await listProjectsWithCounts(db);
        return reply(
          {
            projects: projects.map((p) => ({
              name: p.name,
              context: p.context,
              open_tasks: p.open_tasks,
            })),
          },
          now,
        );
      }),
  );
}
