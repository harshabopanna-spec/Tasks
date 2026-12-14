import { describe, expect, it } from "vitest";
import type { TaskRow } from "@/lib/tasks/types";
import { resolveDueDate, summarizeTask, toTaskFields } from "./fields";

// Monday 14 Dec 2026, 23:00 IST (17:30 UTC) — late evening, to catch UTC slips.
const now = new Date("2026-12-14T17:30:00Z");
const findProjectId = async (name: string) => {
  if (name.toLowerCase() === "house move") return "p1";
  throw new Error(`No project called "${name}"`);
};

describe("resolveDueDate", () => {
  it("turns words into IST dates", () => {
    expect(resolveDueDate("today", now)).toBe("2026-12-14");
    expect(resolveDueDate("Tomorrow", now)).toBe("2026-12-15");
    expect(resolveDueDate("next_week", now)).toBe("2026-12-21");
    expect(resolveDueDate("next week", now)).toBe("2026-12-21");
  });

  it("leaves dates, nulls and nonsense for validation", () => {
    expect(resolveDueDate("2026-12-20", now)).toBe("2026-12-20");
    expect(resolveDueDate(null, now)).toBeNull();
    expect(resolveDueDate(undefined, now)).toBeUndefined();
    expect(resolveDueDate("someday", now)).toBe("someday");
  });
});

describe("toTaskFields", () => {
  it("maps the electricity-bill example", async () => {
    expect(
      await toTaskFields(
        {
          title: "Pay the electricity bill",
          due_date: "tomorrow",
          due_time: "10:00",
          remind_at: "2026-12-15T10:00:00+05:30",
        },
        { now, findProjectId },
      ),
    ).toEqual({
      title: "Pay the electricity bill",
      due_date: "2026-12-15",
      due_time: "10:00",
      remind_at: "2026-12-15T10:00:00+05:30",
    });
  });

  it("keeps omitted and cleared fields apart", async () => {
    const fields = await toTaskFields(
      { due_date: null, project: null, notes: null },
      { now, findProjectId },
    );
    expect(fields).toEqual({ due_date: null, project_id: null, notes: null });
    expect("title" in fields).toBe(false);
  });

  it("looks projects up by name and passes on lookup errors", async () => {
    expect(
      await toTaskFields({ project: "House move" }, { now, findProjectId }),
    ).toEqual({ project_id: "p1" });
    await expect(
      toTaskFields({ project: "Garden" }, { now, findProjectId }),
    ).rejects.toThrow('No project called "Garden"');
  });
});

describe("summarizeTask", () => {
  const task = {
    id: "t1",
    title: "Renew insurance",
    status: "open",
    notes: null,
    due_date: "2026-12-11",
    due_time: "09:30:00",
    remind_at: "2026-12-11T03:30:00+00:00",
    priority: 1,
    project_id: "p1",
    context: "home",
  } as TaskRow;

  it("reports times in IST, the project by name, and overdue", () => {
    expect(summarizeTask(task, new Map([["p1", "House move"]]), now)).toEqual({
      id: "t1",
      title: "Renew insurance",
      status: "open",
      notes: null,
      due_date: "2026-12-11",
      due_time: "09:30",
      overdue: true,
      remind_at: "2026-12-11T09:00:00+05:30",
      priority: 1,
      project: "House move",
      context: "home",
      completed_at: null,
    });
  });

  it("doesn't call done or today's tasks overdue", () => {
    const names = new Map<string, string>();
    expect(summarizeTask({ ...task, status: "done" }, names, now).overdue).toBe(
      false,
    );
    expect(
      summarizeTask({ ...task, due_date: "2026-12-14" }, names, now).overdue,
    ).toBe(false);
  });
});
