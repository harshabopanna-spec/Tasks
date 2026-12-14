import { describe, expect, it } from "vitest";
import {
  isExactTitle,
  rankByTitle,
  recentlyDoneSince,
  titleMatches,
} from "./tasks";

describe("titleMatches", () => {
  it("ignores case and word order", () => {
    expect(titleMatches("Pay the electricity bill", "ELECTRICITY bill")).toBe(
      true,
    );
    expect(titleMatches("Pay the electricity bill", "bill pay")).toBe(true);
    expect(titleMatches("Pay the electricity bill", "  electricity   ")).toBe(
      true,
    );
  });

  it("needs every word", () => {
    expect(titleMatches("Pay the electricity bill", "water bill")).toBe(false);
  });
});

describe("exact matches", () => {
  it("count as exact ignoring case and extra spaces", () => {
    expect(isExactTitle("Call Amma", "  call   amma ")).toBe(true);
    expect(isExactTitle("Call Amma back", "call amma")).toBe(false);
  });

  it("come first, otherwise the order is kept", () => {
    const tasks = [
      { title: "Pay the electricity bill" },
      { title: "Electricity bill" },
      { title: "Water bill" },
      { title: "Check electricity bill amount" },
    ];
    expect(rankByTitle(tasks, "electricity bill").map((t) => t.title)).toEqual([
      "Electricity bill",
      "Pay the electricity bill",
      "Check electricity bill amount",
    ]);
  });
});

describe("recentlyDoneSince", () => {
  // Monday 14 Dec 2026, 01:00 IST (still 13 Dec in UTC)
  const now = new Date("2026-12-13T19:30:00Z");

  it("defaults to 7 days before today in IST", () => {
    expect(recentlyDoneSince(undefined, now)).toBe("2026-12-07");
  });

  it("uses a given date, and refuses the future or nonsense", () => {
    expect(recentlyDoneSince("2026-11-30", now)).toBe("2026-11-30");
    expect(recentlyDoneSince("2026-12-14", now)).toBe("2026-12-14");
    expect(() => recentlyDoneSince("2026-12-15", now)).toThrow(/future/);
    expect(() => recentlyDoneSince("last week", now)).toThrow(/valid date/);
  });
});
