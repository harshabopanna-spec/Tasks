import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  formatDate,
  formatDueDate,
  formatLateness,
  formatTime,
  isDateString,
  istToInstant,
  resolveShortcut,
  toISTDateTime,
  todayIST,
  upcomingRange,
} from "./dates";

describe("todayIST", () => {
  it("uses the IST date even when UTC is still on the previous day", () => {
    // 19:00 UTC on 12 Dec = 00:30 IST on 13 Dec
    expect(todayIST(new Date("2026-12-12T19:00:00Z"))).toBe("2026-12-13");
  });

  it("is still the same IST day just before IST midnight", () => {
    // 18:29 UTC = 23:59 IST
    expect(todayIST(new Date("2026-12-12T18:29:00Z"))).toBe("2026-12-12");
  });

  it("flips exactly at IST midnight (18:30 UTC)", () => {
    expect(todayIST(new Date("2026-12-12T18:30:00Z"))).toBe("2026-12-13");
  });

  it("handles year end", () => {
    expect(todayIST(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
  });
});

describe("isDateString", () => {
  it("accepts real dates", () => {
    expect(isDateString("2026-12-13")).toBe(true);
    expect(isDateString("2028-02-29")).toBe(true);
  });

  it("rejects impossible or malformed dates", () => {
    expect(isDateString("2026-02-29")).toBe(false);
    expect(isDateString("2026-13-01")).toBe(false);
    expect(isDateString("2026-1-1")).toBe(false);
    expect(isDateString("tomorrow")).toBe(false);
    expect(isDateString("")).toBe(false);
  });
});

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("throws on invalid input", () => {
    expect(() => addDays("nope", 1)).toThrow();
  });
});

describe("resolveShortcut", () => {
  // Sunday 13 Dec 2026, 10:00 IST
  const sunday = new Date("2026-12-13T04:30:00Z");
  // Monday 14 Dec 2026, 10:00 IST
  const monday = new Date("2026-12-14T04:30:00Z");

  it("today and tomorrow", () => {
    expect(resolveShortcut("today", sunday)).toBe("2026-12-13");
    expect(resolveShortcut("tomorrow", sunday)).toBe("2026-12-14");
  });

  it("next week is the coming Monday", () => {
    expect(resolveShortcut("next_week", sunday)).toBe("2026-12-14");
  });

  it("next week from a Monday is the following Monday", () => {
    expect(resolveShortcut("next_week", monday)).toBe("2026-12-21");
  });

  it("uses the IST day late at night", () => {
    // 23:30 IST Sunday = 18:00 UTC Sunday; 00:30 IST Monday = 19:00 UTC Sunday
    expect(resolveShortcut("tomorrow", new Date("2026-12-13T18:00:00Z"))).toBe(
      "2026-12-14",
    );
    expect(resolveShortcut("tomorrow", new Date("2026-12-13T19:00:00Z"))).toBe(
      "2026-12-15",
    );
  });
});

describe("upcomingRange", () => {
  it("runs from tomorrow to 14 days out", () => {
    expect(upcomingRange(new Date("2026-12-13T04:30:00Z"))).toEqual({
      from: "2026-12-14",
      to: "2026-12-27",
    });
  });
});

describe("formatDueDate", () => {
  const today = "2026-12-13";

  it("uses relative words near today", () => {
    expect(formatDueDate("2026-12-13", today)).toBe("Today");
    expect(formatDueDate("2026-12-14", today)).toBe("Tomorrow");
    expect(formatDueDate("2026-12-12", today)).toBe("Yesterday");
  });

  it("shows weekday, day and month otherwise", () => {
    expect(formatDueDate("2026-12-18", today)).toBe("Fri, 18 Dec");
  });
});

describe("formatDate", () => {
  it("never uses relative words", () => {
    expect(formatDate("2026-12-13")).toBe("Sun, 13 Dec");
  });
});

describe("formatTime", () => {
  it("formats 24-hour times as 12-hour", () => {
    expect(formatTime("00:05:00")).toBe("12:05 am");
    expect(formatTime("09:30")).toBe("9:30 am");
    expect(formatTime("12:00:00")).toBe("12:00 pm");
    expect(formatTime("22:15:00")).toBe("10:15 pm");
  });
});

describe("daysBetween / formatLateness", () => {
  it("counts calendar days, across month ends", () => {
    expect(daysBetween("2026-11-30", "2026-12-02")).toBe(2);
    expect(daysBetween("2026-12-13", "2026-12-12")).toBe(-1);
  });

  it("says how late an overdue date is", () => {
    expect(formatLateness("2026-12-12", "2026-12-13")).toBe("1 day late");
    expect(formatLateness("2026-12-01", "2026-12-13")).toBe("12 days late");
  });
});

describe("toISTDateTime", () => {
  it("writes a UTC instant in IST with its offset", () => {
    expect(toISTDateTime("2026-12-15T04:30:00.000Z")).toBe(
      "2026-12-15T10:00:00+05:30",
    );
    // 20:00 UTC is already the next day in IST
    expect(toISTDateTime("2026-12-14T20:00:00Z")).toBe(
      "2026-12-15T01:30:00+05:30",
    );
  });
});

describe("istToInstant", () => {
  it("turns an IST date and time into a UTC instant", () => {
    expect(istToInstant("2026-12-15", "10:00")).toBe(
      "2026-12-15T04:30:00.000Z",
    );
    expect(istToInstant("2026-12-15", "02:00:00")).toBe(
      "2026-12-14T20:30:00.000Z",
    );
  });
});
