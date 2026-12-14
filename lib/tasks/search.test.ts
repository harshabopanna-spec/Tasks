import { describe, expect, it } from "vitest";
import { isExactTitle, rankByTitle, titleMatches } from "./tasks";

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
