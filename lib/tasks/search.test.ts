import { describe, expect, it } from "vitest";
import { titleMatches } from "./tasks";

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
