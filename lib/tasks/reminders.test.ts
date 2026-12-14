import { describe, expect, it } from "vitest";
import { reminderFollowingDueTime, withDefaultReminder } from "./reminders";

// Monday 14 Dec 2026, 11:00 IST
const now = new Date("2026-12-14T05:30:00Z");
const at = (iso: string) => new Date(iso).toISOString();
const TOMORROW_10 = at("2026-12-15T10:00:00+05:30");

describe("withDefaultReminder (new tasks)", () => {
  it("reminds at the due time when no reminder is given", () => {
    const row = withDefaultReminder(
      { due_date: "2026-12-15", due_time: "10:00:00", remind_at: null },
      now,
    );
    expect(row.remind_at).toBe(TOMORROW_10);
  });

  it("keeps a reminder that was given", () => {
    const custom = at("2026-12-15T08:00:00+05:30");
    expect(
      withDefaultReminder(
        { due_date: "2026-12-15", due_time: "10:00:00", remind_at: custom },
        now,
      ).remind_at,
    ).toBe(custom);
  });

  it("adds none without a due time, or when the due time has passed", () => {
    expect(
      withDefaultReminder(
        { due_date: "2026-12-15", due_time: null, remind_at: null },
        now,
      ).remind_at,
    ).toBeNull();
    // Due today at 09:00, created at 11:00: no instant ping.
    expect(
      withDefaultReminder(
        { due_date: "2026-12-14", due_time: "09:00:00", remind_at: null },
        now,
      ).remind_at,
    ).toBeNull();
  });
});

describe("reminderFollowingDueTime (edits)", () => {
  const defaulted = {
    due_date: "2026-12-15",
    due_time: "10:00:00",
    remind_at: TOMORROW_10,
  };

  it("moves a default reminder with the due time, and re-arms it", () => {
    expect(
      reminderFollowingDueTime(defaulted, { due_time: "11:30:00" }, now),
    ).toEqual({
      due_time: "11:30:00",
      remind_at: at("2026-12-15T11:30:00+05:30"),
      reminded_at: null,
    });
  });

  it("adds one when a time is given to a task with no reminder", () => {
    const current = { due_date: "2026-12-16", due_time: null, remind_at: null };
    expect(
      reminderFollowingDueTime(current, { due_time: "09:00:00" }, now)
        .remind_at,
    ).toBe(at("2026-12-16T09:00:00+05:30"));
  });

  it("removes a default reminder when the time or date is removed", () => {
    expect(
      reminderFollowingDueTime(
        defaulted,
        { due_date: null, due_time: null },
        now,
      ).remind_at,
    ).toBeNull();
  });

  it("leaves a custom reminder alone", () => {
    const custom = { ...defaulted, remind_at: at("2026-12-15T08:00:00+05:30") };
    expect(
      reminderFollowingDueTime(custom, { due_time: "12:00:00" }, now),
    ).toEqual({
      due_time: "12:00:00",
    });
  });

  it("doesn't touch the reminder when the due time didn't move", () => {
    // The web edit form always sends the date and time; re-saving the same
    // values must not re-arm a reminder that already went off.
    const past = {
      due_date: "2026-12-13",
      due_time: "10:00:00",
      remind_at: at("2026-12-13T10:00:00+05:30"),
    };
    expect(
      reminderFollowingDueTime(
        past,
        {
          title: "New title",
          due_date: "2026-12-13",
          due_time: "10:00:00",
        } as never,
        now,
      ),
    ).not.toHaveProperty("remind_at");
  });

  it("respects a reminder set in the same edit", () => {
    const changes = { due_time: "12:00:00", remind_at: null };
    expect(reminderFollowingDueTime(defaulted, changes, now)).toBe(changes);
  });

  it("drops a default reminder rather than set one in the past", () => {
    expect(
      reminderFollowingDueTime(
        defaulted,
        { due_date: "2026-12-14", due_time: "09:00:00" },
        now,
      ).remind_at,
    ).toBeNull();
  });
});
