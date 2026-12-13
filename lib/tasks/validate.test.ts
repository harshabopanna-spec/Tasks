import { describe, expect, it } from "vitest";
import { ValidationError } from "./types";
import {
  contextFromParam,
  cleanRemindAt,
  cleanTime,
  prepareNewProject,
  prepareNewTask,
  prepareTaskPatch,
  requireId,
} from "./validate";

const PROJECT_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

describe("prepareNewTask", () => {
  it("trims the title and fills defaults", () => {
    expect(prepareNewTask({ title: "  Buy milk  " })).toEqual({
      title: "Buy milk",
      notes: null,
      context: null,
      project_id: null,
      priority: 4,
      due_date: null,
      due_time: null,
      remind_at: null,
    });
  });

  it("rejects an empty or whitespace title", () => {
    expect(() => prepareNewTask({ title: "" })).toThrow(ValidationError);
    expect(() => prepareNewTask({ title: "   " })).toThrow(ValidationError);
  });

  it("treats blank form fields as not set", () => {
    const t = prepareNewTask({
      title: "x",
      notes: "  ",
      context: "",
      project_id: "",
      due_date: "",
      due_time: "",
    });
    expect(t.notes).toBeNull();
    expect(t.context).toBeNull();
    expect(t.project_id).toBeNull();
    expect(t.due_date).toBeNull();
    expect(t.due_time).toBeNull();
  });

  it("accepts all valid fields", () => {
    const t = prepareNewTask({
      title: "Pay bill",
      context: "Home",
      project_id: PROJECT_ID,
      priority: 1,
      due_date: "2026-12-14",
      due_time: "10:00",
    });
    expect(t).toMatchObject({
      context: "home",
      project_id: PROJECT_ID,
      priority: 1,
      due_date: "2026-12-14",
      due_time: "10:00:00",
    });
  });

  it("rejects unknown contexts", () => {
    expect(() => prepareNewTask({ title: "x", context: "errands" })).toThrow(
      /Context must be one of/,
    );
  });

  it("rejects out-of-range priorities", () => {
    expect(() => prepareNewTask({ title: "x", priority: 0 })).toThrow();
    expect(() => prepareNewTask({ title: "x", priority: 5 })).toThrow();
    expect(() => prepareNewTask({ title: "x", priority: 2.5 })).toThrow();
  });

  it("rejects invalid dates", () => {
    expect(() =>
      prepareNewTask({ title: "x", due_date: "2026-02-30" }),
    ).toThrow(/valid date/);
  });

  it("requires a due date when a time is given", () => {
    expect(() => prepareNewTask({ title: "x", due_time: "10:00" })).toThrow(
      /needs a due date/,
    );
  });

  it("rejects a bad project id", () => {
    expect(() => prepareNewTask({ title: "x", project_id: "abc" })).toThrow();
  });
});

describe("prepareTaskPatch", () => {
  it("only includes fields that were given", () => {
    expect(prepareTaskPatch({ title: " New " })).toEqual({ title: "New" });
    expect(prepareTaskPatch({})).toEqual({});
  });

  it("clearing the due date also clears the due time", () => {
    expect(prepareTaskPatch({ due_date: null })).toEqual({
      due_date: null,
      due_time: null,
    });
  });

  it("rejects setting a time while clearing the date", () => {
    expect(() =>
      prepareTaskPatch({ due_date: null, due_time: "09:00" }),
    ).toThrow(/needs a due date/);
  });

  it("changing the reminder resets reminded_at", () => {
    expect(
      prepareTaskPatch({ remind_at: "2026-12-14T10:00:00+05:30" }),
    ).toEqual({
      remind_at: "2026-12-14T04:30:00.000Z",
      reminded_at: null,
    });
  });

  it("can clear the project", () => {
    expect(prepareTaskPatch({ project_id: null })).toEqual({
      project_id: null,
    });
  });
});

describe("cleanTime", () => {
  it("normalises to HH:MM:SS", () => {
    expect(cleanTime("09:05")).toBe("09:05:00");
    expect(cleanTime("23:59:30")).toBe("23:59:30");
  });

  it("rejects invalid times", () => {
    expect(() => cleanTime("24:00")).toThrow();
    expect(() => cleanTime("9:05")).toThrow();
    expect(() => cleanTime("10am")).toThrow();
  });
});

describe("cleanRemindAt", () => {
  it("converts to UTC", () => {
    expect(cleanRemindAt("2026-12-14T10:00:00+05:30")).toBe(
      "2026-12-14T04:30:00.000Z",
    );
    expect(cleanRemindAt("2026-12-14T04:30:00Z")).toBe(
      "2026-12-14T04:30:00.000Z",
    );
  });

  it("rejects times without a time zone", () => {
    expect(() => cleanRemindAt("2026-12-14T10:00:00")).toThrow(/absolute/);
  });
});

describe("prepareNewProject", () => {
  it("trims and validates", () => {
    expect(prepareNewProject({ name: " House ", context: "home" })).toEqual({
      name: "House",
      context: "home",
    });
    expect(() => prepareNewProject({ name: " " })).toThrow(ValidationError);
  });
});

describe("requireId", () => {
  it("rejects missing ids", () => {
    expect(() => requireId("")).toThrow(ValidationError);
    expect(() => requireId(null)).toThrow(ValidationError);
    expect(requireId(PROJECT_ID)).toBe(PROJECT_ID);
  });
});

describe("contextFromParam", () => {
  it("accepts known contexts in any case", () => {
    expect(contextFromParam("work")).toBe("work");
    expect(contextFromParam(" Home ")).toBe("home");
  });

  it("treats anything else as no filter instead of throwing", () => {
    expect(contextFromParam("garden")).toBeNull();
    expect(contextFromParam(undefined)).toBeNull();
    expect(contextFromParam(["work", "home"])).toBeNull();
  });
});
